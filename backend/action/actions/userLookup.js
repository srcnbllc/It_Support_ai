const userService = require('../../services/userService');

module.exports = async (data) => {
  console.log(`[USER LOOKUP] Searching for entity: ${data.query}`);
  
  const users = await userService.getAllUsers();
  // Simple fuzzy search over users.json for demo
  const found = Object.values(users).filter(u => 
    u.name.toLowerCase().includes(data.query.toLowerCase()) || 
    u.department.toLowerCase().includes(data.query.toLowerCase())
  ).slice(0, 3);

  if (found.length > 0) {
    const results = found.map(u => `${u.name} (${u.department}) - Dahili: ${u.extension || 'Bilinmiyor'}`).join("\n");
    return {
      success: true,
      message: `Rehberde bulunan sonuçlar:\n${results}`
    };
  }

  return {
    success: false,
    message: "Aradığınız kriterlere uygun personel veya departman kaydı bulunamadı."
  };
};
