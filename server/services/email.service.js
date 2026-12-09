const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAILTRAP_HOST,
  port: Number(process.env.MAILTRAP_PORT) || 2525,
  auth: {
    user: process.env.MAILTRAP_USER,
    pass: process.env.MAILTRAP_PASS,
  },
});

// 1. Welcome Email (Already working)
const sendWelcomeEmail = async (email, name, plainPassword) => {
  await transporter.sendMail({
    from: '"Shadon Admin" <noreply@shadon.local>',
    to: email,
    subject: 'Welcome to Shadon – Your Account Details',
    html: `
      <h2>Welcome, ${name}!</h2>
      <p>An admin has created an account for you. Here are your login credentials:</p>
      <ul>
        <li><strong>Email:</strong> ${email}</li>
        <li><strong>Temporary Password:</strong> ${plainPassword}</li>
      </ul>
      <p>Log in here: <a href="${process.env.CLIENT_URL}">${process.env.CLIENT_URL}</a></p>
    `,
  });
};

// 2. New Task Assigned Email
const sendTaskAssignedEmail = async (email, name, task) => {
  await transporter.sendMail({
    from: '"Shadon Admin" <noreply@shadon.local>',
    to: email,
    subject: `New Task Assigned: ${task.title}`,
    html: `
      <h3>Hi ${name},</h3>
      <p>You have been assigned a new abc task:</p>
      <ul>
        <li><strong>Title:</strong> ${task.title}</li>
        <li><strong>Priority:</strong> ${task.priority || 'MEDIUM'}</li>
        <li><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</li>
      </ul>
      <p>View it in your dashboard: <a href="${process.env.CLIENT_URL}">${process.env.CLIENT_URL}</a></p>
    `,
  });
};

// 3. Task Updated Email
const sendTaskUpdatedEmail = async (email, name, task) => {
  await transporter.sendMail({
    from: '"Shadon Admin" <noreply@shadon.local>',
    to: email,
    subject: `Task Updated: ${task.title}`,
    html: `
      <h3>Hi ${name},</h3>
      <p>A task assigned to you has been updated:</p>
      <ul>
        <li><strong>Title:</strong> ${task.title}</li>
        <li><strong>Status:</strong> ${task.status}</li>
        <li><strong>Priority:</strong> ${task.priority}</li>
        <li><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</li>
      </ul>
      <p>Check your dashboard for details: <a href="${process.env.CLIENT_URL}">${process.env.CLIENT_URL}</a></p>
    `,
  });
};

module.exports = {
  sendWelcomeEmail,
  sendTaskAssignedEmail,
  sendTaskUpdatedEmail,
};
