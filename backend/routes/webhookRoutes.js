const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { logAudit } = require('../services/logService');

// Yüklenen kullanıcı veritabanı yolları
const usersFile = path.join(__dirname, '../../knowledge/users.json');

/**
 * Enterprise LDAP / Active Directory Integration Webhook
 * 
 * Bu uç nokta, şirketin ana İnsan Kaynakları (HR) uygulaması veya Active Directory'si (SSO)
 * tarafından periyodik olarak veya olay bazlı çağrılır. Amaç personelin eklendiği veya ayrıldığı
 * anlarda yapay zeka uygulamasındaki hesapların senkronize edilmesidir.
 * 
 * Beklenen Payload Örneği:
 * {
 *   "action": "CREATE" | "UPDATE" | "DELETE",
 *   "user": {
 *      "id": "LDAP-1234",
 *      "name": "Ahmet Yılmaz",
 *      "department": "İnsan Kaynakları",
 *      "isActive": true
 *   }
 * }
 */
router.post('/ldap-sync', (req, res) => {
    try {
        const { action, user } = req.body;
        
        // Basic yetkilendirme (X-Webhook-Token gibi bir header zorunlu olmalı vs.)
        // const authHeader = req.headers['authorization'];
        // if(authHeader !== 'SECRET_LDAP_KEY') return res.status(401).send('Unauthorized');

        if (!action || !user || !user.id) {
            return res.status(400).json({ error: "Eksik parametreler. (action, user.id gereklidir)" });
        }

        let users = {};
        if (fs.existsSync(usersFile)) {
            users = JSON.parse(fs.readFileSync(usersFile, 'utf8') || '{}');
        }

        if (action === 'DELETE' || user.isActive === false) {
            delete users[user.id];
            logAudit('WEBHOOK_LDAP_DELETE', 'System', { userId: user.id });
        } else {
            // CREATE VEYA UPDATE (Eğer admin değilse USER olarak ata)
            const existingRole = users[user.id] ? users[user.id].role : 'USER';
            users[user.id] = {
                name: user.name,
                department: user.department,
                role: existingRole,
                isLdap: true,
                password: null // LDAP kullanıcısı, DB şifresi barındırmaz
            };
            logAudit('WEBHOOK_LDAP_UPSERT', 'System', { userId: user.id, department: user.department });
        }

        fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));

        res.json({ 
            status: "SUCCESS", 
            message: `Kullanıcı ${action} işlemi senkronize edildi.`,
            id: user.id 
        });

    } catch (e) {
        console.error("[WEBHOOK] LDAP senkronizasyon başarısız:", e.message);
        res.status(500).json({ error: e.message });
    }
});

module.exports = router;
