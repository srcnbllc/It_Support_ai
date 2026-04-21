/**
 * Layer 1: Rule Engine (Fast Match)
 * Returns: { solution, layer, confidence, apiAction? }
 */

const rules = [
  // Hızlı Oryantasyon & Tanışma (Sıfır Gecikme)
  {
    keywords: ['merhaba', 'selam', 'hey', 'günaydın', 'nasılsın', 'nasilsin'],
    actions: [],
    confidence: 0.98,
    solution: "Merhaba! 😊 Ben **BT Pozitif AI**. Sistemlerin tıkır tıkır çalışmasını sağlayan kişisel şirket asistanınızım. Harika hissediyorum! Sizin için yapabileceğim bir şey var mı?\n\n💡 *Hızlı Bilgi için bana yazın: 'Şifremi unuttum', 'Oryantasyon nedir', 'VPN bağlanmıyor'*."
  },
  {
    keywords: ['anlat', 'ne yapabilirsin', 'kimsin', 'nesin', 'amaç', 'amacın', 'özellik', 'özelliklerin'],
    actions: ['kendini', 'bana', 'nedir', 'neler'],
    confidence: 0.98,
    solution: "Ben Boğaziçi Yönetim'in **Kişisel Şirket Asistanı ve Oryantasyon Rehberi**yim!\n\nAmacım; şirket içi bilgiye anında ulaşmanızı sağlamak, yeni personelin adaptasyonunu hızlandırmak (oryantasyon) ve günlük işlerinizde size bir kısayol aracı olmaktır.\n\n🚀 **Neler yapabilirim?**\n- 🖥️ **BT Destek:** İnternet, VPN, donanım veya şifre sorunlarınıza çözüm sunarım.\n- 🏢 **Kurumsal Bilgi:** Şirket içi süreçler, dokümanlar ve organizasyon yapısı hakkında bilgi veririm.\n- 📦 **Zimmet & Bilet:** Destek kaydı (ticket) açma ve zimmet sorgulama süreçlerinize rehberlik ederim.\n\nSorunuzu hızlıca yazın, destek olayım! ⚡"
  },
  {
    keywords: ['fıkra', 'espri', 'komik'],
    actions: ['anlat', 'yap', 'söyle'],
    confidence: 0.98,
    solution: "Ah, BT dünyasında işler her zaman ciddi olmak zorunda değil! 🤓\n\n'Bir yazılımcı markete gider.\nEşi ona: 'Bir şişe süt al, eğer yumurta varsa 6 tane al' der.\nYazılımcı eve 6 şişe sütle döner!' 🖥️ 🥚\n\nUmarım yüzünüzde ufak bir tebessüm oluşturmuştur. Şimdi, işlerimizle alakalı bir konuda yardımcı olabilir miyim?"
  },

  // Şifre & Hesap
  {
    keywords: ['şifre', 'sifre', 'sfir', 'password', 'parola', 'unuttum'],
    actions: ['sıfırla', 'sifirla', 'reset', 'değiştir', 'degistir', 'unuttum', 'hatırlamıyorum'],
    confidence: 0.92,
    solution: "🔐 **Şifre Sıfırlama Adımları:**\n\n1. **Kurum Portalı:** `https://portal.bogaziciyonetim.com` → *'Şifremi Unuttum'* linkine tıklayın.\n2. **Kaydedilmiş e-posta** veya kurumsal telefon numaranıza doğrulama kodu gelecektir.\n3. Alternatif olarak amirinize danışarak BT birimi üzerinden sıfırlama talep edebilirsiniz.\n\n📞 Acil: **Dahili 1234** (BT Destek Hattı)"
  },

  // İnternet / Ağ
  {
    keywords: ['internet', 'intenet', 'wifi', 'wi-fi', 'bağlantı', 'baglanti', 'network', 'ag', 'ağ'],
    actions: ['yok', 'kesildi', 'yavas', 'yavaş', 'bağlanmıyor', 'baglanmiyor', 'çalışmıyor', 'sorun'],
    confidence: 0.9,
    solution: "🌐 **İnternet Bağlantı Sorunu — Kontrol Listesi:**\n\n1. **Ethernet kablosunu** söküp tekrar takın.\n2. **Wi-Fi'yi kapatıp açın** (Windows: Ağ simgesi → Bağlantıyı kes → Tekrar bağlan).\n3. `ipconfig /release` ardından `ipconfig /renew` komutunu çalıştırın.\n4. Bilgisayarı **yeniden başlatın**.\n5. Sorun devam ederse: **Dahili 1234** veya https://destek.bogaziciyonetim.com"
  },

  // VPN
  {
    keywords: ['vpn', 'uzaktan', 'remote', 'evden', 'dışarıdan', 'tunnel'],
    actions: ['bağlanamıyorum', 'çalışmıyor', 'sorun', 'hata', 'error', 'açılmıyor', 'bağlan'],
    confidence: 0.92,
    solution: "🔒 **VPN Bağlantı Sorun Giderme:**\n\n1. **VPN istemcisini kapatın** ve bilgisayarı yeniden başlatın.\n2. İstemciyi yeniden açıp **kurumsal kullanıcı adı + şifrenizi** kullanın.\n3. Güvenlik duvarı (antivirus) VPN trafiğini engelliyor olabilir — geçici olarak devre dışı bırakın.\n4. **Alternatif sunucu** seçeneği varsa farklı sunucuyu deneyin.\n5. Sorun devam ederse: bt@bogaziciyonetim.com | **Dahili 1234**"
  },

  // E-posta / Outlook
  {
    keywords: ['mail', 'e-posta', 'eposta', 'outlook', 'email', 'posta'],
    actions: ['açılmıyor', 'gelmiyor', 'gönderilmiyor', 'hata', 'sorun', 'çalışmıyor', 'bağlanamıyor'],
    confidence: 0.9,
    solution: "📧 **E-posta / Outlook Sorun Giderme:**\n\n1. Outlook'u tamamen kapatıp yeniden açın.\n2. **Çevrimiçi Durum:** Sağ alt köşede 'Bağlantı Kesildi' yazıyorsa internet bağlantısını kontrol edin.\n3. `Dosya → Hesap Ekle` → Şifrenizi güncelleyin.\n4. Büyük ekler gönderirken limit: **25MB** (daha büyük dosyalar için OneDrive linki kullanın).\n5. Sorun çözülmediyse: **Dahili 1234**"
  },

  // Yazıcı
  {
    keywords: ['yazıcı', 'yazici', 'yazic', 'printer', 'çıktı', 'cikti', 'baskı'],
    actions: ['çalışmıyor', 'calismiyor', 'yazmıyor', 'yazmiyor', 'kağıt', 'kagit', 'sıkıştı'],
    confidence: 0.9,
    solution: "🖨️ **Yazıcı Sorun Giderme:**\n\n1. Yazıcının **açık ve çevrimiçi** olduğunu doğrulayın.\n2. Windows: `Denetim Masası → Yazıcılar → Yazdırma kuyruğunu temizle`.\n3. **Kağıt sıkışması:** Ön kapağı açıp kağıdı dikkatlice çıkarın, mürekkep fişeğini kontrol edin.\n4. Sürücü sorunu: `Başlat → Aygıt Yöneticisi` → Yazıcıya sağ tıkla → *Sürücüyü güncelle*.\n5. Hâlâ sorun varsa: **Dahili 1234**"
  },

  // Bilgisayar Arızası
  {
    keywords: ['bilgisayarım', 'laptop', 'pc', 'bilgisayar', 'ekran', 'kasam'],
    actions: ['bozuldu', 'açılmıyor', 'yavaşladı', 'donuyor', 'çöküyor', 'kapanıyor', 'mavi ekran'],
    confidence: 0.88,
    solution: "💻 **Bilgisayar Sorunu — İlk Adımlar:**\n\n1. **Yeniden başlatın** (kapatıp açın, bekleme modundan değil).\n2. **Mavi Ekran (BSOD):** Hata kodunu bana yazın, çözümü araştıralım.\n3. **Yavaşlık:** `Ctrl+Shift+Esc` → Görev Yöneticisi → CPU/RAM kullanan uygulamalara bakın.\n4. **Açılmıyor:** Güç kablosunu kontrol edin; batarya şarjlı mı?\n5. Çözüm bulunamazsa servis formu: https://destek.bogaziciyonetim.com | **Dahili 1234**"
  },

  // EBYS
  {
    keywords: ['ebys', 'ebis', 'ebiyes', 'evrak', 'e-belediye', 'imza', 'onay'],
    actions: ['nasıl', 'acilır', 'acilmiyor', 'giriş', 'yetki', 'girerim', 'kullanım'],
    confidence: 0.93,
    solution: "📋 **EBYS (Elektronik Belge Yönetim Sistemi):**\n\n1. **Giriş:** e-Belediye Portalı → 'EBYS Uygulaması' ikonuna tıklayın.\n2. **İmza Yetkisi:** Yetkilendirme için BT birimine servis formu açmalısınız.\n3. **Evrak Onayı:** Sisteme biriken onaylar için 'Bekleyen İşlemler' sekmesini kontrol edin.\n4. Sorun için: ebys@bogaziciyonetim.com | **Dahili 1100**"
  },

  // Zimmet
  {
    keywords: ['zimmet', 'zimet', 'ziimmet', 'zimetim', 'envanter', 'eşya', 'demirbaş'],
    actions: ['nerde', 'nerede', 'gör', 'bak', 'listele', 'üstümde', 'göster', 'sorgula'],
    confidence: 0.93,
    solution: "📦 **Zimmet Sorgulama:**\n\nZimmetlerinizi ve demirbaşlarınızı görüntülemek için:\n\n🔗 **https://zimmet.bogaziciyonetim.com**\n\nKurumsal **sicil numaranızla** giriş yapabilirsiniz. Zimmet kaydınızda hata varsa BT birimine bildirin: **Dahili 1234**"
  },

  // Destek Talebi
  {
    keywords: ['talep', 'arıza', 'servis', 'destek', 'ticket', 'bilet'],
    actions: ['aç', 'oluştur', 'ilet', 'bildir', 'yapılır', 'kayıt'],
    confidence: 0.9,
    solution: "🎫 **BT Destek Talebi Oluşturma:**\n\n🔗 **https://destek.bogaziciyonetim.com**\n\nPortalda 'Yeni Talep' butonuna basarak kategorinizi seçin ve sorununuzu açıklayın. Talebinize otomatik bir **IT-XXXX** numarası atanacaktır.\n\n📞 Acil destek: **Dahili 1234** (7/24)"
  },

  // Toplantı Odası
  {
    keywords: ['toplantı', 'meeting', 'toplanti', 'konferans', 'sala', 'oda'],
    actions: ['rezervasyon', 'rezerve', 'ayır', 'rezerve et', 'müsait', 'boş', 'yer'],
    confidence: 0.88,
    solution: "🏢 **Toplantı Odası Rezervasyonu:**\n\n1. **Outlook Calendar** → Yeni Toplantı → 'Oda Ekle' butonuna tıklayın.\n2. Müsait odaları listeden seçin ve saati belirleyin.\n3. Alternatif: İdari İşler birimi üzerinden (Dahili: **1100**) rezervasyon yapılabilir.\n\n> Toplantı odaları: A Blok 3 adet, B Blok 2 adet, Konferans Salonu (15 kişilik)"
  },

  // Sicil / Personel
  {
    keywords: ['sicil', 'personel no', 'personel numara', 'çalışan no', 'id numaram'],
    actions: ['nerede', 'nedir', 'öğren', 'bul', 'hatırlamıyorum'],
    confidence: 0.9,
    solution: "🪪 **Sicil Numarası Sorgulama:**\n\nSicil numaranızı şu yerlerden bulabilirsiniz:\n\n1. **Bordro / Maaş Fişi:** Sol üst köşede yer alır.\n2. **Kimlik Kartınız:** Kurumsal kartın arka yüzü.\n3. **İK Birimi:** ik@bogaziciyonetim.com | **Dahili 1100**"
  },

  // Şirket Bilgisi (High Priority)
  {
    keywords: ['şirket', 'boğaziçi', 'bogazici', 'kurum', 'şirketimiz', 'kurumumuz'],
    actions: ['bilgi', 'kim', 'nedir', 'hakkında', 'tarihçe', 'ne iş', 'hizmet'],
    confidence: 0.95,
    solution: "🏢 **Boğaziçi Yönetim A.Ş. Hakkında:**\n\nBoğaziçi Yönetim A.Ş., İBB iştiraklerinden biri olarak **1997 yılından beri** entegre tesis yönetimi, toplu konut yönetimi ve sosyal tesis işletmeciliği yapmaktadır.\n\n**Hizmet Alanlarımız:**\n- 🚌 Büyük İstanbul Otogarı yönetimi\n- 🌳 Kemerburgaz Kent Ormanı ve yeşil alanlar\n- 🏠 Toplu konut yönetimi (KİPTAŞ vb.)\n- 🚻 Şehir tuvaletleri ve sosyal tesisler\n\nDetaylı bilgi: [bogaziciyonetim.istanbul](https://bogaziciyonetim.istanbul/)"
  },
  {
    keywords: ['iş başvurusu', 'işe alım', 'kariyer', 'çalışmak istiyorum', 'cv', 'başvuru'],
    actions: [],
    confidence: 0.96,
    solution: "💼 **Kariyer ve İş Başvurusu:**\n\nBoğaziçi Yönetim A.Ş. bünyesindeki iş fırsatlarını takip etmek ve başvuru yapmak için **İBB Kariyer** portalını kullanabilirsiniz:\n\n🔗 [kariyer.ibb.istanbul](https://kariyer.ibb.istanbul/)\n\nSistem üzerinden özgeçmişinizi oluşturarak açık pozisyonlarımıza başvuruda bulunabilirsiniz."
  },
  {
    keywords: ['şikayet', 'öneri', 'talep', 'bildir', 'memnuniyet'],
    actions: ['nereye', 'nasıl', 'iletirim', 'yapılır'],
    confidence: 0.94,
    solution: "📢 **Şikayet ve Öneri Bildirimi:**\n\nHizmetlerimizle ilgili her türlü geri bildiriminizi şu kanallardan iletebilirsiniz:\n\n1. 📞 **ALO 153** (İBB Beyaz Masa)\n2. ☎️ **(0212) 663 03 03** (Santral)\n3. 🌐 [Çözüm Merkezi](https://cozummerkezi.ibb.istanbul/)"
  },
  {
    keywords: ['adres', 'konum', 'nerede', 'lokasyon', 'harita'],
    actions: ['genel müdürlük', 'merkez'],
    confidence: 0.95,
    solution: "📍 **Genel Müdürlük Adres Bilgisi:**\n\n**Adres:** İsmet Paşa Mahallesi, Tuna Caddesi, Günışığı Konutları, No: 59ER, 34040 Bayrampaşa / İstanbul\n\n🗺️ [Google Haritalar'da Görüntüle](https://www.google.com/maps?q=Boğaziçi+Yönetim+AŞ)"
  },
  {
    keywords: ['ebys', 'evrak', 'yazışma', 'doküman'],
    actions: ['giriş', 'link', 'nerede', 'aç'],
    confidence: 0.97,
    solution: "📋 **EBYS (Elektronik Belge Yönetim Sistemi):**\n\nKurumsal yazışmalar ve talep formları için EBYS portalına şu adresten ulaşabilirsiniz:\n\n🔗 [http://ebys.bogazici.local](http://ebys.bogazici.local)\n\n*Not: Bu sistem yalnızca kurum içinden veya VPN ile erişilebilirdir.*"
  },
  {
    keywords: ['personel', 'izin', 'bordro', 'maaş', 'ik', 'hr', 'logo'],
    actions: ['giriş', 'link', 'nerede', 'bak'],
    confidence: 0.97,
    solution: "👤 **LOGO HR (İnsan Kaynakları Portalı):**\n\nİzin talepleri, bordro görüntüleme ve personel bilgileri için:\n\n🔗 [http://hr.bogazici.local](http://hr.bogazici.local)\n\n'Self Servis' modülü üzerinden tüm İK işlemlerinizi gerçekleştirebilirsiniz."
  },
  {
    keywords: ['zimmet', 'envanter', 'cihazım', 'üzerimdeki'],
    actions: ['giriş', 'link', 'nerede', 'bak'],
    confidence: 0.97,
    solution: "📦 **Zimmet Sistemi:**\n\nÜzerinizdeki donanım ve ekipmanları takip etmek ve iade talebi oluşturmak için:\n\n🔗 [http://zimmet.bogazici.local](http://zimmet.bogazici.local)"
  },
  {
    keywords: ['destek', ' ticket', 'arıza', 'bt talep'],
    actions: ['giriş', 'link', 'nerede', 'aç'],
    confidence: 0.97,
    solution: "🎫 **Yardım Masası (Support Ticket):**\n\nBT arıza kayıtları ve taleplerinizi bu portal üzerinden iletebilir ve takip edebilirsiniz:\n\n🔗 [http://destek.bogazici.local](http://destek.bogazici.local)"
  },
  {
    keywords: ['outlook', 'mail', 'eposta', 'e-posta'],
    actions: ['web', 'giriş', 'link', 'kota'],
    confidence: 0.97,
    solution: "📧 **Kurumsal E-Posta (Outlook Web):**\n\nE-postalarınıza tarayıcı üzerinden erişmek için:\n\n🔗 [https://mail.bogazici.com.tr](https://mail.bogazici.com.tr)\n\n*Not: Kota artırımı taleplerinizi EBYS üzerinden BT birimine iletmelisiniz.*"
  },
  {
    keywords: ['vpn', 'uzaktan', 'anyconnect'],
    actions: ['kurulum', 'adres', 'nasıl'],
    confidence: 0.95,
    solution: "🔒 **VPN Bağlantısı (Cisco AnyConnect):**\n\n1. **Uygulama:** Cisco AnyConnect kurun.\n2. **Sunucu:** `vpn.kurum.gov.tr`\n3. **Giriş:** TC Kimlik No ve Portal şifrenizi kullanın."
  },
  {
    keywords: ['wifi', 'wi-fi', 'internet', 'misafir'],
    actions: ['şifre', 'misafir', 'nasıl', 'bağlanırım'],
    confidence: 0.94,
    solution: "📶 **Misafir Wi-Fi Erişimi:**\n\n1. **Ağ:** 'GUEST' ağına bağlanın.\n2. **Doğrulama:** Açılan sayfada SMS doğrulamasını tamamlayın.\n3. **Limit:** Günlük **2 GB** kullanım hakkınız bulunmaktadır."
  },
  {
    keywords: ['şifre', 'portal', 'sifre'],
    actions: ['sıfırla', 'unuttum', 'değiştir'],
    confidence: 0.95,
    solution: "🔐 **Portal Şifre İşlemleri:**\n\nŞifrenizi sıfırlamak veya değiştirmek için kurumsal portalın şifre yönetim sayfasını kullanabilirsiniz:\n\n🔗 [https://portal.bogaziciyunetim.com/SifreYonetimi](https://portal.bogaziciyunetim.com/SifreYonetimi)"
  },
  {
    keywords: ['donanım', 'bilgisayar', 'mouse', 'klavye', 'talep'],
    actions: ['yeni', 'iste', 'almak'],
    confidence: 0.93,
    solution: "💻 **Yeni Donanım Talebi:**\n\n1. **EBYS** üzerinden 'Donanım Talep Formu'nu doldurun.\n2. Birim amiri onayından sonra talep BT'ye düşer.\n3. Kurulum süreci onaydan itibaren **3 iş günüdür**."
  },
  {
    keywords: ['e-imza', 'eimza', 'elektronik imza'],
    actions: ['çalışmıyor', 'hata', 'kurulum', 'akis'],
    confidence: 0.94,
    solution: "✍️ **E-İmza Sorun Giderme:**\n\n1. **Sürücüler:** Kamu SM sitesinden güncel sürücüleri kurun.\n2. **AKİS:** Kart izleyici uygulamasında kartın göründüğünden emin olun.\n3. **Java:** Java versiyonunuzun güncel olduğunu kontrol edin."
  },
  {
    keywords: ['vizyon', 'misyon', 'değerler'],
    actions: [],
    confidence: 0.95,
    solution: "🎯 **Vizyon ve Misyonumuz:**\n\n**Vizyon:** Tesis yönetim standartlarını belirleyen, insan odaklı bir çözüm ortağı olmak.\n**Misyon:** İBB'nin ortak yaşam alanlarında yaşam kalitesini artırarak mutlu bir toplum yaratmak."
  },
  {
    keywords: ['otogar', 'kent ormanı', 'karavan park'],
    actions: ['bilgi', 'nerede', 'yönetim'],
    confidence: 0.94,
    solution: "🏟️ **Yönettiğimiz Önemli Tesisler:**\n\n- **Büyük İstanbul Otogarı:** Türkiye'nin en büyük otogarı.\n- **Kemerburgaz Kent Ormanı:** Dev doğa ve yaşam alanı.\n- **Maltepe Karavan Park:** Modern konaklama ve mola noktası."
  },
  {
    keywords: ['yardım', 'menü', 'destek', 'ne yapabilirsin', 'help', 'kategoriler'],
    actions: [],
    confidence: 1.0,
    solution: "🤖 **BT Pozitif AI — Yardım Kategorileri:**\n\n1. 💻 **BT Destek:** Şifre, VPN, Wi-Fi, Yazıcı, Donanım talebi.\n2. 📄 **EBYS & İdari:** Yazışma, onay, İK (Bordro/İzin).\n3. 📦 **Zimmet:** Üzerinizdeki cihazları sorgulama.\n4. 🏢 **Kurumsal:** Adres, başvuru (Kariyer), şikayet (153).\n5. 🎫 **Destek Talebi:** Arıza kaydı oluşturma ve takip.\n\nSorunuzu yazın veya kategori butonuna tıklayın!"
  },
  {
    keywords: ["prosedür", "prosedürler", "talimat", "kural", "rehber"],
    actions: ["nelerdir", "listele", "göster", "hangileri", "bak"],
    solution: "Boğaziçi Yönetim bünyesinde erişebileceğiniz ana prosedürler şunlardır:\n\n1. **💻 BT Hizmetleri Prosedürü** (Kurumsal şifre, ağ ve donanım kuralları)\n2. **👥 İK Yönetmeliği** (İzin, yan haklar ve disiplin kuralları)\n3. **🏠 Tesis Yönetim Esasları** (Site ve bina yönetim standartları)\n4. **🛡️ KVKK ve Veri Güvenliği** (Kişisel verilerin korunması)\n\nDetaylı dökümanlara ulaşmak için sol menüdeki **'Dökümanlar'** sekmesine göz atabilir veya spesifik bir konu sorabilirsiniz.",
    confidence: 1.0
  },
  {
    keywords: ["şema", "organizasyon", "hiyerarşi", "kim kime", "bağlı", "departmanlar"],
    actions: ["göster", "nedir", "kim nerede", "şeması"],
    solution: "🏢 **Boğaziçi Yönetim Organizasyon Şeması:**\n\nKurumsal hiyerarşiyi, hangi birimin kime bağlı olduğunu ve departman yöneticilerini görmek için yönetim panelindeki **'Departmanlar & Şema'** bölümünü ziyaret edebilirsiniz.\n\nEğer spesifik bir yöneticinin veya departmanın iletişim bilgisini arıyorsanız, lütfen adını yazarak tekrar sorun.",
    confidence: 1.0
  },
  {
    keywords: ["yazıcı", "printer", "tarayıcı", "toner", "scanner", "kağıt", "çalışmıyor", "baskı"],
    actions: [],
    solution: "🖨️ **Yazıcı ve Tarayıcı Sorunları:**\n\n1. Yazıcının açık olduğundan ve ağ kablosunun takılı olduğundan emin olun.\n2. Ekranda toner veya kağıt sıkışması uyarısı varsa, talimatları okuyun.\n3. Yazıcı ismi listelerde görünmüyorsa `\\\\print-server` üzerinden yeniden eşleyin.\n4. Sorun devam ediyorsa BT Destek masasından **'Donanım/Yazıcı'** kategorisinde bilet açın.",
    confidence: 0.96
  },
  {
    keywords: ["yavaş", "donuyor", "kasıyor", "performans", "ısınma"],
    actions: [],
    solution: "🐌 **Performans Sorunları (Yavaş Çalışma):**\n\n1. Lütfen bilgisayarınızı kapatıp **yeniden başlatın** (Uyku moduna almayın).\n2. Arka planda çalışan ağır uygulamaları veya çok sayıda tarayıcı sekmesini kapatın.\n3. Sorun kronikleştiyse BT birimine 'Performans/Yavaşlık' başlığıyla bildirin, uzaktan RAM/CPU analizi yapılsın.",
    confidence: 0.92
  },
  {
    keywords: ["antivirüs", "virüs", "güvenlik", "zararlı", "defender"],
    actions: ["uyarı", "hata", "tehdit", "tarama"],
    solution: "🛡️ **Güvenlik ve Antivirüs Uyarıları:**\n\nEkranda bir 'Tehdit / Zararlı Yazılım' uyarısı gördüyseniz:\n1. Bilgisayarınızı ağdan veya Wi-Fi'den koparın.\n2. Hiçbir dosyayı açmayın ve şifre girmeyin.\n3. Vakit kaybetmeden telefonla BT Servis Masasını arayarak acil durum bildirimi yapın.",
    confidence: 0.98
  },
  {
    keywords: ["uygulama", "yazılım", "program", "app", "çöktü", "hata", "kapanıyor"],
    actions: [],
    solution: "⚙️ **Yazılım ve Program Hataları:**\n\n1. Programı 'Görev Yöneticisi' üzerinden sonlandırıp yeniden açın.\n2. Alınan hatanın tam ekran görüntüsünü (PrintScreen veya Ekran Alıntısı Aracı ile) kopyalayın.\n3. Yardım Masası (Ticket) sistemine hatanın görselini ekleyerek arıza bildirin.",
    confidence: 0.93
  },
  {
    keywords: ["ortak", "klasör", "ağ sürücüsü", "network drive", "paylaşım"],
    actions: ["erişim", "yok", "bulamıyorum", "bağlan"],
    solution: "📁 **Ortak Klasöre (Network Drive) Erişim:**\n\n1. Kampüs/Ofis ağında olduğunuza veya VPN'e tam bağlı olduğunuza emin olun.\n2. Bilgisayarım -> Ağ Sürücüsüne Bağlan (Map Network Drive) seçeneğine tıklayın.\n3. Klasör adresi (örn: `\\\\files.bogazici.local\\Ortak`) olarak ilgili yolu girin.\n4. 'Erişiminiz reddedildi' diyorsa, Yöneticiniz aracılığıyla klasör yetki talebinde bulunun.",
    confidence: 0.95
  },
  {
    keywords: ["oltalama", "sahte", "spam", "şüpheli", "phishing"],
    actions: ["eposta", "mail", "geldi", "tıklama"],
    solution: "🎣 **Sahte/Şüpheli E-Posta Uyarısı:**\n\nTanımadığınız birinden, acil para, şifre değişikliği veya doğrulama talep eden bir mail aldıysanız:\n1. ASLA içindeki linklere **tıklamayın** ve ekleri açmayın.\n2. Maili direkt olarak `guvenlik@bogazici.com.tr` adresine yönlendirin.\n3. Göndereni engelleyip maili silin.",
    confidence: 0.99
  },
  {
    keywords: ["uzaktan", "anydesk", "teamviewer", "bağlan", "uzaktan destek"],
    actions: [],
    solution: "🤝 **Uzaktan Bağlantı Destek Araçları:**\n\nBT Destek Uzmanı sizinle bağlantı kurmak istediğinde, kurumsal standart olan 'Boğaziçi Remote Destek' uygulamasını açmanız istenecektir. \nLütfen ekranda beliren **9 haneli bağlantı ID**'sini ve geçici şifreyi personele iletin.\n\n*Not: IT personeli olduğunu teyit etmediğiniz hiç kimseye ID şifrenizi vermeyin.*",
    confidence: 0.97
  }
];

