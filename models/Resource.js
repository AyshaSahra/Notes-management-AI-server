const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title'],
      trim: true,
      maxlength: [200, 'Title cannot be more than 200 characters'],
    },
    subject: {
      type: String,
      required: [true, 'Please provide a subject'],
      trim: true,
    },
    semester: {
      type: String,
      required: [true, 'Please provide a semester'],
      enum: ['1', '2', '3', '4', '5', '6', '7', '8'],
    },
    type: {
      type: String,
      required: [true, 'Please provide a resource type'],
      enum: ['notes', 'assignment', 'question-paper', 'lab-manual', 'other'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot be more than 1000 characters'],
    },
    fileUrl: {
      type: String,
      required: [true, 'Please provide a file URL'],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for search functionality
resourceSchema.index({ title: 'text', subject: 'text', description: 'text' });

module.exports = mongoose.model('Resource', resourceSchema);
