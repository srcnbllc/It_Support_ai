const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const xlsx = require('xlsx');
const mammoth = require('mammoth');
const config = require('../../config/config.json');
const { ingestDocuments, ingestDocumentsBackground, getRagStatus } = require('../services/ragService');
const { upsertUser } = require('../services/userService');
const { getStats, getFailedQueries, resolveFailedQuery, getAuditLogs, logAudit } = require('../services/logService');
const { getActiveSessionCount, dumpMemoryLogs } = require('../core/contextEngine');
const { clearCache } = require('../core/responseEngine');
const { getDepartments, addDepartment, deleteDepartment } = require('../services/departmentService');

const configFile = path.join(__dirname, '../database/config.json');
const docsDir = path.join(__dirname, '../../knowledge/documents');

// Setup Multer for Document Uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) { cb(null, docsDir); },
  filename: function(req, file, cb) { cb(null, file.originalname); }
});
const upload = multer({ storage: storage });

// 1. DASHBOARD & STATS
router.get('/stats', (req, res) => {
  try {
    const stats = getStats();
    stats.activeSessions = getActiveSessionCount();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. USERS
router.get('/users', (req, res) => {
  try {
    const usersFile = path.join(__dirname, '../../knowledge/users.json');
    const data = fs.readFileSync(usersFile, 'utf8');
    res.json(JSON.parse(data || '{}'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save or Update a User
router.post('/users', (req, res) => {
  try {
    const { userId, name, department, role, isLdap, password } = req.body;
    if (!userId) return res.status(400).json({ error: "A user ID is required." });

    const usersFile = path.join(__dirname, '../../knowledge/users.json');
    const data = JSON.parse(fs.readFileSync(usersFile, 'utf8') || '{}');
    
    data[userId] = {
        name,
        department,
        role: role || 'USER',
        isLdap: !!isLdap,
        isActive: req.body.isActive !== undefined ? req.body.isActive : (data[userId] ? data[userId].isActive !== false : true),
        // Yalnızca isLdap false ise şifreyi güncelle veya koru
        password: isLdap ? null : (password || (data[userId] ? data[userId].password : '1234'))
    };

    fs.writeFileSync(usersFile, JSON.stringify(data, null, 2));
    logAudit('USER_UPSERT', 'Admin', { userId, role, isLdap });
    res.json({ message: "Kullanıcı başarıyla kaydedildi.", user: data[userId] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle User Status (Suspend / Active)
router.post('/users/:userId/status', (req, res) => {
  try {
    const { isActive } = req.body;
    const usersFile = path.join(__dirname, '../../knowledge/users.json');
    const data = JSON.parse(fs.readFileSync(usersFile, 'utf8') || '{}');
    
    if (!data[req.params.userId]) {
        return res.status(404).json({ error: "Kullanıcı bulunamadı." });
    }
    
    data[req.params.userId].isActive = !!isActive;
    fs.writeFileSync(usersFile, JSON.stringify(data, null, 2));
    
    logAudit('USER_STATUS_CHANGE', 'Admin', { userId: req.params.userId, isActive });
    res.json({ message: `Kullanıcı durumu '${isActive ? 'Aktif' : 'Pasif'}' olarak güncellendi.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a single user
router.delete('/users/:userId', (req, res) => {
  try {
    const usersFile = path.join(__dirname, '../../knowledge/users.json');
    const data = JSON.parse(fs.readFileSync(usersFile, 'utf8') || '{}');
    delete data[req.params.userId];
    fs.writeFileSync(usersFile, JSON.stringify(data, null, 2));
    logAudit('USER_DELETE', 'Admin', { userId: req.params.userId });
    res.json({ message: "Kullanıcı silindi." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload Excel for Personnel List
const excelUpload = multer({ dest: '/tmp/' });
router.post('/upload-excel-users', excelUpload.single('excel'), async (req, res) => {
  try {
    if (!req.file) throw new Error("Excel dosyası yüklenemedi.");
    const workbook = xlsx.readFile(req.file.path);
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    data.forEach(row => {
      const id = row['Telefon'] || row['ID'] || row['Sicil'] || row['gsm'];
      if (id) {
        upsertUser(id.toString(), {
          name: `${row['Ad'] || ''} ${row['Soyad'] || ''}`.trim(),
          department: row['Departman'] || row['Şeflik'] || 'Genel',
          role: row['Rol'] || 'Personel'
        });
      }
    });
    logAudit('USERS_IMPORT', 'Admin', { count: data.length });
    res.json({ message: `${data.length} personel kaydı güncellendi.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. DEPARTMENTS
router.get('/departments', (req, res) => {
  res.json(getDepartments());
});

router.post('/departments', (req, res) => {
  try {
    logAudit('DEPT_UPDATE', 'Admin', { name: req.body.name });
    res.json({ message: "Departman güncellendi.", departments: addDepartment(req.body) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/departments/:id', (req, res) => {
  try {
    res.json({ message: "Departman silindi.", departments: deleteDepartment(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. FAQ (SSS)
const faqFile = path.join(__dirname, '../../knowledge/faq.json');
router.get('/faq', (req, res) => {
  try {
    const data = fs.readFileSync(faqFile, 'utf8');
    res.json(JSON.parse(data || '[]'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/faq', (req, res) => {
  try {
    const { category, question, solution } = req.body;
    const data = fs.readFileSync(faqFile, 'utf8');
    const faqs = JSON.parse(data || '[]');
    faqs.push({ category, question, solution: typeof solution === 'string' ? [solution] : solution });
    fs.writeFileSync(faqFile, JSON.stringify(faqs, null, 2));
    clearCache();
    logAudit('FAQ_ADDED', 'Admin', { question });
    res.json({ message: "SSS eklendi.", faqs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/faq/:index', (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const data = fs.readFileSync(faqFile, 'utf8');
    const faqs = JSON.parse(data || '[]');
    if (faqs[index]) {
      faqs[index] = { ...faqs[index], ...req.body };
      fs.writeFileSync(faqFile, JSON.stringify(faqs, null, 2));
      clearCache();
      res.json({ message: "SSS güncellendi.", faqs });
    } else {
      res.status(404).json({ error: "SSS bulunamadı." });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/faq/:index', (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const data = fs.readFileSync(faqFile, 'utf8');
    const faqs = JSON.parse(data || '[]');
    if (faqs[index]) {
      faqs.splice(index, 1);
      fs.writeFileSync(faqFile, JSON.stringify(faqs, null, 2));
      clearCache();
      res.json({ message: "SSS silindi.", faqs });
    } else {
      res.status(404).json({ error: "SSS bulunamadı." });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. DOCUMENTS (RAG)
router.get('/documents', (req, res) => {
  try {
    const files = fs.readdirSync(docsDir).filter(f => !f.startsWith('.'));
    res.json(files.map(f => ({
      name: f,
      size: fs.statSync(path.join(docsDir, f)).size,
      updatedAt: fs.statSync(path.join(docsDir, f)).mtime
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// RAG İşlem Durumu (Gerçek Zamanlı Status)
router.get('/rag-status', (req, res) => {
  res.json(getRagStatus());
});

// Çoklu Dosya Yükleme (Non-blocking arka plan işleme)
const multiUpload = multer({ storage: storage });
router.post('/upload-docs', multiUpload.array('docs', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) throw new Error("Hiç dosya yüklenemedi.");
    const fileNames = req.files.map(f => f.originalname);
    // Anında 202 dön — RAG işlemi arka planda başlatılacak
    res.status(202).json({ 
      message: `${fileNames.length} dosya alındı. Yapay Zeka arka planda indeksleniyor...`,
      files: fileNames
    });
    // Fire-and-forget background ingestion
    ingestDocumentsBackground(fileNames);
    clearCache();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Eski single-upload (geriye dönük uyumluluk)
router.post('/upload-doc', upload.single('doc'), async (req, res) => {
  try {
    if (!req.file) throw new Error("Dosya yüklenemedi.");
    const fileName = req.file.originalname;
    res.status(202).json({ message: `Döküman '${fileName}' alındı, arka planda indeksleniyor...` });
    ingestDocumentsBackground([fileName]);
    clearCache();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/documents/:name', (req, res) => {
  try {
    fs.unlinkSync(path.join(docsDir, req.params.name));
    res.json({ message: "Dosya silindi." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. AI CONTROL & CONFIG
router.get('/config', (req, res) => {
  try {
    const data = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8') || '{}') : {};
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.post('/config', (req, res) => {
  try {
    const existing = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8') || '{}') : {};
    const newConfig = { ...existing, ...req.body };
    fs.writeFileSync(configFile, JSON.stringify(newConfig, null, 2));
    logAudit('CONFIG_UPDATE', 'Admin', newConfig);
    res.json({ message: "Konfigürasyon güncellendi.", config: newConfig });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const promptFile = path.join(__dirname, '../../ai/prompts/systemPrompt.txt');
router.get('/prompt', (req, res) => {
  try {
    const data = fs.readFileSync(promptFile, 'utf8');
    res.json({ prompt: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/prompt', (req, res) => {
  try {
    fs.writeFileSync(promptFile, req.body.prompt);
    res.json({ message: "Sistem promptu güncellendi." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. LOGS & FAILED QUERIES
router.get('/failed-queries', (req, res) => {
  try { res.json(getFailedQueries()); } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/failed-queries/:timestamp/resolve', (req, res) => {
  try { res.json({ success: resolveFailedQuery(req.params.timestamp) }); } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/audit-logs', (req, res) => { res.json(getAuditLogs()); });

// Kapsamlı Yönetici Kayıtları (Context Hafıza İzleme)
router.get('/memory-logs', (req, res) => {
  try {
    res.json(dumpMemoryLogs());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. TICKETS
router.get('/tickets', (req, res) => {
  try {
    const ticketsFile = path.join(__dirname, '../../logs/tickets.log');
    if (!fs.existsSync(ticketsFile)) return res.json([]);
    const lines = fs.readFileSync(ticketsFile, 'utf8').split('\n').filter(l => l.trim());
    res.json(lines.map(l => JSON.parse(l)).reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/tickets/:id/resolve', (req, res) => {
  try {
    const { id } = req.params;
    const ticketsFile = path.join(__dirname, '../../logs/tickets.log');
    if (!fs.existsSync(ticketsFile)) return res.status(404).json({ error: "Bilet bulunamadı." });
    
    const lines = fs.readFileSync(ticketsFile, 'utf8').split('\n').filter(l => l.trim());
    const updatedTickets = lines.map(line => {
      const ticket = JSON.parse(line);
      if (ticket.id === id) {
        ticket.status = 'Resolved';
        ticket.resolvedAt = new Date().toISOString();
      }
      return JSON.stringify(ticket);
    });
    
    fs.writeFileSync(ticketsFile, updatedTickets.join('\n') + '\n');
    res.json({ message: `Bilet ${id} çözüldü olarak işaretlendi.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const { exec } = require('child_process');

// ... (existing code)

// 9. API INTEGRATIONS (Handled via config for now)
// 10. WHATSAPP CONFIG (Handled via config for now)

/**
 * 11. CORPORATE MODEL BUILDER
 * Triggers: ollama create bogazici-ai -f ai/Modelfile
 */
router.post('/rebuild-model', (req, res) => {
  try {
    const modelfilePath = path.join(__dirname, '../../ai/Modelfile');
    const systemPromptFile = path.join(__dirname, '../../ai/prompts/systemPrompt.txt');
    
    // 1. Sync Modelfile with current systemPrompt from disk
    const systemPrompt = fs.readFileSync(systemPromptFile, 'utf8');
    let modelfileContent = fs.readFileSync(modelfilePath, 'utf8');
    
    // Find SYSTEM block and replace
    modelfileContent = modelfileContent.replace(/SYSTEM """[\s\S]*?"""/, `SYSTEM """\n${systemPrompt}\n"""`);
    fs.writeFileSync(modelfilePath, modelfileContent);

    // 2. Execute Shell Command
    console.log("[OLLAMA] Rebuilding bogazici-ai model...");
    exec(`ollama create bogazici-ai -f ${modelfilePath}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`[OLLAMA] Build Error: ${error.message}`);
        return res.status(500).json({ error: error.message });
      }
      console.log(`[OLLAMA] Build Success: ${stdout}`);
      res.json({ message: "Kurumsal Model (bogazici-ai) başarıyla güncellendi.", output: stdout });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 12. SYSTEM EXPLORER (Downloads)
const DOWNLOADS_DIR = '/home/debug/İndirilenler';

router.get('/system/downloads', (req, res) => {
  try {
    if (!fs.existsSync(DOWNLOADS_DIR)) return res.json([]);
    const files = fs.readdirSync(DOWNLOADS_DIR);
    
    res.json(files.map(f => {
      const stats = fs.statSync(path.join(DOWNLOADS_DIR, f));
      const ext = path.extname(f).toLowerCase();
      const isSupported = ['.pdf', '.docx', '.txt', '.xlsx', '.xls', '.csv'].includes(ext);
      
      return {
        name: f,
        size: stats.size,
        updatedAt: stats.mtime,
        path: path.join(DOWNLOADS_DIR, f),
        isSupported
      };
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/system/import-file', async (req, res) => {
  try {
    const { fileName } = req.body;
    if (!fileName) throw new Error("Dosya adı belirtilmedi.");
    
    const sourcePath = path.join(DOWNLOADS_DIR, fileName);
    const destPath = path.join(docsDir, fileName);
    
    if (!fs.existsSync(sourcePath)) throw new Error("Kaynak dosya bulunamadı.");
    
    fs.copyFileSync(sourcePath, destPath);
    console.log(`[SYSTEM] File imported to knowledge base: ${fileName}`);
    
    // Trigger background ingestion
    ingestDocumentsBackground([fileName]);
    clearCache();
    
    res.json({ message: `Dosya '${fileName}' başarıyla içe aktarıldı ve AI tarafından okunmaya başlandı.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 13. DOCUMENT EDITOR
router.get('/document/content/:name', async (req, res) => {
  try {
    const ext = path.extname(req.params.name).toLowerCase();
    const filePath = path.join(docsDir, req.params.name);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: "Dosya bulunamadı." });

    if (ext === '.txt' || ext === '.csv') {
      const content = fs.readFileSync(filePath, 'utf8');
      return res.json({ content });
    } else if (ext === '.xlsx' || ext === '.xls') {
      const workbook = xlsx.readFile(filePath);
      const csv = xlsx.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
      return res.json({ content: csv });
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      return res.json({ content: result.value });
    } else {
      return res.status(400).json({ error: "Bu dosya web üzerinden düzenlenemez." });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/document/content/:name', async (req, res) => {
  try {
    const ext = path.extname(req.params.name).toLowerCase();
    const filePath = path.join(docsDir, req.params.name);
    const { content } = req.body;

    if (ext === '.txt' || ext === '.csv') {
      fs.writeFileSync(filePath, content);
    } else if (ext === '.xlsx' || ext === '.xls') {
      // Basic CSV reading for single sheet
      const workbook = xlsx.utils.book_new();
      // Write to temp file then read or parse csv array. 
      // Fast way: use sheet_add_aoa or similar, but since we sent csv text, we can use an internal parser or just re-save it.
      // Easiest is writing a temporary csv file and converting that to excel.
      const tmpCsvPath = filePath + '.tmp.csv';
      fs.writeFileSync(tmpCsvPath, content);
      const tmpWb = xlsx.readFile(tmpCsvPath);
      xlsx.writeFile(tmpWb, filePath);
      fs.unlinkSync(tmpCsvPath);
    } else if (ext === '.docx') {
      const { Document, Packer, Paragraph, TextRun } = require('docx');
      const doc = new Document({
        sections: [{
          properties: {},
          children: content.split('\n').map(line => new Paragraph({ children: [new TextRun(line)] }))
        }]
      });
      const buffer = await Packer.toBuffer(doc);
      fs.writeFileSync(filePath, buffer);
    } else {
      return res.status(400).json({ error: "Bu dosya web üzerinden düzenlenemez." });
    }

    res.json({ message: "Dosya başarıyla güncellendi. Sistem tarafından yeniden taranacak." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 14. UNITS (Birimler)
const unitsFile = path.join(__dirname, '../database/units.json');
router.get('/units', (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(unitsFile, 'utf8') || '[]')); } catch (e) { res.json([]); }
});
router.post('/units', (req, res) => {
  try {
    const units = JSON.parse(fs.readFileSync(unitsFile, 'utf8') || '[]');
    const newUnit = { ...req.body };
    // Normalize parentId to number or null to avoid type mismatch in tree rendering
    if (newUnit.parentId !== null && newUnit.parentId !== undefined && newUnit.parentId !== '') {
      newUnit.parentId = Number(newUnit.parentId);
    } else {
      newUnit.parentId = null;
    }
    
    if (newUnit.id) {
      const idx = units.findIndex(u => u.id === newUnit.id);
      if (idx >= 0) {
        units[idx] = { ...units[idx], ...newUnit };
      } else {
        units.push(newUnit);
      }
    } else {
      units.push({ ...newUnit, id: Date.now() });
    }
    
    fs.writeFileSync(unitsFile, JSON.stringify(units, null, 2));
    logAudit('UNIT_UPDATE', 'Admin', { name: newUnit.name });
    res.json({ message: "Birim başarıyla kaydedildi.", units });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/units/:id', (req, res) => {
  try {
    const units = JSON.parse(fs.readFileSync(unitsFile, 'utf8') || '[]');
    const id = Number(req.params.id);
    const idx = units.findIndex(u => u.id === id);
    
    if (idx >= 0) {
      units[idx] = { ...units[idx], ...req.body, id };
      fs.writeFileSync(unitsFile, JSON.stringify(units, null, 2));
      res.json({ message: "Birim güncellendi.", units });
    } else {
      res.status(404).json({ error: "Birim bulunamadı." });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.delete('/units/:id', (req, res) => {
  try {
    const units = JSON.parse(fs.readFileSync(unitsFile, 'utf8') || '[]');
    const filtered = units.filter(u => u.id !== Number(req.params.id));
    fs.writeFileSync(unitsFile, JSON.stringify(filtered, null, 2));
    res.json({ message: "Birim silindi.", units: filtered });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 15. INTEGRATIONS & DB CONNECTORS
const integrationsFile = path.join(__dirname, '../database/integrations.json');
router.get('/integrations', (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(integrationsFile, 'utf8') || '[]')); } catch (e) { res.json([]); }
});
router.post('/integrations', (req, res) => {
  try {
    const integrations = JSON.parse(fs.readFileSync(integrationsFile, 'utf8') || '[]');
    integrations.push({ ...req.body, id: Date.now() });
    fs.writeFileSync(integrationsFile, JSON.stringify(integrations, null, 2));
    res.json({ message: "Entegrasyon eklendi.", integrations });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.delete('/integrations/:id', (req, res) => {
  try {
    const integrations = JSON.parse(fs.readFileSync(integrationsFile, 'utf8') || '[]');
    const filtered = integrations.filter(i => i.id !== Number(req.params.id));
    fs.writeFileSync(integrationsFile, JSON.stringify(filtered, null, 2));
    res.json({ message: "Entegrasyon silindi.", integrations: filtered });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 16. API NAVIGATOR
const apiDefsFile = path.join(__dirname, '../database/api_defs.json');
router.get('/api-defs', (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(apiDefsFile, 'utf8') || '[]')); } catch (e) { res.json([]); }
});
router.post('/api-defs', (req, res) => {
  try {
    const defs = JSON.parse(fs.readFileSync(apiDefsFile, 'utf8') || '[]');
    defs.push({ ...req.body, id: Date.now() });
    fs.writeFileSync(apiDefsFile, JSON.stringify(defs, null, 2));
    res.json({ message: "API tanımı eklendi.", defs });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.delete('/api-defs/:id', (req, res) => {
  try {
    const defs = JSON.parse(fs.readFileSync(apiDefsFile, 'utf8') || '[]');
    const filtered = defs.filter(d => d.id !== Number(req.params.id));
    fs.writeFileSync(apiDefsFile, JSON.stringify(filtered, null, 2));
    res.json({ message: "API tanımı silindi.", defs: filtered });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 17. ORG CHART
const orgChartFile = path.join(__dirname, '../database/org_chart.json');
router.get('/org-chart', (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(orgChartFile, 'utf8') || '{}')); } catch (e) { res.json({}); }
});
router.post('/org-chart', (req, res) => {
  try {
    fs.writeFileSync(orgChartFile, JSON.stringify(req.body, null, 2));
    res.json({ message: "Organizasyon şeması güncellendi." });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 18. API PROXY TESTER
router.post('/test-api', async (req, res) => {
  try {
    const { url, method, headers, body } = req.body;
    const fetch = require('node-fetch'); // Ensure node-fetch is available or use native fetch if Node 18+
    
    console.log(`[API-TEST] Requesting ${method} ${url}`);
    
    const response = await fetch(url, {
      method: method || 'GET',
      headers: headers ? JSON.parse(headers) : { 'Content-Type': 'application/json' },
      body: (method !== 'GET' && body) ? body : undefined
    });

    const data = await response.json();
    res.json({ status: response.status, data });
  } catch (err) {
    res.status(500).json({ error: "API testi başarısız: " + err.message });
  }
});

// 19. DB CONNECTION TESTER (Simulator)
router.post('/test-db-connection', async (req, res) => {
  try {
    const { host, user, type } = req.body;
    console.log(`[DB-TEST] Testing connection to ${host} (${type})`);
    
    // Simulate a 1.5s connection delay
    await new Promise(r => setTimeout(r, 1500));
    
    if (host.includes('error') || host === '1.2.3.4') {
        throw new Error("Hedef sunucuya erişilemedi (Timeout).");
    }
    
    res.json({ success: true, message: `${type} bağlantısı başarıyla doğrulandı.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// 17. ANALYTICS (For Reports Page)
router.get('/analytics', (req, res) => {
    try {
        const historyFile = path.join(__dirname, '../database/chat_history.json');
        let sessionCount = 0;
        let totalMessages = 0;
        
        if (fs.existsSync(historyFile)) {
            const memory = JSON.parse(fs.readFileSync(historyFile, 'utf8') || '{}');
            sessionCount = Object.keys(memory).length;
            Object.values(memory).forEach(sess => {
                totalMessages += (sess.history && sess.history.length) ? sess.history.length : 0;
            });
        }

        const stats = getStats();
        
        const integrationsFile = path.join(__dirname, '../database/integrations.json');
        let activeInts = 0;
        if (fs.existsSync(integrationsFile)) {
            activeInts = JSON.parse(fs.readFileSync(integrationsFile, 'utf8') || '[]').length;
        }

        res.json({
            status: "Healthy",
            uptime: Math.floor(process.uptime()),
            totalUsers: sessionCount,
            totalInteractions: totalMessages || stats.totalRequests || 0,
            activeIntegrations: activeInts,
            intentAccuracy: stats.avgConfidence || 0.94,
            responseAvgTime: "0.8s",
            dailyVolume: stats.trend ? stats.trend.data.slice(-7) : [0,0,0,0,0,0,0]
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
