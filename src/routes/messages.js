const express = require('express');
const router = express.Router();

// Get messages for a contact
router.get('/:contactId', (req, res) => {
  const contactId = parseInt(req.params.contactId);
  // In production, query database
  res.json({ messages: [], contactId });
});

// Send a new message
router.post('/', (req, res) => {
  const { contactId, content, type = 'text' } = req.body;
  res.status(201).json({ id: Date.now(), contactId, content, type, status: 'sent' });
});

// Mark message as delivered
router.post('/:messageId/deliver', (req, res) => {
  res.json({ success: true });
});

// Mark message as read
router.post('/:messageId/read', (req, res) => {
  res.json({ success: true });
});

module.exports = router;