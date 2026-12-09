const express = require('express');
const Designation = require('../models/Designations');
const { protect, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();


router.get('/', protect, async (req, res) => {
  try {
    const filter = req.query.activeOnly === 'true' ? { isActive: true } : {};
    const designations = await Designation.find(filter).sort({ createdAt: -1 });
    res.json(designations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Designation name is required' });
    }
    const exists = await Designation.findOne({ name: name.trim() });
    if (exists) {
      return res.status(400).json({ message: 'Designation already exists' });
    }
    const designation = await Designation.create({
      name: name.trim(),
      description: description?.trim() || '',
    });
    res.status(201).json(designation);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { name, description, isActive } = req.body;
    const updated = await Designation.findByIdAndUpdate(
      req.params.id,
      {
        ...(name !== undefined && { name: name.trim() }),
        ...(description !== undefined && { description: description.trim() }),
        ...(isActive !== undefined && { isActive }),
      },
      { returnDocument: 'after' }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Designation not found' });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
