const axios = require('axios');
const path = require('path');
const fs = require('fs');

class WhatsAppService {
  constructor() {
    this.apiUrl = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
    this.phoneId = process.env.WHATSAPP_PHONE_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  }

  async sendMessage(to, message) {
    if (!this.phoneId || !this.accessToken) {
      console.warn('WhatsApp API not configured - running in demo mode');
      return { success: true, messageId: 'demo-' + Date.now() };
    }

    try {
      const response = await axios.post(
        `${this.apiUrl}/${this.phoneId}/messages`,
        {
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: message },
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true, messageId: response.data.messages[0].id };
    } catch (error) {
      console.error('WhatsApp send error:', error.response?.data || error.message);
      return { success: false, error: error.message };
    }
  }

  async sendTemplate(to, templateName, languageCode = 'en', parameters = []) {
    if (!this.phoneId || !this.accessToken) {
      console.warn('WhatsApp API not configured - running in demo mode');
      return { success: true, messageId: 'demo-template-' + Date.now() };
    }

    try {
      const components = parameters.length > 0 ? [
        {
          type: 'body',
          parameters: parameters.map((param) => ({ type: 'text', text: param })),
        },
      ] : [];

      const response = await axios.post(
        `${this.apiUrl}/${this.phoneId}/messages`,
        {
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: templateName,
            language: { code: languageCode },
            components,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true, messageId: response.data.messages[0].id };
    } catch (error) {
      console.error('WhatsApp template send error:', error.response?.data || error.message);
      return { success: false, error: error.message };
    }
  }

  async sendMedia(to, mediaType, mediaUrl, caption = '') {
    if (!this.phoneId || !this.accessToken) {
      return { success: true, messageId: 'demo-media-' + Date.now() };
    }

    try {
      const response = await axios.post(
        `${this.apiUrl}/${this.phoneId}/messages`,
        {
          messaging_product: 'whatsapp',
          to,
          type: mediaType,
          [mediaType]: { link: mediaUrl, caption },
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true, messageId: response.data.messages[0].id };
    } catch (error) {
      console.error('WhatsApp media send error:', error.response?.data || error.message);
      return { success: false, error: error.message };
    }
  }

  async markAsRead(messageId) {
    if (!this.phoneId || !this.accessToken) return { success: true };

    try {
      await axios.post(
        `${this.apiUrl}/${this.phoneId}/messages`,
        {
          messaging_product: 'whatsapp',
          status: 'read',
          message_id: messageId,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return { success: true };
    } catch (error) {
      console.error('WhatsApp mark read error:', error.message);
      return { success: false, error: error.message };
    }
  }

  async getTemplates() {
    if (!this.phoneId || !this.accessToken) return [];

    try {
      const response = await axios.get(
        `${this.apiUrl}/${this.phoneId}/message_templates`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );
      return response.data.data || [];
    } catch (error) {
      console.error('WhatsApp get templates error:', error.message);
      return [];
    }
  }
}

module.exports = new WhatsAppService();