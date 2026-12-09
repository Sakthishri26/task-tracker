const sendEmail = require('../utils/sendEmail');
const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, requireAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { isActive: true };
    const users = await User.find(filter)
      .select('-password')
      .populate('designation', 'name isActive')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role, designation } = req.body;
    const cleanEmail = String(email || '').toLowerCase().trim();

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password: hashedPassword,
      role: role || 'MEMBER',
      designation: designation || null,
      isActive: true,
    });

    // Rule: Don't email the person who did the action + catch errors safely
    if (user._id.toString() !== req.user._id.toString()) {
      try {
        await sendEmail({
          to: user.email,
          subject: 'Welcome to Task Tracker – Your Account Details',
          html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Task Tracker</title>
</head>

<body style="
  margin: 0;
  padding: 0;
  background-color: #f4f6fa;
  font-family: Arial, Helvetica, sans-serif;
  color: #333333;
">

  <table width="100%" cellpadding="0" cellspacing="0"
    style="background-color: #f4f6fa; padding: 40px 15px;">

    <tr>
      <td align="center">

        <!-- Main Container -->
        <table width="600" cellpadding="0" cellspacing="0"
          style="
            max-width: 600px;
            width: 100%;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
          ">

          <!-- Header -->
          <tr>
            <td style="
              background-color: #263c75;
              padding: 30px 35px;
              text-align: center;
            ">
              <h1 style="
                margin: 0;
                color: #ffffff;
                font-size: 25px;
                font-weight: 700;
                letter-spacing: 1px;
              ">
                TASK TRACKER
              </h1>

              <p style="
                margin: 8px 0 0;
                color: #dbe5ff;
                font-size: 13px;
              ">
                Stay organized. Stay productive.
              </p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 35px;">

              <h2 style="
                margin: 0 0 15px;
                color: #263c75;
                font-size: 23px;
              ">
                Welcome, ${user.name}!
              </h2>

              <p style="
                font-size: 15px;
                line-height: 1.7;
                color: #555555;
                margin: 0 0 25px;
              ">
                We're excited to have you on board!
                An administrator has created a Task Tracker
                account for you. Below are your login credentials.
              </p>

              <!-- Account Details Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="
                  background-color: #f8f9fc;
                  border: 1px solid #e5e9f2;
                  border-radius: 8px;
                ">

                <tr>
                  <td style="padding: 22px;">

                    <p style="
                      margin: 0 0 18px;
                      color: #8992a5;
                      font-size: 12px;
                      text-transform: uppercase;
                      letter-spacing: 1px;
                    ">
                      YOUR ACCOUNT DETAILS
                    </p>

                    <!-- Email -->
                    <p style="
                      margin: 0 0 8px;
                      color: #666666;
                      font-size: 13px;
                    ">
                      <strong>Email Address</strong>
                    </p>

                    <p style="
                      margin: 0 0 20px;
                      color: #263c75;
                      font-size: 15px;
                      font-weight: bold;
                      word-break: break-word;
                    ">
                      ${user.email}
                    </p>

                    <!-- Password -->
                    <p style="
                      margin: 0 0 8px;
                      color: #666666;
                      font-size: 13px;
                    ">
                      <strong>Temporary Password</strong>
                    </p>

                    <div style="
                      background-color: #ffffff;
                      border: 1px dashed #aab8d8;
                      border-radius: 6px;
                      padding: 14px;
                      color: #263c75;
                      font-size: 16px;
                      font-weight: bold;
                      letter-spacing: 1px;
                      word-break: break-word;
                    ">
                      ${password}
                    </div>

                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="
                  margin-top: 20px;
                  background-color: #fff8e8;
                  border-left: 4px solid #e5a52b;
                ">
                <tr>
                  <td style="
                    padding: 14px 16px;
                    color: #85651e;
                    font-size: 13px;
                    line-height: 1.6;
                  ">
                    <strong>Security Reminder:</strong>
                    Please change your temporary password
                    after logging in to keep your account secure.
                    Do not share your credentials with anyone.
                  </td>
                </tr>
              </table>

              <!-- Login Message -->
              <p style="
                margin: 28px 0 20px;
                color: #555555;
                font-size: 14px;
                line-height: 1.6;
                text-align: center;
              ">
                You're all set! Click below to access
                your Task Tracker account.
              </p>

              <!-- Login Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${process.env.CLIENT_URL}"
                      style="
                        display: inline-block;
                        background-color: #263c75;
                        color: #ffffff;
                        text-decoration: none;
                        padding: 14px 35px;
                        border-radius: 6px;
                        font-size: 14px;
                        font-weight: bold;
                      ">
                      Login to Your Account
                    </a>
                  </td>
                </tr>
              </table>

              <p style="
                margin: 28px 0 0;
                color: #777777;
                font-size: 13px;
                line-height: 1.6;
              ">
                We wish you a productive and successful journey
                with Task Tracker!
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="
              background-color: #f0f2f7;
              padding: 25px 30px;
              text-align: center;
              border-top: 1px solid #e5e9f2;
            ">

              <p style="
                margin: 0 0 8px;
                color: #263c75;
                font-size: 14px;
                font-weight: bold;
              ">
                Task Tracker
              </p>

              <p style="
                margin: 0 0 10px;
                color: #888888;
                font-size: 12px;
                line-height: 1.6;
              ">
                This is an automated notification.
                Please do not reply to this email.
              </p>

              <p style="
                margin: 0;
                color: #a0a6b2;
                font-size: 11px;
              ">
                &copy; ${new Date().getFullYear()} Task Tracker.
                All rights reserved.
              </p>

            </td>
          </tr>

        </table>
        <!-- End Main Container -->

      </td>
    </tr>
  </table>

</body>
</html>
          `,
        });
      } catch (emailErr) {
        console.error('Welcome email failed:', emailErr.message);
      }
    }

    const populated = await User.findById(user._id)
      .select('-password')
      .populate('designation', 'name isActive');

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role, designation, isActive } = req.body;
    const updateData = {};

    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email.toLowerCase().trim();
    if (role !== undefined) updateData.role = role;
    if (designation !== undefined) updateData.designation = designation || null;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (password && password.trim().length >= 6) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const updated = await User.findByIdAndUpdate(req.params.id, updateData, {
      returnDocument: 'after',
    })
      .select('-password')
      .populate('designation', 'name isActive');

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
