/**
 * Semantic Engine - Layer 3
 * Handles: synonym mapping, typo tolerance, intent clustering
 * Solves: "wifi çalışmıyor" = "internet yok" = "bağlantı kopuk"
 */

const SYNONYMS = {
  // Network
  'wifi': ['internet', 'bağlantı', 'ağ', 'network', 'wlan', 'wireless', 'wi-fi', 'baglanti', 'ag', 'yok', 'kesildi'],
  'internet': ['wifi', 'bağlantı', 'ağ', 'network', 'wlan', 'baglanti', 'yok', 'kesildi', 'kopuk'],
  'vpn': ['uzaktan erişim', 'remote', 'tünel', 'tunnel', 'vpn bağlantısı'],
  // Auth
  'şifre': ['parola', 'password', 'sifre', 'sfir', 'parola', 'pin', 'kod'],
  'giriş': ['login', 'oturum', 'erişim', 'access', 'giris', 'sisteme gir'],
  'hesap': ['account', 'kullanıcı', 'user', 'profil', 'kullanici'],
  // Hardware
  'bilgisayar': ['pc', 'laptop', 'notebook', 'computer', 'makine', 'cihaz'],
  'yazıcı': ['printer', 'yazici', 'baskı', 'bası', 'print', 'yazic'],
  'ekran': ['monitor', 'screen', 'display', 'görüntü', 'goruntu'],
  'klavye': ['keyboard', 'tuş takımı'],
  'fare': ['mouse', 'tıklayıcı'],
  // Software
  'program': ['uygulama', 'software', 'yazılım', 'app', 'application', 'kurulum'],
  'kurulum': ['install', 'setup', 'yükleme', 'yükleme', 'yükle'],
  'güncelleme': ['update', 'upgrade', 'yama', 'patch', 'guncelleme'],
  'excel': ['excel', 'spreadsheet', 'tablo', 'xls', 'xlsx'],
  'outlook': ['email', 'mail', 'e-posta', 'eposta', 'posta'],
  // Tickets/Support
  'arıza': ['sorun', 'problem', 'hata', 'error', 'bozuk', 'çalışmıyor', 'calismiyor'],
  'talep': ['servis', 'destek', 'yardım', 'request', 'support', 'ticket'],
  // Corporate
  'zimmet': ['zimet', 'zimmet', 'envanter', 'demirbaş', 'atama'],
  'ebys': ['belge', 'evrak', 'e-belediye', 'ebs', 'ebis', 'imza'],
};

// Typo correction map (common Turkish IT misspellings)
const TYPO_MAP = {
  'wifii': 'wifi', 'internett': 'internet', 'sifre': 'şifre', 'sfir': 'şifre',
  'sifremi': 'şifremi', 'yazic': 'yazıcı', 'yazici': 'yazıcı', 'bilgisayarim': 'bilgisayarım',
  'calısmiyor': 'çalışmıyor', 'calismiyor': 'çalışmıyor', 'baglanamıyorum': 'bağlanamıyorum',
  'baglanmıyor': 'bağlanmıyor', 'yavasladi': 'yavaşladı', 'acılmıyor': 'açılmıyor',
  'acilmiyor': 'açılmıyor', 'yukle': 'yükle', 'yükle': 'yükle', 'guncelle': 'güncelle',
  'zimmetim': 'zimmetim', 'eposta': 'e-posta', 'giris': 'giriş', 'sondur': 'söndür',
  'laptob': 'laptop', 'komputer': 'bilgisayar', 'paysword': 'password',
};

// Intent clusters - maps varied phrasings to canonical intents
const INTENT_CLUSTERS = {
  'network_issue': {
    phrases: ['wifi çalışmıyor', 'internet yok', 'bağlantı kopuk', 'ağ sorunu', 'internet erişimi yok',
              'internete giremiyorum', 'wifi bağlanmıyor', 'network yok', 'internet kesildi', 'bağlanamıyorum'],
    canonical: 'İnternet bağlantısı problemi'
  },
  'password_reset': {
    phrases: ['şifre unuttum', 'şifremi sıfırla', 'parolamı unuttum', 'giriş yapamıyorum', 'şifre yanlış',
              'hesabıma giremiyorum', 'şifrem çalışmıyor', 'login sorunu', 'erişim yok'],
    canonical: 'Şifre sıfırlama talebi'
  },
  'computer_slow': {
    phrases: ['bilgisayar yavaş', 'pc yavaşladı', 'bilgisayar takılıyor', 'sistem ağır çalışıyor',
              'bilgisayar donuyor', 'laptop yavaş', 'ram sorunu'],
    canonical: 'Bilgisayar performans sorunu'
  },
  'printer_issue': {
    phrases: ['yazıcı çalışmıyor', 'printer sorun', 'yazdıramıyorum', 'yazıcı bağlanmıyor',
              'print çalışmıyor', 'yazıcı kağıt sıkıştı', 'yazıcı tanımıyor'],
    canonical: 'Yazıcı sorunu'
  },
  'software_install': {
    phrases: ['program kur', 'uygulama yükle', 'yazılım kurulum', 'install et', 'program yüklenmedi',
              'kurulum hatası', 'setup çalışmıyor'],
    canonical: 'Yazılım kurulum talebi'
  },
  'vpn_access': {
    phrases: ['vpn bağlan', 'uzaktan erişim', 'remote çalış', 'vpn aç', 'evden çalış', 'vpn sorunu',
              'dışarıdan bağlan', 'remote desktop'],
    canonical: 'VPN erişim talebi'
  },
  'email_issue': {
    phrases: ['mail çalışmıyor', 'outlook sorunu', 'e-posta gelmiyor', 'mail gönderemedim',
              'eposta yok', 'outlook açılmıyor', 'mail hatası'],
    canonical: 'E-posta sistemi sorunu'
  },
  'ticket_create': {
    phrases: ['talep aç', 'arıza bildir', 'servis talebi', 'destek iste', 'ticket oluştur',
              'sorun bildir', 'it çağır'],
    canonical: 'Destek talebi oluştur'
  }
};

