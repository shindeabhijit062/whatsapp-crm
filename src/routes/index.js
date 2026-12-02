const express = require('express');
const cors = require('cors');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API routes
router.use('/api/contacts', require('./contacts'));
router.use('/api/messages', require('./messages'));
router.use('/api/campaigns', require('./campaigns'));
router.use('/api/users', require('./users'));
router.use('/api/analytics', require('./analytics'));

module.exports = router;