const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../../data/whatsapp-crm.db');

const DATA_DIR = path.join(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH);

const SCHEMA = `
-- Contacts table
CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  phone_number TEXT UNIQUE NOT NULL,
  name TEXT,
  email TEXT,
  company TEXT,
  tags TEXT, -- JSON array
  status TEXT DEFAULT 'active', -- active, qualified, converted, lost
  source TEXT, -- website, referral, ads, manual
  custom_fields TEXT, -- JSON object
  assigned_to TEXT, -- user ID
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_contact_at DATETIME
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  contact_id TEXT NOT NULL,
  direction TEXT NOT NULL, -- inbound, outbound
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text', -- text, image, document, template
  whatsapp_message_id TEXT,
  status TEXT DEFAULT 'sent', -- sent, delivered, read, failed
  template_name TEXT,
  template_params TEXT, -- JSON array
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  sent_at DATETIME,
  delivered_at DATETIME,
  read_at DATETIME,
  FOREIGN KEY (contact_id) REFERENCES contacts(id)
);

-- Campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'draft', -- draft, active, paused, completed
  trigger_type TEXT, -- manual, schedule, event
  trigger_config TEXT, -- JSON object
  template_name TEXT,
  template_params TEXT, -- JSON array
  audience_filter TEXT, -- JSON object
  send_count INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  read_count INTEGER DEFAULT 0,
  reply_count INTEGER DEFAULT 0,
  created_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME,
  completed_at DATETIME
);

-- Campaign recipients
CREATE TABLE IF NOT EXISTS campaign_recipients (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, sent, delivered, read, replied, failed
  sent_at DATETIME,
  delivered_at DATETIME,
  read_at DATETIME,
  replied_at DATETIME,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
  FOREIGN KEY (contact_id) REFERENCES contacts(id)
);

-- Automation workflows
CREATE TABLE IF NOT EXISTS workflows (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'draft', -- draft, active, paused
  trigger TEXT NOT NULL, -- message_received, contact_created, tag_added, time_delay
  trigger_config TEXT, -- JSON object
  actions TEXT NOT NULL, -- JSON array of actions
  created_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Workflow executions
CREATE TABLE IF NOT EXISTS workflow_executions (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  status TEXT DEFAULT 'running', -- running, completed, failed
  current_step INTEGER DEFAULT 0,
  context TEXT, -- JSON object
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME,
  FOREIGN KEY (workflow_id) REFERENCES workflows(id),
  FOREIGN KEY (contact_id) REFERENCES contacts(id)
);

-- Users/Team members
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'agent', -- admin, manager, agent
  avatar_url TEXT,
  whatsapp_number TEXT,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Settings
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  description TEXT
);

-- Templates
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  category TEXT, -- marketing, utility, authentication
  language TEXT DEFAULT 'en',
  header_type TEXT, -- text, image, document, video
  header_content TEXT,
  body_text TEXT NOT NULL,
  footer_text TEXT,
  buttons TEXT, -- JSON array
  whatsapp_template_id TEXT,
  status TEXT DEFAULT 'pending', -- pending, approved, rejected
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Analytics events
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL, -- message_sent, message_delivered, message_read, reply_received, contact_created, contact_qualified, campaign_started, workflow_triggered
  contact_id TEXT,
  campaign_id TEXT,
  workflow_id TEXT,
  user_id TEXT,
  metadata TEXT, -- JSON object
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_assigned ON contacts(assigned_to);
CREATE INDEX IF NOT EXISTS idx_messages_contact ON messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_contact ON workflow_executions(contact_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at);
`;

db.serialize(() => {
  db.exec(SCHEMA, (err) => {
    if (err) {
      console.error('Error creating schema:', err);
    } else {
      console.log('Database schema created successfully');

      // Insert default settings
      const defaultSettings = [
        ['whatsapp_api_url', 'https://graph.facebook.com/v18.0', 'WhatsApp Business API base URL'],
        ['whatsapp_phone_id', '', 'WhatsApp Business Phone Number ID'],
        ['whatsapp_access_token', '', 'WhatsApp Business API Access Token'],
        ['webhook_verify_token', '', 'Webhook verification token'],
        ['company_name', 'WhatsApp CRM', 'Company name for branding'],
        ['timezone', 'UTC', 'Default timezone'],
        ['auto_followup_enabled', 'true', 'Enable automatic follow-ups'],
        ['followup_intervals', '[1, 3, 7, 14]', 'Follow-up intervals in days (JSON array)'],
        ['max_followups', '3', 'Maximum number of follow-ups per contact'],
      ];

      const stmt = db.prepare('INSERT OR IGNORE INTO settings (key, value, description) VALUES (?, ?, ?)');
      defaultSettings.forEach(([key, value, desc]) => {
        stmt.run(key, value, desc);
      });
      stmt.finalize();

      // Insert default admin user
      const userStmt = db.prepare('INSERT OR IGNORE INTO users (id, email, name, role) VALUES (?, ?, ?, ?)');
      userStmt.run('user-1', 'admin@example.com', 'Admin User', 'admin');
      userStmt.finalize();

      console.log('Default data inserted');
    }
    db.close();
  });
});