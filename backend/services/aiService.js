const axios = require('axios');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

// Configuration
const configPath = path.join(__dirname, '../../config/config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Eşzamanlı bağlantılar için Keep-Alive Agent oluşturulması (internet connection error çözümünün temeli)
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 5 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 5 });
const aiClient = axios.create({ httpAgent, httpsAgent });

// Akıllı Sıraya Sokma Sistemi (LLM Çökmesini Önler)
class PromiseQueue {
  constructor(concurrency = 2) {
    this.concurrency = concurrency;
    this.running = 0;
    this.queue = [];
  }
  
  enqueue(task) {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const res = await task();
          resolve(res);
        } catch (err) {
          reject(err);
        }
      });
      this.runNext();
    });
  }
  
  async runNext() {
    if (this.running >= this.concurrency || this.queue.length === 0) return;
    this.running++;
    const nextTask = this.queue.shift();
    await nextTask();
    this.running--;
    this.runNext();
  }
}

// Ollama'yı yormamak için aynı anda maksimum 2 istek işlenir, kalanlar kuyrukta bekler (10-15 kullanıcı desteği)
const llmQueue = new PromiseQueue(2);

/**
 * AI Service - Standard interface (Non-streaming)
 */
async function askLLM(prompt, maxRetries = 2) {
  return llmQueue.enqueue(async () => {
    let attempts = 0;
    while (attempts <= maxRetries) {
      try {
        const response = await aiClient.post(config.ollamaUrl || 'http://localhost:11434/api/generate', {
          model: config.ollamaModel || 'phi3:latest',
          prompt,
          stream: false, // Non-streaming
          options: {
            temperature: config.temperature || 0.6,
            num_predict: config.maxTokens || 400
          }
        }, { timeout: 120000 });

        if (response.data && response.data.response) {
          return response.data.response;
        }
        throw new Error("Invalid response from Ollama");
      } catch (err) {
        attempts++;
        if (attempts > maxRetries) throw err;
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  });
}

/**
 * AI Service - Streaming interface
 */
async function askLLMStream(prompt, onChunk, maxRetries = 2) {
  return llmQueue.enqueue(async () => {
    let attempts = 0;
    while (attempts <= maxRetries) {
      try {
        const response = await aiClient.post(config.ollamaUrl || 'http://localhost:11434/api/generate', {
          model: config.ollamaModel || 'phi3:latest',
          prompt,
          stream: true, // Akış aktif
          options: {
            temperature: config.temperature || 0.6,
            num_predict: config.maxTokens || 400
          }
        }, { responseType: 'stream', timeout: 120000 });

        return new Promise((resolve, reject) => {
          let buffer = '';
          response.data.on('data', chunk => {
            buffer += chunk.toString();
            const lines = buffer.split('\n');
            
            // Keep the last partial line in the buffer
            buffer = lines.pop(); 
            
            for (const line of lines) {
              if (!line.trim()) continue;
              try {
                const parsed = JSON.parse(line);
                if (parsed.response) onChunk(parsed.response);
                if (parsed.done) resolve();
              } catch (e) {
                console.warn("[AI STREAM] Parse error line:", line);
              }
            }
          });
          response.data.on('error', err => reject(err));
          response.data.on('end', () => {
             // Process any remaining buffer content
             if (buffer.trim()) {
                try {
                    const parsed = JSON.parse(buffer);
                    if (parsed.response) onChunk(parsed.response);
                } catch(e) {}
             }
             resolve();
          });
        });
      } catch (err) {
        attempts++;
        if (attempts > maxRetries) throw err;
        await new Promise(r => setTimeout(r, 2000));
      }
    }
  });
}

module.exports = { askLLM, askLLMStream };
