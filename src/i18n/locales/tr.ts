import type { Dict } from '../ui';

export const tr: Dict = {
  meta: {
    landing: {
      title: 'Open Bitcoin Tracker',
      description:
        'Açık kaynaklı Bitcoin araçları: canlı fiyat grafikleri, halving döngüleri, küresel servet karşılaştırmaları, video modu ve Android için OBT Stacks portföy uygulaması.',
    },
    home: {
      title: 'Android için OBT Stacks',
      description:
        "Bitcoin stack'lerinin değerini takip etmek için gizlilik odaklı, açık kaynaklı bir Android uygulaması. Hesap yok, analiz yok, telemetri yok.",
    },
    about: {
      title: 'Hakkında — Open Bitcoin Tracker',
      description:
        'Open Bitcoin Tracker’ın ücretsiz, açık kaynaklı Bitcoin araçlarını ve Android portföy uygulamasını keşfet. Proje bilgileri ve veri kaynakları.',
    },
    privacy: {
      title: 'Gizlilik Politikası — OBT Stacks',
      description:
        "OBT Stacks için gizlilik politikası: Bitcoin stack'lerinin değerini takip etmek için gizlilik odaklı, açık kaynaklı bir Android uygulaması.",
    },
    ogImageAlt: 'Open Bitcoin Tracker — ücretsiz, açık kaynaklı Bitcoin araçları ve Android uygulaması',
  },

  landing: {
    toolsLabel: 'Araçları keşfet',
    openChart: 'Grafiği aç',
    appTitle: 'Android için OBT Stacks',
    openApp: 'Uygulama hakkında daha fazla bilgi',
    appDescription: 'Anahtar veya kurtarma ifadesi gerekmez. Bitcoin miktarlarını elle girersin. Uygulamayla işlem yapamazsın, ama biriktirdiğin bitcoinlerin değerini görmek için çok kullanışlıdır.',
    priceTracker: 'Fiyat takibi',
    priceDescription: 'Canlı Bitcoin fiyatı ve 2010’dan bu yana fiyat geçmişi.',
    earthDescription: 'Bitcoin’i Dünya’daki karaların bir payı olarak keşfet.',
    wealthDescription: 'Bitcoin’in piyasa değerini diğer varlıklarla karşılaştır.',
    halvingDescription: 'Her halving’den sonra Bitcoin fiyatını karşılaştır.',
    supplyDescription: 'İtibari para arzı her yıl artarken bitcoin arzının neden artmadığını gör.',
  },

  nav: {
    menuLabel: 'Menü',
    closeMenu: 'Menüyü kapat',
    skipToContent: 'İçeriğe geç',
    mainAria: 'Ana gezinme',
    github: 'GitHub',
    githubAria: 'GitHub deposu',
    download: 'İndir',
    langLabel: 'Dil',
    currencyLabel: 'Para birimi',
    themeLabel: 'Tema',
    themeAuto: 'Otomatik',
    themeDark: 'Karanlık',
    themeLight: 'Aydınlık',
  },

  hero: {
    forAndroid: 'Android için',
    subtitle: 'Android için açık kaynaklı bitcoin portföy takip uygulaması',
    tagline: 'Android için açık kaynaklı bitcoin portföy takip uygulaması.',
    downloadApk: 'APK indir',
    viewGithub: "GitHub'da görüntüle",
    viewZapstore: 'Zapstore',
    altPrefix: 'OBT Stacks — ',
    altSuffix: '',
    highlights: {
      fast: 'Hızlı',
      secure: 'Güvenli',
      openSource: 'Açık kaynak',
    },
    reasons: [
      {
        title: 'Tam gizlilik',
        body: "OBT Stacks'in ne seed'e ne de key'lere ihtiyacı var. Bitcoin miktarlarını elle girersin ve bu bilgiler asla telefonundan çıkmaz.",
      },
      {
        title: 'Hızlı ve hafif',
        body: "OBT Stacks hiçbir node'a bağlanmaz: anında açılır ve pili neredeyse hiç yormaz.",
      },
    ],
  },

  themes: {
    heading: 'Tarzınla hodla',
    sub: 'Sistem moduna otomatik uyan dört tema.',
    regionAria: 'Uygulama temaları',
    showAria: '{label} ekran görüntüsünü göster',
    altPrefix: 'OBT Stacks — ',
    altSuffix: '',
    labels: ['Paper Cream', 'Salmon Press', 'Deepsea Blue', 'OLED Black'],
  },

  prices: {
    heading: 'Geçmiş değer ve projeksiyonlar',
    sub: 'Stack’inin geçmiş yıllardaki performansını gör ve gelecekteki değerini hesapla.',
    cards: [
      { title: 'Geçmiş fiyat takibi', body: 'Geçmiş Bitcoin fiyat verilerini incele.' },
      { title: 'Gelecek projeksiyon araçları', body: 'Hedef fiyatlara göre değer simülasyonu yap.' },
    ],
  },

  privacy: {
    heading: 'Tam gizlilik',
    sub: 'Verilerin telefonunda kalır.',
    cards: [
      { title: 'Hesap yok', body: 'Kayıt yok. Uygulamayı kur ve takibe başla.' },
      { title: 'İzleme yok', body: 'Sıfır analiz, reklam yok, parmak izi takibi yok.' },
      { title: 'Yalnızca cihazda', body: "Stack'lerin telefonunda kalır. Hiçbir veri sunucuya gönderilmez." },
      { title: 'Açık kaynak', body: 'MIT Lisansı. Güvenme, doğrula.' },
    ],
  },

  kao: {
    body: 'Google, Play Store dışında kurulan uygulamalar için bile her Android geliştiricisinin kaydolmasını ve kimliğini doğrulamasını zorunlu kılacak. Bu durum, bunun gibi açık kaynaklı uygulamaları tehdit ediyor.',
    linkText: 'Daha fazla bilgi: keepandroidopen.org',
  },

  footer: {
    copyright: '© 2026 · MIT Lisansı',
    appHeader: 'Uygulama',
    projectHeader: 'Proje',
    about: 'Hakkında',
    privacy: 'Gizlilik Politikası',
    github: 'GitHub',
    reportBug: 'Hata bildir',
  },

  projectAbout: {
    h1: "OBT hakkında",
    dataHeading: "Veriler nereden geliyor?",
    livePrices: "Canlı Bitcoin fiyatı",
    history: "Geçmiş fiyatlar",
    fx: "Para birimi dönüşümleri",
    ecb: "Avrupa Merkez Bankası referans döviz kurları",
    earthSources: "Hesaplama ve harita kaynakları aracın Hakkında panelinde",
    halvingSources: "Yukarıdaki geçmiş fiyatlar ve para birimi dönüşümleri, her halving gününden itibaren hesaplanır ({blocks} numaralı bloklar)",
    contributeHeading: "Açık kaynak. Katkına açık.",
    contributeIntro: "Kodu incele, bir araç öner, hata bildir veya çevirilere yardım et.",
    repositories: "Kod depoları {website} ve {app} için ayrı tutuluyor.",
    issues: "Katılmak için {websiteIssues} veya {appIssues} sayfalarını kullan.",
    license: "Uygulama kodu MIT lisansı altında sunuluyor ({websiteLicense}, {appLicense}).",
    credits: "Üçüncü taraf veriler, haritalar, yazı tipleri ve medya kendi lisans ve atıf koşullarına tabidir.",
    website: "web sitesi",
    app: "Android uygulaması",
    websiteIssues: "web sitesi sorunları",
    appIssues: "uygulama sorunları",
    appAboutLabel: "Android uygulaması hakkında",
    appAboutTitle: "Android uygulaması hakkında — OBT Stacks",
    appAboutDescription: "OBT Stacks Android uygulaması: geliştirici, veri kaynakları ve açık kaynak lisansı.",
  },

  about: {
    h1: 'Hakkında',
    dataSourcesHeader: 'Android uygulaması için veri kaynakları',
    note: 'Uygulamanın bu sağlayıcılarla hiçbir ilişkisi yoktur.',
    licenses: "GitHub'da MIT lisansı",
    madeBy: 'Geliştirici: Max Hodler',
    forGrandma: 'Babaannem için 🌼',
    profileHeader: 'Max Hodler tarafından geliştirildi',
    followAria: "X'te Max Hodler",
    primalAria: "Nostr'da Max Hodler",
    dataSourceLabels: ['Güncel fiyatlar', 'Geçmiş fiyatlar', 'Geçmiş döviz kurları', 'Mempool ve hashrate'],
  },

  policy: {
    h1: 'Gizlilik Politikası',
    lastUpdated: 'Son güncelleme: 26 Mayıs 2026',
    intro:
      'Bu politika, OBT Stacks Android uygulamasının (“uygulama”) hangi verileri işlediğini, sakladığını ve ilettiğini açıklar. Uygulama, MIT Lisansı altında açık kaynaklı yazılım olarak yayımlanmaktadır.',
    sections: [
      {
        heading: '1. Özet',
        paras: [
          'Uygulama kişisel veri toplamaz. Kullanıcı hesabı, analiz, reklam tanımlayıcısı ve telemetri yoktur. Uygulamaya girdiğin tüm veriler cihazında kalır.',
        ],
      },
      {
        heading: '2. Cihazında saklanan veriler',
        paras: [
          'Aşağıdaki bilgiler uygulamanın özel depolama alanında yerel olarak saklanır ve geliştirici tarafından işletilen herhangi bir sunucuya iletilmez:',
        ],
        list: [
          'Girdiğin stack adları ve Bitcoin bakiye miktarları.',
          'Uygulama tercihleri ve görüntüleme ayarları.',
          "Android Keystore'da tutulan isteğe bağlı PIN veya biyometrik kilit açma yapılandırması.",
        ],
        parasAfter: [
          "Bu uygulama için Android'in Google Drive'a otomatik yedeklemesi devre dışıdır, bu nedenle yerel olarak saklanan veriler bu mekanizmayla Google'ın sunucularına kopyalanmaz.",
        ],
      },
      {
        heading: '3. Ağ istekleri',
        paras: [
          'Piyasa verilerini ve zincir üstü bilgileri göstermek için uygulama aşağıdaki üçüncü taraf hizmetlerine istek gönderir. Bu isteklere hiçbir hesap tanımlayıcısı, cihaz tanımlayıcısı veya takip parametresi eklenmez.',
        ],
        list: [
          'Kraken — gerçek zamanlı BTC fiyat verisi (WebSocket).',
          'mempool.space — blok yüksekliği, medyan ücretler ve blok tahminleri.',
          "Coin Metrics — geçmiş ağ hashrate'i.",
          'Avrupa Merkez Bankası — günlük itibari para referans döviz kurları.',
        ],
        parasAfter: [
          'Bu sağlayıcılar, istekte bulunan cihazın IP adresini zorunlu olarak alır. Bu bilgileri işlemeleri kendi gizlilik politikalarına tabidir.',
        ],
      },
      {
        heading: '4. Toplanmayan veriler',
        paras: ['Uygulama aşağıdakilerden hiçbirini toplamaz, iletmez veya saklamaz:'],
        list: [
          'Kullanıcı hesapları, oturum açma bilgileri veya e-posta adresleri.',
          'Analiz veya ürün kullanım verileri (ör. Firebase Analytics, Sentry, Mixpanel).',
          "Reklam tanımlayıcıları veya reklam SDK'ları.",
          'Cihaz dışına gönderilen çökme raporları.',
        ],
      },
      {
        heading: '5. İzinler',
        paras: ['Uygulama aşağıdaki Android izinlerini ister:'],
        list: [
          'İnternet — piyasa verilerini ve mempool bilgilerini almak için gereklidir.',
          "Biyometrik kimlik doğrulama (isteğe bağlı) — etkinleştirildiğinde, uygulama yerel olarak kilidi açmak için Android'in BiometricPrompt API'sini kullanır. Biyometrik veriler Android işletim sistemi tarafından yönetilir; uygulama bunları asla almaz veya saklamaz.",
        ],
        parasAfter: [
          'Uygulama kişilere, konuma, kameraya, mikrofona veya genel dosya depolamasına erişim istemez.',
        ],
      },
      {
        heading: '6. Kaynak kodu',
        paras: [
          'Uygulamanın kaynak kodunun tamamı herkese açıktır ve MIT Lisansı koşulları altında bağımsız olarak denetlenebilir, derlenebilir veya değiştirilebilir.',
        ],
        repoLabel: 'Depo:',
      },
      {
        heading: '7. Çocuklar',
        paras: [
          'Uygulama çocuklara yönelik değildir. Kişisel veri toplamadığından, herhangi bir yaştaki çocukların kişisel verilerini bilerek işlemez.',
        ],
      },
      {
        heading: '8. Bu politikadaki değişiklikler',
        paras: [
          'Bu politika güncellenirse, gözden geçirilmiş sürüm bu sayfada yayımlanır ve yukarıdaki “Son güncelleme” tarihi değişikliğin tarihini yansıtacak şekilde güncellenir. Veri işleme uygulamalarında önemli değişiklikler varsa burada belirtilir.',
        ],
      },
      {
        heading: '9. İletişim',
        contactBefore: 'Bu politikayla ilgili sorular, proje deposunda sorun (issue) açarak iletilebilir:',
        contactAfter: '.',
      },
    ],
  },
};
