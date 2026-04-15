/**
 * Role Check Middleware
 * Handles authorization based on user roles (Admin, DeptManager, User, Guest)
 */

const { getUserByIdentifier } = require('../services/userService');

/**
 * Middleware factory for checking specific roles
 * @param {Array<string>} allowedRoles 
 */
function authorize(allowedRoles = []) {
  return async (req, res, next) => {
    try {
      // Get user from token/session/request (auth.js should have attached it)
      const user = req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, error: 'Authentication required' });
      }

      // Check if user role is in the allowed list
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        console.warn(`[AUTH] Access denied for user ${user.id} (Role: ${user.role}) trying to access ${req.originalUrl}`);
        return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions' });
      }

      next();
    } catch (err) {
      console.error("[AUTH] Role check error:", err.message);
      res.status(500).json({ success: false, error: 'Internal authorization error' });
    }
  };
}

module.exports = { authorize };
