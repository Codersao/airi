const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Song = require('../models/song.model');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp3|m4a|flac|wav|aac|ogg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed!'));
    }
  }
});

// POST /api/v1/songs/upload - Upload a song
router.post('/upload', upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'artworkFile', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, artist, category, language, tags } = req.body;
    const audioFile = req.files['file']?.[0];
    const artworkFile = req.files['artworkFile']?.[0];
    
    if (!audioFile) {
      return res.status(400).json({ error: 'Audio file is required' });
    }
    
    const song = new Song({
      title: title || 'Unknown Title',
      artist: artist || 'Unknown Artist',
      category: category || 'Other',
      language: language || 'English',
      filename: audioFile.filename,
      url: `/uploads/${audioFile.filename}`,
      artworkUrl: artworkFile ? `/uploads/${artworkFile.filename}` : null,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      uploadedBy: req.body.uploadedBy || 'anonymous',
      duration: req.body.duration ? parseInt(req.body.duration) : null,
    });
    
    await song.save();
    res.status(201).json(song);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/songs - List songs with filters
router.get('/', async (req, res) => {
  try {
    const { language, category, search, page = 1, limit = 50 } = req.query;
    const query = {};
    
    if (language) query.language = language;
    if (category) query.category = category;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { artist: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const songs = await Song.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Song.countDocuments(query);
    
    res.json({
      songs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('List songs error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/songs/:id - Get song by ID
router.get('/:id', async (req, res) => {
  try {
    const song = await Song.findById(req.params.id);
    if (!song) {
      return res.status(404).json({ error: 'Song not found' });
    }
    res.json(song);
  } catch (error) {
    console.error('Get song error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/v1/songs/:id - Delete a song
router.delete('/:id', async (req, res) => {
  try {
    const song = await Song.findById(req.params.id);
    if (!song) {
      return res.status(404).json({ error: 'Song not found' });
    }
    
    // Delete file from filesystem
    if (song.filename) {
      const filePath = path.join(__dirname, '../uploads', song.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    await Song.findByIdAndDelete(req.params.id);
    res.json({ message: 'Song deleted successfully' });
  } catch (error) {
    console.error('Delete song error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;

