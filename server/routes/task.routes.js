const XLSX = require('xlsx');
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Task = require('../models/Task');
const TaskComment = require('../models/TaskComment');
const Project = require('../models/Project');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { protect } = require('../middleware/auth.middleware');
const {
  sendTaskAssignedEmail,
  sendTaskUpdatedEmail,
} = require('../services/email.service');

const router = express.Router();

// Multer setup for Task Attachments (PDF & Images, max 5 MB)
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
const excelUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});


// 1. GET /api/tasks (Role-scoped list)
router.get('/', protect, async (req, res) => {
  try {
    const uid = req.user._id;
    const isAdmin = req.user.role === 'ADMIN';

    const ledProjects = await Project.find({ lead: uid }).select('_id');
    const ledProjectIds = ledProjects.map((p) => p._id.toString());

    let filter = {};

    if (req.query.projectId) {
      const pid = req.query.projectId.toString();
      if (isAdmin || ledProjectIds.includes(pid)) {
        filter.project = pid;
      } else {
        filter = { project: pid, assignee: uid };
      }
    } else if (!isAdmin) {
      if (ledProjectIds.length > 0) {
        filter = {
          $or: [{ project: { $in: ledProjectIds } }, { assignee: uid }],
        };
      } else {
        filter = { assignee: uid };
      }
    }

    const tasks = await Task.find(filter)
      .populate('project', 'name code lead')
      .populate('assignee', 'name email')
      .populate('parentTask', 'taskKey title issueType status')
      .populate('createdBy', 'name')
      .sort({ position: 1, createdAt: 1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 1. Export filtered tasks to Excel (.xlsx)
router.get('/export-excel', protect, async (req, res) => {
  try {
    const uid = req.user._id;
    const isAdmin = req.user.role === 'ADMIN';
    const ledProjects = await Project.find({ lead: uid }).select('_id');
    const ledIds = ledProjects.map((p) => p._id.toString());

    let filter = {};
    if (!isAdmin) {
      filter = ledIds.length > 0
        ? { $or: [{ project: { $in: ledIds } }, { assignee: uid }] }
        : { assignee: uid };
    }
    if (req.query.status && req.query.status !== 'ALL') {
      filter.status = req.query.status === 'PENDING'
        ? { $in: ['PENDING', 'TODO'] }
        : req.query.status === 'COMPLETED'
          ? { $in: ['COMPLETED', 'DONE'] }
          : req.query.status;
    }
    if (req.query.priority && req.query.priority !== 'ALL') filter.priority = req.query.priority;
    if (req.query.assignee && req.query.assignee !== 'ALL') filter.assignee = req.query.assignee;

        const tasks = await Task.find(filter)
      .populate('project', 'code name')
      .populate('assignee', 'name email')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const users = await User.find().select('name email').lean();
    const userById = new Map(users.map((u) => [u._id.toString(), u]));

    const resolveAssignees = (raw) => {
      const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
      return list
        .map((item) => {
          if (item && typeof item === 'object' && (item.name || item.email)) {
            return item;
          }
          const id = item?._id ? item._id.toString() : String(item);
          return userById.get(id);
        })
        .filter(Boolean);
    };

    const rows = tasks.map((t, i) => {
      const assignees = resolveAssignees(t.assignee);
      return {
        'S.No': i + 1,
        projectCode: t.project?.code || '',
        projectName: t.project?.name || '',
        title: t.title,
        description: t.description || '',
        assigneeName: assignees.map((u) => u.name).filter(Boolean).join(', '),
        assigneeEmail: assignees.map((u) => u.email).filter(Boolean).join(', '),
        assignerName: t.createdBy?.name || '',
        priority: t.priority,
        status: t.status,
        createDate: t.createdAt
          ? new Date(t.createdAt).toISOString().slice(0, 10)
          : '',
        dueDate: new Date(t.dueDate).toISOString().slice(0, 10),
      };
    });


    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Tasks');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="tasks-export.xlsx"');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. Download sample Excel template
router.get('/sample-template', protect, async (_req, res) => {
  try {
    const project = await Project.findOne()
      .populate('members', 'name email')
      .populate('lead', 'name email')
      .lean();

    const memberList = [
      ...(project?.members || []),
      ...(project?.lead ? [project.lead] : []),
    ];
    const firstMember = memberList[0] || {
      name: 'Priya Sharma',
      email: 'priya@tasktracker.com',
    };
    const code = project?.code || 'CPR-01';

    const sampleRows = [
      {
        projectCode: code,
        title: 'Design Login UI',
        description: 'Responsive form',
        assigneeName: firstMember.name,
        assigneeEmail: firstMember.email,
        assignerName: 'Admin',
        priority: 'HIGH',
        dueDate: '2026-12-25',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="task-import-template.xlsx"'
    );
    res.send(buf);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// 3. Import Excel via Multer & validate each row
router.post('/import-excel', protect, excelUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No Excel file uploaded' });

    const wb = XLSX.readFile(req.file.path);
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false });
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    if (!rows.length) return res.status(400).json({ message: 'Excel sheet is empty' });

    const isAdmin = req.user.role === 'ADMIN';
    const projects = await Project.find(isAdmin ? {} : { lead: req.user._id }).lean();
    const projectMap = new Map(projects.map((p) => [p.code.toUpperCase(), p]));

    const users = await User.find({ isActive: true }).lean();
    const userMap = new Map(users.map((u) => [u.email.toLowerCase(), u]));

    const existing = await Task.find({ project: { $in: projects.map((p) => p._id) } }).lean();
    const existingKeys = new Set(existing.map((t) => `${t.project}::${t.title.trim().toLowerCase()}`));
    
    const updatedProj = await Project.findByIdAndUpdate(
     project._id,
     { $inc: { taskCounter: 1 } },
     { new: true }
    );
    const taskKey = `${updatedProj.code}-${updatedProj.taskCounter}`;

    const validTasks = [];
    const failedRows = [];
    const seenKeys = new Set();

    rows.forEach((raw, idx) => {
      const rowNum = idx + 2;
      const reasons = [];
      const projectCode = String(raw.projectCode || '').trim().toUpperCase();
      const title = String(raw.title || '').trim();
      const description = String(raw.description || '').trim();
      const assigneeEmail = String(raw.assigneeEmail || '').trim().toLowerCase();
      const priority = String(raw.priority || 'MEDIUM').trim().toUpperCase();
      const dueDateStr = String(raw.dueDate || '').trim();
      const createDateStr = String(raw.createDate || '').trim();

      if (!title) reasons.push('Missing title');

      const project = projectMap.get(projectCode);
      if (!project) reasons.push(`Unknown project "${projectCode}"`);

      const assignee = userMap.get(assigneeEmail);
      if (!assignee) {
        reasons.push(`Unknown user "${assigneeEmail || 'empty'}"`);
      } else if (project) {
        const teamIds = [project.lead.toString(), ...(project.members || []).map((m) => m.toString())];
        if (!teamIds.includes(assignee._id.toString())) {
          reasons.push(`User "${assigneeEmail}" is not in ${projectCode}`);
        }
      }

      const parsedDate = new Date(dueDateStr);
      if (!dueDateStr || Number.isNaN(parsedDate.getTime())) {
        reasons.push(`Wrong date "${dueDateStr}" (use YYYY-MM-DD)`);
      }
      const parsedCreateDate = createDateStr ? new Date(createDateStr) : null;
      if (createDateStr && Number.isNaN(parsedCreateDate.getTime())) {
        reasons.push(`Wrong create date "${createDateStr}" (use YYYY-MM-DD)`);
      }

      if (project && title) {
        const key = `${project._id}::${title.toLowerCase()}`;
        if (existingKeys.has(key) || seenKeys.has(key)) {
          reasons.push(`Duplicate task "${title}"`);
        } else {
          seenKeys.add(key);
        }
      }

      if (reasons.length > 0) {
        failedRows.push({ row: rowNum, title: title || '(Empty)', reasons });
      } else {
        validTasks.push({
          title,
          description,
          project: project._id,
          assignee: assignee._id,
          createdBy: req.user._id,
          priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority) ? priority : 'MEDIUM',
          status: 'PENDING',
          taskKey,
          issueType: 'TASK',
          dueDate: parsedDate,
          ...(parsedCreateDate ? { createdAt: parsedCreateDate } : {}),
        });
      }
    });

    if (validTasks.length > 0) await Task.insertMany(validTasks);
    res.json({ importedCount: validTasks.length, failedCount: failedRows.length, failedRows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// 2. GET /api/tasks/:id (Includes project.files & task.files)
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
     .populate({
        path: 'project',
        select: 'name code lead members files',
        populate: [
          { path: 'lead', select: 'name email isActive' },
          { path: 'members', select: 'name email isActive' },
        ],
      })
       .populate('project', 'name code lead members')
      .populate('assignee', 'name email')
      .populate('parentTask', 'taskKey title issueType status');


    if (!task) return res.status(404).json({ message: 'Task not found' });

    const comments = await TaskComment.find({ task: task._id })
      .populate('user', 'name email')
      .sort({ createdAt: 1 });

    const history = await ActivityLog.find({ task: task._id })
      .populate('actor', 'name')
      .sort({ createdAt: -1 });
    const subtasks = await Task.find({ parentTask: req.params.id })
      .select('taskKey title issueType status priority assignee dueDate')
      .populate('assignee', 'name email')
      .sort({ createdAt: 1 });


    res.json({ task, comments, history, subtasks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 3. POST /api/tasks (Create Task - Admin or Project Lead only)
router.post('/', protect, async (req, res) => {
  try {
    const {
      title,
      description,
      projectId,
      project: projectField,
      assigneeId,
      assigneeIds,
      assignee,
      assignees,
      priority,
      dueDate,
    } = req.body;

    const targetProjectId = projectId || projectField;
    const rawAssignees = assigneeIds || assignees || assigneeId || assignee;
    const assigneeList = (Array.isArray(rawAssignees) ? rawAssignees : [rawAssignees])
      .map((item) => (typeof item === 'object' && item !== null ? item._id || item.id : item))
      .filter(Boolean);

    if (!title?.trim() || !targetProjectId || assigneeList.length === 0 || !dueDate) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const project = await Project.findById(targetProjectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const isAdmin = req.user.role === 'ADMIN';
    const isLead = project.lead.toString() === req.user._id.toString();
    if (!isAdmin && !isLead) {
      return res.status(403).json({ message: 'Only Admin or Lead can create tasks' });
    }

    const lastTodo = await Task.findOne({ status: 'TODO' })
      .sort({ position: -1 })
      .select('position')
      .lean();
    let nextPosition = (lastTodo?.position ?? -1) + 1;

    const updatedProject = await Project.findByIdAndUpdate(
      project._id,
      { $inc: { taskCounter: 1 } },
      { new: true }
    );
    const taskKey = `${updatedProject.code}-${updatedProject.taskCounter}`;
    const issueType = ['EPIC', 'STORY', 'TASK', 'BUG', 'SUBTASK'].includes(req.body.issueType)
      ? req.body.issueType
      : 'TASK';

    const createdTasks = [];
    for (const memberId of [...new Set(assigneeList.map(String))]) {
      const task = await Task.create({
        title: title.trim(),
        description: description?.trim() || '',
        project: project._id,
        assignee: memberId,
        createdBy: req.user._id,
        priority: priority || 'MEDIUM',
        dueDate,
        status: 'TODO',
        position: nextPosition++,
        taskKey,
        issueType,
        parentTask:
          issueType === 'SUBTASK' && req.body.parentTaskId
            ? req.body.parentTaskId
            : null,
      });

      await ActivityLog.create({
        project: project._id,
        task: task._id,
        actor: req.user._id,
        action: 'TASK_CREATED',
        details: `Created task "${task.title}"`,
      });

      const user = await User.findById(memberId);
      if (user) {
        sendTaskAssignedEmail(user.email, user.name, task).catch(() => {});
      }

      createdTasks.push(task);
    }

    res.status(201).json(createdTasks.length === 1 ? createdTasks[0] : createdTasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// Update task details (Admin or owning Project Lead only)
router.patch('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('project', 'lead members');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const userId = req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';
    const isLead =
      req.user.role === 'LEAD' ||
      task.project?.lead?.toString() === userId;

    const assignees = Array.isArray(task.assignee)
      ? task.assignee.map((a) => a.toString())
      : task.assignee
        ? [task.assignee.toString()]
        : [];
    const isOwnTask = assignees.includes(userId);

    if (!isAdmin && !isLead && !isOwnTask) {
      return res
        .status(403)
        .json({ message: 'Members can only move their own assigned tasks' });
    }

    const validStatuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
    if (req.body.status !== undefined) {
      if (!validStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: 'Invalid status value' });
      }

      if (task.status !== req.body.status) {
        const lastInTarget = await Task.findOne({
          status: req.body.status,
          _id: { $ne: task._id },
        })
          .sort({ position: -1 })
          .select('position')
          .lean();

        task.status = req.body.status;
        task.position = (lastInTarget?.position ?? -1) + 1;
      } else if (
        Number.isInteger(req.body.position) &&
        req.body.position >= 0
      ) {
        const columnTasks = await Task.find({ status: task.status })
          .sort({ position: 1, createdAt: 1 })
          .select('_id')
          .lean();
        const currentIndex = columnTasks.findIndex(
          (item) => item._id.toString() === task._id.toString()
        );

        if (currentIndex !== -1) {
          const [movingTask] = columnTasks.splice(currentIndex, 1);
          const targetIndex = Math.min(req.body.position, columnTasks.length);
          columnTasks.splice(targetIndex, 0, movingTask);
          task.position = targetIndex;

          await Task.bulkWrite(
            columnTasks.map((item, position) => ({
              updateOne: {
                filter: { _id: item._id },
                update: { $set: { position } },
              },
            }))
          );
        }
      }
    }

    if (isAdmin || isLead) {
      if (req.body.title !== undefined) task.title = req.body.title;
      if (req.body.description !== undefined) task.description = req.body.description;
      if (req.body.priority !== undefined) task.priority = req.body.priority;
      if (
        req.body.issueType &&
        ['EPIC', 'STORY', 'TASK', 'BUG', 'SUBTASK'].includes(req.body.issueType)
      ) {
        task.issueType = req.body.issueType;
      }
      if (task.issueType !== 'SUBTASK') {
        task.parentTask = null;
      } else if (req.body.parentTaskId !== undefined) {
        if (req.body.parentTaskId === req.params.id) {
          return res
            .status(400)
            .json({ message: 'A task cannot be its own parent' });
        }
        task.parentTask = req.body.parentTaskId || null;
      }
      if (req.body.dueDate !== undefined) task.dueDate = req.body.dueDate;
      if (req.body.projectId !== undefined) task.project = req.body.projectId;
      if (req.body.assigneeIds !== undefined) task.assignee = req.body.assigneeIds;
    }

    await task.save();
    const updated = await Task.findById(task._id)
      .populate('project', 'name code lead')
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .populate('parentTask', 'taskKey title issueType status');

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});





// 4. PATCH /api/tasks/:id/status (Status workflow)
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id).populate('project');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const uid = req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';
    const isLead = task.project.lead.toString() === uid;
    const assigneeIds = Array.isArray(task.assignee) ? task.assignee : [task.assignee];
    const isAssignee = assigneeIds.some((assignee) => assignee.toString() === uid);

    if (!isAdmin && !isLead && !isAssignee) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if ((status === 'COMPLETED' || status === 'DONE') && !isAdmin && !isLead) {
      return res.status(403).json({
        message: 'Only the Project Lead or Admin can mark a task Completed',
      });
    }

    const oldStatus = task.status;
    task.status = status;
    await task.save();

    await ActivityLog.create({
      project: task.project._id,
      task: task._id,
      actor: req.user._id,
      action: 'STATUS_CHANGED',
      details: `Moved "${task.title}" from ${oldStatus} to ${status}`,
    });

    const assignees = await User.find({ _id: { $in: assigneeIds } });
    assignees.forEach((assignee) => {
      if (assignee._id.toString() !== uid) {
        sendTaskUpdatedEmail(assignee.email, assignee.name, task).catch(() => {});
      }
    });

    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 5. POST /api/tasks/:id/comments (Add comment)
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const commentText = req.body.message?.trim();
    if (!commentText) {
      return res.status(400).json({ message: 'Comment cannot be empty' });
    }
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const comment = await TaskComment.create({
      task: task._id,
      user: req.user._id,
      message: commentText,
    });

    // Notify any @mentioned project members by email
    const taskWithMembers = await Task.findById(req.params.id).populate({
      path: 'project',
      select: 'name code lead members',
      populate: [
        { path: 'lead', select: 'name email' },
        { path: 'members', select: 'name email' },
      ],
    });

    if (taskWithMembers?.project) {
      const candidateUsers = [
        taskWithMembers.project.lead,
        ...(taskWithMembers.project.members || []),
      ].filter(Boolean);

      const mentionedUsers = candidateUsers.filter(
        (u) =>
          u._id.toString() !== req.user._id.toString() &&
          commentText.toLowerCase().includes(`@${u.name.toLowerCase()}`)
      );

      for (const mentioned of mentionedUsers) {
        try {
          await sendMentionEmail?.(mentioned, req.user, taskWithMembers, commentText);
        } catch (e) {
          console.error('Mention email failed:', e.message);
        }
      }
    }

    await ActivityLog.create({
      project: task.project,
      task: task._id,
      actor: req.user._id,
      action: 'COMMENT_ADDED',
      details: `Commented on "${task.title}"`,
    });

    const populated = await TaskComment.findById(comment._id).populate('user', 'name email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// PATCH /api/tasks/:id/comments/:commentId (Edit own comment only)
router.patch('/:id/comments/:commentId', protect, async (req, res) => {
  try {
    const comment = await TaskComment.findOne({
      _id: req.params.commentId,
      task: req.params.id,
    });
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'You can only edit your own comments' });
    }

    const message = (req.body.message || '').trim();
    if (!message) {
      return res.status(400).json({ message: 'Comment message is required' });
    }

    comment.message = message;
    comment.isEdited = true;
    await comment.save();

    const populated = await TaskComment.findById(comment._id).populate(
      'user',
      'name email'
    );
    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id/comments/:commentId (Delete own comment only)
router.delete('/:id/comments/:commentId', protect, async (req, res) => {
  try {
    const comment = await TaskComment.findOne({
      _id: req.params.commentId,
      task: req.params.id,
    });
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'You can only delete your own comments' });
    }

    await comment.deleteOne();
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// 6. POST /api/tasks/:id/files (Upload PDF/image <= 5 MB)
router.post('/:id/files', protect, upload.single('file'), async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('project');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    task.files.push({
      fileName: req.file.originalname,
      filePath: `/uploads/${req.file.filename}`,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
    });
    await task.save();

    await ActivityLog.create({
      project: task.project._id,
      task: task._id,
      actor: req.user._id,
      action: 'TASK_FILE_UPLOADED',
      details: `Attached "${req.file.originalname}" to "${task.title}"`,
    });

    res.status(201).json(task.files);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 7. GET /api/tasks/:id/files/:fileId (Protected Preview / Download)
router.get('/:id/files/:fileId', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('project');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const uid = req.user._id.toString();
    const isAllowed =
      req.user.role === 'ADMIN' ||
      task.project.lead.toString() === uid ||
      (task.project.members || []).some((m) => m.toString() === uid);

    if (!isAllowed) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const fileDoc = task.files.id(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found' });

    const absPath = path.join(__dirname, '..', fileDoc.filePath);
    if (!fs.existsSync(absPath)) {
      return res.status(404).json({ message: 'File missing on server' });
    }

    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${fileDoc.fileName}"`
    );
    res.sendFile(absPath);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 8. DELETE /api/tasks/:id/files/:fileId (Delete single attachment)
router.delete('/:id/files/:fileId', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const fileDoc = task.files.id(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found' });

    const absPath = path.join(__dirname, '..', fileDoc.filePath);
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);

    fileDoc.deleteOne();
    await task.save();
    res.json({ message: 'Attachment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 9. DELETE /api/tasks/:id (Delete task + remove all its files from disk)
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate('project');
if (!task) return res.status(404).json({ message: 'Task not found' });
const isAdmin = req.user.role === 'ADMIN';
const isLead = task.project.lead.toString() === req.user._id.toString();
if (!isAdmin && !isLead) {
return res.status(403).json({ message: 'Only Admin or Lead can delete tasks' });
}
for (const f of task.files || []) {
const absPath = path.join(__dirname, '..', f.filePath);
if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
}
await task.deleteOne();
res.json({ message: 'Task and its files deleted' });
} catch (err) {
res.status(500).json({ message: err.message });
}
});

// 10. PATCH /api/tasks/:id/reassign (Reassign task to another member)
router.patch('/:id/reassign', protect, async (req, res) => {
  try {
    const { assigneeId, dueDate } = req.body;
    if (!assigneeId) {
      return res.status(400).json({ message: 'New assignee is required' });
    }
    if (!dueDate) {
      return res.status(400).json({ message: 'Due date is required' });
    }

    const parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({ message: 'Valid due date is required' });
    }

    const task = await Task.findById(req.params.id).populate('project');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const isAdmin = req.user.role === 'ADMIN';
    const isLead = task.project.lead.toString() === req.user._id.toString();
    if (!isAdmin && !isLead) {
      return res.status(403).json({ message: 'Only Admin or Project Lead can reassign tasks' });
    }

    const newAssignee = await User.findById(assigneeId);
    if (!newAssignee) return res.status(404).json({ message: 'Selected user not found' });

    task.assignee = assigneeId;
    task.dueDate = parsedDueDate;
    await task.save();

    await ActivityLog.create({
      project: task.project._id,
      task: task._id,
      actor: req.user._id,
      action: 'TASK_REASSIGNED',
      details: `Reassigned "${task.title}" to ${newAssignee.name}`,
    });

    sendTaskAssignedEmail(newAssignee.email, newAssignee.name, task).catch(() => {});
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


module.exports = router;