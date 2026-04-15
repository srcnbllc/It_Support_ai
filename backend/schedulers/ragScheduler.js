const cron = require('node-cron');
const { ingestDocuments } = require('../services/ragService');

/**
 * Initializes CRON jobs for background document ingestion.
 * Runs at 07:00, 12:30, and 20:00 every day.
 */
function initScheduler() {
  console.log('[SCHEDULER] Auto-RAG scheduler initialized (07:00, 12:30, 20:00).');

  // Trigger function
  const scheduledTask = () => {
    console.log(`[SCHEDULER] Periodic RAG ingestion started at ${new Date().toLocaleString()}`);
    // Runs async in background
    ingestDocuments().catch(err => {
      console.error('[SCHEDULER] Error running periodic RAG ingestion:', err.message);
    });
  };

  // Morning scan (07:00)
  cron.schedule('0 7 * * *', scheduledTask);
  
  // Noon scan (12:30)
  cron.schedule('30 12 * * *', scheduledTask);

  // Evening scan (20:00)
  cron.schedule('0 20 * * *', scheduledTask);
}

module.exports = { initScheduler };
