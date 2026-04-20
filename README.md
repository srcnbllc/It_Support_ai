# 🤖 Boğaziçi AI — Kurumsal BT Destek Asistanı

> **Enterprise IT Support Platform** — Ollama tabanlı, RAG destekli, çok kanallı (Web + WhatsApp) kurumsal yapay zeka asistanı.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=flat-square)](https://nodejs.org) [![React](https://img.shields.io/badge/React-17-blue?style=flat-square)](https://reactjs.org) [![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-orange?style=flat-square)](https://ollama.com)

---

## 📋 Özellikler

| Modül | Açıklama |
|-------|----------|
| 🧠 **5 Katmanlı AI Motoru** | Rule → FAQ → Semantic → RAG → LLM hiyerarşik karar mimarisi |
| 📚 **Auto-RAG** | PDF, Word, Excel, CSV belgelerini otomatik indeksleyen bilgi tabanı |
| 💬 **Web Chat** | Gerçek zamanlı streaming sohbet arayüzü |
| 📱 **WhatsApp Gateway** | Meta Cloud API entegrasyonu ile WhatsApp Bot |
| 🏢 **Org Chart** | Üstten-alta ağaç yapısında organizasyon şeması yönetimi |
| 🎫 **Bilet Sistemi** | AI tarafından otomatik oluşturulan destek biletleri |
| 📊 **Admin Paneli** | 12 modüllü kurumsal yönetim arayüzü |

---

## 🚀 Hızlı Kurulum

### Ön Gereksinimler
- **Node.js** v18+
- **Ollama** kurulu ve çalışıyor ([ollama.com](https://ollama.com))
- Önerilen model: `ollama pull phi` veya `ollama pull mistral`

### 1. Projeyi Klonla
```bash
git clone https://github.com/srcnbllc/It_Support_ai.git
cd It_Support_ai
```

### 2. Backend Bağımlılıkları
```bash
npm install
```

### 3. Frontend Build
```bash
cd frontend
npm install
npm run build
cp -r dist/* ../backend/public/
cd ..
```

### 4. Ortam Değişkenleri
`.env` dosyasını oluştur:
```env
PORT=3000
OLLAMA_URL=http://localhost:11434/api/generate
OLLAMA_MODEL=phi:latest
```

### 5. Başlat
```bash
# Direkt Node.js ile
node backend/app.js

# veya PM2 ile (Production)
npm install -g pm2
pm2 start ecosystem.config.js
```

Uygulama `http://localhost:3000` adresinde açılır.

---

## 🏗️ Proje Yapısı

```
bt-support-ai/
├── backend/
│   ├── app.js              # Ana Express sunucusu
│   ├── core/               # AI karar motorları
│   │   ├── contextEngine.js    # LDAP + hafıza yönetimi
│   │   ├── intentEngine.js     # Intent classification
│   │   └── responseEngine.js   # 5-katman yanıt üretimi
│   ├── engines/            # Rule & FAQ motorları
│   ├── services/           # RAG, log, kullanıcı servisleri
│   ├── routes/             # API endpoint'leri
│   ├── database/           # JSON tabanlı veritabanı
│   └── watchers/           # Auto-RAG dosya izleyici
├── frontend/
│   └── src/
│       ├── pages/          # 12 admin sayfası
│       └── components/     # Sidebar vb.
├── knowledge/
│   ├── documents/          # RAG dokümanları (PDF, Word...)
│   ├── faq.json            # Sık sorulan sorular bankası
│   └── users.json          # Personel kayıtları
├── ai/
│   ├── Modelfile           # Kurumsal Ollama model tanımı
│   └── prompts/            # Sistem promptları
└── config/
    └── config.json         # Uygulama konfigürasyonu
```

---

## ⚙️ Konfigürasyon

`config/config.json` veya Admin Panel → AI Kontrol üzerinden:

| Parametre | Varsayılan | Açıklama |
|-----------|-----------|----------|
| `ollamaModel` | `phi:latest` | Kullanılacak LLM modeli |
| `maxTokens` | `400` | Maksimum yanıt uzunluğu |
| `temperature` | `0.3` | Yaratıcılık seviyesi (0=deterministik) |
| `cacheEnabled` | `true` | FAQ cache aktif mi? |

---

## 📡 API Endpoint'leri

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `POST` | `/api/chat` | Ana sohbet endpoint |
| `GET` | `/api/chat/history/:userId` | Kullanıcı geçmişi |
| `GET` | `/api/chat-stream` | SSE streaming yanıt |
| `POST` | `/admin/upload-docs` | Döküman yükleme (RAG) |
| `GET` | `/admin/stats` | Dashboard istatistikleri |
| `GET` | `/admin/analytics` | Raporlama verileri |

---

## 🔒 Güvenlik Notları

- `.env` dosyanızı **asla** commit etmeyin
- WhatsApp `apiKey` değerini güvenli saklayın
- Production ortamında `CORS` ayarlarını kısıtlayın

---

## 📝 Lisans

MIT © Boğaziçi Yönetim A.Ş.