/**
 * Normalize and correct typos in text
 */
function normalizeText(text) {
  let normalized = text.toLowerCase().trim();
  // Correct typos
  const words = normalized.split(/\s+/);
  const corrected = words.map(word => TYPO_MAP[word] || word);
  return corrected.join(' ');
}

/**
 * Expand text with synonyms for broader matching
 */
function expandWithSynonyms(text) {
  const normalized = normalizeText(text);
  const words = normalized.split(/\s+/);
  const expanded = new Set(words);
  
  for (const word of words) {
    // Direct synonym lookup
    if (SYNONYMS[word]) {
      SYNONYMS[word].forEach(syn => expanded.add(syn));
    }
    // Reverse synonym lookup
    for (const [key, synonymList] of Object.entries(SYNONYMS)) {
      if (synonymList.includes(word)) {
        expanded.add(key);
        synonymList.forEach(s => expanded.add(s));
      }
    }
  }
  
  return Array.from(expanded).join(' ');
}

/**
 * Calculate similarity score between two strings (0-1)
 * Uses Jaccard similarity on word tokens
 */
function calculateTextSimilarity(textA, textB) {
  const setA = new Set(normalizeText(textA).split(/\s+/).filter(w => w.length > 2));
  const setB = new Set(normalizeText(textB).split(/\s+/).filter(w => w.length > 2));
  
  if (setA.size === 0 || setB.size === 0) return 0;
  
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  
  return intersection.size / union.size;
}

/**
 * Levenshtein distance for typo tolerance
 */
function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
  }
  return dp[a.length][b.length];
}

/**
 * Detect the canonical intent of a message
 */
function detectIntent(message) {
  const normalized = normalizeText(message);
  let bestMatch = null;
  let bestScore = 0;
  
  for (const [intentKey, cluster] of Object.entries(INTENT_CLUSTERS)) {
    for (const phrase of cluster.phrases) {
      const similarity = calculateTextSimilarity(normalized, phrase);
      if (similarity > bestScore) {
        bestScore = similarity;
        bestMatch = { intent: intentKey, canonical: cluster.canonical, score: similarity };
      }
    }
  }
  
  return bestScore > 0.25 ? bestMatch : null;
}

/**
 * Find semantically similar FAQ matches
 */
function findSemanticFaqMatch(message, faqs, threshold = 0.3) {
  const normalizedMsg = normalizeText(message);
  const expandedMsg = expandWithSynonyms(message);
  
  let bestMatch = null;
  let bestScore = 0;
  
  for (const faq of faqs) {
    const questionNorm = normalizeText(faq.question);
    
    // Direct similarity
    const directScore = calculateTextSimilarity(normalizedMsg, questionNorm);
    // Expanded similarity (with synonyms)
    const expandedScore = calculateTextSimilarity(expandedMsg, questionNorm);
    
    const finalScore = Math.max(directScore, expandedScore);
    
    if (finalScore > bestScore && finalScore >= threshold) {
      bestScore = finalScore;
      bestMatch = { ...faq, score: finalScore };
    }
  }
  
  return bestMatch;
}

/**
 * Generate "Did you mean?" suggestions from FAQ list
 */
function generateSuggestions(message, faqs, topK = 3) {
  const normalizedMsg = normalizeText(message);
  const expandedMsg = expandWithSynonyms(message);
  
  const scored = faqs.map(faq => {
    const questionNorm = normalizeText(faq.question);
    const directScore = calculateTextSimilarity(normalizedMsg, questionNorm);
    const expandedScore = calculateTextSimilarity(expandedMsg, questionNorm);
    return { ...faq, score: Math.max(directScore, expandedScore) };
  });
  
  return scored
    .filter(f => f.score > 0.1)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

module.exports = {
  normalizeText,
  expandWithSynonyms,
  calculateTextSimilarity,
  detectIntent,
  findSemanticFaqMatch,
  generateSuggestions,
  INTENT_CLUSTERS
};
