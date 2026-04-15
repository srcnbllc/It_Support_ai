/**
 * n8n Integration Service
 * Orchestrates external automation workflows
 */

const axios = require('axios');
const config = require('../../config/config.json');

/**
 * Trigger an n8n workflow webhook
 */
async function triggerWorkflow(webhookUrl, data) {
  if (!webhookUrl) return { success: false, error: 'No webhook URL' };

  try {
    const response = await axios.post(webhookUrl, {
      ...data,
      timestamp: new Date().toISOString(),
      source: 'BT_Asistan_AI'
    });
    return { success: true, data: response.data };
  } catch (err) {
    console.error("[n8n] Workflow Trigger Error:", err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Handle direct enterprise actions (e.g. Password Reset) via n8n
 */
async function executeEnterpriseAction(actionName, payload) {
  const actions = config.n8nActions || {};
  const webhook = actions[actionName];
  
  if (!webhook) {
    console.log(`[n8n] Action ${actionName} not mapped back to a workflow.`);
    return { success: false, error: 'Action not mapped' };
  }

  return await triggerWorkflow(webhook, payload);
}

module.exports = { triggerWorkflow, executeEnterpriseAction };
