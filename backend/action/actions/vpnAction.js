module.exports = async (data) => {
  // In a real scenario, this would call an internal network API or an n8n webhook
  console.log(`[VPN ACTION] Enabling VPN for user: ${data.name || data.id}`);
  
  return {
    success: true,
    message: "VPN bağlantınız başarıyla başlatıldı ve erişiminiz aktif edildi."
  };
};
