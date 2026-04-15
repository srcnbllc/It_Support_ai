# Boğaziçi AI - Kurumsal Mimari ve Entegrasyon Kılavuzu

Bu doküman, Master Prompt kapsamında talep edilen gelişmiş kurumsal özelliklerin (ERP/CRM entegrasyonu, RBAC, Ölçeklenebilirlik) teknik tanımını ve yol haritasını içerir.

## 1. Sistem Mimarisi (Katmanlı)

Sistem, CPU tabanlı VMware ortamında maksimum verim almak üzere mikro-servis mantığına yakın modüler bir yapıda kurulmuştur:

- **AI Engine (Ollama):** `phi3:mini` (Q4) modeli ile düşük gecikmeli yanıt üretimi.
- **RAG & Vector Storage:** Hybrid Search (Vektör + Anahtar Kelime) ve otomatik belge izleyici (Watcher).
- **Core Orchestrator (responseEngine.js):** Beş katmanlı (Rules -> FAQ -> RAG -> Action -> LLM) yanıt yönetimi.
- **Service Layer:** `userService`, `logService`, `departmentService`.

## 2. Kurumsal Entegrasyonlar (ERP / CRM / DB)

Master Prompt'ta belirtilen dış sistem entegrasyonları için `action/actionEngine.js` katmanı üzerinden aşağıdaki yapılar kurulabilir:

### ERP Entegrasyonu (SAPA/Logo vb.)
- **Amaç:** Personel hak ediş, izin durumu veya stok sorgulama.
- **Metot:** REST API üzerinden kimlik doğrulamalı (OAuth2) istekler.
- **Konum:** `backend/action/actionEngine.js` içerisinde yeni bir handler olarak tanımlanır.

### CRM Entegrasyonu
- **Amaç:** Müşteri/Site sakini şikayet kaydı veya durum sorgulama.
- **Metot:** Webhook veya Event-driven (RabbitMQ/Kafka) yapı.

## 3. Güvenlik ve Uyumluluk (RBAC & KVKK)

### RBAC (Rol Tabanlı Erişim Kontrolü)
- Sistemde `users.json` üzerinden tanımlanan `Admin`, `BT`, `Personel` rolleri mevcuttur.
- **İyileştirme:** `adminRoutes.js` üzerinde bir middleware katmanı eklenerek sadece ilgili rollerin RAG veri havuzunu yönetmesi sağlanabilir.

### KVKK (Veri Maskeleme)
- `responseEngine.js` içerisindeki `maskSensitiveData` fonksiyonu ile T.C. Kimlik No ve Telefon numaraları otomatik olarak maskelenmektedir.

## 4. Ölçeklenebilirlik ve Monitoring

### Monitoring (Prometheus & Grafana)
- Sistem istatistikleri `/admin/stats` üzerinden JSON olarak sunulmaktadır.
- Bu endpoint `Prometheus Node Exporter` ile dinlenip Grafana üzerinden görselleştirilebilir.

### Kaynak Yönetimi
- VM üzerinde CPU darboğazını önlemek için `OLLAMA_NUM_PARALLEL=1` kısıtlaması uygulanmıştır.
- Trafik arttığında Load Balancer (Nginx) arkasında birden fazla Node.js instance (PM2 Cluster Mode) ve ayrı bir Ollama sunucusu önerilir.

---
**Boğaziçi Yönetim A.Ş. - Kurumsal Yapay Zeka Geliştirme Ekibi**
