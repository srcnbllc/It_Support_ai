/**
 * Context Engine - Kalıcı Hafıza ve Kimlik Motoru (Enterprise Edition)
 * Kullanıcıları tanır (LDAP/GSM) ve önceki mesajlarını kalıcı olarak (disk) tutar.
 */
const fs = require('fs');
const path = require('path');

const historyFile = path.join(__dirname, '../../backend/database/chat_history.json');

// Memory store (Fast access, synced with disk)
let memoryStore = {};

// Mock LDAP / DB Veritabanı (Expanded)
const userDatabase = {
  'LDAP-101': { name: 'Ahmet Yılmaz', department: 'Bilgi Teknolojileri', role: 'Müdür' },
  'U101': { name: 'Mehmet Yılmaz', department: 'Saha Operasyon', role: 'Şef' },
  '+905550000000': { name: 'Zeynep Kaya', department: 'İK', role: 'Müdür' }
};

/**
 * Başlangıçta diskten verileri yükler
 */
function initializeMemory() {
    try {
        if (!fs.existsSync(path.dirname(historyFile))) {
            fs.mkdirSync(path.dirname(historyFile), { recursive: true });
        }
        if (fs.existsSync(historyFile)) {
            const data = fs.readFileSync(historyFile, 'utf8');
            memoryStore = JSON.parse(data || '{}');
            console.log(`[CONTEXT] ${Object.keys(memoryStore).length} kullanıcı hafızası diskten yüklendi.`);
        }
    } catch (e) {
        console.error("[CONTEXT] Hafıza yükleme hatası:", e.message);
        memoryStore = {};
    }
}

// Hemen initialize et
initializeMemory();

/**
 * Kullanıcı bağlamını ve geçmişini getirir.
 */
async function buildContext(userId, platform = 'web') {
  let userInfo = userDatabase[userId] || { name: 'Değerli Personelimiz', department: 'Genel', role: 'Saha Personeli' };
  
  // Hafızada yoksa yeni oturum aç
  if (!memoryStore[userId]) {
    memoryStore[userId] = { history: [], lastActive: Date.now() };
  }
  
  const session = memoryStore[userId];
  session.lastActive = Date.now();

  return {
    id: userId,
    platform: platform,
    name: userInfo.name,
    department: userInfo.department,
    role: userInfo.role,
    history: session.history 
  };
}

/**
 * Konuşmayı hafızaya yazar ve diske senkronize eder.
 */
function addToHistory(userId, role, text) {
  if (!memoryStore[userId]) {
    memoryStore[userId] = { history: [], lastActive: Date.now() };
  }
  
  const session = memoryStore[userId];
  session.history.push({ role, content: text, timestamp: Date.now() });

  // Son 10 mesajı sakla (Context genişliği ve token yönetimi için ideali budur)
  if (session.history.length > 10) session.history.shift();

  // Diske asenkron yaz (Blocking olmaması için)
  saveToDisk();
}

/**
 * Hafızayı diskeye kaydeder.
 */
function saveToDisk() {
    try {
        fs.writeFile(historyFile, JSON.stringify(memoryStore, null, 2), (err) => {
            if (err) console.error("[CONTEXT] Kayıt hatası:", err);
        });
    } catch (e) {
        console.error("[CONTEXT] Senkronizasyon hatası:", e.message);
    }
}

/**
 * Belirli bir kullanıcının tüm geçmişini döner (Frontend için)
 */
function getHistory(userId) {
    return (memoryStore[userId] && memoryStore[userId].history) ? memoryStore[userId].history : [];
}

function dumpMemoryLogs() {
  return Object.keys(memoryStore).map(id => ({ id, history: memoryStore[id].history }));
}

function getActiveSessionCount() {
  return Object.keys(memoryStore).length;
}

module.exports = {
  buildContext,
  addToHistory,
  getHistory,
  dumpMemoryLogs,
  getActiveSessionCount
};
