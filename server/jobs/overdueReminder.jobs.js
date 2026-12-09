const cron = require('node-cron');
const Task = require('../models/Task');
const { sendOverdueReminderEmail } = require('../services/email.service');

const startOverdueReminderJob = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('[CRON] Checking for overdue tasks...');
    try {
      const now = new Date();
      const overdueTasks = await Task.find({
        dueDate: { $lt: now },
        status: { $ne: 'COMPLETED' },
      }).populate('assignee', 'name email isActive');

      if (!overdueTasks.length) return;

      const tasksByUser = {};
      for (const task of overdueTasks) {
        const assignees = Array.isArray(task.assignee)
          ? task.assignee
          : task.assignee
            ? [task.assignee]
            : [];
        for (const user of assignees) {
          if (!user || !user.email || user.isActive === false) continue;
          if (!tasksByUser[user._id]) {
            tasksByUser[user._id] = { user, tasks: [] };
          }
          tasksByUser[user._id].tasks.push(task);
        }
      }

      for (const entry of Object.values(tasksByUser)) {
        await sendOverdueReminderEmail(
          entry.user.email,
          entry.user.name,
          entry.tasks
        );
        console.log(`[CRON] Sent overdue reminder to ${entry.user.email}`);
      }
    } catch (err) {
      console.error('[CRON] Overdue reminder failed:', err.message);
    }
  });
};

module.exports = { startOverdueReminderJob };
