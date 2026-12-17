const express = require('express');
const ActivityLog = require('../models/ActivityLog');
const { protect, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();
const PAGE_SIZE = 10;

router.get('/', protect, requireAdmin, async (req, res) => {
  try {
    const requestedPage = req.query.page === undefined ? 1 : Number(req.query.page);
    if (!Number.isInteger(requestedPage) || requestedPage < 1) {
      return res.status(400).json({ message: 'Page must be a positive integer' });
    }

    const total = await ActivityLog.countDocuments();
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const page = Math.min(requestedPage, Math.max(totalPages, 1));
    const activities = await ActivityLog.find()
      .populate('actor', 'name')
      .populate('project', 'name code')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean();

    res.json({
      activities,
      total,
      page,
      pageSize: PAGE_SIZE,
      totalPages,
    });
  } catch (err) {
    console.error('ACTIVITY ERROR:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
