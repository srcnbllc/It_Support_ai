const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { SECRET } = require('../middleware/auth');

// Yüklenen kullanıcı veritabanı
const usersFile = path.join(__dirname, '../../knowledge/users.json');

// MOCK ADMİN KULLANICISI (Kullanıcılar dosyasında yoksa diye yedek)
const defaultAdmin = { username: "admin", password: "12345", role: "admin", name: "Sistem Yöneticisi", department: "BT" };

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  let users = {};
  try {
    if (fs.existsSync(usersFile)) {
      users = JSON.parse(fs.readFileSync(usersFile, 'utf8') || '{}');
    }
  } catch (err) {
    console.error("[AUTH] Kullanıcı dosyası okunamadı", err.message);
  }

  let foundUser = null;

  // Özel admin kontrolü (Sistemi ayakta tutmak için)
  if (username === defaultAdmin.username && password === defaultAdmin.password) {
    foundUser = defaultAdmin;
  } else {
    // knowledge/users.json içinde ara
    for (const [id, user] of Object.entries(users)) {
      if (id === username || user.name.toLowerCase().includes(username.toLowerCase())) {
        // Eğer kullanıcı LDAP SSO ise ve sahte parola atılmışsa giriş serbest
        if (user.isLdap) {
            foundUser = { id, ...user }; break;
        } 
        // Ldap değilse veritabanındaki gerçek parolasıyla eşleşmesi zorunlu
        else if (user.password === password) {
            foundUser = { id, ...user }; break;
        }
      }
    }
  }

  if (!foundUser) {
    return res.status(401).json({ error: "Girdiğiniz bilgilere ait kullanıcı bulunamadı veya şifre hatalı." });
  }

  // Eğer kullanıcı hesabı SUSPENDED (Pasif) ise girişe izin verme
  if (foundUser.isActive === false) {
    return res.status(403).json({ error: "Bu hesap yöneticiler tarafından askıya alınmıştır. Lütfen BT birimi ile görüşün." });
  }

  // Token Üret
  const token = jwt.sign(
    { id: foundUser.id || foundUser.username, role: foundUser.role, name: foundUser.name, department: foundUser.department },
    SECRET,
    { expiresIn: '24h' }
  );

  res.json({ token, message: "Giriş başarılı", user: foundUser });
});

module.exports = router;