/**
 * =========================================================
 * 🔤 TEXT NORMALIZATION (FUZZY & SYNONYMS)
 * =========================================================
 */

// Basit eş anlamlılar haritası (Genişletilebilir)
const synonyms = {
  vpn: ["vpn", "uzaktan", "remote", "dışarıdan", "tunnel", "anyconnect", "cisco"],
  internet: ["internet", "wifi", "wi-fi", "ağ", "network", "baglanti"],
  sifre: ["şifre", "sifre", "parola", "password", "sfir"],
  mail: ["mail", "eposta", "outlook", "email", "e-posta"],
  bilgisayar: ["pc", "bilgisayar", "laptop", "kasa", "donanım", "cihaz"],
  yazici: ["yazıcı", "printer", "tarayıcı", "toner", "scanner", "çıktı", "baskı"],
  destek: ["destek", "ticket", "talep", "arıza", "bilet", "helpdesk"],
  zimmet: ["zimmet", "envanter", "üzerimdeki", "demirbaş", "ekipman"],
  yavas: ["yavaş", "donuyor", "donma", "kasıyor", "performans", "ısınma"],
  uygulama: ["uygulama", "yazılım", "program", "app", "çöktü"],
  guvenlik: ["antivirüs", "virüs", "güvenlik", "zararlı", "defender"],
  spam: ["oltalama", "sahte", "spam", "şüpheli", "phishing"],
  ortak: ["ortak", "klasör", "fileserver", "paylaşım"]
};

