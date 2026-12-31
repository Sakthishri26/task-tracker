const nodemailer = require('nodemailer');
const sendEmail = require('../utils/sendEmail');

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
    subject: `${keyLabel}Welcome to Shadon – Your Account Details`,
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
  const keyLabel = task.taskKey ? `[${task.taskKey}] ` : '';
  await transporter.sendMail({
    from: '"Shadon Admin" <noreply@shadon.local>',
    to: email,
    subject: `${keyLabel}New Task Assigned: ${task.title}`,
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
  const keyLabel = task.taskKey ? `[${task.taskKey}] ` : '';
  await transporter.sendMail({
    from: '"Shadon Admin" <noreply@shadon.local>',
    to: email,
    subject: `${keyLabel}Task Updated: ${task.title}`,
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

// 4. Forgot Password Email
const sendForgotPasswordEmail = async (email, name, resetToken) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: email,
    subject: 'Password Reset Request',
    html: `
      <h3>Hi ${name},</h3>
      <p>We received a request to reset your password. Click the link below or use the reset token:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p><strong>Reset Token:</strong> <code>${resetToken}</code></p>
      <p>This token expires in 1 hour.</p>
    `,
  });
};

const sendMentionEmail = async (toUser, actor, task, commentText) => {
  if (!toUser?.email) return;

  const keyPrefix = task?.taskKey ? `[${task.taskKey}] ` : '';

  await transporter.sendMail({
    from: process.env.MAIL_FROM || '"Task Tracker" <noreply@tasktracker.com>',
    to: toUser.email,
    subject: `${keyPrefix}${actor.name} mentioned you on ${task.title}`,
    html: `
      <p>Hi ${toUser.name},</p>
      <p><strong>${actor.name}</strong> mentioned you in a comment on <strong>${keyPrefix}${task.title}</strong>:</p>
      <blockquote style="border-left: 3px solid #1868DB; padding-left: 10px; color: #44546F;">
        ${commentText}
      </blockquote>
    `,
  });
};

module.exports = {
  sendWelcomeEmail,
  sendTaskAssignedEmail,
  sendTaskUpdatedEmail,
  sendMentionEmail,
  sendForgotPasswordEmail,
};
