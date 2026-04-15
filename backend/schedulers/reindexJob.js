/**
 * Reindex Job - Periodic Maintenance
 * Refreshes the vector store and cleans up stale memory
 */

const cron = require('node-cron');
const { searchRAG } = require('../services/ragService');
const { reloadCache: reloadFaq } = require('../services/faqService');
const { reloadCache: reloadUser } = require('../services/userService');

/**
 * Initialize all scheduled maintenance jobs
 */
function initScheduler() {
  console.log("[SCHEDULER] Periodic maintenance job initialized (Every 12 hours)");
  
  // Every 12 hours: Full re-sync and cache clearing
  cron.schedule('0 */12 * * *', async () => {
    try {
      console.log("[SCHEDULER] Starting periodic maintenance...");
      
      // 1. Refresh FAQ/User memory caches
      reloadFaq();
      reloadUser();
      
      // 2. Trigger dummy RAG search to keep index warm
      await searchRAG("test", "Genel");
      
      console.log("[SCHEDULER] Maintenance complete.");
    } catch (err) {
      console.error("[SCHEDULER] Maintenance Error:", err.message);
    }
  });
  
  // Every night at 03:00: Log cleanup (optional)
}

module.exports = { initScheduler };
