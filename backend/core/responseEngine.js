const ruleEngine = require('../engines/ruleEngine');
const faqService = require('../services/faqService');
const ragService = require('../services/ragService');
const actionEngine = require('../action/actionEngine');
const aiService = require('../services/aiService');
const logService = require('../services/logService');
const fs = require('fs');
const path = require('path');

// In-memory cache for high-performance repeat queries
const memoryCache = new Map();

/**
 * Clean query for matching (identical to logService logic)
 */
function cleanQuery(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9ğüşıöç ]/g, '');
}

/**
 * Layer 0: Memory Check (Learned Patterns)
 */
function checkLearnedPatterns(msg) {
  try {
    const learnedFile = path.join(__dirname, '../../backend/database/learned_patterns.json');
    if (!fs.existsSync(learnedFile)) return null;
    
    const memory = JSON.parse(fs.readFileSync(learnedFile, 'utf8') || '{}');
    const key = cleanQuery(msg);
    
    if (memory[key]) {
      console.log(`[CORE] Learnt pattern hit for: ${key}`);
      const result = { 
        reply: memory[key].response, 
        layer: 0, 
        confidence: 1.0, 
        source: 'Kurumsal Hafıza (Doğrulanmış)' 
      };
      logService.logInteraction(msg, msg, result.reply, 'Hafıza', true, 0, 1.0);
      return result;
    }
  } catch (err) {
    console.error("[CORE] Memory layer error:", err.message);
  }
  return null;
}

/**
 * Response Engine - Orchestration Logic (CORE)
 * Flow: Memory -> Rule -> FAQ -> RAG -> Action Detection -> LLM
 */
async function processMessage(msg, userContext) {
  console.log(`[CORE] Processing message from ${userContext.name}: ${msg}`);

  // 0. CACHE LAYER (Performance)
  const cacheKey = `${userContext.department}:${msg.toLowerCase().trim()}`;
  if (memoryCache.has(cacheKey)) {
    console.log("[CORE] Serving from high-speed cache");
    return { reply: memoryCache.get(cacheKey), layer: 0, confidence: 1.0 };
  }

  // 0.5 LEARNED MEMORY (Reinforcement Layer)
  const learned = checkLearnedPatterns(msg);
  if (learned) return learned;

  // 1. RULE ENGINE (Layer 1: Static Rules - Fuzzy Match)
  try {
    let result = ruleEngine.checkRules(msg);
    if (result) {
      console.log(`[CHAT] USER: "${msg}" --> INTENT: ${result.intent || 'RULE_MATCH'} | LAYER: 1`);
      // Eğer Intent varsa memory tarafına da logla ki sık gelenler bilinsin
      logService.logInteraction(userContext.name, msg, result.solution, result.intent || 'Kural', true, 1, result.confidence || 1.0);
      return { reply: result.solution, layer: 1, confidence: result.confidence || 1.0, intent: result.intent };
    }
  } catch (err) {
    console.error("[CORE] Rule Engine Error:", err.message);
  }

  // 2. FAQ SERVICE (Layer 2: Structured Knowledge)
  try {
    let result = faqService.searchFAQ(msg);
    if (result) {
        logService.logInteraction(userContext.name, msg, result, 'SSS', true, 2, 0.95);
        return { reply: result, layer: 2, confidence: 0.95 };
    }
  } catch (err) {
    console.error("[CORE] FAQ Service Error:", err.message);
  }

  // 3. RAG SERVICE (Layer 3: Semantic Document Retrieval)
  let ragResult = { context: "", confidence: 0 };
  try {
    ragResult = await ragService.searchRAG(msg, userContext.department);
  } catch (err) {
    console.error("[CORE] RAG Service Error:", err.message);
  }
  
  // 4. ACTION ENGINE (Layer 4: Operational Automation)
  const actionIntent = detectActionIntent(msg);
  if (actionIntent) {
    try {
      const actionResult = await actionEngine.runAction(actionIntent, userContext);
      return { reply: actionResult.message, layer: 4, success: actionResult.success, confidence: 1.0 };
    } catch (err) {
      console.error("[CORE] Action Engine Error:", err.message);
    }
  }

  // 5. AI SERVICE (Layer 5: Generative Synthesis)
  const prompt = buildEnterprisePrompt(msg, ragResult.context, userContext);
  let aiReply = await aiService.askLLM(prompt);
  
  // Güven skoru hesaplama (RAG skoru + LLM cevap kalitesi)
  let overallConfidence = ragResult.confidence > 0 ? (ragResult.confidence * 0.8 + 0.2) : 0.5;

  // Bilinmeyen / Yapılamayan teknik sorunları yakalayıp AKILLI FALLBACK uygula
  if (aiReply && aiReply.includes("TECH_FALLBACK")) {
    
    const logService = require('../services/logService');
    logService.logFailedQuery(msg, userContext, 'AI Yetersiz Cevap');

    // Akıllı Tahmin (Phase 4): Birim bazlı veya genel öneri sun
    const faqSuggestions = getSuggestions(msg);
    const unitHelp = getUnitSpecificCategories(userContext.department);
    
    aiReply = `Maalesef bu soruya net bir cevap bulamadım. Ancak **${userContext.department}** birim personeli olduğunuz için şu alanlarda size yardımcı olabilirim:\n\n` + 
              `**Önerilen Birim İşlemleri:** ${unitHelp}\n\n` +
              (faqSuggestions.length > 0 ? `**Ek Kaynaklar:**\n` + faqSuggestions.map(s => `• ${s}`).join('\n') : "") +
              "\n\nAradığınızı bulamadıysanız lütfen **Dahili 1234** üzerinden BT birimi ile iletişime geçiniz.";
    
    overallConfidence = 0.3;
  } else {
    // Update Cache & Auto-Learn if result is high confidence (LLM Cevaplarını Kaydet)
    if (aiReply && aiReply.length > 5) {
      memoryCache.set(cacheKey, aiReply);
      if (memoryCache.size > 1000) memoryCache.delete(memoryCache.keys().next().value);
      
      // Öğrenen Sistem: %90+ güvenilirlik varsa (RAG çok net ise) Zihne Kaydet
      if (ragResult.confidence > 0.8) {
        logService.logFeedback({ type: 'like', query: msg, response: aiReply });
        console.log(`[LEARN] LLM Cevabı Otomatik Zihne Kaydedildi: "${msg}"`);
      }
    }
  }

  // Güvenlik: KVKK Maskeleme (TCNo/Telefon gibi verileri gizle)
  aiReply = maskSensitiveData(aiReply);

  const suggestions = getSuggestions(msg);

  logService.logInteraction(
    userContext.name, 
    msg, 
    aiReply, 
    ragResult.confidence > 0 ? "RAG" : "LLM", 
    true, 
    5, 
    parseFloat(overallConfidence.toFixed(2))
  );

  return { 
    reply: aiReply, 
    layer: 5, 
    confidence: parseFloat(overallConfidence.toFixed(2)),
    suggestions: suggestions 
  };
}

