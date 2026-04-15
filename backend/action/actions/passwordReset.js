const n8n = require('../../integrations/n8nService');

module.exports = async (data) => {
  console.log(`[PASSWORD RESET] Triggering reset for: ${data.email || data.id}`);
  
  // Real n8n integration call
  const result = await n8n.executeEnterpriseAction('password_reset', {
    user: data.id,
    email: data.email,
    name: data.name
  });

  if (result.success) {
    return {
      success: true,
      message: "Şifre sıfırlama linki kurumsal e-posta adresinize gönderildi."
    };
  }

  return {
    success: false,
    message: "Şifre sıfırlama işlemi şu an gerçekleştirilemiyor. Lütfen BT ekibiyle iletişime geçin."
  };
};
