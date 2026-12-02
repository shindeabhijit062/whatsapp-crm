const express = require('express');
const cors = require('cors');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API routes
router.use('/contacts', require('./contacts'));
router.use('/messages', require('./messages'));
router.use('/campaigns', require('./campaigns'));
router.use('/users', require('./users'));
router.use('/analytics', require('./analytics'));

module.exports = router;