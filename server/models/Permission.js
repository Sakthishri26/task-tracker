const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, uppercase: true, trim: true },
});

module.exports = mongoose.model('Permission', permissionSchema);
