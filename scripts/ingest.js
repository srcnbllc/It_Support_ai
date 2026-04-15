const { ingestDocuments } = require('../backend/services/ragService');

console.log('🚀 Starting System RAG Knowledge Base Integration...');
ingestDocuments().then(() => {
  console.log('✅ Ingestion Completed! You can now start the express proxy.');
}).catch((err) => {
  console.error('❌ Ingestion Trigger Failed:', err.message);
});
