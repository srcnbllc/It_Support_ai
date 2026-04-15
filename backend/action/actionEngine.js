const fs = require('fs');
const path = require('path');

/**
 * Action Engine - Executor for high-level IT operations & App Hooks
 */
const actions = {
  vpn: require('./actions/vpnAction'),
  password: require('./actions/passwordReset'),
  lookup: require('./actions/userLookup'),
  // IT Destek Bileti (Ticket) Oluşturma
  ticket: require('./actions/ticketAction'),
  // Envanter / Zimmet Sorgulama (Step 4)
  zimmet: require('./actions/inventoryAction')
};

async function runAction(intent, data) {
  if (actions[intent]) {
    console.log(`[ACTION] Executing: ${intent}`);
    return await actions[intent](data);
  }
  console.warn(`[ACTION] No handler found for intent: ${intent}`);
  return { success: false, message: "Bu işlem için henüz bir motor tanımlanmamış." };
}

module.exports = { runAction };
