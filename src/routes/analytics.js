const express = require('express');
const router = express.Router();

// Get overview stats
router.get('/overview', async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
    const db = new sqlite3.Database(DB_PATH);

    const stats = await new Promise((resolve, reject) => {
      db.serialize(() => {
        const result = {};

        // Total contacts
        db.get('SELECT COUNT(*) as count FROM contacts', [], (err, row) => {
          if (err) reject(err);
          else {
            result.totalContacts = row.count;
            // Contacts by status
            db.all('SELECT status, COUNT(*) as count FROM contacts GROUP BY status', [], (err, rows) => {
              if (err) reject(err);
              else {
                result.contactsByStatus = rows;
                // Total messages
                db.get('SELECT COUNT(*) as count FROM messages', [], (err, row) => {
                  if (err) reject(err);
                  else {
                    result.totalMessages = row.count;
                    // Messages by direction
                    db.all('SELECT direction, COUNT(*) as count FROM messages GROUP BY direction', [], (err, rows) => {
                      if (err) reject(err);
                      else {
                        result.messagesByDirection = rows;
                        // Messages by status
                        db.all('SELECT status, COUNT(*) as count FROM messages GROUP BY status', [], (err, rows) => {
                          if (err) reject(err);
                          else {
                            result.messagesByStatus = rows;
                            // Total campaigns
                            db.get('SELECT COUNT(*) as count FROM campaigns', [], (err, row) => {
                              if (err) reject(err);
                              else {
                                result.totalCampaigns = row.count;
                                // Campaigns by status
                                db.all('SELECT status, COUNT(*) as count FROM campaigns GROUP BY status', [], (err, rows) => {
                                  if (err) reject(err);
                                  else {
                                    result.campaignsByStatus = rows;
                                    // Active workflows
                                    db.get('SELECT COUNT(*) as count FROM workflows WHERE status = "active"', [], (err, row) => {
                                      if (err) reject(err);
                                      else {
                                        result.activeWorkflows = row.count;
                                        // Recent activity (last 7 days)
                                        db.all(`SELECT event_type, COUNT(*) as count FROM analytics_events
                                          WHERE created_at >= datetime('now', '-7 days')
                                          GROUP BY event_type`, [], (err, rows) => {
                                            if (err) reject(err);
                                            else {
                                              result.recentActivity = rows;
                                              resolve(result);
                                            }
                                            db.close();
                                          });
                                      }
                                    });
                                  }
                                });
                              }
                            });
                          }
                        });
                      }
                    });
                  }
                });
              }
            });
          }
        });
      });
    });

    res.json(stats);
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Get message analytics
router.get('/messages', async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
    const db = new sqlite3.Database(DB_PATH);

    const data = await new Promise((resolve, reject) => {
      db.serialize(() => {
        const result = {};

        // Messages over time (last 30 days)
        db.all(`SELECT date(created_at) as date, direction, COUNT(*) as count
          FROM messages
          WHERE created_at >= datetime('now', '-30 days')
          GROUP BY date(created_at), direction
          ORDER BY date`, [], (err, rows) => {
          if (err) reject(err);
          else {
            result.messagesOverTime = rows;
            // Response rate
            db.get(`SELECT
              COUNT(CASE WHEN direction = 'inbound' THEN 1 END) as inbound,
              COUNT(CASE WHEN direction = 'outbound' THEN 1 END) as outbound
              FROM messages`, [], (err, row) => {
              if (err) reject(err);
              else {
                result.responseRate = row.inbound > 0 ? ((row.inbound / row.outbound) * 100).toFixed(1) : 0;
                // Avg response time (placeholder)
                result.avgResponseTime = '2.5 min';
                resolve(result);
              }
              db.close();
            });
          }
        });
      });
    });

    res.json(data);
  } catch (error) {
    console.error('Message analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch message analytics' });
  }
});

// Get contact analytics
router.get('/contacts', async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
    const db = new sqlite3.Database(DB_PATH);

    const data = await new Promise((resolve, reject) => {
      db.serialize(() => {
        const result = {};

        // Contacts by source
        db.all('SELECT source, COUNT(*) as count FROM contacts WHERE source IS NOT NULL GROUP BY source', [], (err, rows) => {
          if (err) reject(err);
          else {
            result.contactsBySource = rows;
            // Contacts created over time (last 30 days)
            db.all(`SELECT date(created_at) as date, COUNT(*) as count
              FROM contacts
              WHERE created_at >= datetime('now', '-30 days')
              GROUP BY date(created_at)
              ORDER BY date`, [], (err, rows) => {
              if (err) reject(err);
              else {
                result.contactsOverTime = rows;
                // Conversion funnel
                db.all(`SELECT status, COUNT(*) as count FROM contacts GROUP BY status`, [], (err, rows) => {
                  if (err) reject(err);
                  else {
                    result.conversionFunnel = rows;
                    resolve(result);
                  }
                  db.close();
                });
              }
            });
          }
        });
      });
    });

    res.json(data);
  } catch (error) {
    console.error('Contact analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch contact analytics' });
  }
});

// Get campaign analytics
router.get('/campaigns', async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
    const db = new sqlite3.Database(DB_PATH);

    const data = await new Promise((resolve, reject) => {
      db.serialize(() => {
        const result = {};

        // Campaign performance
        db.all(`SELECT c.name, c.status, c.send_count, c.delivered_count, c.read_count, c.reply_count
          FROM campaigns c
          ORDER BY c.created_at DESC`, [], (err, rows) => {
          if (err) reject(err);
          else {
            result.campaigns = rows.map(c => ({
              ...c,
              deliveryRate: c.send_count > 0 ? ((c.delivered_count / c.send_count) * 100).toFixed(1) : 0,
              readRate: c.delivered_count > 0 ? ((c.read_count / c.delivered_count) * 100).toFixed(1) : 0,
              replyRate: c.read_count > 0 ? ((c.reply_count / c.read_count) * 100).toFixed(1) : 0,
            }));
            resolve(result);
          }
          db.close();
        });
      });
    });

    res.json(data);
  } catch (error) {
    console.error('Campaign analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch campaign analytics' });
  }
});

// Get team performance
router.get('/team', async (req, res) => {
  try {
    const sqlite3 = require('sqlite3').verbose();
    const path = require('path');
    const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');
    const db = new sqlite3.Database(DB_PATH);

    const data = await new Promise((resolve, reject) => {
      db.serialize(() => {
        const result = {};

        // Assigned contacts per user
        db.all(`SELECT u.name, u.email, u.role, COUNT(c.id) as contact_count
          FROM users u
          LEFT JOIN contacts c ON c.assigned_to = u.id
          WHERE u.is_active = 1
          GROUP BY u.id`, [], (err, rows) => {
          if (err) reject(err);
          else {
            result.assignedContacts = rows;
            // Messages sent per user (would need user_id on messages)
            db.all(`SELECT u.name, u.email, COUNT(m.id) as message_count
              FROM users u
              LEFT JOIN messages m ON m.user_id = u.id
              WHERE u.is_active = 1
              GROUP BY u.id`, [], (err, rows) => {
              if (err) reject(err);
              else {
                result.messagesSent = rows;
                resolve(result);
              }
              db.close();
            });
          }
        });
      });
    });

    res.json(data);
  } catch (error) {
    console.error('Team analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch team analytics' });
  }
});

module.exports = router;