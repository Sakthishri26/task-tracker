const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    taskKey: {
     type: String,
     trim: true,
     index: true,
    },
    issueType: {
     type: String,
     enum: ['EPIC', 'STORY', 'TASK', 'BUG', 'SUBTASK'],
     default: 'TASK',
    },
    parentTask: {
     type: mongoose.Schema.Types.ObjectId,
     ref: 'Task',
     default: null,
   },

    description: { type: String, default: '', trim: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    assignee: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (assignees) => assignees.length > 0,
        message: 'At least one assignee is required',
      },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
    },
    status: {
       type: String,
       enum: ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'],
       default: 'TODO',
    },
    position: {
       type: Number,
       default: 0,
    },


    dueDate: { type: Date, required: true },
    files: [
      {
        fileName: { type: String, required: true },
        filePath: { type: String, required: true },
        fileSize: { type: Number, default: 0 },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
