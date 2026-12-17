require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Task = require('./models/Task');


const app = express();
app.use(express.json());

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ],
    credentials: true,
  })
);


app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/designations', require('./routes/designations.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/projects', require('./routes/project.routes'));
app.use('/api/tasks', require('./routes/task.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/activity', require('./routes/activity.routes'));
app.use('/api/roles', require('./routes/role.routes'));

const seedInitialAdmin = async () => {
  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  await User.findOneAndUpdate(
    { email: 'admin@tasktracker.com' },
    {
      name: 'System Admin',
      email: 'admin@tasktracker.com',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
    },
    { upsert: true, new: true }
  );
  console.log('Admin ready -> admin@tasktracker.com / Admin@123');
};

const migrateTaskStatuses = async () => {
  const statusMappings = [
    ['TODO', 'PENDING'],
    ['IN_REVIEW', 'IN_PROGRESS'],
    ['DONE', 'COMPLETED'],
  ];

  for (const [oldStatus, newStatus] of statusMappings) {
    await Task.updateMany({ status: oldStatus }, { $set: { status: newStatus } });
  }
};

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await migrateTaskStatuses();
    await seedInitialAdmin();
    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on http://localhost:${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error(err));
