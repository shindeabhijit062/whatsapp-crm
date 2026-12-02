const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');

class Contact {
  constructor(db) {
    this.db = db;
  }

  async create(contactData) {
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
    } = contactData;

    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO contacts (id, phone_number, name, email, company, tags, status, source, custom_fields, assigned_to)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, phone_number, name, email, company, JSON.stringify(tags), status, source, JSON.stringify(custom_fields), assigned_to],
        function (err) {
          if (err) reject(err);
          else resolve({ id, ...contactData });
        }
      );
    });
  }

  async findById(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(this._parseRow(row));
      });
    });
  }

  async findByPhone(phone_number) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM contacts WHERE phone_number = ?', [phone_number], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(this._parseRow(row));
      });
    });
  }

  async findAll({ status, assigned_to, tags, source, search, page = 1, limit = 50 } = {}) {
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
    if (tags) {
      query += ' AND tags LIKE ?';
      params.push(`%${tags}%`);
    }
    if (search) {
      query += ' AND (name LIKE ? OR phone_number LIKE ? OR company LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY last_contact_at DESC LIMIT ? OFFSET ?';
    params.push(limit, (page - 1) * limit);

    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map((row) => this._parseRow(row)));
      });
    });
  }

  async update(id, updates) {
    const fields = [];
    const params = [];

    const allowedFields = ['name', 'email', 'company', 'tags', 'status', 'source', 'custom_fields', 'assigned_to', 'last_contact_at'];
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

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    const query = `UPDATE contacts SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

    return new Promise((resolve, reject) => {
      this.db.run(query, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes > 0 ? this.findById(id) : null);
      });
    });
  }

  async delete(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM contacts WHERE id = ?', [id], function (err) {
        if (err) reject(err);
        else resolve(this.changes > 0);
      });
    });
  }

  async upsertByPhone(contactData) {
    const existing = await this.findByPhone(contactData.phone_number);
    if (existing) {
      return this.update(existing.id, contactData);
    }
    return this.create(contactData);
  }

  async getStats() {
    const stats = {};
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT status, COUNT(*) as count FROM contacts GROUP BY status',
        [],
        (err, row) => {
          if (err) reject(err);
          else resolve(stats);
        }
      );
    });
  }

  _parseRow(row) {
    return {
      ...row,
      tags: row.tags ? JSON.parse(row.tags) : [],
      custom_fields: row.custom_fields ? JSON.parse(row.custom_fields) : {},
    };
  }
}

module.exports = Contact;