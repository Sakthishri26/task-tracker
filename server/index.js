require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const Project = require('./models/Project');
const User = require('./models/User');
const Task = require('./models/Task');

const app = express();
app.use(express.json());

const allowedOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/designations', require('./routes/designations.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/projects', require('./routes/project.routes'));
app.use('/api/tasks', require('./routes/task.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/activity', require('./routes/activity.routes'));
app.use('/api/roles', require('./routes/role.routes'));

const seedInitialAdmin = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) return;

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
    });
    console.log(`Seeded admin user: ${adminEmail}`);
  }
};

const migrateTaskStatuses = async () => {
  await Task.updateMany({ status: 'PENDING' }, { $set: { status: 'TODO' } });
  await Task.updateMany({ status: 'COMPLETED' }, { $set: { status: 'DONE' } });
};

const backfillIssueKeysAndTypes = async () => {
  await Task.updateMany(
    {
      $or: [
        { issueType: { $exists: false } },
        { issueType: null },
        { issueType: '' },
      ],
    },
    { $set: { issueType: 'TASK' } }
  );

  const projects = await Project.find({});
  for (const project of projects) {
    const existingTasks = await Task.find({ project: project._id }).sort({
      createdAt: 1,
    });
    let counter = project.taskCounter || 0;
    let changed = false;

    for (const t of existingTasks) {
      let taskChanged = false;

      if (!t.issueType) {
        t.issueType = 'TASK';
        taskChanged = true;
      }

      if (!t.taskKey) {
        counter += 1;
        t.taskKey = `${project.code}-${counter}`;
        taskChanged = true;
        changed = true;
      } else {
        const num = parseInt(t.taskKey.split('-').pop(), 10);
        if (!isNaN(num) && num > counter) {
          counter = num;
          changed = true;
        }
      }

      if (taskChanged) {
        await Task.updateOne(
          { _id: t._id },
          { $set: { taskKey: t.taskKey, issueType: t.issueType } }
        );
      }
    }

    if (changed || project.taskCounter !== counter) {
      await Project.updateOne(
        { _id: project._id },
        { $set: { taskCounter: counter } }
      );
    }
  }
  console.log('Backfilled issue keys and types for existing tasks');
};

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await migrateTaskStatuses();
    await backfillIssueKeysAndTypes();
    await seedInitialAdmin();
    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error(err));
