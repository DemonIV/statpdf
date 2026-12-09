import type { Locale } from "@/lib/i18n/config";

// Strings of the app's paywall. The price is never written here: it comes
// from the App Store, formatted for the user's storefront.

const tr = {
  fullVersion: "Tam sürüm",
  title: "Sonucunuz hazır",
  body: "Ücretsiz kullanım hakkınızı kullandınız. Bu sonucu görmek ve tüm araçları sınırsız kullanmak için tam sürümü açın.",
  benefits: (stats: number, pdf: number) => [
    `${stats} istatistik aracı: APA raporu, tablolar, grafikler`,
    `${pdf} PDF aracı: birleştir, düzenle, imzala, sıkıştır, dönüştür`,
    "Tek seferlik ödeme; abonelik yok",
    "Verileriniz ve dosyalarınız cihazınızdan çıkmaz",
  ],
  buy: (price: string) => `Tam sürümü aç · ${price}`,
  priceLoading: "Fiyat yükleniyor…",
  priceError: "App Store'a ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.",
  retry: "Yeniden dene",
  purchasing: "App Store açılıyor…",
  restore: "Satın alımları geri yükle",
  restoring: "Geri yükleniyor…",
  checking: "Önceki satın alımlarınız kontrol ediliyor…",
  fine: "Ödeme Apple Kimliğinizden alınır. Tam sürüm, aynı Apple Kimliğiyle giriş yaptığınız tüm cihazlarınızda geçerlidir.",
  terms: "Kullanım koşulları",
  privacy: "Gizlilik politikası",
  notices: {
    purchased: "Tam sürüm açıldı. Teşekkür ederiz!",
    restored: "Satın alımınız geri yüklendi. Tam sürüm açık.",
    "nothing-to-restore": "Bu Apple Kimliğinde geri yüklenecek bir satın alım bulunamadı.",
    pending: "Satın alma onay bekliyor. Onaylandığında tam sürüm kendiliğinden açılır.",
    failed: "İşlem tamamlanamadı. Lütfen biraz sonra yeniden deneyin.",
  },
  dismiss: "Kapat",
  trialNote: "Ücretsiz kullanım hakkınızı bu araçta kullanıyorsunuz. Bu sayfada yaptığınız her işlem ücretsizdir; sayfadan ayrıldıktan sonra sonuçlar için tam sürüm gerekir.",
  pending: "Kullanım hakkınız kontrol ediliyor…",
  badge: {
    owned: "Tam sürüm",
    free: "Ücretsiz",
    trial: "1 ücretsiz kullanım hakkınız var",
    locked: "Sonuçlar için tam sürüm gerekir",
    lockedStats: "Sonuçlar için tam sürüm gerekir · Örnek veri ücretsiz",
  },
  account: {
    heading: "Tam sürüm",
    owned: "Tam sürüm açık. Teşekkür ederiz!",
    trial: "1 ücretsiz kullanım hakkınız var. Sonrasında tam sürüm tek seferlik bir ödemeyle açılır.",
    locked: "Ücretsiz kullanım hakkınızı kullandınız. Tam sürüm tek seferlik bir ödemeyle açılır.",
    buy: (price: string) => `Satın al · ${price}`,
  },
};

export type PaywallLabels = typeof tr;

const en: PaywallLabels = {
  fullVersion: "Full version",
  title: "Your result is ready",
  body: "You have used your free use. Unlock the full version to see this result and use every tool without limits.",
  benefits: (stats: number, pdf: number) => [
    `${stats} statistics tools: APA report, tables, charts`,
    `${pdf} PDF tools: merge, edit, sign, compress, convert`,
    "One-time purchase; no subscription",
    "Your data and files never leave your device",
  ],
  buy: (price: string) => `Unlock full version · ${price}`,
  priceLoading: "Loading price…",
  priceError: "Could not reach the App Store. Check your internet connection and try again.",
  retry: "Try again",
  purchasing: "Opening the App Store…",
  restore: "Restore purchases",
  restoring: "Restoring…",
  checking: "Checking your earlier purchases…",
  fine: "Payment is charged to your Apple ID. The full version works on every device signed in with the same Apple ID.",
  terms: "Terms of use",
  privacy: "Privacy policy",
  notices: {
    purchased: "The full version is unlocked. Thank you!",
    restored: "Your purchase was restored. The full version is unlocked.",
    "nothing-to-restore": "No purchase to restore was found for this Apple ID.",
    pending: "The purchase is awaiting approval. The full version unlocks by itself once it is approved.",
    failed: "That did not work. Please try again in a moment.",
  },
  dismiss: "Dismiss",
  trialNote: "You are using your free use on this tool. Everything you do on this page is free; after you leave it, results need the full version.",
  pending: "Checking your free use…",
  badge: {
    owned: "Full version",
    free: "Free",
    trial: "You have 1 free use",
    locked: "Results need the full version",
    lockedStats: "Results need the full version · Sample data is free",
  },
  account: {
    heading: "Full version",
    owned: "The full version is unlocked. Thank you!",
    trial: "You have 1 free use. After that, the full version unlocks with a one-time purchase.",
    locked: "You have used your free use. The full version unlocks with a one-time purchase.",
    buy: (price: string) => `Buy · ${price}`,
  },
};

export function paywallLabels(locale: Locale): PaywallLabels {
  return locale === "tr" ? tr : en;
}
