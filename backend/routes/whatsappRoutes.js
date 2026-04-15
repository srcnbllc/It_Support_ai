const express = require('express');
const router = express.Router();
const axios = require('axios');
const { buildContext, addToHistory } = require('../core/contextEngine');
const { classifyIntent } = require('./../core/intentEngine');
const { generateResponse } = require('./../core/responseEngine');
const { createTicket } = require('../services/ticketService');
const { logInteraction, logError } = require('../services/logService');

// Configuration placeholders for Meta (Facebook) WhatsApp Business API
const VERIFY_TOKEN = 'bt-support-verify-token-123'; 
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID || '1234567890';
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || 'YOUR_META_API_ACCESS_TOKEN';

router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('WhatsApp Webhook Verified!');
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }
  return res.status(400).send("Bad Request");
});

async function replyToWhatsApp(phoneNumber, message) {
  try {
    // Meta API call (Mocked if token is default)
    if (WHATSAPP_TOKEN === 'YOUR_META_API_ACCESS_TOKEN') {
      console.log(`[WhatsApp Mock] Sending to ${phoneNumber}: ${message}`);
      return;
    }
    await axios.post(`https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_ID}/messages`, {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: phoneNumber,
      type: 'text',
      text: { body: message }
    }, {
      headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` }
    });
  } catch (err) {
    const errorMsg = (err.response && err.response.data && err.response.data.error) ? err.response.data.error.message : err.message;
    logError("Failed to reply on WhatsApp: " + errorMsg);
  }
}

router.post('/webhook', async (req, res) => {
  const body = req.body;

  if (body.object && body.object === 'whatsapp_business_account') {
    if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages && body.entry[0].changes[0].value.messages[0]) {
      const messageObj = body.entry[0].changes[0].value.messages[0];
      const incomingNumber = messageObj.from; // GSM number
      const textMessage = messageObj.text.body;
      
      try {
        // 1. Build Enterprise Context (Personalized/Department-aware)
        const context = await buildContext(incomingNumber, 'whatsapp');
        
        // 2. Classify Intent (Layered Architecture)
        const intentResult = await classifyIntent(textMessage, context);
        
        // 3. Generate Layered AI Response (Personalized)
        const aiResult = await generateResponse(textMessage, intentResult, context);
        
        if (aiResult.success && aiResult.reply) {
          // Log and Update History
          logInteraction(context.name, textMessage, aiResult.reply, intentResult.source, aiResult.layer <= 2, aiResult.layer);
          addToHistory(incomingNumber, textMessage, aiResult.reply, aiResult.layer);
          
          await replyToWhatsApp(incomingNumber, aiResult.reply);
          return res.status(200).send('EVENT_RECEIVED');
        }
        
        throw new Error("Otomatik çözüm bulunamadı.");

      } catch (e) {
        // Fallback: Create Ticket
        const context = await buildContext(incomingNumber, 'whatsapp');
        const intentResult = await classifyIntent(textMessage, context);
        const ticket = createTicket(context.name, textMessage, intentResult.source || 'Genel', ["WhatsApp Escalation", e.message]);
        
        const escalationMessage = `Sayın ${context.name}, üzgünüz bu sorunu otomatik olarak çözemedik. Destek talebiniz #${ticket ? ticket.id : 'N/A'} numarası ile BT ekibine iletilmiştir.`;
        
        logError("WhatsApp Logic Exception: " + e.message);
        await replyToWhatsApp(incomingNumber, escalationMessage);
      }
    }
    return res.status(200).send('EVENT_RECEIVED');
  }
  return res.sendStatus(404);
});

module.exports = router;

