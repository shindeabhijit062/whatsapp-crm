const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');

class Campaign {
  constructor(db) {
    this.db = db;
  }

  async create(campaignData) {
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
    } = campaignData;

    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO campaigns (id, name, description, status, trigger_type, trigger_config, template_name, template_params, audience_filter, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, name, description, status, trigger_type, JSON.stringify(trigger_config), template_name, JSON.stringify(template_params), JSON.stringify(audience_filter), created_by],
        function (err) {
          if (err) reject(err);
          else resolve({ id, ...campaignData });
        }
      );
    });
  }

  async findById(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM campaigns WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(row);
      });
    });
  }

  async findAll({ status } = {}) {
    let query = 'SELECT * FROM campaigns';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC';

    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async start(id) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE campaigns SET status = ?, started_at = ? WHERE id = ?',
        ['active', new Date().toISOString(), id],
        function (err) {
          if (err) reject(err);
          else resolve(this.changes > 0);
        }
      );
    });
  }

  async pause(id) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE campaigns SET status = ? WHERE id = ?',
        ['paused', id],
        function (err) {
          if (err) reject(err);
          else resolve(this.changes > 0);
        }
      );
    });
  }

  async complete(id) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE campaigns SET status = ?, completed_at = ? WHERE id = ?',
        ['completed', new Date().toISOString(), id],
        function (err) {
          if (err) reject(err);
          else resolve(this.changes > 0);
        }
      );
    });
  }

  async getStats() {
    const stats = await new Promise((resolve, reject) => {
      this.db.all(
        'SELECT status, COUNT(*) as count FROM campaigns GROUP BY status',
        [],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
    return stats;
  }
}

module.exports = Campaign;