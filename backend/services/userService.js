const fs = require('fs');
const path = require('path');
const ldap = require('../integrations/ldapService');

const usersFile = path.join(__dirname, '../../knowledge/users.json');

let usersCache = null;

// Ensure users file exists with some dummy data
function ensureUsersFile() {
  const dir = path.dirname(usersFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  
  if (!fs.existsSync(usersFile)) {
    const initialUsers = {
      "905551234567": { name: "Ahmet Yılmaz", department: "Muhasebe", role: "Uzman" },
      "905559876543": { name: "Ayşe Demir", department: "İK", role: "Müdür" },
      "905551112233": { name: "Ali Yılmaz", department: "BT", role: "Admin" }
    };
    fs.writeFileSync(usersFile, JSON.stringify(initialUsers, null, 2));
  }
}

/**
 * Load users from JSON file (Memory Cache)
 */
function getUsers() {
  if (usersCache) return usersCache;
  
  try {
    ensureUsersFile();
    if (fs.existsSync(usersFile)) {
        const data = fs.readFileSync(usersFile, 'utf8');
        usersCache = JSON.parse(data || '{}');
        return usersCache;
    }
  } catch (err) {
    console.error("[User] Cache Load Error:", err.message);
  }
  return {};
}

/**
 * Identify user by identifier (phone, email, unique-id)
 * Prioritizes Domain (LDAP) lookup for official identity
 */
async function getUserByIdentifier(id, channel = 'web') {
  const guestUser = { 
    id, 
    name: 'Misafir Kullanıcı', 
    department: 'Genel', 
    role: 'Guest', 
    isRegistered: false, 
    source: 'Guest' 
  };

  if (!id) return guestUser;

  try {
    // 1. Check LDAP integration if it's GSM (WP) or Email
    const attr = (id.toString().includes('@')) ? 'email' : 'gsm';
    const ldapUser = await ldap.searchByAttribute(attr, id.toString());
    
    if (ldapUser) {
      return { 
        id,
        name: ldapUser.name,
        department: ldapUser.department,
        role: ldapUser.role,
        email: ldapUser.email,
        isRegistered: true, 
        source: 'LDAP' 
      };
    }

    // 2. Fallback to local user cache
    const users = getUsers();
    const localUser = users[id.toString()];
    
    if (localUser) {
      return { 
        id,
        name: localUser.name,
        department: localUser.department,
        role: localUser.role,
        isRegistered: true, 
        source: 'Local' 
      };
    }

    return guestUser;
  } catch (err) {
    console.error("[User] Identification Error:", err.message);
    return guestUser;
  }
}

/**
 * Register/Update a user
 */
function upsertUser(id, userData) {
  try {
    const users = getUsers();
    users[id] = { ...users[id], ...userData };
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
    usersCache = users; // Update cache
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Synchronize all LDAP users to local cache
 */
async function syncWithLdap() {
  try {
    console.log("[User] Triggering LDAP Synchronization...");
    const success = await ldap.syncUsers();
    if (success) {
      reloadCache();
      return true;
    }
  } catch (err) {
    console.error("[User] Sync Error:", err.message);
  }
  return false;
}

function reloadCache() {
  usersCache = null;
  return getUsers();
}

module.exports = { 
  getUserByIdentifier, 
  upsertUser, 
  syncWithLdap,
  reloadCache 
};

