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
    trigger_config: {},
    template_name: '',
    template_params: [],
    audience_filter: {}
  };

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

  const addCampaign = async () => {
    if (!newCampaign.name.trim()) return;

    try {
      const response = await axios.post('/api/campaigns', newCampaign);
      setCampaigns([...campaigns, response.data]);
      setNewCampaign({
        name: '',
        description: '',
        status: 'draft',
        trigger_type: 'manual',
        trigger_config: {},
        template_name: '',
        template_params: [],
      audience_filter: {};
    });
  };

  const handleSelect = (campaign) => {
    setSelectedCampaign(campaign);
  };

  return (
    <div className="campaign-management">
      <h3>Campaign Management</h3>
      <div className="campaign-card">
        <h3>{selectedCampaign ? 'Edit Campaign' : 'Create New Campaign'}</h3>
        <form className="campaign-form">
          <input
            type="text"
            name="name"
            placeholder="Campaign name"
            value={newCampaign.name}
            onChange={handleCampaignChange}
            placeholder="Enter campaign name"
            className="form-field"
          />
          <input
            type="text"
            name="description"
            placeholder="Description (optional)"
            value={newCampaign.description}
            onChange={handleCampaignChange}
            className="form-field"
          />

          <select
            name="status"
            value={newCampaign.status}
            onChange={e => handleCampaignChange(e.target)}
            className="form-field"
          >
            <option value="draft">Draft</option>
            <option value="active" selected={newCampaign.status === 'active'}>Active</option>
            <option value="paused" selected={newCampaign.status === 'paused'}>Paused</option>
            <option value="completed" selected={newCampaign.status === 'completed'}>Completed</option>
          </select>

          <div className="form-group">
            <label>Trigger Type</label>
            <select
              name="trigger_type"
              value={newCampaign.trigger_type}
              onChange={e => handleCampaignChange(e.target)}
              className="form-field"
            >
              <option value="manual" selected={newCampaign.trigger_type === 'manual'}>Manual</option>
              <option value="schedule" selected={newCampaign.trigger_type === 'schedule'}>Schedule</option>
              <option value="event" selected={newCampaign.trigger_type === 'event'}>Event</option>
            </select>
          </select>

          <div className="form-group">
            <label>Trigger Config</label>
            <input
              type="text"
              name="trigger_config"
              placeholder="JSON config (e.g., {\"delay\": 24, \"channel\": \"sms\"})"
              value={newCampaign.trigger_config}
              onChange={e => handleCampaignChange(e.target)}
              className="form-field"
            />
          </label>

          <div className="form-group">
            <label>Template Name</label>
            <input
              type="text"
              name="template_name"
              placeholder="Template name (optional)"
              value={newCampaign.template_name}
              onChange={e => handleCampaignChange(e.target)}
              className="form-field"
            />
          </label>

          <div className="form-group">
            <label>Template Parameters</label>
            <input
              type="text"
              name="template_params"
              placeholder="JSON array: [\"param1\", \"param2\"]"
              value={newCampaign.template_params}
              onChange={e => handleCampaignChange(e.target)}
              className="form-field"
            />
          </label>

          <div className="form-group">
            <label>Audience Filter</label>
            <input
              type="text"
              name="audience_filter"
              placeholder="JSON object (e.g., {\"country\": \"US\", \"age\": 25})"
              value={newCampaign.audience_filter}
              onChange={e => handleCampaignChange(e.target)}
              className="form-field"
            />
          </label>

          <button
            type="submit"
            className="btn btn-primary"
            onClick={addCampaign}
          >
            {selectedCampaign ? 'Update Campaign' : 'Create Campaign'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CampaignManagement;