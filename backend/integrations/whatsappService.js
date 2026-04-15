/**
 * WhatsApp Integration Service
 * Handles Meta WhatsApp Business API communication
 */

const axios = require('axios');
const config = require('../../config/config.json');

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || config.whatsappToken;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_ID || config.whatsappPhoneId;

/**
 * Send a text message via WhatsApp
 */
async function sendMessage(to, text) {
  if (!WHATSAPP_TOKEN || WHATSAPP_TOKEN === 'YOUR_META_API_ACCESS_TOKEN') {
    console.log(`[WhatsApp Mock] To: ${to} | Msg: ${text}`);
    return { success: true, mock: true };
  }

  try {
    const url = `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`;
    const response = await axios.post(url, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: to,
      type: "text",
      text: { body: text }
    }, {
      headers: { 'Authorization': `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' }
    });

    return { success: true, messageId: (response.data && response.data.messages && response.data.messages[0]) ? response.data.messages[0].id : null };
  } catch (err) {
    console.error("[WhatsApp] Send Error:", (err.response && err.response.data) ? err.response.data : err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Send a template message (For enterprise notifications)
 */
async function sendTemplate(to, templateName, components = []) {
  if (!WHATSAPP_TOKEN) return { success: false, error: "No token" };

  try {
    const url = `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`;
    await axios.post(url, {
      messaging_product: "whatsapp",
      to: to,
      type: "template",
      template: {
        name: templateName,
        language: { code: "tr" },
        components: components
      }
    }, {
      headers: { 'Authorization': `Bearer ${WHATSAPP_TOKEN}` }
    });
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

module.exports = { sendMessage, sendTemplate };
