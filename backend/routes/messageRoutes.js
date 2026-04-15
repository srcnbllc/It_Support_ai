const express = require('express');
const router = express.Router();
const { processMessage } = require('../core/responseEngine');

/**
 * Legacy API Bridge: /messages
 * Aligns the original API structure with the new Response Engine
 */
router.post('/', async (req, res) => {
  const { userId, message, user } = req.body; // Support both naming styles
  const finalUserId = userId || user || 'Guest';

  if (!message) {
    return res.status(400).json({ error: "Mesaj zorunludur." });
  }

  try {
    const userContext = {
      id: finalUserId,
      name: finalUserId === 'Guest' ? 'Misafir Kullanıcı' : finalUserId,
      department: 'Genel', // In production, fetch from userService
      role: 'User',
      history: []
    };

    const result = await processMessage(message, userContext);
    
    // Return formatted for legacy frontends if needed, or standardized
    return res.json({ 
      ...result,
      user: userContext.name
    });
    
  } catch (err) {
    console.error(`[MESSAGE ROUTE] Error: ${err.message}`);
    
    return res.json({ 
      reply: "Şu an teknik bir aksaklık yaşıyorum. Lütfen kısa süre sonra tekrar deneyin veya BT destek hattına ulaşın.", 
      error: true,
      layer: 0
    });
  }
});

module.exports = router;

