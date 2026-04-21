require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Internal Modules
const { processMessage } = require('./core/responseEngine');
const { buildContext, addToHistory } = require('./core/contextEngine');
const { initWatcher } = require('./watchers/documentWatcher');
const { initScheduler } = require('./schedulers/ragScheduler');
const { connectDB } = require('./database/index');
const adminRoutes = require('./routes/adminRoutes');
const messageRoutes = require('./routes/messageRoutes');
const authRoutes = require('./routes/authRoutes');
const webhookRoutes = require('./routes/webhookRoutes');

// App Initialization
const app = express();
const PORT = process.env.PORT || 3000;

// Connect to Database
connectDB();

// Middleware
const { auth } = require('./middleware/auth');
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.url}`);
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

// AUTH & WEBHOOK ROUTES
app.use('/api', authRoutes); // /api/login
app.use('/api/webhooks', webhookRoutes);
/**
 * CORE API: Main Chat Entry Point
 */
app.post('/api/chat', async (req, res) => {
  const { message, userId } = req.body;
  
  if (!message) return res.status(400).json({ error: "Mesaj boş olamaz." });

  try {
    // 1. LDAP (Web) veya default Context oluştur ve hafızayı çek
    const activeUserId = userId || 'LDAP-101'; // Varsayılan olarak Ahmet Yılmaz'ı seçecek
    const userContext = await buildContext(activeUserId, 'web');

    // 2. Hafızaya şimdiki kullanıcı mesajını ekle
    addToHistory(activeUserId, 'user', message);

    // 3. LLM Cevabını Üret
    const result = await processMessage(message, userContext);

    // 4. Asistan cevabını da hafızaya kaydet ki bir sonraki soruda bağlam (Context) kopmasın
    if (result && result.reply) {
       addToHistory(activeUserId, 'assistant', result.reply);
    }

    res.json(result);
  } catch (err) {
    console.error("[APP] Chat Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/**
 * HISTORY API: Fetch persistent chat history for a user
 */
const { getHistory } = require('./core/contextEngine');
app.get('/api/chat/history/:userId', async (req, res) => {
  try {
    const history = getHistory(req.params.userId || 'LDAP-101');
    res.json(history.map(h => ({
        role: h.role,
        text: h.content,
        timestamp: h.timestamp
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * STREAMING API: Server-Sent Events (SSE)
 */
const { processMessageStream } = require('./core/responseEngine');
app.get('/api/chat-stream', async (req, res) => {
  const { message, userId } = req.query;
  if (!message) return res.status(400).send("No message");

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const activeUserId = userId || 'LDAP-101';
  const userContext = await buildContext(activeUserId, 'web');
  addToHistory(activeUserId, 'user', message);

  let fullReply = "";
  try {
    await processMessageStream(message, userContext, (chunk) => {
       if (chunk.token) fullReply += chunk.token;
       res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    });
    
    if (fullReply) addToHistory(activeUserId, 'assistant', fullReply);
    res.end();
  } catch (err) {
    console.error("[STREAM ERR]", err.message);
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

/**
 * FEEDBACK API: Log user likes/dislikes
 */
const { logFeedback } = require('./services/logService');
app.post('/api/feedback', async (req, res) => {
  try {
    const success = logFeedback(req.body);
    if (success) res.json({ message: "Geri bildiriminiz için teşekkürler!" });
    else throw new Error("Geri bildirim kaydedilemedi.");
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Routes
app.use('/admin', adminRoutes);
app.use('/messages', messageRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(`[GLOBAL ERROR] ${err.stack}`);
  res.status(500).json({ error: "Sunucu tarafında beklenmedik bir hata oluştu." });
});

// Initialize Components
initWatcher();
initScheduler();

// Initial RAG Ingestion
const { ingestDocuments } = require('./services/ragService');
ingestDocuments().then(() => {
    console.log("[APP] Initial RAG indexing completed.");
}).catch(err => {
    console.error("[APP] Initial RAG indexing failed:", err.message);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[UNHANDLED REJECTION] Reason:', reason);
});

// SPA Catch-all: Route all other requests to React's index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


app.listen(PORT, '0.0.0.0', () => {
    console.log(`==================================================`);
    console.log(`🚀 Boğaziçi-AI Enterprise Engine Active`);
    console.log(`📡 Port: ${PORT}`);
    console.log(`==================================================`);
});

module.exports = app;
