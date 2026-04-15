/**
 * Suggestion Engine - Generates context-aware follow-up suggestions
 */
function getSuggestions(intent, context = {}) {
  const suggestionsMap = {
    'zimmet_query': [
      "Üzerimdeki tüm cihazları listele",
      "Arıza bildirimi yap",
      "İade süreci nasıl işler?"
    ],
    'vpn_access': [
      "VPN şifremi unuttum",
      "Bağlantı hatası alıyorum",
      "Mobil VPN kurulumu"
    ],
    'password_reset': [
      "E-posta şifremi değiştir",
      "Hesabım kilitlendi",
      "MFA kurulumu"
    ],
    'default_chat': [
      "BT Destek birimine bağlan",
      "Sıkça sorulan sorular",
      "Yeni bir talep aç"
    ]
  };

  return suggestionsMap[intent] || suggestionsMap['default_chat'];
}

module.exports = { getSuggestions };
