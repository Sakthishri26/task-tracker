const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

const isDoneStatus = (status) => status === 'DONE' || status === 'COMPLETED';
const isTodoStatus = (status) => status === 'TODO' || status === 'PENDING';
const isInProgressStatus = (status) =>
  status === 'IN_PROGRESS' || status === 'IN_REVIEW';

router.get('/', protect, async (req, res) => {
  try {
    const uid = req.user._id.toString();
    const isAdmin = req.user.role === 'ADMIN';

    const projectQuery = isAdmin
      ? {}
      : { $or: [{ lead: req.user._id }, { members: req.user._id }] };

    const projects = await Project.find(projectQuery)
      .populate('lead', 'name')
      .lean();

    const ledProjectIds = projects
      .filter((p) => (p.lead?._id || p.lead)?.toString() === uid)
      .map((p) => p._id);

    const isLead = !isAdmin && ledProjectIds.length > 0;
    const dashboardRole = isAdmin ? 'ADMIN' : isLead ? 'LEAD' : 'MEMBER';

    let taskQuery = {};
    if (isLead) {
      taskQuery = {
        $or: [{ project: { $in: ledProjectIds } }, { assignee: req.user._id }],
      };
    } else if (!isAdmin) {
      taskQuery = { assignee: req.user._id };
    }

    const tasks = await Task.find(taskQuery)
      .populate('project', 'name code')
      .populate('assignee', 'name email')
      .lean();

    const now = new Date();
    const overdueTasks = tasks.filter(
      (t) => !isDoneStatus(t.status) && t.dueDate && new Date(t.dueDate) < now
    );

    const projectProgress = await Promise.all(
      projects.map(async (proj) => {
        const pTasks = await Task.find({ project: proj._id }).lean();
        const total = pTasks.length;
        const completed = pTasks.filter((t) => isDoneStatus(t.status)).length;
        const inProgress = pTasks.filter((t) =>
          isInProgressStatus(t.status)
        ).length;
        const pending = pTasks.filter((t) => isTodoStatus(t.status)).length;
        return {
          _id: proj._id,
          name: proj.name,
          code: proj.code,
          total,
          completed,
          inProgress,
          pending,
          percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
        };
      })
    );

    const workloadMap = new Map();
    tasks.forEach((t) => {
      const assignees = Array.isArray(t.assignee)
        ? t.assignee
        : t.assignee
          ? [t.assignee]
          : [];

      assignees.forEach((user) => {
        if (!user?._id) return;
        const key = user._id.toString();
        if (!workloadMap.has(key)) {
          workloadMap.set(key, {
            userId: key,
            name: user.name,
            email: user.email,
            pending: 0,
            inProgress: 0,
            overdue: 0,
          });
        }
        const entry = workloadMap.get(key);
        if (!isDoneStatus(t.status)) {
          entry.pending += 1;
          if (isInProgressStatus(t.status)) entry.inProgress += 1;
          if (t.dueDate && new Date(t.dueDate) < now) entry.overdue += 1;
        }
      });
    });

    res.json({
      dashboardRole,
      summary: {
        totalProjects: projects.length,
        pendingTasks: tasks.filter((t) => !isDoneStatus(t.status)).length,
        overdueCount: overdueTasks.length,
        completedProjects: projects.filter((p) => p.status === 'COMPLETED').length,
        completedTasks: tasks.filter((t) => isDoneStatus(t.status)).length,
      },
      projectProgress,
      workload: Array.from(workloadMap.values()),
      overdueTasks,
    });
  } catch (err) {
    console.error('DASHBOARD ERROR:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