/**
 * Helper to get categories based on unit
 */
function getUnitSpecificCategories(dept) {
  const mapping = {
    'Bilgi İşlem': '💻 BT Destek, 🌐 İnternet Erişimi, 💾 Yazılım Kurulumu, 📡 Network Sorunları',
    'İnsan Kaynakları': '📜 İzin İşlemleri, 👤 Personel Giriş, 🏥 Sağlık Sigortası, 🎓 Eğitim Talebi',
    'Mali İşler': '💰 Maaş Sorgulama, 📑 Fatura İşlemleri, 📊 Bütçe Planlama, 💸 Masraf Beyanı',
    'İdari İşler': '🏠 Tesis Yönetimi, 📦 Zimmet İşlemleri, 🧹 Temizlik ve Düzen, 🚗 Araç Talebi'
  };
  return mapping[dept] || '🏢 Genel Prosedürler, ❓ Yardım Portalı, 📞 Santral';
}

/**
 * Basic PII Masking (KVKK)
 */
function maskSensitiveData(text) {
  if (!text) return text;
  // TR ID (11 digits)
  let result = text.replace(/\b\d{11}\b/g, '***********');
  // Phone numbers (approx)
  result = result.replace(/\b(05\d{2})\s?(\d{3})\s?(\d{2})\s?(\d{2})\b/g, '$1 *** ** **');
  return result;
}

/**
 * Get suggestions from FAQ when AI fails
 */
