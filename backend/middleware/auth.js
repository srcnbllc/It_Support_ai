const jwt = require("jsonwebtoken");

const SECRET = process.env.JWT_SECRET || "bogazici_super_secret_key";

function auth(req, res, next) {
  // Authorization: Bearer <token>
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: "Yetkisiz erişim. Token bulunamadı." });

  const token = header.split(" ")[1] || header;

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    res.status(403).json({ error: "Geçersiz veya süresi dolmuş token." });
  }
}

module.exports = { auth, SECRET };
