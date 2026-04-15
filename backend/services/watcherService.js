const chokidar = require('chokidar');
const path = require('path');
const fs = require('fs');
const { ingestDocument } = require('./ragService');

/**
 * Watcher Service
 * Monitors the documents folder and automatically triggers RAG ingestion.
 * Enhances the "Self-Developing" capability of the AI.
 */
function initWatcher() {
    const docsDir = path.join(__dirname, '../../knowledge/documents');
    
    // Ensure directory exists
    if (!fs.existsSync(docsDir)) {
        fs.mkdirSync(docsDir, { recursive: true });
    }

    console.log(`[WATCHER] Monitoring knowledge base at: ${docsDir}`);

    // Initialize watcher
    const watcher = chokidar.watch(docsDir, {
        ignored: /(^|[\/\\])\../, // ignore dotfiles
        persistent: true,
        ignoreInitial: true, // Don't ingest everything on startup (done by ingestDocuments separately)
        awaitWriteFinish: {
            stabilityThreshold: 2000,
            pollInterval: 100
        }
    });

    watcher
        .on('add', filePath => {
            const fileName = path.basename(filePath);
            console.log(`[WATCHER] New document detected: ${fileName}. Learning...`);
            ingestDocument(filePath).catch(err => {
                console.error(`[WATCHER] Failed to ingest ${fileName}:`, err.message);
            });
        })
        .on('change', filePath => {
            const fileName = path.basename(filePath);
            console.log(`[WATCHER] Document updated: ${fileName}. Re-learning...`);
            ingestDocument(filePath).catch(err => {
                console.error(`[WATCHER] Failed to re-ingest ${fileName}:`, err.message);
            });
        })
        .on('unlink', filePath => {
            console.log(`[WATCHER] Document removed: ${path.basename(filePath)}.`);
            // In a production app, we'd also remove from vectorDB here.
        });

    return watcher;
}

module.exports = { initWatcher };
