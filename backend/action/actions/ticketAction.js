const fs = require('fs');
const path = require('path');

/**
 * Ticket Action - Simulates creating an IT support ticket
 */
module.exports = async (userContext) => {
  try {
    const ticketId = 'BT-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    const ticketFile = path.join(__dirname, '../../../logs/tickets.log');
    
    const ticketData = {
      id: ticketId,
      timestamp: new Date().toISOString(),
      userName: userContext.name || 'Bilinmeyen Personel',
      userId: userContext.id || 'LDAP-101',
      department: userContext.department || 'Genel',
      description: userContext.lastMessage || 'AI üzerinden açılan otomatik bilet',
      status: 'Open'
    };

    if (!fs.existsSync(path.dirname(ticketFile))) {
      fs.mkdirSync(path.dirname(ticketFile), { recursive: true });
    }

    fs.appendFileSync(ticketFile, JSON.stringify(ticketData) + '\n');

    return {
      success: true,
      message: `Talebiniz başarıyla alındı. **${ticketId}** numaralı destek biletiniz oluşturulmuştur. Teknik ekibimiz en kısa sürede sizinle iletişime geçecektir.`
    };
  } catch (err) {
    console.error("[ACTION] Ticket Error:", err.message);
    return { success: false, message: "Bilet oluşturulurken teknik bir hata oluştu." };
  }
};
