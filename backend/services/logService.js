/**
 * Enhanced Log Service
 * Features: JSONL interactions, error logs, failed query tracking, audit log
 */

const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
const logFile = path.join(logsDir, 'conversations.log');
const errorFile = path.join(logsDir, 'errors.log');
const failedFile = path.join(logsDir, 'failed_queries.log');
const auditFile = path.join(logsDir, 'audit.log');

function ensureDir() {
  if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Log a chat interaction (JSONL format - high performance append)
 */
function logInteraction(user, message, response, category, resolved, layer = 0, confidence = 0.8) {
  try {
    ensureDir();
    const entry = {
      user,
      message,
      response: (response && typeof response === 'string') ? response.substring(0, 500) : '',
      category,
      resolved,
      layer,
      confidence,
      tokenUsage: layer >= 3 ? Math.ceil((message.length + (response ? response.length : 0)) / 4) : 0,
      timestamp: new Date().toISOString()
    };
    fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
  } catch (err) {
    console.error('[Log] Interaction log failed:', err.message);
  }
}

/**
 * Log failed/unresolved queries - shown in admin panel for manual FAQ creation
 */
function logFailedQuery(message, context = {}, reason = '') {
  try {
    ensureDir();
    const entry = {
      message,
      user: context.name || context.userId,
      department: context.department,
      reason,
      status: 'unresolved',
      timestamp: new Date().toISOString()
    };
    fs.appendFileSync(failedFile, JSON.stringify(entry) + '\n');
    
    // Auto-Learning Trigger: Her 5 başarısız sorguda bir sistemi 'düşünmeye' ve eksikleri tamamlamaya zorla
    const { processMissingKnowledge } = require('./autoLearner');
    processMissingKnowledge().catch(e => console.error("[LEARN] Background Synthesis Error:", e.message));
    
  } catch (err) {
    console.error('[Log] Failed query log error:', err.message);
  }
}

/**
 * Read failed queries (for admin learning system)
 */
function getFailedQueries(limit = 50) {
  try {
    ensureDir();
    if (!fs.existsSync(failedFile)) return [];
    const lines = fs.readFileSync(failedFile, 'utf8').split('\n').filter(l => l.trim());
    return lines.slice(-limit).map(l => JSON.parse(l)).reverse();
  } catch (e) {
    return [];
  }
}

/**
 * Mark a failed query as resolved (admin action)
 */
function resolveFailedQuery(timestamp) {
  try {
    if (!fs.existsSync(failedFile)) return false;
    const lines = fs.readFileSync(failedFile, 'utf8').split('\n').filter(l => l.trim());
    const updated = lines.map(l => {
      try {
        const entry = JSON.parse(l);
        if (entry.timestamp === timestamp) entry.status = 'resolved';
        return JSON.stringify(entry);
      } catch (e) { return l; }
    });
    fs.writeFileSync(failedFile, updated.join('\n') + '\n');
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Standard error logging
 */
function logError(errorMsg) {
  try {
    ensureDir();
    const timestamp = new Date().toISOString();
    fs.appendFileSync(errorFile, `[${timestamp}] ERROR: ${errorMsg}\n`);
    console.error(`[${timestamp}] ERROR: ${errorMsg}`);
  } catch (err) {
    console.error('Failed to write to error log:', err);
  }
}

/**
 * Audit log for admin actions (security)
 */
function logAudit(action, actor, details = {}) {
  try {
    ensureDir();
    const entry = {
      action,
      actor,
      details,
      ip: details.ip || 'unknown',
      timestamp: new Date().toISOString()
    };
    fs.appendFileSync(auditFile, JSON.stringify(entry) + '\n');
  } catch (err) {
    console.error('[Log] Audit log error:', err.message);
  }
}

/**
 * Read interaction logs with stats
 */
function getStats(limit = 200) {
  try {
    ensureDir();
    if (!fs.existsSync(logFile)) return { totalQueries: 0, layerUsage: {}, avgTokenUsage: 0, recentLogs: [], trend: { categories: [], data: [] } };
    const data = fs.readFileSync(logFile, 'utf8');
    const lines = data.split('\n').filter(l => l.trim());
    const allLogs = lines.map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
    const logs = allLogs.slice(-limit);

    // Trend Calculation (Last 7 Days)
    const trendMap = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dayStr = d.toLocaleDateString('tr-TR', { weekday: 'short' });
      const dateKey = d.toISOString().split('T')[0];
      trendMap[dateKey] = { label: dayStr, count: 0 };
    }

    allLogs.forEach(l => {
      const d = new Date(l.timestamp).toISOString().split('T')[0];
      if (trendMap[d]) trendMap[d].count++;
    });

    // Feedback Stats
    let satisfactionRate = 0;
    const feedbackFile = path.join(__dirname, '../../logs/feedback.log');
    if (fs.existsSync(feedbackFile)) {
      try {
        const fLines = fs.readFileSync(feedbackFile, 'utf8').split('\n').filter(l => l.trim());
        const fLogs = fLines.map(l => { try { return JSON.parse(l); } catch(e) { return null; } }).filter(Boolean);
        const likes = fLogs.filter(l => l.type === 'like').length;
        if (fLogs.length > 0) satisfactionRate = Math.round((likes / fLogs.length) * 100);
      } catch (e) { console.error("[STATS] Feedback Error:", e.message); }
    }

    // Top Queries Calculation
    const queryCounts = {};
    allLogs.forEach(l => {
        const q = (l.message && l.message.toLowerCase() || "").trim();
        if (q) queryCounts[q] = (queryCounts[q] || 0) + 1;
    });
    const topInquiries = Object.entries(queryCounts)
        .sort((a,b) => b[1] - a[1])
        .slice(0, 5)
        .map(([query, count]) => ({ query, count }));

    return {
      totalRequests: lines.length,
      trend: {
        categories: Object.values(trendMap).map(v => v.label),
        data: Object.values(trendMap).map(v => v.count)
      },
      topInquiries,
      layerUsage: {
        layer1: allLogs.filter(l => l.layer === 1).length,
        layer2: allLogs.filter(l => l.layer === 2).length,
        layer3: allLogs.filter(l => l.layer === 3).length,
        layer4: allLogs.filter(l => l.layer === 4).length,
        layer5: allLogs.filter(l => l.layer === 5).length,
        escalated: allLogs.filter(l => l.layer === 0).length
      },
      failedQueriesCount: fs.existsSync(failedFile) ? fs.readFileSync(failedFile, 'utf8').split('\n').filter(l => l.trim()).length : 0,
      satisfactionRate: satisfactionRate,
      avgConfidence: allLogs.length > 0
        ? (allLogs.reduce((acc, l) => acc + (l.confidence || 0), 0) / (allLogs.filter(l => l.confidence).length || 1)).toFixed(2)
        : 0.85,
      recentLogs: allLogs.slice(-20).reverse()
    };
  } catch (err) {
    return { totalRequests: 0, trend: { categories: [], data: [] }, recentLogs: [], error: err.message };
  }
}

/**
 * Log user feedback (like/dislike) and Update Reinforcement Learning Memory
 */
function logFeedback(data) {
  try {
    ensureDir();
    const feedbackFile = path.join(logsDir, 'feedback.log');
    const learnedFile = path.join(__dirname, '../../backend/database/learned_patterns.json');
    
    // 1. Standard log
    fs.appendFileSync(feedbackFile, JSON.stringify(data) + '\n');

    // 2. Memory Update (Reinforcement Learning)
    if (data.type === 'like' && data.preview && data.query) {
      const queryKey = data.query.toLowerCase().trim().replace(/[^a-z0-9ğüşıöç ]/g, '');
      let memory = {};
      
      if (fs.existsSync(learnedFile)) {
        try { memory = JSON.parse(fs.readFileSync(learnedFile, 'utf8') || '{}'); } catch(e) {}
      }

      // Store or update the "Gold Answer" mapping
      memory[queryKey] = {
        response: data.response || data.preview,
        likes: ((memory[queryKey] && memory[queryKey].likes) || 0) + 1,
        lastUpdated: new Date().toISOString()
      };

      fs.writeFileSync(learnedFile, JSON.stringify(memory, null, 2));
      console.log(`[LEARN] Pattern updated for query: "${queryKey}"`);
    }

    return true;
  } catch (err) {
    console.error('[Log] Feedback log error:', err.message);
    return false;
  }
}

/**
 * Get audit logs
 */
function getAuditLogs(limit = 50) {
  try {
    if (!fs.existsSync(auditFile)) return [];
    const lines = fs.readFileSync(auditFile, 'utf8').split('\n').filter(l => l.trim());
    return lines.slice(-limit).map(l => JSON.parse(l)).reverse();
  } catch (e) {
    return [];
  }
}

module.exports = {
  logInteraction,
  logFailedQuery,
  getFailedQueries,
  resolveFailedQuery,
  logError,
  logAudit,
  getStats,
  getAuditLogs,
  logFeedback
};
