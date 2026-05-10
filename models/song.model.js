const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  artist: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['English', 'Hindi', 'Punjabi', 'Romantic', 'Sad', 'Dance', 'Lofi', 'Other'],
    default: 'Other'
  },
  language: {
    type: String,
    required: true,
    default: 'English'
  },
  filename: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  artworkUrl: {
    type: String,
    default: null
  },
  duration: {
    type: Number, // in seconds
    default: null
  },
  tags: [{
    type: String,
    trim: true
  }],
  uploadedBy: {
    type: String,
    default: 'anonymous'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
songSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Song', songSchema);

