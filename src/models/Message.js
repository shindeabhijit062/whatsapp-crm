const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');

class Message {
  constructor(db) {
    this.db = db;
  }

  async create(messageData) {
    const id = uuidv4();
    const {
      contact_id,
      direction,
      content,
      message_type = 'text',
      whatsapp_message_id = null,
      status = 'sent',
      template_name = null,
      template_params = [],
    } = messageData;

    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO messages (id, contact_id, direction, content, message_type, whatsapp_message_id, status, template_name, template_params)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, contact_id, direction, content, message_type, whatsapp_message_id, status, template_name, JSON.stringify(template_params)],
        function (err) {
          if (err) reject(err);
          else resolve({ id, ...messageData });
        }
      );
    });
  }

  async findById(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM messages WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(this._parseRow(row));
      });
    });
  }

  async findByContact(contactId, { limit = 50, offset = 0 } = {}) {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM messages WHERE contact_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
        [contactId, limit, offset],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map((row) => this._parseRow(row)));
        }
      );
    });
  }

  async findAll({ status, direction, contact_id, page = 1, limit = 50 } = {}) {
    let query = 'SELECT * FROM messages WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (direction) {
      query += ' AND direction = ?';
      params.push(direction);
    }
    if (contact_id) {
      query += ' AND contact_id = ?';
      params.push(contact_id);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, (page - 1) * limit);

    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map((row) => this._parseRow(row)));
      });
    });
  }

  async updateStatus(id, status, timestampField = null) {
    const fields = ['status = ?'];
    const params = [status];

    if (timestampField) {
      fields.push(`${timestampField} = ?`);
      params.push(new Date().toISOString());
    }

    params.push(id);
    const query = `UPDATE messages SET ${fields.join(', ')} WHERE id = ?`;

    return new Promise((resolve, reject) => {
      this.db.run(query, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes > 0 ? this.findById(id) : null);
      });
    });
  }

  async markDelivered(whatsappMessageId) {
    return this.updateStatusByWhatsAppId(whatsappMessageId, 'delivered', 'delivered_at');
  }

  async markRead(whatsappMessageId) {
    return this.updateStatusByWhatsAppId(whatsappMessageId, 'read', 'read_at');
  }

  async updateStatusByWhatsAppId(whatsappMessageId, status, timestampField) {
    const fields = ['status = ?'];
    const params = [status];

    if (timestampField) {
      fields.push(`${timestampField} = ?`);
      params.push(new Date().toISOString());
    }

    params.push(whatsappMessageId);
    const query = `UPDATE messages SET ${fields.join(', ')} WHERE whatsapp_message_id = ?`;

    return new Promise((resolve, reject) => {
      this.db.run(query, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes > 0);
      });
    });
  }

  async getStats(contactId = null) {
    let query = `
      SELECT
        direction,
        status,
        COUNT(*) as count
      FROM messages
    `;
    const params = [];

    if (contactId) {
      query += ' WHERE contact_id = ?';
      params.push(contactId);
    }

    query += ' GROUP BY direction, status';

    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  _parseRow(row) {
    return {
      ...row,
      template_params: row.template_params ? JSON.parse(row.template_params) : [],
    };
  }
}

module.exports = Message;