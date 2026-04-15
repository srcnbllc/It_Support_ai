const ruleEngine = require('../engines/ruleEngine');
const semanticEngine = require('../engines/semanticEngine');

/**
 * Intent Engine - Analyzes messages to determine the user's goal
 */
async function detectIntent(message, context = {}) {
  console.log(`[INTENT] Analyzing: ${message}`);

  // 1. FAST PATH: Rule-based detection (Zimmet, VPN, Şifre)
  const ruleMatch = ruleEngine.checkRules(message);
  if (ruleMatch) {
    if (message.toLowerCase().includes('zimmet')) return { intent: 'zimmet_query', confidence: 1.0 };
    if (message.toLowerCase().includes('vpn')) return { intent: 'vpn_access', confidence: 1.0 };
    if (message.toLowerCase().includes('şifre')) return { intent: 'password_reset', confidence: 1.0 };
  }

  // 2. SEMANTIC PATH: Use semantic engine for specialized IT intents
  const semanticResult = await semanticEngine.analyze(message);
  
  // 3. FALLBACK: Return generic or high-confidence semantic intent
  return {
    intent: semanticResult.intent || 'default_chat',
    confidence: semanticResult.confidence || 0.5,
    entities: semanticResult.entities || {}
  };
}

module.exports = { detectIntent };
