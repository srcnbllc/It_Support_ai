const fs = require('fs');
const path = require('path');
const axios = require('axios');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const xlsx = require('xlsx');
const config = require('../../config/config.json');
const { triggerAutoLearning } = require('./autoLearner');

const VECTOR_STORE_FILE = path.join(__dirname, '../../knowledge/vector_store.json');
const DOCUMENTS_DIR = path.join(__dirname, '../../knowledge/documents');

// Utility to calculate cosine similarity between two numeric vectors
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Ping Ollama to fetch mathematical representation of text
async function getEmbedding(text) {
  try {
    const res = await axios.post('http://localhost:11434/api/embeddings', {
      model: 'nomic-embed-text',
      prompt: text
    }, { timeout: 180000 }); // 180s timeout for embeddings (CPU optimization)
    return res.data.embedding;
  } catch (err) {
    console.error("[RAG] Embedding generation failed or timed out:", err.message);
    return null;
  }
}

let vectorDB = null;

// ─── Global RAG Status Tracker ──────────────────────────────────────────────
const ragStatus = {
  isProcessing: false,
  currentFile: null,
  processedFiles: 0,
  totalFiles: 0,
  lastUpdated: null,
  message: 'Hazır',
  errors: []
};

function getRagStatus() { return { ...ragStatus }; }

function setRagStatus(updates) {
  Object.assign(ragStatus, updates, { lastUpdated: new Date().toISOString() });
}

/**
 * Load Vector DB into memory (Lazy Loading)
 */
function getVectorDB() {
  if (vectorDB) return vectorDB;
  
  if (fs.existsSync(VECTOR_STORE_FILE)) {
    try {
      const data = fs.readFileSync(VECTOR_STORE_FILE, 'utf8');
      vectorDB = JSON.parse(data || '[]');
      console.log(`[RAG] Loaded ${vectorDB.length} vector chunks into memory.`);
    } catch (err) {
      console.error("[RAG] Failed to load vector store from JSON:", err.message);
      vectorDB = [];
    }
  } else {
    vectorDB = [];
  }
  return vectorDB;
}

/**
 * Perform a Hybrid RAG search (Vector similarity + Keyword matching)
 */
async function searchRAG(query, department = 'Genel', topK = 3) {
  const queryEmbedding = await getEmbedding(query);
  if (!queryEmbedding) return { context: "", confidence: 0 };

  const store = getVectorDB();
  if (!store || store.length === 0) return { context: "", confidence: 0 };

  // Anahtar kelimeleri çıkar (basit yaklaşım)
  const keywords = query.toLowerCase().split(' ').filter(word => word.length > 3);

  const results = store.map(function(doc) {
    const vectorScore = cosineSimilarity(queryEmbedding, doc.embedding);
    
    // Keyword Matching (Simple frequency check)
    let keywordScore = 0;
    const docLower = doc.text.toLowerCase();
    keywords.forEach(kw => {
      if (docLower.includes(kw)) keywordScore += 0.15; // Her anahtar kelime için bonus
    });

    // Hibrit skor: %70 Vektör + %30 Keyword (Maksimum 1.0 olacak şekilde normalize edilebilir)
    const hybridScore = (vectorScore * 0.7) + (Math.min(keywordScore, 0.3));

    return {
      text: doc.text,
      source: doc.source,
      similarity: hybridScore,
      department: doc.department || 'Genel'
    };
  }).sort(function(a, b) { return b.similarity - a.similarity; });

  // Filter by department and similarity threshold
  const filtered = results.filter(function(r) { 
    const isRelevant = r.department === 'Genel' || r.department === department || department === 'BT';
    return isRelevant && r.similarity > 0.40; 
  }).slice(0, topK);

  const context = filtered.map(function(r) { return "[Kaynak: " + r.source + "]\n" + r.text; }).join('\n\n');
  
  // Ortalama güven skoru (0-1 arası)
  const avgConfidence = filtered.length > 0 
    ? filtered.reduce((acc, curr) => acc + curr.similarity, 0) / filtered.length
    : 0;

  return { context, confidence: avgConfidence };
}

/**
 * Ingest a single document into the vector store
 */
