const PDFDocument = require('pdfkit');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Project = require('../models/Project');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const { protect, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_MIME = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Only PDF and image files (JPG, PNG, WEBP, GIF) are allowed'));
  },
});

const canAccess = (proj, user) => {
  if (user.role === 'ADMIN') return true;
  const uid = user._id.toString();
  const leadId = proj.lead?._id ? proj.lead._id.toString() : proj.lead?.toString();
  const isMember = (proj.members || []).some(
    (m) => (m._id ? m._id.toString() : m.toString()) === uid
  );
  return leadId === uid || isMember;
};

router.get('/', protect, async (req, res) => {
  try {
    await Project.updateMany(
      { status: { $in: ['ACTIVE', 'PLANNING', 'ON_HOLD'] } },
      { $set: { status: 'IN_PROGRESS' } }
    );

    const query = req.user.role === 'ADMIN' ? {} : { lead: req.user._id };
    const projects = await Project.find(query)
      .populate('lead', 'name email')
      .populate('members', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = await Promise.all(
      projects.map(async (proj) => {
        const totalTasks = await Task.countDocuments({ project: proj._id });
        const doneTasks = await Task.countDocuments({
          project: proj._id,
          status: { $in: ['DONE', 'COMPLETED'] },
        });
        const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
        return { ...proj, totalTasks, doneTasks, progress };
      })
    );
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const HEALTH_STATUS = {
  ON_TRACK: {
    label: 'On track',
    desc: 'The project is progressing as planned. No major delays have been identified.',
  },
  AT_RISK: {
    label: 'At risk',
    desc: 'The project requires attention. Some overdue tasks or approaching deadlines may affect delivery.',
  },
  DELAYED: {
    label: 'Delayed',
    desc: 'The project is behind schedule and requires corrective action to get back on track.',
  },
};

async function buildHealthReport(user, projectId = null) {
  const query = user.role === 'ADMIN' ? {} : { lead: user._id };
  if (projectId) query._id = projectId;

  const projects = await Project.find(query)
    .populate('lead', 'name email')
    .populate('members', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();

  return Promise.all(
    projects.map(async (proj) => {
      const tasks = await Task.find({ project: proj._id })
        .populate('assignee', 'name')
        .lean();

      const taskCount = tasks.length;
      const completed = tasks.filter(
        (t) => t.status === 'DONE' || t.status === 'COMPLETED'
      );
      const progress =
        taskCount > 0 ? Math.round((completed.length / taskCount) * 100) : 0;
      const openTasks = tasks.filter(
        (t) => t.status !== 'DONE' && t.status !== 'COMPLETED'
      );
      const overdueCount = openTasks.filter(
        (t) => new Date(t.dueDate) < now
      ).length;

      const leadId = proj.lead?._id?.toString();
      const memberIds = new Set(
        (proj.members || []).map((m) => (m._id || m).toString())
      );
      if (leadId) memberIds.add(leadId);

      let avgCompletionDays = 0;
      if (completed.length > 0) {
        const sum = completed.reduce((acc, t) => {
          const days =
            (new Date(t.updatedAt || now) - new Date(t.createdAt)) / 86400000;
          return acc + Math.max(0.1, days);
        }, 0);
        avgCompletionDays = Number((sum / completed.length).toFixed(1));
      }

      const pendingMap = new Map();
      openTasks.forEach((t) => {
        const list = Array.isArray(t.assignee)
          ? t.assignee
          : t.assignee
            ? [t.assignee]
            : [];
        if (list.length === 0) {
          pendingMap.set('Unassigned', (pendingMap.get('Unassigned') || 0) + 1);
        }
        list.forEach((u) => {
          const name = u?.name || 'Unassigned';
          pendingMap.set(name, (pendingMap.get(name) || 0) + 1);
        });
      });

      let healthStatus = 'ON_TRACK';
      const dueDate = new Date(proj.dueDate);
      const daysLeft = (dueDate - now) / 86400000;
      if (proj.status !== 'COMPLETED' && (dueDate < now || overdueCount >= 3)) {
        healthStatus = 'DELAYED';
      } else if (
        proj.status !== 'COMPLETED' &&
        (overdueCount > 0 || (daysLeft <= 5 && progress < 70))
      ) {
        healthStatus = 'AT_RISK';
      }

      const idTimestamp =
        proj._id && typeof proj._id.getTimestamp === 'function'
          ? proj._id.getTimestamp()
          : null;
      const createdDate = proj.createdAt || proj.startDate || idTimestamp;

      return {
        _id: proj._id,
        code: proj.code,
        name: proj.name,
        createdAt: createdDate,
        leadName: proj.lead?.name || 'Unassigned',
        memberCount: memberIds.size,
        taskCount,
        completedCount: completed.length,
        overdueCount,
        progress,
        avgCompletionDays,
        pendingPerMember: Array.from(pendingMap.entries()).map(
          ([name, count]) => ({ name, count })
        ),
        healthStatus,
      };
    })
  );
}



router.get('/health-report', protect, async (req, res) => {
  try {
    res.json(await buildHealthReport(req.user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/health-report/pdf', protect, async (req, res) => {
  try {
    const rows = await buildHealthReport(
  req.user,
  req.query.projectId || null
);

console.log('Overall PDF rows count:', rows.length);
console.log('Overall PDF rows:', rows);

console.log('Project ID:', req.query.projectId || 'All Projects');
console.log('Rows count:', rows?.length);
console.log(
  'Project names:',
  rows?.map((r) => r.name)
);

    if (req.query.projectId && rows.length === 0) {
      return res.status(404).json({ message: 'Not found' });
    }

    const single = req.query.projectId ? rows[0] : null;

    const filename = single
      ? `project-health-${single.code}.pdf`
      : 'project-health-report.pdf';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    );

    const doc = new PDFDocument({
      margin: single ? 42 : 36,
      size: 'A4',
      layout: single ? 'portrait' : 'landscape',
    });

    doc.pipe(res);

   console.log('Generating overall PDF:', !single);

if (single) {
  // =====================================
  // INDIVIDUAL PROJECT HEALTH REPORT
  // =====================================

  const margin = 42;
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 55;

  const colors = {
    primary: '#14532D',
    green: '#16A34A',
    lightGreen: '#DCFCE7',
    background: '#F8FAFC',
    border: '#E2E8F0',
    text: '#1E293B',
    muted: '#64748B',
    white: '#FFFFFF',
    red: '#DC2626',
    lightRed: '#FEE2E2',
    amber: '#D97706',
    lightAmber: '#FEF3C7',
  };

  const st =
    HEALTH_STATUS[single.healthStatus] ||
    HEALTH_STATUS.ON_TRACK;

  const statusColors = {
    ON_TRACK: {
      background: colors.lightGreen,
      text: colors.primary,
    },
    AT_RISK: {
      background: colors.lightAmber,
      text: colors.amber,
    },
    DELAYED: {
      background: colors.lightRed,
      text: colors.red,
    },
  };

  const statusColor =
    statusColors[single.healthStatus] ||
    statusColors.ON_TRACK;

  const generatedDate = new Date().toLocaleString();

  const formatReportDate = (value) => {
    if (!value) return '—';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? '—'
      : date.toLocaleDateString();
  };

  // -------------------------------------
  // Helper: Start a new page safely
  // -------------------------------------

  const newReportPage = () => {
    doc.addPage();
    doc.y = 48;
  };

  // -------------------------------------
  // Helper: Check available page space
  // -------------------------------------

  const ensureSpace = (height) => {
    if (doc.y + height > bottomLimit) {
      newReportPage();
    }
  };

  // -------------------------------------
  // Helper: Section heading
  // -------------------------------------

  const drawSectionTitle = (title) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor(colors.primary)
      .text(title, margin, doc.y, {
        lineBreak: false,
      });

    doc.y += 23;
  };

  // -------------------------------------
  // Helper: Draw pending table header
  // -------------------------------------

  const drawTableHeader = () => {
    const headerY = doc.y;

    doc
      .roundedRect(
        margin,
        headerY,
        contentWidth,
        30,
        5
      )
      .fill(colors.primary);

    const nameWidth = contentWidth - 110;

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(colors.white)
      .text(
        'MEMBER NAME',
        margin + 12,
        headerY + 10,
        {
          width: nameWidth - 15,
          lineBreak: false,
        }
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(colors.white)
      .text(
        'PENDING TASKS',
        margin + nameWidth,
        headerY + 10,
        {
          width: 98,
          align: 'right',
          lineBreak: false,
        }
      );

    doc.y = headerY + 30;
  };

  // -------------------------------------
  // Helper: Draw pending member row
  // -------------------------------------

  const drawMemberRow = (member, index) => {
    const rowHeight = 30;
    const nameWidth = contentWidth - 110;
    const rowY = doc.y;

    doc
      .rect(
        margin,
        rowY,
        contentWidth,
        rowHeight
      )
      .fillAndStroke(
        index % 2 === 0
          ? colors.white
          : colors.background,
        colors.border
      );

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(colors.text)
      .text(
        member.name || 'Unassigned',
        margin + 12,
        rowY + 10,
        {
          width: nameWidth - 15,
          lineBreak: false,
        }
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(colors.text)
      .text(
        String(member.count ?? 0),
        margin + nameWidth,
        rowY + 10,
        {
          width: 98,
          align: 'right',
          lineBreak: false,
        }
      );

    doc.y = rowY + rowHeight;
  };

  // -------------------------------------
  // 1. REPORT HEADER
  // -------------------------------------

  const headerY = 42;
  const headerHeight = 105;

  doc
    .roundedRect(
      margin,
      headerY,
      contentWidth,
      headerHeight,
      10
    )
    .fill(colors.primary);

  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor('#BBF7D0')
    .text(
      'TASK TRACKER  |  PROJECT MANAGEMENT',
      margin + 20,
      headerY + 18,
      { lineBreak: false }
    );

  doc
    .font('Helvetica-Bold')
    .fontSize(20)
    .fillColor(colors.white)
    .text(
      'PROJECT HEALTH REPORT',
      margin + 20,
      headerY + 38,
      {
        width: contentWidth - 40,
        lineBreak: false,
      }
    );

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#DCFCE7')
    .text(
      `[${single.code}] ${single.name}`,
      margin + 20,
      headerY + 70,
      {
        width: contentWidth - 40,
        lineBreak: false,
      }
    );

  doc.y = headerY + headerHeight + 22;

  // -------------------------------------
  // 2. PROJECT HEALTH STATUS
  // -------------------------------------

  drawSectionTitle('Project Status');

  const statusY = doc.y;
  const statusHeight = 65;

  doc
    .roundedRect(
      margin,
      statusY,
      contentWidth,
      statusHeight,
      8
    )
    .fill(statusColor.background);

  doc
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor(statusColor.text)
    .text(
      st.label.toUpperCase(),
      margin + 15,
      statusY + 12,
      { lineBreak: false }
    );

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(colors.text)
    .text(
      st.desc || 'Project health status information.',
      margin + 15,
      statusY + 34,
      {
        width: contentWidth - 30,
        height: 20,
      }
    );

  doc.y = statusY + statusHeight + 20;

  // -------------------------------------
  // 3. PROJECT INFORMATION
  // -------------------------------------

  // Reserve enough room for ALL six cards.
  // The cards will move together if space is insufficient.

  const cardGap = 12;
  const cardWidth = (contentWidth - cardGap) / 2;
  const cardHeight = 65;
  const cardSpacing = 10;
  const totalCardHeight =
    3 * cardHeight + 2 * cardSpacing;

  ensureSpace(totalCardHeight + 45);

  drawSectionTitle('Project Information');

  // IMPORTANT:
  // Capture doc.y ONCE before drawing the cards.
  // Do not calculate card positions using doc.y inside forEach.

  const cardsStartY = doc.y;

  const projectCards = [
    {
      label: 'PROJECT LEAD',
      value: single.leadName || 'Unassigned',
    },
    {
      label: 'CREATED DATE',
      value: formatReportDate(single.createdAt),
    },
    {
      label: 'TOTAL TASKS',
      value: String(single.taskCount),
    },
    {
      label: 'OVERDUE TASKS',
      value: String(single.overdueCount),
    },
    {
      label: 'TEAM MEMBERS',
      value: String(single.memberCount),
    },
    {
      label: 'AVG. TIME TO COMPLETE',
      value:
        single.avgCompletionDays > 0
          ? `${single.avgCompletionDays} days`
          : 'N/A',
    },
  ];

  projectCards.forEach((item, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);

    const x =
      margin + column * (cardWidth + cardGap);

    // Fixed position for every card.
    const y =
      cardsStartY + row * (cardHeight + cardSpacing);

    doc
      .roundedRect(
        x,
        y,
        cardWidth,
        cardHeight,
        7
      )
      .fillAndStroke(
        colors.background,
        colors.border
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(colors.muted)
      .text(
        item.label,
        x + 12,
        y + 12,
        {
          width: cardWidth - 24,
          lineBreak: false,
        }
      );

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor(colors.text)
      .text(
        item.value,
        x + 12,
        y + 32,
        {
          width: cardWidth - 24,
          lineBreak: false,
        }
      );
  });

  // Set document position after all cards are drawn.
  doc.y =
    cardsStartY + totalCardHeight + 12;

  // -------------------------------------
  // 4. PROJECT PROGRESS
  // -------------------------------------

  ensureSpace(100);

  drawSectionTitle('Project Progress');

  const progress = Math.max(
    0,
    Math.min(100, Number(single.progress) || 0)
  );

  const progressY = doc.y;

  doc
    .font('Helvetica-Bold')
    .fontSize(18)
    .fillColor(colors.primary)
    .text(
      `${progress}%`,
      margin,
      progressY,
      { lineBreak: false }
    );

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(colors.muted)
    .text(
      `${single.completedCount} completed out of ${single.taskCount} tasks`,
      margin + 65,
      progressY + 5,
      {
        width: contentWidth - 65,
        lineBreak: false,
      }
    );

  const barY = progressY + 28;
  const barHeight = 14;

  doc
    .roundedRect(
      margin,
      barY,
      contentWidth,
      barHeight,
      7
    )
    .fill(colors.border);

  if (progress > 0) {
    doc
      .roundedRect(
        margin,
        barY,
        Math.max(
          10,
          contentWidth * (progress / 100)
        ),
        barHeight,
        7
      )
      .fill(colors.green);
  }

  doc.y = barY + barHeight + 25;

  // -------------------------------------
  // 5. PENDING TASKS PER MEMBER
  // -------------------------------------

  // Keep heading, table header and first row together.

  const pendingMembers = single.pendingPerMember || [];
  const rowHeight = 30;

  ensureSpace(23 + 30 + rowHeight + 5);

  drawSectionTitle('Pending Tasks Per Member');

  drawTableHeader();

  if (pendingMembers.length === 0) {
    drawMemberRow(
      { name: 'No pending tasks', count: '—' },
      0
    );
  } else {
    pendingMembers.forEach((member, index) => {
      // Start a new page before a row would overlap the footer.
      if (doc.y + rowHeight > bottomLimit) {
        newReportPage();

        // Repeat the table header on the new page.
        drawTableHeader();
      }

      drawMemberRow(member, index);
    });
  }

  // -------------------------------------
  // 6. FOOTER
  // -------------------------------------

  const footerY = pageHeight - 35;

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(colors.muted)
    .text(
      `Generated on ${generatedDate}`,
      margin,
      footerY,
      {
        width: contentWidth,
        align: 'center',
        lineBreak: false,
      }
    );

    } else {

      // =====================================
      // ALL PROJECTS REPORT
      // Existing landscape table
      // =====================================

      doc
        .fontSize(16)
        .fillColor('#14532d')
        .text('Task Tracker - Project Health Report');

      doc
        .fontSize(9)
        .fillColor('#6b7280')
        .text(`Generated on ${new Date().toLocaleString()}`)
        .moveDown(1);

      const cols = [
        { label: 'S.No', x: 36, w: 38 },
        { label: 'Project Name', x: 74, w: 185 },
        { label: 'Tasks', x: 259, w: 50 },
        { label: 'Overdue', x: 309, w: 58 },
        { label: 'Members', x: 367, w: 58 },
        { label: 'Lead Name', x: 425, w: 120 },
        { label: 'Status', x: 545, w: 260 },
      ];

      let y = doc.y;

      doc.rect(36, y, 769, 22).fill('#14532d');

      doc.fontSize(9).fillColor('#ffffff');

      cols.forEach((c) =>
        doc.text(c.label, c.x + 4, y + 6, {
          width: c.w - 6,
        })
      );

      y += 22;

      rows.forEach((r, i) => {
        if (y > 530) {
          doc.addPage({
            size: 'A4',
            layout: 'landscape',
            margin: 36,
          });

          y = 36;
        }

        const st =
          HEALTH_STATUS[r.healthStatus] ||
          HEALTH_STATUS.ON_TRACK;

        doc
          .rect(36, y, 769, 28)
          .strokeColor('#d1d5db')
          .stroke();

        doc.fontSize(8).fillColor('#111827');

        const vals = [
          String(i + 1),
          `[${r.code}] ${r.name}`,
          String(r.taskCount),
          String(r.overdueCount),
          String(r.memberCount),
          r.leadName,
          st.label,
        ];

        cols.forEach((c, idx) =>
          doc.text(vals[idx], c.x + 4, y + 5, {
            width: c.w - 6,
          })
        );

        y += 28;
      });
    }

    doc.end();

  } catch (err) {
    console.error('Health report PDF error:', err);

    if (!res.headersSent) {
      res.status(500).json({ message: err.message });
    }
  }
});



router.get('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('lead', 'name email')
      .populate('members', 'name email')
      .populate('files.uploadedBy', 'name');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccess(project, req.user)) return res.status(403).json({ message: 'Access denied' });

    const activities = await ActivityLog.find({ project: project._id })
      .populate('actor', 'name')
      .sort({ createdAt: -1 })
      .limit(25);
    res.json({ project, activities });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { name, code, description, startDate, dueDate, status, lead, members } = req.body;
    if (!name || !code || !startDate || !dueDate || !lead) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const cleanMembers = [...new Set((members || []).filter((id) => id !== lead))];
    const project = await Project.create({
      name: name.trim(),
      code: code.toUpperCase().trim(),
      description: description?.trim() || '',
      startDate,
      dueDate,
      status: status || 'IN_PROGRESS',
      lead,
      members: cleanMembers,
    });

    await ActivityLog.create({
      project: project._id,
      actor: req.user._id,
      action: 'PROJECT_CREATED',
      details: `Created project ${project.code}`,
    });
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const isAdmin = req.user.role === 'ADMIN';
    const isLead = project.lead.toString() === req.user._id.toString();
    if (!isAdmin && !isLead) return res.status(403).json({ message: 'Only Admin or Lead can edit' });

    Object.assign(project, req.body);
    if (req.body.members) {
      project.members = [...new Set(req.body.members.filter((id) => id !== project.lead.toString()))];
    }
    await project.save();

    await ActivityLog.create({
      project: project._id,
      actor: req.user._id,
      action: 'PROJECT_UPDATED',
      details: 'Updated project details',
    });
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/files', protect, upload.single('file'), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project || !canAccess(project, req.user)) return res.status(403).json({ message: 'Access denied' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    project.files.push({
      fileName: req.file.originalname,
      filePath: `/uploads/${req.file.filename}`,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
    });
    await project.save();

    await ActivityLog.create({
      project: project._id,
      actor: req.user._id,
      action: 'FILE_UPLOADED',
      details: `Uploaded "${req.file.originalname}"`,
    });
    res.status(201).json(project.files);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/files/:fileId', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccess(project, req.user)) return res.status(403).json({ message: 'Access denied' });

    const fileDoc = project.files.id(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found' });

    const absPath = path.join(__dirname, '..', fileDoc.filePath);
    if (!fs.existsSync(absPath)) return res.status(404).json({ message: 'File missing on server' });

    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${fileDoc.fileName}"`
    );
    res.sendFile(absPath);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id/files/:fileId', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccess(project, req.user)) return res.status(403).json({ message: 'Access denied' });

    const fileDoc = project.files.id(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found' });

    const absPath = path.join(__dirname, '..', fileDoc.filePath);
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);

    fileDoc.deleteOne();
    await project.save();

    await ActivityLog.create({
      project: project._id,
      actor: req.user._id,
      action: 'FILE_DELETED',
      details: `Deleted attachment "${fileDoc.fileName}"`,
    });

    res.json({ message: 'Attachment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
