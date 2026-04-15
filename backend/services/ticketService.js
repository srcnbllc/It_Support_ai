const fs = require('fs');
const path = require('path');
const { logError } = require('./logService');

const ticketsFile = path.join(__dirname, '../../logs/tickets.log');

// Ensure the tickets directory exists
function ensureTicketsFile() {
  const dir = path.dirname(ticketsFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/**
 * Generates an internal support ticket (High Performance Append)
 */
function createTicket(user, issue, category, attempted_solutions = []) {
  try {
    ensureTicketsFile();
    const ticketId = `IT-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const ticket = {
      id: ticketId,
      user,
      issue,
      category,
      attempted_solutions,
      status: 'Open',
      timestamp: new Date().toISOString()
    };
    
    // Append instead of reading entire file
    fs.appendFileSync(ticketsFile, JSON.stringify(ticket) + "\n");
    
    console.log(`[TICKET SYSTEM] Internal support ticket generated: ${ticketId}`);
    return ticket;
  } catch (err) {
    logError(`Error creating ticket: ${err.message}`);
    return null;
  }
}

/**
 * Get all tickets (Line-delimited JSON read)
 */
function getTickets() {
  try {
    if (!fs.existsSync(ticketsFile)) return [];
    const content = fs.readFileSync(ticketsFile, 'utf8');
    return content.trim().split('\n').filter(l => l).map(line => JSON.parse(line));
  } catch (err) {
    console.error("[TICKET SYSTEM] Read Error:", err.message);
    return [];
  }
}

/**
 * Resolve a ticket by ID
 */
function resolveTicket(id) {
  try {
    const tickets = getTickets();
    const updated = tickets.map(t => t.id === id ? { ...t, status: 'Resolved', resolvedAt: new Date().toISOString() } : t);
    
    // Rewrite entire file (small log for now)
    fs.writeFileSync(ticketsFile, updated.map(t => JSON.stringify(t)).join('\n') + '\n');
    return true;
  } catch (err) {
    return false;
  }
}

module.exports = {
  createTicket,
  getTickets,
  resolveTicket
};