async function ingestDocument(filePath, department = 'Genel') {
  const fileName = path.basename(filePath);
  let fullText = "";

  try {
    if (fileName.endsWith('.pdf')) {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);
      fullText = data.text;
    } else if (fileName.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ path: filePath });
      fullText = result.value;
    } else if (fileName.endsWith('.txt')) {
      fullText = fs.readFileSync(filePath, 'utf8');
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.csv')) {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(sheet);
      
      // Her satırı anlamlı bir cümleye dönüştür (AI daha iyi anlasın diye)
      fullText = data.map(row => {
        return Object.entries(row)
          .map(([key, value]) => `${key}: ${value}`)
          .join(', ');
      }).join('\n\n');
      
      console.log(`[RAG] Excel/CSV processed: ${data.length} rows found in ${fileName}`);
    } else {
      console.warn(`[RAG] Unsupported file type: ${fileName}`);
      return;
    }
  } catch (err) {
    console.error(`[RAG] Error reading file ${fileName}:`, err.message);
    return;
  }

  // Kendi kendini eğiten asistan modülünü tetikle (Non-blocking arka plan işlemi)
  if (fullText && fullText.trim().length > 100) {
    triggerAutoLearning(fullText, fileName).catch(e => console.error("[RAG] AutoLearning Tetikleme Hatası:", e));
  }

  // Profesyonel RAG (Örtüşmeli Bölme - Semantic Overlapping) Algoritması (CPU Optimize)
  function chunkTextWithOverlap(text, chunkSize = 350, overlap = 100) {
    if (!text) return [];
    
    // Gürültüyü temizle
    const cleanText = text.replace(/[\r\n]+/g, '\n').replace(/\s{2,}/g, ' ');
    
    const tokenChunks = [];
    let i = 0;
    while (i < cleanText.length) {
      let end = i + chunkSize;
      // Cümle bitişi arama
      if (end < cleanText.length) {
         const nextPeriod = cleanText.indexOf('. ', end - 100);
         if (nextPeriod !== -1 && nextPeriod < end + 200) {
            end = nextPeriod + 1;
         }
      }
      const segment = cleanText.substring(i, end).trim();
      if (segment.length > 30) tokenChunks.push(segment);
      
      // İlerleme kaydet (sonsuz döngüden kaçın)
      if (end >= cleanText.length) break;
      i = end - overlap;
    }
    return tokenChunks;
  }

  const chunks = chunkTextWithOverlap(fullText);
  const store = getVectorDB();
  
  // Remove existing entries for this file to avoid duplicates
  const filteredStore = store.filter(d => d.source !== fileName);
  
  console.log(`[RAG] Processing ${fileName} (Semantik Örtüşmeli ${chunks.length} parça)...`);
  
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = await getEmbedding(chunk);
    if (embedding) {
      filteredStore.push({ 
        text: chunk, 
        embedding: embedding, 
        source: fileName, 
        department: department,
        timestamp: new Date().toISOString()
      });
    }
  }

  vectorDB = filteredStore;
  fs.writeFileSync(VECTOR_STORE_FILE, JSON.stringify(vectorDB));
  console.log(`[RAG] Vector Database updated with ${fileName}. Total chunks: ${vectorDB.length}`);
}

/**
 * Ingest PDF, Word and TXT documents into vector knowledge (Full Re-index)
 */
async function ingestDocuments() {
  if (!fs.existsSync(DOCUMENTS_DIR)) fs.mkdirSync(DOCUMENTS_DIR, {recursive: true});
  const files = fs.readdirSync(DOCUMENTS_DIR).filter(function(f) { 
    return f.endsWith('.txt') || f.endsWith('.pdf') || f.endsWith('.docx'); 
  });
  
  setRagStatus({ isProcessing: true, processedFiles: 0, totalFiles: files.length, message: `${files.length} dosya indeksleniyor...`, errors: [] });
  console.log("[RAG] Starting full ingestion for " + files.length + " files...");
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    setRagStatus({ currentFile: file, processedFiles: i, message: `İşleniyor: ${file} (${i+1}/${files.length})` });
    const filePath = path.join(DOCUMENTS_DIR, file);
    await ingestDocument(filePath);
    setRagStatus({ processedFiles: i + 1 });
  }

  setRagStatus({ isProcessing: false, currentFile: null, message: `Tamamlandı. ${files.length} dosya, ${vectorDB ? vectorDB.length : 0} chunk indekslendi.` });
  console.log("[RAG] Full re-index completed. Total chunks: " + (vectorDB ? vectorDB.length : 0));
}

/**
 * Background (non-blocking) ingestion for specific files.
 * Returns immediately — embedding runs async in background.
 */
function ingestDocumentsBackground(fileNames = [], department = 'Genel') {
  if (ragStatus.isProcessing) {
    console.log("[RAG] Already processing, queueing after current job...");
  }
  
  // Fire & forget — wrap in setImmediate so HTTP response can be sent first
  setImmediate(async () => {
    setRagStatus({ isProcessing: true, processedFiles: 0, totalFiles: fileNames.length, errors: [], message: `${fileNames.length} yeni dosya kuyruğa alındı...` });
    console.log(`[RAG] Background ingestion started for: ${fileNames.join(', ')}`);
    
    for (let i = 0; i < fileNames.length; i++) {
      const file = fileNames[i];
      const filePath = path.join(DOCUMENTS_DIR, file);
      setRagStatus({ currentFile: file, processedFiles: i, message: `Yapay Zeka Okuyor: ${file} (${i+1}/${fileNames.length})` });
      try {
        await ingestDocument(filePath, department);
        setRagStatus({ processedFiles: i + 1 });
      } catch (err) {
        console.error(`[RAG] BG Error on ${file}:`, err.message);
        ragStatus.errors.push({ file, error: err.message });
      }
    }

    setRagStatus({ isProcessing: false, currentFile: null, message: `Hazır. ${fileNames.length} dosya işlendi, ${vectorDB ? vectorDB.length : 0} toplam chunk.` });
    console.log("[RAG] Background ingestion complete.");
  });
}

module.exports = { searchRAG, ingestDocuments, ingestDocument, ingestDocumentsBackground, getRagStatus };
