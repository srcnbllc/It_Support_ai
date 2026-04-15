# BT Pozitif AI - Kurumsal BT Destek Platformu 🚀

BT Pozitif AI, tamamen yerel (offline) çalışan, veri güvenliğini ön planda tutan, 4 katmanlı bir yapay zeka destekli Bilgi Teknolojileri destek sistemidir.

## 🧠 4 Katmanlı Yapay Zeka Mimarisi
Sistem, CPU kullanımını optimize etmek ve doğruluk oranını artırmak için şu akışı izler:

1.  **KATMAN 1 → Kural Motoru (Hızlı):** Regex tabanlı, çok yaygın sorunlar (şifre sıfırlama, internet yok vb.) için anında yanıt.
2.  **KATMAN 2 → SSS Motoru (Yapılandırılmış):** `faq.json` üzerinden kategorize edilmiş kurumsal SSS eşleşmesi.
3.  **KATMAN 3 → RAG (Doküman Bazlı AI):** Kurumsal PDF ve TXT dokümanlarından (Vektör tabanlı) bilgi çekerek yanıt üretme.
4.  **KATMAN 4 → LLM (Ollama - Mistral):** Hiçbir çözüm bulunamazsa, genel AI muhakemesi ile adım adım kılavuz oluşturma.

*Çözüm bulunamazsa sistem otomatik olarak bilet (ticket) oluşturur ve BT ekibine aktarır.*

## ✨ Özellikler
- **%100 Yerel:** Ollama (Mistral) ile ağ dışına veri çıkışı olmaz.
- **Türkçe Optimizasyonu:** Tüm yanıtlar kısa, net ve adım adım Türkçe'dir.
- **Performans:** Tepki önbellekleme (Caching) ve CPU dostu token yönetimi.
- **Yönetim Paneli:** Premium arayüz ile AI kontrolü, istatistikler ve döküman indeksleme.
- **WhatsApp Entegrasyonu:** Kurumsal WhatsApp hattı üzerinden aynı AI mantığı ile destek.

## 🛠 Kurulum

1.  **Ollama Kurulumu:**
    ```bash
    ollama pull mistral
    ```
2.  **Bağımlılıklar:**
    ```bash
    npm install
    ```
3.  **Başlatma (İndeksleme):**
    ```bash
    node scripts/initProject.js
    ```

## 🌐 Veri Tabanı (PostgreSQL)
Sistem, kurumsal ölçekte performans için **PostgreSQL** kullanır. 
1. `.env` dosyasındaki veritabanı bilgilerini düzenleyin.
2. PostgreSQL servisi ayakta olduğundan emin olun.

## 🚀 Sistemi Başlatma (Üretim Ortamı)

Panelin ve asistanın sürekli ayakta kalması için **PM2** kullanılması önerilir:

```bash
# PM2 Kurulumu (Gerekirse)
npm install -g pm2

# Sistemi Kümelenmiş (Cluster) Modda Başlat
pm2 start ecosystem.config.js

# Durumu Kontrol Et
pm2 status
```

Alternatif olarak manuel başlatma:
```bash
npm start
```
- **API & Panel:** `http://localhost:3000`
- **Sanal Sohbet:** `http://localhost:3000/chat`

## 📊 Yönetim Paneli
Yönetim paneli üzerinden:
- AI aktivasyonunu açıp kapatabilir,
- Token limitlerini ayarlayabilir,
- Sohbet kayıtlarını ve katman kullanım oranlarını izleyebilir,
- Yeni dökümanları (PDF/TXT) sisteme tanıtabilirsiniz.

---

## 💬 Sanal Sohbet Ortamı ve Test Senaryoları

Sistemin zekasını test etmek için `http://localhost:3000/chat` adresindeki **Sanal Sohbet** arayüzünü kullanabilirsiniz.

### Örnek Test Senaryoları:

1.  **Katman 1 (Hızlı Kural):**
    - *Soru:* "Şifremi unuttum, ne yapmalıyım?"
    - *Beklenen:* Anında kural tabanlı yanıt döner.
2.  **Katman 2 (SSS Eşleşmesi):**
    - *Soru:* "VPN bağlantısı nasıl kurulur?"
    - *Beklenen:* FAQ bankasındaki AnyConnect adımları döner.
3.  **Katman 3 (RAG - Doküman):**
    - *Soru:* "Yeni personel için bilgisayar talebi süreci nasıldır?"
    - *Beklenen:* `bt_rehber.txt` içindeki EBYS formu bilgisi ve kaynak belirtilerek döner.
4.  **Katman 4 (Yapay Zeka - LLM):**
    - *Soru:* "Bilgisayarım çok yavaşladı, hızlandırmak için teknik önerilerin neler?"
    - *Beklenen:* Mistral modeli üzerinden genel teknik tavsiyeler döner.
5.  **Eskalasyon (Bilet Oluşturma):**
    - *Soru:* "Dün akşamki maç ne oldu?" (BT dışı konu)
    - *Beklenen:* Otomatik çözüm bulunamadığı belirtilir ve bilet ID'si döner.
