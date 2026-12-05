import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './AnalyticsDashboard.css';

function AnalyticsDashboard() {
  const [stats, setStats] = useState({
    totalContacts: 0,
    totalMessages: 0,
    totalCampaigns: 0,
    responseRate: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [contactsRes, messagesRes, campaignsRes] = await Promise.all([
          axios.get('/api/contacts?limit=1'),
          axios.get('/api/messages?limit=1'),
          axios.get('/api/campaigns')
        ]);

        setStats({
          totalContacts: contactsRes.data.total || 0,
          totalMessages: messagesRes.data.total || 0,
          totalCampaigns: campaignsRes.data.length || 0,
          responseRate: 0 // Calculate if needed
        });

        // Fetch recent messages for activity feed
        const recentMessages = await axios.get('/api/messages?limit=10');
        setRecentActivity(recentMessages.data.data || []);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString();
  };

  return (
    <div className="analytics-dashboard">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3>Total Contacts</h3>
            <p className="stat-value">{stats.totalContacts}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💬</div>
          <div className="stat-content">
            <h3>Total Messages</h3>
            <p className="stat-value">{stats.totalMessages}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📢</div>
          <div className="stat-content">
            <h3>Campaigns</h3>
            <p className="stat-value">{stats.totalCampaigns}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-content">
            <h3>Response Rate</h3>
            <p className="stat-value">{stats.responseRate}%</p>
          </div>
        </div>
      </div>

      <div className="activity-section">
        <h3>Recent Activity</h3>
        {loading ? (
          <p>Loading activity...</p>
        ) : recentActivity.length > 0 ? (
          <table className="activity-table">
            <thead>
              <tr>
                <th>Contact</th>
                <th>Direction</th>
                <th>Content</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentActivity.map(msg => (
                <tr key={msg.id}>
                  <td>{msg.contact?.name || msg.contact?.phone_number || 'Unknown'}</td>
                  <td>
                    <span className={`direction-badge ${msg.direction}`}>
                      {msg.direction}
                    </span>
                  </td>
                  <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {msg.content}
                  </td>
                  <td>{formatDate(msg.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty-state">No recent activity</p>
        )}
      </div>
    </div>
  );
}

export default AnalyticsDashboard;