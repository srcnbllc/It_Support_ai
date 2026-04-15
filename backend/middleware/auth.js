/**
 * Authentication Middleware
 * Validates LDAP credentials or active sessions
 */

const ldap = require('../integrations/ldapService');

async function authenticateRequest(req, res, next) {
  const { username, password } = req.headers;
  
  // 1. Check for basic LDAP auth headers (for admin/api access)
  if (username && password) {
    const user = await ldap.authenticate(username, password);
    if (user) {
      req.user = user;
      return next();
    }
    return res.status(401).json({ error: "Geçersiz kurumsal kimlik bilgileri." });
  }

  // 2. Fallback to public access for chat if no auth required
  // (In production, would check JWT or Session cookie)
  next();
}

/**
 * Role Check Middleware
 */
function authorize(roles = []) {
  return (req, res, next) => {
    if (!req.user) return res.status(403).json({ error: "Yetkisiz erişim." });
    
    if (roles.length > 0 && !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Bu işlem için yetkiniz bulunmuyor." });
    }
    
    next();
  };
}

module.exports = { authenticateRequest, authorize };
