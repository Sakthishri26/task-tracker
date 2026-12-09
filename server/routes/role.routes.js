const express = require('express');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const { protect, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

const DEFAULT_PERMISSIONS = [
  'DASHBOARD_VIEW_ALL',
  'USER_MANAGE',
  'DESIGNATION_MANAGE',
  'ROLE_MANAGE',
  'PROJECT_CREATE',
  'PROJECT_EDIT',
  'PROJECT_VIEW_ALL',
  'TASK_CREATE',
  'TASK_APPROVE_DONE',
  'TASK_UPDATE_STATUS',
  'COMMENT_ADD',
];

const DEFAULT_ROLES = [
  { name: 'ADMIN', permissions: DEFAULT_PERMISSIONS, isSystem: true },
  {
    name: 'MEMBER',
    permissions: ['TASK_UPDATE_STATUS', 'COMMENT_ADD'],
    isSystem: true,
  },
];

const ensureSeeded = async () => {
  await Role.deleteOne({ name: 'LEAD' });
  if ((await Permission.countDocuments()) === 0) {
    await Permission.insertMany(DEFAULT_PERMISSIONS.map((key) => ({ key })));
  }
  if ((await Role.countDocuments()) === 0) {
    await Role.insertMany(DEFAULT_ROLES);
  }
};

router.get('/', protect, async (_req, res) => {
  try {
    await ensureSeeded();
    const perms = await Permission.find().sort({ _id: 1 });
    const roles = await Role.find().sort({ createdAt: 1 });
    res.json({ allPermissions: perms, roles });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body.name || '').toUpperCase().trim();
    if (!name) return res.status(400).json({ message: 'Role name is required' });
    if (await Role.findOne({ name })) return res.status(400).json({ message: 'Role already exists' });
    res.status(201).json(await Role.create({ name, permissions: [] }));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: 'Role not found' });
    if (role.isSystem) return res.status(400).json({ message: 'Cannot rename system roles' });

    const name = String(req.body.name || '').toUpperCase().trim();
    if (!name) return res.status(400).json({ message: 'Role name is required' });
    role.name = name;
    await role.save();
    res.json(role);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.delete('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: 'Role not found' });
    if (role.isSystem) return res.status(400).json({ message: 'Cannot delete system roles' });

    await role.deleteOne();
    res.json({ message: 'Role deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/permissions', protect, requireAdmin, async (req, res) => {
  try {
    const key = String(req.body.key || '').toUpperCase().trim().replace(/\s+/g, '_');
    if (!key) return res.status(400).json({ message: 'Permission key is required' });
    if (await Permission.findOne({ key })) return res.status(400).json({ message: 'Permission already exists' });
    const perm = await Permission.create({ key });
    await Role.updateOne({ name: 'ADMIN' }, { $addToSet: { permissions: key } });
    res.status(201).json(perm);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch('/permissions/:id', protect, requireAdmin, async (req, res) => {
  try {
    const perm = await Permission.findById(req.params.id);
    if (!perm) return res.status(404).json({ message: 'Permission not found' });
    if (perm.key === 'ROLE_MANAGE') return res.status(400).json({ message: 'Cannot rename ROLE_MANAGE' });

    const newKey = String(req.body.key || '').toUpperCase().trim().replace(/\s+/g, '_');
    if (!newKey) return res.status(400).json({ message: 'Permission key is required' });

    const oldKey = perm.key;
    perm.key = newKey;
    await perm.save();

   
    await Role.updateMany({ permissions: oldKey }, { $set: { 'permissions.$': newKey } });
    res.json(perm);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.delete('/permissions/:id', protect, requireAdmin, async (req, res) => {
  try {
    const perm = await Permission.findById(req.params.id);
    if (!perm) return res.status(404).json({ message: 'Permission not found' });
    if (perm.key === 'ROLE_MANAGE') return res.status(400).json({ message: 'Cannot delete ROLE_MANAGE' });

    const oldKey = perm.key;
    await perm.deleteOne();
    await Role.updateMany({}, { $pull: { permissions: oldKey } });
    res.json({ message: 'Permission deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch('/:id/toggle', protect, requireAdmin, async (req, res) => {
  try {
    const { permission } = req.body;
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).json({ message: 'Role not found' });
    if (role.name === 'ADMIN' && permission === 'ROLE_MANAGE') {
      return res.status(400).json({ message: 'Cannot remove ROLE_MANAGE from ADMIN' });
    }
    const hasPerm = role.permissions.includes(permission);
    role.permissions = hasPerm
      ? role.permissions.filter((p) => p !== permission)
      : [...role.permissions, permission];
    await role.save();
    res.json(role);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
