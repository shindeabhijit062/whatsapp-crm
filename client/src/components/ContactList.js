import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './ContactList.css';

function ContactList() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const response = await axios.get('/api/contacts');
        setContacts(response.data);
      } catch (error) {
        console.error('Error fetching contacts:', error);
      } finally {
        setLoading(false);
      }
  }, []);

  const filteredContacts = contacts.filter(contact => {
    if (filter === '') return true;
    return (
      contact.name.toLowerCase().includes(filter.toLowerCase()) ||
      contact.phone.includes(filter)
  });

  return (
    <div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search contacts..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      {loading ? (
        <p>Loading contacts...</p>
      ) : (
        <table className="contacts-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Source</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map(contact => (
              <tr key={contact.id}>
                <td>{contact.name}</td>
                <td>{contact.phone}</td>
                <td>
                  <span className={`status-badge status-${contact.status}`}>
                    {contact.status}
                  </span>
                </td>
                <td>{contact.source}</td>
                <td>
                  <div className="actions">
                    <button className="btn btn-primary" onClick={() => console.log('View details')}">View</button>
                    <button className="btn btn-secondary" onClick={() => console.log('Call')}">Call</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ContactList;