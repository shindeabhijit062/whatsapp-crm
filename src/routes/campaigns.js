const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Database setup
const sqlite3 = require('sqlite3').verbose();
const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
const db = new sqlite3.Database(DB_PATH);

// Get all campaigns
router.get('/', (req, res) => {
  const { status } = req.query;
  let query = 'SELECT * FROM campaigns';
  const params = [];

  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Get campaigns error:', err);
      return res.status(500).json({ error: 'Failed to fetch campaigns' });
    }
    const campaigns = rows.map(row => ({
      ...row,
      trigger_config: row.trigger_config ? JSON.parse(row.trigger_config) : {},
      template_params: row.template_params ? JSON.parse(row.template_params) : [],
      audience_filter: row.audience_filter ? JSON.parse(row.audience_filter) : {},
    }));
    res.json(campaigns);
  });
});

// Create campaign
router.post('/', (req, res) => {
  const id = uuidv4();
  const {
    name,
    description = null,
    status = 'draft',
    trigger_type = 'manual',
    trigger_config = {},
    template_name = null,
    template_params = [],
    audience_filter = {},
    created_by = null,
  } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Campaign name is required' });
  }

  db.run(
    `INSERT INTO campaigns (id, name, description, status, trigger_type, trigger_config, template_name, template_params, audience_filter, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, name, description, status, trigger_type, JSON.stringify(trigger_config), template_name, JSON.stringify(template_params), JSON.stringify(audience_filter), created_by],
    function (err) {
      if (err) {
        console.error('Create campaign error:', err);
        return res.status(500).json({ error: 'Failed to create campaign' });
      }
      res.status(201).json({ id, name, description, status, trigger_type, trigger_config, template_name, template_params, audience_filter, created_by });
    }
  );
});

// Get campaign by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM campaigns WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Get campaign error:', err);
      return res.status(500).json({ error: 'Failed to fetch campaign' });
    }
    if (!row) return res.status(404).json({ error: 'Campaign not found' });
    const campaign = {
      ...row,
      trigger_config: row.trigger_config ? JSON.parse(row.trigger_config) : {},
      template_params: row.template_params ? JSON.parse(row.template_params) : [],
      audience_filter: row.audience_filter ? JSON.parse(row.audience_filter) : {},
    };
    res.json(campaign);
  });
});

// Get campaign recipients
router.get('/:id/recipients', (req, res) => {
  const { id } = req.params;
  const { status } = req.query;
  let query = `SELECT cr.*, c.name as contact_name, c.phone_number
    FROM campaign_recipients cr
    JOIN contacts c ON c.id = cr.contact_id
    WHERE cr.campaign_id = ?`;
  const params = [id];

  if (status) {
    query += ' AND cr.status = ?';
    params.push(status);
  }

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Get campaign recipients error:', err);
      return res.status(500).json({ error: 'Failed to fetch recipients' });
    }
    res.json(rows);
  });
});

// Start campaign
router.post('/:id/start', (req, res) => {
  const { id } = req.params;
  const now = new Date().toISOString();

  db.run(
    'UPDATE campaigns SET status = ?, started_at = ? WHERE id = ?',
    ['active', now, id],
    function (err) {
      if (err) {
        console.error('Start campaign error:', err);
        return res.status(500).json({ error: 'Failed to start campaign' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Campaign not found' });
      }

      // Record analytics event
      db.run(
        `INSERT INTO analytics_events (id, event_type, campaign_id, metadata)
         VALUES (?, 'campaign_started', ?, ?)`,
        [uuidv4(), id, JSON.stringify({ started_at: now })],
        (err) => { if (err) console.error('Analytics event error:', err); }
      );

      res.json({ success: true, message: 'Campaign started', started_at: now });
    }
  );
});

// Pause campaign
router.post('/:id/pause', (req, res) => {
  const { id } = req.params;
  db.run(
    'UPDATE campaigns SET status = ? WHERE id = ?',
    ['paused', id],
    function (err) {
      if (err) {
        console.error('Pause campaign error:', err);
        return res.status(500).json({ error: 'Failed to pause campaign' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Campaign not found' });
      }
      res.json({ success: true, message: 'Campaign paused' });
    }
  );
});

// Complete campaign
router.post('/:id/complete', (req, res) => {
  const { id } = req.params;
  const now = new Date().toISOString();
  db.run(
    'UPDATE campaigns SET status = ?, completed_at = ? WHERE id = ?',
    ['completed', now, id],
    function (err) {
      if (err) {
        console.error('Complete campaign error:', err);
        return res.status(500).json({ error: 'Failed to complete campaign' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Campaign not found' });
      }
      res.json({ success: true, message: 'Campaign completed', completed_at: now });
    }
  );
});

// Delete campaign
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM campaigns WHERE id = ?', [id], function (err) {
    if (err) {
      console.error('Delete campaign error:', err);
      return res.status(500).json({ error: 'Failed to delete campaign' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Campaign not found' });
    }
    res.status(204).send();
  });
});

// Get campaign stats
router.get('/stats/overview', (req, res) => {
  db.all('SELECT status, COUNT(*) as count FROM campaigns GROUP BY status', [], (err, rows) => {
    if (err) {
      console.error('Campaign stats error:', err);
      return res.status(500).json({ error: 'Failed to fetch stats' });
    }
    res.json(rows);
  });
});

module.exports = router;