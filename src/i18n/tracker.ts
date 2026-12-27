import type { Lang } from './ui';

const en = {
  title: 'Open Bitcoin Tracker',
  description: 'The live Bitcoin price in USD and its full price history since 2010. Explore Bitcoin tools from Open Bitcoin Tracker.',
  price: 'Bitcoin price', all: 'All time', scale: 'Logarithmic scale', linearScale: 'Linear scale', logScaleShort: 'Log', linearScaleShort: 'Lin',
  live: 'Live', connecting: 'Connecting', delayed: 'Reconnecting', offline: 'Offline',
  updated: 'Last updated', unavailable: 'Live price unavailable', history: 'Recent history unavailable',
  chart: 'Bitcoin price history in USD on a linear scale, since July 2010',
  priceChart: 'Price Chart', app: 'Android app', about: 'About', privacy: 'Privacy',
  // After the date of the price pointed at on the chart: how far it has moved from then until now.
  changeSince: '{change} since',
};

export type TrackerCopy = { [K in keyof typeof en]: string };

export const tracker: Record<Lang, TrackerCopy> = {
  en,
  es: {
    title: 'Open Bitcoin Tracker', description: 'El precio de Bitcoin en directo en USD y su historial completo desde 2010. Explora las herramientas Bitcoin de Open Bitcoin Tracker.',
    price: 'Precio de Bitcoin', all: 'Todo el historial', scale: 'Escala logarítmica', linearScale: 'Escala lineal', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'En directo', connecting: 'Conectando', delayed: 'Reconectando', offline: 'Sin conexión',
    updated: 'Última actualización', unavailable: 'Precio en directo no disponible', history: 'Historial reciente no disponible', chart: 'Historial del precio de Bitcoin en USD en escala lineal, desde julio de 2010',
    priceChart: 'Gráfico de precio', app: 'App Android', about: 'Acerca de', privacy: 'Privacidad',
    changeSince: '{change} desde entonces',
  },
  'pt-BR': {
    title: 'Open Bitcoin Tracker', description: 'O preço do Bitcoin ao vivo em USD e seu histórico completo desde 2010. Explore as ferramentas Bitcoin do Open Bitcoin Tracker.',
    price: 'Preço do Bitcoin', all: 'Todo o histórico', scale: 'Escala logarítmica', linearScale: 'Escala linear', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'Ao vivo', connecting: 'Conectando', delayed: 'Reconectando', offline: 'Sem conexão',
    updated: 'Última atualização', unavailable: 'Preço ao vivo indisponível', history: 'Histórico recente indisponível', chart: 'Histórico do preço do Bitcoin em USD em escala linear, desde julho de 2010',
    priceChart: 'Gráfico de preço', app: 'App Android', about: 'Sobre', privacy: 'Privacidade',
    changeSince: '{change} desde então',
  },
  fr: {
    title: 'Open Bitcoin Tracker', description: 'Le cours du Bitcoin en direct en USD et son historique complet depuis 2010. Explore les outils Bitcoin d’Open Bitcoin Tracker.',
    price: 'Cours du Bitcoin', all: 'Tout l’historique', scale: 'Échelle logarithmique', linearScale: 'Échelle linéaire', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'En direct', connecting: 'Connexion', delayed: 'Reconnexion', offline: 'Hors ligne',
    updated: 'Dernière mise à jour', unavailable: 'Cours en direct indisponible', history: 'Historique récent indisponible', chart: 'Historique du cours du Bitcoin en USD sur une échelle linéaire, depuis juillet 2010',
    priceChart: 'Graphique du prix', app: 'Appli Android', about: 'À propos', privacy: 'Confidentialité',
    changeSince: '{change} depuis',
  },
  de: {
    title: 'Open Bitcoin Tracker', description: 'Der Live-Bitcoin-Kurs in USD und die vollständige Kurshistorie seit 2010. Entdecke die Bitcoin-Tools von Open Bitcoin Tracker.',
    price: 'Bitcoin-Kurs', all: 'Gesamter Zeitraum', scale: 'Logarithmische Skala', linearScale: 'Lineare Skala', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'Live', connecting: 'Verbindung wird hergestellt', delayed: 'Verbindung wird wiederhergestellt', offline: 'Offline',
    updated: 'Zuletzt aktualisiert', unavailable: 'Live-Kurs nicht verfügbar', history: 'Jüngste Kurshistorie nicht verfügbar', chart: 'Bitcoin-Kurshistorie in USD auf einer linearen Skala seit Juli 2010',
    priceChart: 'Kurschart', app: 'Android-App', about: 'Über OBT', privacy: 'Datenschutz',
    changeSince: '{change} seitdem',
  },
  it: {
    title: 'Open Bitcoin Tracker', description: 'Il prezzo di Bitcoin in tempo reale in USD e lo storico completo dal 2010. Esplora gli strumenti Bitcoin di Open Bitcoin Tracker.',
    price: 'Prezzo di Bitcoin', all: 'Tutto lo storico', scale: 'Scala logaritmica', linearScale: 'Scala lineare', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'Live', connecting: 'Connessione', delayed: 'Riconnessione', offline: 'Offline',
    updated: 'Ultimo aggiornamento', unavailable: 'Prezzo in tempo reale non disponibile', history: 'Storico recente non disponibile', chart: 'Storico del prezzo di Bitcoin in USD su scala lineare, da luglio 2010',
    priceChart: 'Grafico del prezzo', app: 'App Android', about: 'Informazioni', privacy: 'Privacy',
    changeSince: '{change} da allora',
  },
  ru: {
    title: 'Open Bitcoin Tracker', description: 'Курс биткоина в реальном времени в USD и полная история с 2010 года. Изучи инструменты для биткоина от Open Bitcoin Tracker.',
    price: 'Курс биткоина', all: 'За всё время', scale: 'Логарифмическая шкала', linearScale: 'Линейная шкала', logScaleShort: 'Лог', linearScaleShort: 'Лин', live: 'В реальном времени', connecting: 'Подключение', delayed: 'Переподключение', offline: 'Нет сети',
    updated: 'Последнее обновление', unavailable: 'Текущий курс недоступен', history: 'Недавняя история недоступна', chart: 'История курса биткоина в USD на линейной шкале с июля 2010 года',
    priceChart: 'График цены', app: 'Приложение Android', about: 'О проекте', privacy: 'Конфиденциальность',
    changeSince: '{change} с тех пор',
  },
  tr: {
    title: 'Open Bitcoin Tracker', description: 'USD cinsinden canlı Bitcoin fiyatı ve 2010’dan bu yana tüm fiyat geçmişi. Open Bitcoin Tracker’ın Bitcoin araçlarını keşfet.',
    price: 'Bitcoin fiyatı', all: 'Tüm zamanlar', scale: 'Logaritmik ölçek', linearScale: 'Doğrusal ölçek', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'Canlı', connecting: 'Bağlanıyor', delayed: 'Yeniden bağlanıyor', offline: 'Çevrimdışı',
    updated: 'Son güncelleme', unavailable: 'Canlı fiyat kullanılamıyor', history: 'Yakın tarihli veriler kullanılamıyor', chart: 'Temmuz 2010’dan bu yana doğrusal ölçekte USD cinsinden Bitcoin fiyat geçmişi',
    priceChart: 'Fiyat grafiği', app: 'Android uygulaması', about: 'Hakkında', privacy: 'Gizlilik',
    changeSince: 'o zamandan beri {change}',
  },
  vi: {
    title: 'Open Bitcoin Tracker', description: 'Giá Bitcoin trực tiếp bằng USD và toàn bộ lịch sử giá từ năm 2010. Khám phá các công cụ Bitcoin từ Open Bitcoin Tracker.',
    price: 'Giá Bitcoin', all: 'Toàn bộ', scale: 'Thang logarit', linearScale: 'Thang tuyến tính', logScaleShort: 'Log', linearScaleShort: 'Lin', live: 'Trực tiếp', connecting: 'Đang kết nối', delayed: 'Đang kết nối lại', offline: 'Ngoại tuyến',
    updated: 'Cập nhật lần cuối', unavailable: 'Giá trực tiếp không khả dụng', history: 'Lịch sử gần đây không khả dụng', chart: 'Lịch sử giá Bitcoin bằng USD trên thang tuyến tính từ tháng 7 năm 2010',
    priceChart: 'Biểu đồ giá', app: 'Ứng dụng Android', about: 'Giới thiệu', privacy: 'Quyền riêng tư',
    changeSince: '{change} kể từ đó',
  },
  ja: {
    title: 'Open Bitcoin Tracker', description: 'ビットコインのリアルタイム価格（USD）と2010年からの全価格履歴。Open Bitcoin Tracker のビットコインツールも利用できます。',
    price: 'ビットコイン価格', all: '全期間', scale: '対数スケール', linearScale: '線形スケール', logScaleShort: '対数', linearScaleShort: '線形', live: 'ライブ', connecting: '接続中', delayed: '再接続中', offline: 'オフライン',
    updated: '最終更新', unavailable: 'リアルタイム価格を取得できません', history: '最近の履歴を取得できません', chart: '2010年7月からのビットコイン価格履歴（USD、線形スケール）',
    priceChart: '価格チャート', app: 'Androidアプリ', about: '概要', privacy: 'プライバシー',
    changeSince: '以降 {change}',
  },
};
