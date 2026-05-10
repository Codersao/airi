require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'airi-music-secret-key-2024-production';
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/airi_music';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/v1/songs', require('./routes/songs'));

// WebSocket / realtime device-sync (simple MVP)
io.on('connection', (socket) => {
  console.log('🔌 Socket connected:', socket.id);

  // register device -> validate token and join room for the user
  socket.on('register', (device) => {
    try {
      if (!device || !device.userId) {
        socket.emit('register_error', { error: 'invalid_payload' });
        return;
      }

      const token = device.token || (socket.handshake && socket.handshake.auth && socket.handshake.auth.token);
      if (!token) {
        socket.emit('register_error', { error: 'missing_token' });
        socket.disconnect(true);
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (e) {
        console.warn('Socket auth failed:', e.message || e);
        socket.emit('register_error', { error: 'invalid_token' });
        socket.disconnect(true);
        return;
      }

      const tokenUserId = (decoded && (decoded.sub || decoded.userId || decoded.id))?.toString();
      if (!tokenUserId || tokenUserId !== device.userId.toString()) {
        socket.emit('register_error', { error: 'user_mismatch' });
        socket.disconnect(true);
        return;
      }

      const room = `user:${device.userId}`;
      socket.join(room);
      socket.data.device = device;
      io.to(room).emit('device:connected', device);
      // optional: send ack with socket id
      socket.emit('registered', { socketId: socket.id });
    } catch (err) {
      console.error('register error', err);
      socket.emit('register_error', { error: 'server_error' });
    }
  });

  // control message -> forward to all devices of the same user
  socket.on('control', (payload) => {
    try {
      if (payload && payload.userId) {
        const room = `user:${payload.userId}`;
        io.to(room).emit('control', payload);
      }
    } catch (err) {
      console.error('control error', err);
    }
  });

  socket.on('disconnect', () => {
    const device = socket.data.device;
    if (device && device.userId) {
      const room = `user:${device.userId}`;
      io.to(room).emit('device:disconnected', { ...device, socketId: socket.id });
    }
    console.log('🔌 Socket disconnected:', socket.id);
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server (HTTP + WebSocket)
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📁 Uploads directory: ${uploadsDir}`);
});

