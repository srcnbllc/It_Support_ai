# Boğaziçi Enterprise AI - Dockerfile
# Production-ready Node.js container for AI Assistant Platform

FROM node:18-alpine

# Çalışma dizini oluşturma
WORKDIR /usr/src/app

# Sadece bağımlılık dosyalarını kopyala
COPY package*.json ./

# Sadece production paketlerini kur
# Backend bağımlılıkları backend/'in altında olabileceği için kök dizinde npm var mı kontrolü
RUN if [ -f package.json ]; then npm ci --only=production; fi

# Tüm dosyaları kopyala
COPY . .

# Eğer backend dizininde kendi package.json dosyası varsa içine girip yükle
WORKDIR /usr/src/app/backend
RUN npm install --production

# Knowledge base klasörlerinin dışarıdan da (volume) verilebilmesi için
RUN mkdir -p ../knowledge/documents

# PM2 kurulumu (Uygulamayı ayakta tutmak için)
RUN npm install -g pm2

# Container Port'unu dışa aç
EXPOSE 3000

# PM2 ile başlat (Eğer ecosystem dosyası varsa)
# Ecosystem yoksa direkt node ile / pm2 process.yml
CMD ["pm2-runtime", "app.js", "--name", "bogazici-ai"]
