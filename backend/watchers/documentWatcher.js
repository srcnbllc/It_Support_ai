const chokidar = require('chokidar');
const path = require('path');
const { ingestDocument } = require('../services/ragService');

const knowledgeDir = path.join(__dirname, '../../knowledge/documents');

/**
 * Document Watcher - Auto RAG System
 * Utilizes chokidar for scalable and non-blocking document monitoring.
 * Only re-indexes the SPECIFIC document that was added/changed.
 */
function initWatcher() {
  console.log(`[WATCHER] Monitoring knowledge base at: ${knowledgeDir}`);
  
  // Use debounce mechanism logically inside chokidar
  const watcher = chokidar.watch(knowledgeDir, {
    ignored: /(^|[\/\\])\../, // ignore hidden files
    persistent: true,
    awaitWriteFinish: {
      stabilityThreshold: 2000, // Waits 2 seconds after the last size change
      pollInterval: 100
    },
    ignoreInitial: true // Do not index everything on start (app.js does it once)
  });

  const handleDocumentUpdate = async (filePath) => {
    console.log(`[WATCHER] New or modified document detected: ${path.basename(filePath)}`);
    try {
      // Sadece değişen DOSYAYI indexle, her şeyi yeniden tarama!
      await ingestDocument(filePath, 'Genel');
      console.log(`[WATCHER] Document ${path.basename(filePath)} indexed successfully.`);
    } catch (err) {
      console.error(`[WATCHER] Index error for ${path.basename(filePath)}:`, err.message);
    }
  };

  watcher
    .on('add', handleDocumentUpdate)
    .on('change', handleDocumentUpdate)
    .on('error', error => console.error(`[WATCHER] Error: ${error}`));
}

module.exports = { initWatcher };
