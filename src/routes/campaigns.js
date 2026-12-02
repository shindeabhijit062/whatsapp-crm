const express = require('express');
const router = express.Router();

// Get all campaigns
router.get('/', (req, res) => {
  res.json({ campaigns: [] });
});

// Create campaign
router.post('/', (req, res) => {
  res.status(201).json({ id: Date.now(), ...req.body, status: 'draft' });
});

// Get campaign by ID
router.get('/:id', (req, res) => {
  res.json({ id: req.params.id, status: 'active' });
});

// Start campaign
router.post('/:id/start', (req, res) => {
  res.json({ success: true, message: 'Campaign started' });
});

// Pause campaign
router.post('/:id/pause', (req, res) => {
  res.json({ success: true, message: 'Campaign paused' });
});

// Complete campaign
router.post('/:id/complete', (req, res) => {
  res.json({ success: true, message: 'Campaign completed' });
});

module.exports = router;