/**
 * Simple Turkish Suffix Stripper for more robust keyword matching
 */
function stripTurkishSuffixes(text) {
  if (!text) return "";
  return text
    .replace(/(lar|ler|da|de|ta|te|ın|in|un|ün|dan|den|tan|ten|ım|im|um|üm|ız|iz|uz|üz|ım|sin|dir|dır)$/i, '')
    .trim();
}

/**
 * Kelime genişletme (Eş anlamlıları havüza ekler)
 */
function expandWords(words) {
  let expanded = [...words];
  for (const word of words) {
    for (const key in synonyms) {
      if (synonyms[key].includes(word) && !expanded.includes(key)) {
        expanded.push(...synonyms[key]);
      }
    }
  }
  return [...new Set(expanded)];
}

/**
 * Simple Fuzzy Match (Typos toleransı için benzerlik ölçümü)
 */
function similarity(a, b) {
  if (!a || !b) return 0;
  let matches = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) matches++;
  }
  return matches / Math.max(a.length, b.length);
}

/**
 * İntent Skoru Hesaplama (Bulanık Mantık kullanılarak)
 */
function calculateScore(words, rule) {
  let score = 0;
  for (const keyword of rule.keywords) {
    const rootK = stripTurkishSuffixes(keyword.toLowerCase());
    for (const word of words) {
      // Birebir eşleşme, kök eşleşmesi veya Typo toleransı (> %75)
      if (word.includes(keyword) || word === rootK || similarity(word, keyword) > 0.75) {
        score += 1;
      }
    }
  }
  return score * (rule.confidence || 0.9);
}

