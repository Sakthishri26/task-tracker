const { sendForgotPasswordEmail } = require('../services/email.service');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { protect } = require('../middleware/auth.middleware');


const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const serializeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  dateOfBirth: user.dateOfBirth
    ? user.dateOfBirth.toISOString().slice(0, 10)
    : null,
  language: user.language || 'en',
  hiddenSidebarItems: user.hiddenSidebarItems || [],
  notificationPreferences: {
    type: user.notificationPreferences?.type || 'all',
    mobile: user.notificationPreferences?.mobile ?? false,
    communication_emails:
      user.notificationPreferences?.communication_emails ?? false,
    social_emails: user.notificationPreferences?.social_emails ?? true,
    marketing_emails: user.notificationPreferences?.marketing_emails ?? false,
    security_emails: user.notificationPreferences?.security_emails ?? true,
  },
});


router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been disabled. Contact Admin.' });
    }

    res.json({
      accessToken: generateToken(user._id),
      user: serializeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.get('/me', protect, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});


router.post('/forgot-password', async (req, res) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
    if (!user) {
      return res.json({ message: 'If that email exists, a reset link was sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpires = Date.now() + 3600000;
    await user.save();
    await sendForgotPasswordEmail(user.email, user.name, resetToken);

    res.json({ message: 'If that email exists, a reset link was sent.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body?.token || '');
    const password = String(req.body?.password || '');

    if (!token || password.length < 6) {
      return res.status(400).json({
        message: 'A valid reset token and a password of at least 6 characters are required.',
      });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Your password has been reset. You can now sign in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


router.patch('/settings', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const body = req.body || {};
    let hasUpdates = false;

    if (body.name !== undefined) {
      if (typeof body.name !== 'string') {
        return res.status(400).json({ message: 'Name must be text' });
      }

      const name = body.name.trim();
      if (name.length < 2 || name.length > 30) {
        return res.status(400).json({
          message: 'Name must be between 2 and 30 characters',
        });
      }

      user.name = name;
      hasUpdates = true;
    }

    if (Object.prototype.hasOwnProperty.call(body, 'dateOfBirth')) {
      if (body.dateOfBirth === null || body.dateOfBirth === '') {
        user.dateOfBirth = null;
      } else {
        const validDateFormat =
          typeof body.dateOfBirth === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(body.dateOfBirth);
        const dateOfBirth = validDateFormat
          ? new Date(`${body.dateOfBirth}T00:00:00.000Z`)
          : null;

        if (
          !dateOfBirth ||
          Number.isNaN(dateOfBirth.getTime()) ||
          dateOfBirth.toISOString().slice(0, 10) !== body.dateOfBirth ||
          dateOfBirth > new Date()
        ) {
          return res.status(400).json({ message: 'Date of birth is invalid' });
        }

        user.dateOfBirth = dateOfBirth;
      }
      hasUpdates = true;
    }

    if (body.language !== undefined) {
      const supportedLanguages = [
        'en',
        'fr',
        'de',
        'es',
        'pt',
        'ru',
        'ja',
        'ko',
        'zh',
      ];
      if (!supportedLanguages.includes(body.language)) {
        return res.status(400).json({ message: 'Language is not supported' });
      }

      user.language = body.language;
      hasUpdates = true;
    }

    if (body.hiddenSidebarItems !== undefined) {
      if (
        !Array.isArray(body.hiddenSidebarItems) ||
        body.hiddenSidebarItems.length > 100 ||
        body.hiddenSidebarItems.some(
          (item) => typeof item !== 'string' || item.length > 200
        )
      ) {
        return res.status(400).json({ message: 'Sidebar selection is invalid' });
      }

      user.hiddenSidebarItems = [...new Set(body.hiddenSidebarItems)];
      hasUpdates = true;
    }

    if (body.notificationPreferences !== undefined) {
      const preferences = body.notificationPreferences;
      const allowedKeys = [
        'type',
        'mobile',
        'communication_emails',
        'social_emails',
        'marketing_emails',
        'security_emails',
      ];
      if (
        !preferences ||
        typeof preferences !== 'object' ||
        Array.isArray(preferences) ||
        Object.keys(preferences).some((key) => !allowedKeys.includes(key))
      ) {
        return res
          .status(400)
          .json({ message: 'Notification preferences are invalid' });
      }

      if (
        preferences.type !== undefined &&
        !['all', 'mentions', 'none'].includes(preferences.type)
      ) {
        return res
          .status(400)
          .json({ message: 'Notification type is invalid' });
      }

      for (const key of allowedKeys.filter((key) => key !== 'type')) {
        if (
          preferences[key] !== undefined &&
          typeof preferences[key] !== 'boolean'
        ) {
          return res
            .status(400)
            .json({ message: 'Notification preferences are invalid' });
        }
      }

      for (const [key, value] of Object.entries(preferences)) {
        user.set(`notificationPreferences.${key}`, value);
      }
      hasUpdates = Object.keys(preferences).length > 0 || hasUpdates;
    }

    if (!hasUpdates) {
      return res.status(400).json({ message: 'No settings were provided' });
    }

    await user.save();
    res.json({ user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/profile', protect, async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;

  
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    
    if (name && name.trim()) {
      user.name = name.trim();
    }

  
    if (newPassword && newPassword.trim()) {
      if (newPassword.trim().length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
      }
     
      const isMatch = await bcrypt.compare(currentPassword || '', user.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      
      user.password = await bcrypt.hash(newPassword.trim(), 10);
    }

   
    await user.save();

    
    res.json({ user: serializeUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
