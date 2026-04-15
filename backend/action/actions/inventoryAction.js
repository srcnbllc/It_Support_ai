const fs = require('fs');
const path = require('path');

/**
 * Inventory Action - Look up assigned equipment for a user
 */
module.exports = async (userContext) => {
  try {
    const inventoryFile = path.join(__dirname, '../../../knowledge/inventory.json');
    if (!fs.existsSync(inventoryFile)) {
      return { success: false, message: "Envanter veritabanı bulunamadı." };
    }

    const inventory = JSON.parse(fs.readFileSync(inventoryFile, 'utf8'));
    const userId = userContext.id || 'LDAP-101';
    const userItems = inventory[userId];

    if (!userItems || userItems.length === 0) {
      return {
        success: true,
        message: `Sayın ${userContext.name}, şu an üzerinize kayıtlı herhangi bir demirbaş/zimmet bilgisi bulunamadı.`
      };
    }

    let reply = `Merhaba ${userContext.name}, üzerinize kayıtlı envanter listesi aşağıdadır:\n\n`;
    userItems.forEach(item => {
      reply += `• **${item.type}**: ${item.model} (Seri No: \`${item.serial}\`) - _Atama: ${item.assignedAt}_\n`;
    });
    
    reply += `\nBilgilerde bir yanlışlık olduğunu düşünüyorsanız lütfen BT Birimi ile iletişime geçiniz.`;

    return {
      success: true,
      message: reply
    };
  } catch (err) {
    console.error("[ACTION] Inventory Error:", err.message);
    return { success: false, message: "Envanter sorgulanırken bir hata oluştu." };
  }
};
