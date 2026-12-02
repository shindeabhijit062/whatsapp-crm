const express = require('express');
const router = express.Router();

// Get all users
router.get('/', (req, res) => {
  res.json({ users: [] });
});

// Create user/admin
router.post('/', (req, res) => {
  res.status(201).json({ id: Date.now(), ...req.body, role: req.body.role || 'agent' });
});

// Get user by ID
router.get('/:id', (req, res) => {
  res.json({ id: req.params.id });
});

// Update user
router.put('/:id', (req, res) => {
  res.json({ id: req.params.id, ...req.body });
});

// Delete user
router.delete('/:id', (req, res) => {
  res.status(204).send();
});

module.exports = router;