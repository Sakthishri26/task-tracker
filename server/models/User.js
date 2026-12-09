const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'LEAD', 'MEMBER'], default: 'MEMBER' },
    designation: { type: mongoose.Schema.Types.ObjectId, ref: 'Designation', default: null },
    isActive: { type: Boolean, default: true },
    dateOfBirth: { type: Date, default: null },
    language: {
      type: String,
      enum: ['en', 'fr', 'de', 'es', 'pt', 'ru', 'ja', 'ko', 'zh'],
      default: 'en',
    },
    hiddenSidebarItems: { type: [String], default: [] },
    notificationPreferences: {
      type: {
        type: String,
        enum: ['all', 'mentions', 'none'],
        default: 'all',
      },
      mobile: { type: Boolean, default: false },
      communication_emails: { type: Boolean, default: false },
      social_emails: { type: Boolean, default: true },
      marketing_emails: { type: Boolean, default: false },
      security_emails: { type: Boolean, default: true },
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
