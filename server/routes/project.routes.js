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

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const canAccess = (proj, user) => {
  if (user.role === 'ADMIN') return true;
  const uid = user._id.toString();
  const leadId = proj.lead?._id ? proj.lead._id.toString() : proj.lead?.toString();
  return leadId === uid || (proj.members || []).some((m) => (m._id ? m._id.toString() : m.toString()) === uid);
};

router.get('/', protect, async (req, res) => {
  try {
        await Project.updateMany(
      { status: { $in: ['ACTIVE', 'PLANNING', 'ON_HOLD'] } },
      { $set: { status: 'IN_PROGRESS' } }
    );

    const query = req.user.role === 'ADMIN' ? {} : { $or: [{ lead: req.user._id }, { members: req.user._id }] };
    const projects = await Project.find(query).populate('lead', 'name email').populate('members', 'name email').sort({ createdAt: -1 }).lean();

    const enriched = await Promise.all(
      projects.map(async (proj) => {
        const totalTasks = await Task.countDocuments({ project: proj._id });
        const doneTasks = await Task.countDocuments({ project: proj._id, status: 'COMPLETED' });
        const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
        return { ...proj, totalTasks, doneTasks, progress };
      })
    );
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('lead', 'name email').populate('members', 'name email').populate('files.uploadedBy', 'name');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccess(project, req.user)) return res.status(403).json({ message: 'Access denied' });

    const activities = await ActivityLog.find({ project: project._id }).populate('actor', 'name').sort({ createdAt: -1 }).limit(25);
    res.json({ project, activities });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { name, code, description, startDate, dueDate, status, lead, members } = req.body;
    if (!name || !code || !startDate || !dueDate || !lead) return res.status(400).json({ message: 'Missing required fields' });

    const cleanMembers = [...new Set((members || []).filter((id) => id !== lead))];
    const project = await Project.create({
      name: name.trim(), code: code.toUpperCase().trim(), description: description?.trim() || '',
      startDate, dueDate, status: status || 'IN_PROGRESS', lead, members: cleanMembers,
    });

    await ActivityLog.create({ project: project._id, actor: req.user._id, action: 'PROJECT_CREATED', details: `Created project ${project.code}` });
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

    await ActivityLog.create({ project: project._id, actor: req.user._id, action: 'PROJECT_UPDATED', details: 'Updated project details' });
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

    project.files.push({ fileName: req.file.originalname, filePath: `/uploads/${req.file.filename}`, fileSize: req.file.size, uploadedBy: req.user._id });
    await project.save();

    await ActivityLog.create({ project: project._id, actor: req.user._id, action: 'FILE_UPLOADED', details: `Uploaded "${req.file.originalname}"` });
    res.status(201).json(project.files);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
