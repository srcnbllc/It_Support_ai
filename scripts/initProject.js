const { ingestDocuments } = require('../backend/services/ragService');
const fs = require('fs');
const path = require('path');

async function init() {
  console.log("🚀 BT Support AI PROJE BAŞLATILIYOR...");
  
  // Ensure directories exist
  const dirs = ['logs', 'knowledge/documents', 'backend/public/admin'];
  dirs.forEach(d => {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
    }
  });

  console.log("📦 Dökümanlar indeksleniyor (Bu işlem Ollama gerektirir)...");
  try {
    await ingestDocuments();
    console.log("✅ İndeksleme başarılı.");
  } catch (err) {
    console.warn("⚠️ İndeksleme sırasında hata (Ollama kapalı olabilir):", err.message);
  }

  console.log("\nProje Hazır! 'npm start' ile sistemi başlatabilirsiniz.");
}

init();