function getSuggestions(query) {
  const faqs = faqService.getFaqs();
  const rules = ruleEngine.rules || []; // Accessing rules if exposed
  
  const keywords = query.toLowerCase().split(' ').filter(w => w.length > 3);
  
  let candidates = faqs.map(f => ({ text: f.question, score: 0 }));
  
  // Rule based suggestions enrichment (from keywords)
  const ruleSuggestions = [
    "VPN Kurulumu", "Şifre Sıfırlama", "E-posta Kutusu", "Donanım Talebi", 
    "İnternet Sorunu", "Zimmet Sorgulama", "EBYS Giriş", "Kariyer Başvurusu"
  ];
  
  ruleSuggestions.forEach(rs => candidates.push({ text: rs, score: 0 }));

  candidates.forEach(c => {
    const textLower = c.text.toLowerCase();
    keywords.forEach(kw => {
      if (textLower.includes(kw)) c.score += 2;
    });
  });
  
  return candidates
    .filter(c => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(c => c.text);
}

/**
 * Helper to detect if the message implies a system action
 */
function detectActionIntent(msg) {
  const m = msg.toLowerCase();
  if (m.includes('özetle') || m.includes('analiz et') || m.includes('kısaca anlat')) return 'summary';
  if (m.includes('bilet') || m.includes('arıza') || m.includes('destek talebi')) return 'ticket';
  if (m.includes('zimmet') || m.includes('demirbaş')) return 'zimmet';
  if (m.includes('vpn') && (m.includes('aç') || m.includes('aktif'))) return 'vpn';
  if (m.includes('şifre') && (m.includes('sıfır') || m.includes('unuttum'))) return 'password';
  if (m.includes('kim') || m.includes('rehber') || m.includes('ara')) return 'lookup';
  return null;
}

/**
 * Build a structured prompt for the LLM
 */
function buildEnterprisePrompt(msg, ragContext, user) {
  let p = `Sen Boğaziçi Yönetim A.Ş. için geliştirilmiş kurumsal bir yapay zeka asistanısın.

ROLÜN:
- BT destek uzmanı
- Kurumsal danışman
- Oryantasyon rehberi

Kullanıcı Bilgileri: ${user.name} (Departman: ${user.department}, Rol: ${user.role})

DAVRANIŞ KURALLARI:
- Kısa, net ve çözüm odaklı cevap ver.
- Teknik konularda adım adım anlat.
- Bilmediğin konuda tahmin yürütme → öneri sun.
- Gereksiz konuşma yapma.

BİLGİ KAYNAKLARI:
1. Öncelik: Şirket dokümanları (RAG)
2. Sonra: Sistem kuralları
3. Son olarak: Genel bilgi

EĞER BİLMİYORSAN:
- "Bu konuda kesin bilgiye sahip değilim ancak şu adımları deneyebilirsiniz:" diye başla.

FORMAT:
- Liste kullan.
- Adım adım anlat.
- Gerekirse link öner.

TON:
- Kurumsal ama samimi.

[Dış Kaynaktan Gelen Veri/Doküman]:\n${ragContext ? ragContext : 'İlgili doküman bulunamadı. Genel yeteneklerini kullan.'}

[Daha Önceki Konuşma Geçmişi (Memory)]:\n`;
  if (user.history && user.history.length > 0) {
    user.history.forEach(h => {
      p += `${h.role === 'user' ? 'Personel' : 'Sen'}: ${h.content}\n`;
    });
    p += `----------------\n\n`;
  }

  if (ragContext && ragContext.length > 10) {
    p += `### BİLGİ BANKASI VERİSİ:\n${ragContext}\n###\n`;
    p += `Yukarıdaki görevlerine sadık kalarak, bağlamı ve BİLGİ BANKASI VERİSİNİ kullanarak personel ile konuş:\n`;
  } else {
    p += `Görevlerine sadık kalarak, bağlamı dikkate alıp personel ile konuş:\n`;
  }
  
  p += `Personel: ${msg}\nSen:`;
  return p;
}

/**
 * Clear memory cache (used after admin updates)
 */
function clearCache() {
  console.log("[CORE] Response cache cleared.");
  memoryCache.clear();
}

/**
 * Response Engine - Streaming Orchestrator
 */
async function processMessageStream(msg, userContext, onChunk) {
  console.log(`[CORE-STREAM] Processing message from ${userContext.name}: ${msg}`);

  // 0. LEARNED MEMORY
  const learned = checkLearnedPatterns(msg);
  if (learned) { onChunk({ ...learned, done: true }); return; }

  // 1. RULE ENGINE

  // 2. FAQ SERVICE
  result = faqService.searchFAQ(msg);
  if (result) { onChunk({ reply: result, layer: 2, confidence: 0.95, done: true }); return; }

  // 3. ACTION ENGINE
  const actionIntent = detectActionIntent(msg);
  if (actionIntent) {
    const actionResult = await actionEngine.runAction(actionIntent, userContext);
    onChunk({ reply: actionResult.message, layer: 4, confidence: 1.0, done: true });
    return;
  }

  // 4. RAG + AI STREAMING
  let ragResult = await ragService.searchRAG(msg, userContext.department);
  const prompt = buildEnterprisePrompt(msg, ragResult.context, userContext);
  
  // Initial metadata chunk
  onChunk({ 
    layer: 5, 
    confidence: parseFloat((ragResult.confidence * 0.8 + 0.2).toFixed(2)),
    suggestions: getSuggestions(msg)
  });

  await aiService.askLLMStream(prompt, (token) => {
    onChunk({ token });
  });

  onChunk({ done: true });
}

module.exports = { processMessage, processMessageStream, clearCache };
