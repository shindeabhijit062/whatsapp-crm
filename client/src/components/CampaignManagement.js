import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './CampaignManagement.css';

function CampaignManagement() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    status: 'draft',
    trigger_type: 'manual',
    trigger_config: '',
    template_name: '',
    template_params: '',
    audience_filter: ''
  });

  const [selectedCampaign, setSelectedCampaign] = useState(null);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await axios.get('/api/campaigns');
        setCampaigns(response.data);
      } catch (error) {
        console.error('Error fetching campaigns:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCampaigns();
  }, []);

  const handleCampaignChange = (e) => {
    setNewCampaign({ ...newCampaign, [e.target.name]: e.target.value });
  };

  const addCampaign = async (e) => {
    e.preventDefault();
    if (!newCampaign.name.trim()) return;

    try {
      const response = await axios.post('/api/campaigns', newCampaign);
      setCampaigns([...campaigns, response.data]);
      setNewCampaign({
        name: '',
        description: '',
        status: 'draft',
        trigger_type: 'manual',
        trigger_config: '',
        template_name: '',
        template_params: '',
        audience_filter: ''
      });
      setSelectedCampaign(null);
    } catch (error) {
      console.error('Error creating campaign:', error);
    }
  };

  return (
    <div className="campaign-management">
      <div className="campaign-card">
        <h3>{selectedCampaign ? 'Edit Campaign' : 'Create New Campaign'}</h3>
        <form className="campaign-form" onSubmit={addCampaign}>
          <div className="form-group">
            <label>Campaign Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter campaign name"
              value={newCampaign.name}
              onChange={handleCampaignChange}
              className="form-field"
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <input
              type="text"
              name="description"
              placeholder="Description (optional)"
              value={newCampaign.description}
              onChange={handleCampaignChange}
              className="form-field"
            />
          </div>

          <div className="form-group">
            <label>Status</label>
            <select
              name="status"
              value={newCampaign.status}
              onChange={handleCampaignChange}
              className="form-field"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="form-group">
            <label>Trigger Type</label>
            <select
              name="trigger_type"
              value={newCampaign.trigger_type}
              onChange={handleCampaignChange}
              className="form-field"
            >
              <option value="manual">Manual</option>
              <option value="schedule">Schedule</option>
              <option value="event">Event</option>
            </select>
          </div>

          <div className="form-group">
            <label>Template Name</label>
            <input
              type="text"
              name="template_name"
              placeholder="Template name (optional)"
              value={newCampaign.template_name}
              onChange={handleCampaignChange}
              className="form-field"
            />
          </div>

          <button type="submit" className="btn btn-primary">
            {selectedCampaign ? 'Update Campaign' : 'Create Campaign'}
          </button>
        </form>
      </div>

      <div className="campaign-list-section" style={{ marginTop: '2rem' }}>
        <h3>Existing Campaigns ({campaigns.length})</h3>
        {loading ? (
          <p>Loading campaigns...</p>
        ) : (
          <table className="contacts-table" style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>Trigger</th>
                <th>Template</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map(camp => (
                <tr key={camp.id}>
                  <td>{camp.name}</td>
                  <td><span className={`status-badge status-${camp.status}`}>{camp.status}</span></td>
                  <td>{camp.trigger_type}</td>
                  <td>{camp.template_name || 'None'}</td>
                </tr>
              ))}
              {campaigns.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', color: '#64748b' }}>No campaigns found</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default CampaignManagement;