/**
 * Enhanced rule checker with FUZZY scoring and suffix awareness
 * @param {string} message
 * @param {object} context (optional)
 * @returns {{ solution, layer, confidence, intent } | null}
 */
function checkRules(message, context = {}) {
  const lowerMsg = message.toLowerCase().replace(/[^a-z0-9ğüşıöç ]/g, '');
  let words = lowerMsg.split(/\s+/).map(w => stripTurkishSuffixes(w));
  words = expandWords(words); // Eş anlamlıları çoğalt

  let bestMatch = null;
  let bestScore = 0;

  for (const rule of rules) {
    let score = calculateScore(words, rule);

    // Eylemler (actions) varsa ekstra puan
    if (rule.actions && rule.actions.length > 0) {
      for (const action of rule.actions) {
        if (words.some(w => w.includes(action) || similarity(w, action) > 0.75)) {
          score += 0.5;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = rule;
    }
  }

  // Eşik değeri (Fuzzy Treshold)
  if (bestScore > 0.8 && bestMatch) {
    return {
      solution: bestMatch.solution,
      layer: 1,
      confidence: Math.min(bestScore / 3, 1),
      intent: bestMatch.keywords[0].toUpperCase() // İlk kelimeyi Intent ismi farz edelim
    };
  }

  return null;
}

module.exports = { checkRules, rules, similarity, expandWords };
