const express = require('express');
const path = require('path');

const router = express.Router();

// Sample data (in production, connect to database)
let contacts = [
  { id: 1, phone: '+1234567890', name: 'John Doe', status: 'active', source: 'website', assignedTo: 'agent-1', lastContact: '2024-01-15', tags: ['vip', 'customer'] },
  { id: 2, phone: '+1234567891', name: 'Jane Smith', status: 'qualified', source: 'referral', assignedTo: 'agent-2', lastContact: '2024-01-14', tags: ['lead'] },
  { id: 3, phone: '+1234567892', name: 'Bob Johnson', status: 'active', source: 'ads', assignedTo: 'agent-1', lastContact: '2024-01-13', tags: ['prospect'] },
];

// Get all contacts
router.get('/', (req, res) => {
  const { status, assignedTo, search } = req.query;
  let filtered = contacts;

  if (status) filtered = filtered.filter(c => c.status === status);
  if (assignedTo) filtered = filtered.filter(c => c.assignedTo === assignedTo);
  if (search) filtered = filtered.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  res.json(filtered);
});

// Get single contact
router.get('/:id', (req, res) => {
  const contact = contacts.find(c => c.id === parseInt(req.params.id));
  if (contact) res.json(contact);
  else res.status(404).json({ error: 'Contact not found' });
});

// Create contact
router.post('/', (req, res) => {
  const newContact = {
    id: contacts.length + 1,
    phone: req.body.phone,
    name: req.body.name,
    status: req.body.status || 'active',
    source: req.body.source || 'manual',
    assignedTo: req.body.assignedTo,
    lastContact: new Date().toISOString().split('T')[0],
    tags: req.body.tags || [],
  };
  contacts.push(newContact);
  res.status(201).json(newContact);
});

// Update contact
router.put('/:id', (req, res) => {
  const index = contacts.findIndex(c => c.id === parseInt(req.params.id));
  if (index !== -1) {
    contacts[index] = { ...contacts[index], ...req.body };
    res.json(contacts[index]);
  } else {
    res.status(404).json({ error: 'Contact not found' });
  }
});

// Delete contact
router.delete('/:id', (req, res) => {
  const index = contacts.findIndex(c => c.id === parseInt(req.params.id));
  if (index !== -1) {
    contacts.splice(index, 1);
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'Contact not found' });
  }
});

module.exports = router;