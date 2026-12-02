const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Database setup
const sqlite3 = require('sqlite3').verbose();
const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
const db = new sqlite3.Database(DB_PATH);

// Get all users
router.get('/', (req, res) => {
  db.all('SELECT * FROM users ORDER BY name', [], (err, rows) => {
    if (err) {
      console.error('Get users error:', err);
      return res.status(500).json({ error: 'Failed to fetch users' });
    }
    res.json(rows);
  });
});

// Get user by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Get user error:', err);
      return res.status(500).json({ error: 'Failed to fetch user' });
    }
    if (!row) return res.status(404).json({ error: 'User not found' });
    res.json(row);
  });
});

// Create user
router.post('/', (req, res) => {
  const id = uuidv4();
  const {
    email,
    name,
    role = 'agent',
    avatar_url = null,
    whatsapp_number = null,
    is_active = true,
  } = req.body;

  if (!email || !name) {
    return res.status(400).json({ error: 'Email and name are required' });
  }

  db.run(
    `INSERT INTO users (id, email, name, role, avatar_url, whatsapp_number, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, email, name, role, avatar_url, whatsapp_number, is_active ? 1 : 0],
    function (err) {
      if (err) {
        console.error('Create user error:', err);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'User with this email already exists' });
        }
        return res.status(500).json({ error: 'Failed to create user' });
      }
      res.status(201).json({ id, email, name, role, avatar_url, whatsapp_number, is_active });
    }
  );
});

// Update user
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['email', 'name', 'role', 'avatar_url', 'whatsapp_number', 'is_active'];
  const fields = [];
  const params = [];

  Object.keys(updates).forEach((key) => {
    if (allowedFields.includes(key)) {
      fields.push(`${key} = ?`);
      params.push(updates[key]);
    }
  });

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  params.push(id);
  const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

  db.run(query, params, function (err) {
    if (err) {
      console.error('Update user error:', err);
      return res.status(500).json({ error: 'Failed to update user' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    // Return updated user
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
      if (err || !row) return res.status(500).json({ error: 'Failed to fetch updated user' });
      res.json(row);
    });
  });
});

// Delete user
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM users WHERE id = ?', [id], function (err) {
    if (err) {
      console.error('Delete user error:', err);
      return res.status(500).json({ error: 'Failed to delete user' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(204).send();
  });
});

module.exports = router;