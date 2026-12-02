const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const whatsappService = require('../services/whatsapp');

const router = express.Router();

// Database setup
const sqlite3 = require('sqlite3').verbose();
const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
const db = new sqlite3.Database(DB_PATH);

// Get messages for a contact
router.get('/:contactId', (req, res) => {
  const { contactId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  db.all(
    'SELECT * FROM messages WHERE contact_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [contactId, limit, offset],
    (err, rows) => {
      if (err) {
        console.error('Get messages error:', err);
        return res.status(500).json({ error: 'Failed to fetch messages' });
      }
      const messages = rows.map(row => ({
        ...row,
        template_params: row.template_params ? JSON.parse(row.template_params) : [],
      }));
      res.json({ messages, contactId });
    }
  );
});

// Send a new message
router.post('/', async (req, res) => {
  const { contact_id, content, type = 'text', template_name, template_params = [] } = req.body;

  if (!contact_id || !content) {
    return res.status(400).json({ error: 'contact_id and content are required' });
  }

  // Verify contact exists
  db.get('SELECT * FROM contacts WHERE id = ?', [contact_id], async (err, contact) => {
    if (err) {
      console.error('Contact lookup error:', err);
      return res.status(500).json({ error: 'Failed to verify contact' });
    }
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    // Save message to database first
    db.run(
      `INSERT INTO messages (id, contact_id, direction, content, message_type, status, template_name, template_params, sent_at)
       VALUES (?, ?, 'outbound', ?, ?, 'sent', ?, ?, ?)`,
      [id, contact_id, content, type, template_name, JSON.stringify(template_params), now],
      async function (err) {
        if (err) {
          console.error('Create message error:', err);
          return res.status(500).json({ error: 'Failed to save message' });
        }

        // Send via WhatsApp API
        let whatsappResult;
        if (type === 'template' && template_name) {
          whatsappResult = await whatsappService.sendTemplate(contact.phone_number, template_name, 'en', template_params);
        } else if (type === 'text') {
          whatsappResult = await whatsappService.sendMessage(contact.phone_number, content);
        } else {
          whatsappResult = { success: true, messageId: 'demo-' + Date.now() };
        }

        // Update with WhatsApp message ID
        if (whatsappResult.success && whatsappResult.messageId) {
          db.run(
            'UPDATE messages SET whatsapp_message_id = ?, status = ? WHERE id = ?',
            [whatsappResult.messageId, 'sent', id],
            (err) => {
              if (err) console.error('Update WhatsApp ID error:', err);
            }
          );
        }

        // Record analytics event
        const eventId = uuidv4();
        db.run(
          `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
           VALUES (?, 'message_sent', ?, ?)`,
          [eventId, contact_id, JSON.stringify({ message_id: id, whatsapp_message_id: whatsappResult.messageId })],
          (err) => { if (err) console.error('Analytics event error:', err); }
        );

        const message = {
          id,
          contact_id,
          direction: 'outbound',
          content,
          message_type: type,
          status: whatsappResult.success ? 'sent' : 'failed',
          whatsapp_message_id: whatsappResult.messageId,
          template_name,
          template_params,
          created_at: now,
          sent_at: now,
        };

        res.status(201).json(message);
      }
    );
  });
});

// Mark message as delivered
router.post('/:messageId/deliver', (req, res) => {
  const { messageId } = req.params;
  const now = new Date().toISOString();

  db.run(
    'UPDATE messages SET status = ?, delivered_at = ? WHERE id = ?',
    ['delivered', now, messageId],
    function (err) {
      if (err) {
        console.error('Mark delivered error:', err);
        return res.status(500).json({ error: 'Failed to update message' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Message not found' });
      }
      // Get contact_id for analytics
      db.get('SELECT contact_id FROM messages WHERE id = ?', [messageId], (err, row) => {
        if (row) {
          const eventId = uuidv4();
          db.run(
            `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
             VALUES (?, 'message_delivered', ?, ?)`,
            [eventId, row.contact_id, JSON.stringify({ message_id: messageId })],
            (err) => { if (err) console.error('Analytics event error:', err); }
          );
        }
      });
      res.json({ success: true });
    }
  );
});

// Mark message as read
router.post('/:messageId/read', (req, res) => {
  const { messageId } = req.params;
  const now = new Date().toISOString();

  db.run(
    'UPDATE messages SET status = ?, read_at = ? WHERE id = ?',
    ['read', now, messageId],
    function (err) {
      if (err) {
        console.error('Mark read error:', err);
        return res.status(500).json({ error: 'Failed to update message' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Message not found' });
      }
      // Get contact_id for analytics
      db.get('SELECT contact_id FROM messages WHERE id = ?', [messageId], (err, row) => {
        if (row) {
          const eventId = uuidv4();
          db.run(
            `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
             VALUES (?, 'message_read', ?, ?)`,
            [eventId, row.contact_id, JSON.stringify({ message_id: messageId })],
            (err) => { if (err) console.error('Analytics event error:', err); }
          );
        }
      });
      res.json({ success: true });
    }
  );
});

// Webhook endpoint for WhatsApp status updates
router.post('/webhook', (req, res) => {
  const { entry } = req.body;

  if (entry && entry[0] && entry[0].changes && entry[0].changes[0]) {
    const change = entry[0].changes[0].value;

    // Handle message status updates
    if (change.statuses) {
      change.statuses.forEach(status => {
        const { id: whatsappMessageId, status: msgStatus } = status;
        const now = new Date().toISOString();
        let timestampField = null;

        if (msgStatus === 'delivered') timestampField = 'delivered_at';
        else if (msgStatus === 'read') timestampField = 'read_at';

        db.run(
          `UPDATE messages SET status = ?, ${timestampField || 'status'} = ? WHERE whatsapp_message_id = ?`,
          timestampField ? [msgStatus, now, whatsappMessageId] : [msgStatus, whatsappMessageId],
          function (err) {
            if (err) console.error('Webhook status update error:', err);
            else if (this.changes > 0) {
              // Record analytics event
              db.get('SELECT contact_id FROM messages WHERE whatsapp_message_id = ?', [whatsappMessageId], (err, row) => {
                if (row) {
                  const eventId = uuidv4();
                  const eventType = msgStatus === 'delivered' ? 'message_delivered' : 'message_read';
                  db.run(
                    `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
                     VALUES (?, ?, ?, ?)`,
                    [eventId, eventType, row.contact_id, JSON.stringify({ message_id: whatsappMessageId })],
                    (err) => { if (err) console.error('Analytics event error:', err); }
                  );
                }
              });
            }
          }
        );
      });
    }

    // Handle incoming messages
    if (change.messages) {
      change.messages.forEach(async msg => {
        const { from, id: whatsappMessageId, text, type } = msg;

        // Find or create contact
        db.get('SELECT * FROM contacts WHERE phone_number = ?', [from], (err, contact) => {
          if (err) {
            console.error('Webhook contact lookup error:', err);
            return;
          }

          let contactId;
          if (contact) {
            contactId = contact.id;
            // Update last_contact_at
            db.run('UPDATE contacts SET last_contact_at = ? WHERE id = ?', [now, contactId]);
          } else {
            // Create new contact
            contactId = uuidv4();
            const now = new Date().toISOString();
            db.run(
              `INSERT INTO contacts (id, phone_number, source, last_contact_at)
               VALUES (?, ?, 'whatsapp', ?)`,
              [contactId, from, now],
              (err) => {
                if (err) console.error('Webhook create contact error:', err);
              }
            );
            // Record contact created event
            const eventId = uuidv4();
            db.run(
              `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
               VALUES (?, 'contact_created', ?, ?)`,
              [eventId, contactId, JSON.stringify({ source: 'whatsapp_webhook', phone: from })],
              (err) => { if (err) console.error('Analytics event error:', err); }
            );
          }

          // Save incoming message
          const messageId = uuidv4();
          const content = text?.body || `[${type} message]`;
          db.run(
            `INSERT INTO messages (id, contact_id, direction, content, message_type, whatsapp_message_id, status)
             VALUES (?, ?, 'inbound', ?, ?, ?, 'delivered')`,
            [messageId, contactId, content, type, whatsappMessageId],
            (err) => {
              if (err) console.error('Webhook save message error:', err);
            }
          );

          // Record analytics event
          const eventId = uuidv4();
          db.run(
            `INSERT INTO analytics_events (id, event_type, contact_id, metadata)
             VALUES (?, 'reply_received', ?, ?)`,
            [eventId, contactId, JSON.stringify({ message_id: messageId, content: content.substring(0, 100) })],
            (err) => { if (err) console.error('Analytics event error:', err); }
          );
        });
      });
    }
  }

  res.status(200).send('OK');
});

// Get message stats for a contact
router.get('/stats/:contactId', (req, res) => {
  const { contactId } = req.params;

  db.all(
    `SELECT direction, status, COUNT(*) as count
     FROM messages
     WHERE contact_id = ?
     GROUP BY direction, status`,
    [contactId],
    (err, rows) => {
      if (err) {
        console.error('Message stats error:', err);
        return res.status(500).json({ error: 'Failed to fetch stats' });
      }
      res.json(rows);
    }
  );
});

module.exports = router;