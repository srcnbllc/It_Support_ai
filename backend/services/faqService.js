const fs = require('fs');
const path = require('path');
const faqFile = path.join(__dirname, '../../knowledge/faq.json');

let faqCache = null;

/**
 * Load FAQ from JSON file (Memory Cache)
 */
function getFaqs() {
  if (faqCache) return faqCache;
  
  if (fs.existsSync(faqFile)) {
    try {
      const data = fs.readFileSync(faqFile, 'utf8');
      faqCache = JSON.parse(data || '[]');
      return faqCache;
    } catch (err) {
      console.error("[FAQ] Cache Load Error:", err.message);
      return [];
    }
  }
  return [];
}

/**
 * Clear memory cache (useful after admin updates)
 */
function reloadCache() {
  faqCache = null;
  return getFaqs();
}

/**
 * Detect user issue category based on keywords (Legacy/Broad)
 */
function detectCategory(message) {
  const lowerMsg = message.toLowerCase();
  
  if (/\b(internet|wifi|network|vpn|bağlantı|baglanti)\b/.test(lowerMsg)) return 'network';
  if (/\b(printer|yazıcı|yazici|fare|mouse|klavye|keyboard|ekran|screen|pc|bilgisayar|laptop)\b/.test(lowerMsg)) return 'hardware';
  if (/\b(login|şifre|sifre|password|hesap|account|erişim|access)\b/.test(lowerMsg)) return 'account';
  if (/\b(software|yazılım|yazilim|uygulama|app|güncelleme|guncelleme|excel|word|outlook|mail)\b/.test(lowerMsg)) return 'software';
  
  return 'other';
}

/**
 * Checks if the issue has a predefined solution in the knowledge base
 * Layer 2 Architecture
 */
function searchFAQ(message) {
  try {
    const faqs = getFaqs();
    if (!faqs || faqs.length === 0) return null;
    
    const lowerMsg = message.toLowerCase();
    
    // Find best match based on keyword overlap
    const matchedFaq = faqs.find(faq => {
      const qWords = faq.question.toLowerCase().split(/\s+/).filter(word => word.length >= 3);
      const matches = qWords.filter(k => lowerMsg.includes(k));
      
      // Strictness: 60% of original question keywords must match
      return matches.length / qWords.length >= 0.6;
    });
    
    if (matchedFaq) {
      return Array.isArray(matchedFaq.solution) ? matchedFaq.solution.join('\n') : matchedFaq.solution;
    }
  } catch (err) {
    console.error('[FAQ] Match Error:', err.message);
  }
  
  return null;
}

/**
 * Append auto-generated FAQs and persist them to json.
 */
function appendFaqs(newFaqs) {
  try {
    const currentFaqs = getFaqs();
    const mergedFaqs = [...currentFaqs, ...newFaqs];
    
    // Save to faq.json
    fs.writeFileSync(faqFile, JSON.stringify(mergedFaqs, null, 2), 'utf8');
    
    // Automatically update memory cache
    faqCache = mergedFaqs;
  } catch (err) {
    console.error("[FAQ] Kayıt Hatası:", err.message);
  }
}

module.exports = {
  detectCategory,
  searchFAQ,
  reloadCache,
  getFaqs,
  appendFaqs
};
