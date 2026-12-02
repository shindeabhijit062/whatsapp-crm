const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Database setup
const sqlite3 = require('sqlite3').verbose();
const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
const db = new sqlite3.Database(DB_PATH);

// Get contact stats
router.get('/stats/overview', (req, res) => {
  db.all('SELECT status, COUNT(*) as count FROM contacts GROUP BY status', [], (err, rows) => {
    if (err) {
      console.error('Contact stats error:', err);
      return res.status(500).json({ error: 'Failed to fetch stats' });
    }
    res.json(rows);
  });
});

// Get all contacts
router.get('/', (req, res) => {
  const { status, assigned_to, source, search, page = 1, limit = 50 } = req.query;
  let query = 'SELECT * FROM contacts WHERE 1=1';
  const params = [];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  if (assigned_to) {
    query += ' AND assigned_to = ?';
    params.push(assigned_to);
  }
  if (source) {
    query += ' AND source = ?';
    params.push(source);
  }
  if (search) {
    query += ' AND (name LIKE ? OR phone_number LIKE ? OR company LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY last_contact_at DESC LIMIT ? OFFSET ?';
  params.push(limit, (page - 1) * limit);

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Get contacts error:', err);
      return res.status(500).json({ error: 'Failed to fetch contacts' });
    }
    const contacts = rows.map(row => ({
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      custom_fields: row.custom_fields ? JSON.parse(row.custom_fields) : {},
    }));
    res.json(contacts);
  });
});

// Get single contact
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Get contact error:', err);
      return res.status(500).json({ error: 'Failed to fetch contact' });
    }
    if (!row) return res.status(404).json({ error: 'Contact not found' });
    const contact = {
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      custom_fields: row.custom_fields ? JSON.parse(row.custom_fields) : {},
    };
    res.json(contact);
  });
});

// Create contact
router.post('/', (req, res) => {
  const id = uuidv4();
  const {
    phone_number,
    name = null,
    email = null,
    company = null,
    tags = [],
    status = 'active',
    source = 'manual',
    custom_fields = {},
    assigned_to = null,
  } = req.body;

  if (!phone_number) {
    return res.status(400).json({ error: 'Phone number is required' });
  }

  db.run(
    `INSERT INTO contacts (id, phone_number, name, email, company, tags, status, source, custom_fields, assigned_to)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, phone_number, name, email, company, JSON.stringify(tags), status, source, JSON.stringify(custom_fields), assigned_to],
    function (err) {
      if (err) {
        console.error('Create contact error:', err);
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(409).json({ error: 'Contact with this phone number already exists' });
        }
        return res.status(500).json({ error: 'Failed to create contact' });
      }
      res.status(201).json({ id, phone_number, name, email, company, tags, status, source, custom_fields, assigned_to });
    }
  );
});

// Update contact
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const allowedFields = ['name', 'email', 'company', 'tags', 'status', 'source', 'custom_fields', 'assigned_to', 'last_contact_at'];
  const fields = [];
  const params = [];

  Object.keys(updates).forEach((key) => {
    if (allowedFields.includes(key)) {
      fields.push(`${key} = ?`);
      if (typeof updates[key] === 'object') {
        params.push(JSON.stringify(updates[key]));
      } else {
        params.push(updates[key]);
      }
    }
  });

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  params.push(id);
  const query = `UPDATE contacts SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

  db.run(query, params, function (err) {
    if (err) {
      console.error('Update contact error:', err);
      return res.status(500).json({ error: 'Failed to update contact' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    // Return updated contact
    db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
      if (err || !row) return res.status(500).json({ error: 'Failed to fetch updated contact' });
      const contact = {
        ...row,
        tags: row.tags ? JSON.parse(row.tags) : [],
        custom_fields: row.custom_fields ? JSON.parse(row.custom_fields) : {},
      };
      res.json(contact);
    });
  });
});

// Delete contact
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM contacts WHERE id = ?', [id], function (err) {
    if (err) {
      console.error('Delete contact error:', err);
      return res.status(500).json({ error: 'Failed to delete contact' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.status(204).send();
  });
});

module.exports = router;
