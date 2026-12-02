import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './ContactList.css';

function ContactList({ onContactSelect }) {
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
    };

    fetchContacts();
  }, []);

  const filteredContacts = contacts.filter(contact => {
    if (filter === '') return true;
    return (
      (contact.name && contact.name.toLowerCase().includes(filter.toLowerCase())) ||
      (contact.phone_number && contact.phone_number.includes(filter))
    );
  });

  const handleContactClick = (contact) => {
    if (onContactSelect) {
      onContactSelect(contact);
    }
  };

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
            {filteredContacts.map(contact => (
              <tr key={contact.id} onClick={() => handleContactClick(contact)} className="contact-row">
                <td>{contact.name || 'N/A'}</td>
                <td>{contact.phone_number}</td>
                <td>
                  <span className={`status-badge status-${contact.status}`}>
                    {contact.status}
                  </span>
                </td>
                <td>{contact.source}</td>
                <td>
                  <div className="actions">
                    <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); handleContactClick(contact); }}>View</button>
                    <button className="btn btn-secondary" onClick={(e) => { e.stopPropagation(); console.log('Call', contact.phone_number); }}>Call</button>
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