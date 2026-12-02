# WhatsApp CRM Clone

A WhatsApp CRM inspired by [Kraya AI](https://kraya-ai.com/) - built with the goal of helping businesses manage conversations, automate follow-ups, and close deals through WhatsApp.

## Features

### Core Features
- **Contact Management** - Store, tag, and track WhatsApp contacts with sources and statuses
- **Chat Interface** - Real-time WhatsApp-style messaging
- **Automation Workflows** - Smart triggers and automated follow-ups
- **Campaigns** - Template-based bulk messaging with tracking
- **Team Collaboration** - Lead assignment and rep management
- **Analytics** - Response rates, conversion tracking, performance metrics

### Inspired by Kraya AI
- AI Lead Qualification
- Recovery-first approach (never lose a lead)
- Convert approach (turn replies into deals)
- Empower approach (rep efficiency)

## Tech Stack

- **Backend**: Node.js, Express, SQLite
- **Frontend**: React, React Hooks, Axios
- **WhatsApp**: WhatsApp Business API

## Getting Started

### Prerequisites
- Node.js 14+
- npm

### Backend Setup
```bash
npm install
cp .env.example .env
npm run init-db
npm start
```

### Frontend Setup
```bash
cd client
npm install
npm start
```

## API Endpoints

### Contacts
- `GET /api/contacts` - List all contacts
- `GET /api/contacts/:id` - Get contact by ID
- `POST /api/contacts` - Create new contact
- `PUT /api/contacts/:id` - Update contact
- `DELETE /api/contacts/:id` - Delete contact

### Messages
- `GET /api/messages/:contactId` - Get contact messages
- `POST /api/messages` - Send new message
- `POST /api/messages/:messageId/deliver` - Mark delivered
- `POST /api/messages/:messageId/read` - Mark read

### Campaigns
- `GET /api/campaigns` - List campaigns
- `POST /api/campaigns` - Create campaign
- `POST /api/campaigns/:id/start` - Start campaign
- `POST /api/campaigns/:id/pause` - Pause campaign
- `POST /api/campaigns/:id/complete` - Complete campaign

## Environment Variables

Create a `.env` file from `.env.example` and fill in:

- `WHATSAPP_API_URL` - WhatsApp Business API endpoint
- `WHATSAPP_PHONE_ID` - WhatsApp Business Phone Number ID
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp Business API Access Token
- `WEBHOOK_VERIFY_TOKEN` - Webhook verification token

## Architecture

```
src/
├── models/          # Database models and data access
├── routes/          # API endpoints
├── services/        # External services (WhatsApp API)
├── utils/           # Utilities and database init
└── server.js        # Server setup

client/
├── src/
│   ├── components/  # React components
│   └── App.js       # Main app component
└── public/          # Static files
```

## Roadmap

- [ ] Full contact CRUD with database persistence
- [ ] Real-time chat via WhatsApp Business API webhooks
- [ ] WhatsApp Business API integration
- [ ] AI-powered lead qualification
- [ ] Automation workflow engine
- [ ] Campaign tracking and analytics dashboard
- [ ] Team lead assignment and management
- [ ] Email notification integration

## License

Private - All rights reserved
