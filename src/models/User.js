const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');

class User {
  constructor(db) {
    this.db = db;
  }

  async create(userData) {
    const id = uuidv4();
    const {
      email,
      name,
      role = 'agent',
      avatar_url = null,
      whatsapp_number = null,
      is_active = true,
    } = userData;

    return new Promise((resolve, reject) => {
      this.db.run(
        `INSERT INTO users (id, email, name, role, avatar_url, whatsapp_number, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, email, name, role, avatar_url, whatsapp_number, is_active],
        function (err) {
          if (err) reject(err);
          else resolve({ id, ...userData });
        }
      );
    });
  }

  async findById(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(row);
      });
    });
  }

  async findByEmail(email) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else if (!row) resolve(null);
        else resolve(row);
      });
    });
  }

  async findAll() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM users ORDER BY name', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async update(id, updates) {
    const fields = [];
    const params = [];

    const allowedFields = ['email', 'name', 'role', 'avatar_url', 'whatsapp_number', 'is_active'];
    Object.keys(updates).forEach((key) => {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = ?`);
        params.push(updates[key]);
      }
    });

    if (fields.length === 0) return this.findById(id);

    params.push(id);
    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

    return new Promise((resolve, reject) => {
      this.db.run(query, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes > 0 ? this.findById(id) : null);
      });
    });
  }
}

module.exports = User;