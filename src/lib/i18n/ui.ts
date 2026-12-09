import { forDeviceDeep } from "@/lib/app/device-copy";
import { IS_APP } from "@/lib/app/target";
import type { PdfGroup, StatsGroup } from "@/lib/tools/registry";
import type { Locale } from "./config";

// Interface copy that is not specific to a single tool: navigation, hubs,
// the tool page frame, consent, search and error pages.

const tr = {
  skipToContent: "İçeriğe geç",
  nav: {
    home: "Ana sayfa",
    stats: "İstatistik",
    pdf: "PDF araçları",
    guides: "Rehber",
    search: "Araç ara",
    openMenu: "Menüyü aç",
    closeMenu: "Menüyü kapat",
    themeToDark: "Koyu temaya geç",
    themeToLight: "Açık temaya geç",
    switchLanguage: "English",
    switchLanguageLabel: "Switch to English",
  },
  home: {
    title: "İstatistik hesaplayıcıları ve PDF araçları",
    description:
      "t-testi, ANOVA, ki-kare, korelasyon, regresyon ve normallik testlerini APA raporuyla hesaplayın; PDF dosyalarını tarayıcınızda birleştirin, bölün, sıkıştırın, düzenleyin.",
    heading: "PDF'in iki anlamı da burada",
    lead:
      "İstatistikte PDF olasılık yoğunluk fonksiyonudur, masaüstünüzde ise belge biçimi. StatPDF ikisi için de araç sunar: tez ve makale analizleri için hesaplayıcılar, belgeleriniz için PDF araçları.",
    ctaStats: "İstatistik araçlarını aç",
    ctaPdf: "PDF araçlarını aç",
    demoCaption: "Kritik değeri sürükleyin: taralı alan p-değeridir.",
    demoZ: "z kritik",
    demoTwoTailed: "Çift yönlü p",
    demoOneTailed: "Tek yönlü p",
    demoAria: "Standart normal dağılımda kritik değer",
    popularHeading: "En çok kullanılanlar",
    statsHeading: "İstatistik hesaplayıcıları",
    statsLead: "Ham veriyi yapıştırın; test istatistiği, p-değeri, etki büyüklüğü ve APA cümlesi hazır gelsin.",
    pdfHeading: "PDF araçları",
    pdfLead: "Dosyalarınız cihazınızdan çıkmaz. Tüm işlemler tarayıcınızın içinde yapılır.",
    seeAllStats: "Tüm istatistik araçları",
    seeAllPdf: "Tüm PDF araçları",
    whyHeading: "Nasıl çalışır",
    why: [
      {
        title: "Dosyalar ve veriler sizde kalır",
        body: "PDF dosyaları ve girdiğiniz veriler sunucuya gönderilmez. Hesaplama ve dönüştürme tarayıcınızda yapılır.",
      },
      {
        title: "Sonuçlar rapora hazır",
        body: "Her test; serbestlik derecesi, p-değeri, güven aralığı ve etki büyüklüğüyle birlikte APA 7 biçiminde bir cümle üretir.",
      },
      {
        title: "Doğrulanmış hesaplama",
        body: "Hesaplama motoru, SciPy referans değerleri ve yayımlanmış kritik değer tablolarıyla karşılaştırılan otomatik testlerden geçer.",
      },
      {
        title: "Kayıt ve kurulum yok",
        body: "Hesap açmadan, program indirmeden kullanırsınız. Telefonda da çalışır.",
      },
    ],
    guidesHeading: "Rehber",
    guidesLead: "Test seçiminden APA raporlamaya, tez PDF'ini teslime hazırlamaya kadar kısa anlatımlar.",
    seeAllGuides: "Tüm rehber yazıları",
  },
  hubs: {
    stats: {
      title: "İstatistik hesaplayıcıları",
      metaTitle: "Çevrimiçi istatistik hesaplayıcıları: t-testi, ANOVA, ki-kare, regresyon",
      description:
        "Akademik araştırmalar için ücretsiz istatistik hesaplayıcıları: t-testleri, ANOVA, ki-kare, korelasyon, regresyon, normallik testleri, Cronbach alfa, örneklem büyüklüğü ve güç analizi.",
      lead:
        "Veriyi Excel'den ya da SPSS'ten kopyalayıp yapıştırın. Her araç test istatistiğini, p-değerini, etki büyüklüğünü ve APA 7 biçiminde rapor cümlesini verir.",
    },
    pdf: {
      title: "PDF araçları",
      metaTitle: "Ücretsiz PDF araçları: birleştir, böl, sıkıştır, düzenle, dönüştür",
      description:
        "PDF birleştirme, bölme, sıkıştırma, düzenleme, imzalama, filigran, sayfa numarası, PDF'den JPG'ye ve JPG'den PDF'ye dönüştürme. Dosyalar tarayıcınızda işlenir, sunucuya yüklenmez.",
      lead:
        "Dosyanızı seçin, işlem tarayıcınızda yapılsın, sonucu indirin. Hiçbir dosya sunucuya yüklenmez.",
    },
  },
  groups: {
    descriptive: { name: "Tanımlayıcı istatistikler", blurb: "Veriyi özetleyin ve dağılımını inceleyin." },
    parametric: { name: "Parametrik testler", blurb: "Ortalamaları karşılaştırın: t-testleri ve ANOVA." },
    nonparametric: { name: "Parametrik olmayan testler", blurb: "Normallik sağlanmadığında ve kategorik verilerde." },
    relationship: { name: "İlişki ve modelleme", blurb: "Korelasyon ve regresyon analizleri." },
    measurement: { name: "Ölçme, örneklem ve güç", blurb: "Güvenirlik, örneklem büyüklüğü, etki büyüklüğü." },
    probability: { name: "Olasılık ve tablolar", blurb: "Dağılımlar, p-değerleri ve kritik değer tabloları." },
    helper: { name: "Test seçimi", blurb: "Verinize uygun testi bulun." },
    organize: { name: "Sayfa düzeni", blurb: "Birleştirin, bölün, sayfaları sıralayın." },
    convert: { name: "Dönüştürme", blurb: "PDF ile görsel, metin ve Word arasında." },
    edit: { name: "Düzenleme", blurb: "Metin, imza, filigran ve sayfa numarası ekleyin." },
    secure: { name: "Boyut ve güvenlik", blurb: "Dosyayı küçültün, şifreleyin ya da şifresini kaldırın." },
  } satisfies Record<StatsGroup | PdfGroup, { name: string; blurb: string }>,
  tool: {
    experimental: "Deneysel",
    experimentalNote:
      "Bu araç deneyseldir. Sonuç dosyanın yapısına göre değişebilir; aşağıdaki sınırları okuyun.",
    privacyStats: IS_APP ? "Girdiğiniz veriler cihazınızdan çıkmaz." : "Girdiğiniz veriler tarayıcınızdan çıkmaz.",
    privacyPdf: IS_APP ? "Dosyanız hiçbir yere yüklenmez; işlem cihazınızda yapılır." : "Dosyanız sunucuya yüklenmez; işlem tarayıcınızda yapılır.",
    free: "Ücretsiz, kayıt gerekmez",
    howTo: "Nasıl kullanılır",
    faq: "Sık sorulan sorular",
    related: "İlgili araçlar",
    loading: "Araç yükleniyor…",
    adLabel: "Reklam",
  },
  guides: {
    title: "Rehber",
    metaTitle: "İstatistik ve PDF rehberi",
    description:
      "İstatistik testi seçimi, p-değeri yorumu, APA 7 raporlama, normallik varsayımı, örneklem büyüklüğü ve tez PDF'i hazırlama üzerine kısa ve uygulamalı rehber yazıları.",
    lead: "Analiz ve belge hazırlama sürecinde en çok sorulan konulara kısa, uygulamalı yanıtlar.",
    published: "Yayın tarihi",
    toolsUsed: "Bu yazıda geçen araçlar",
    minutes: "dk okuma",
  },
  search: {
    title: "Araç ara",
    placeholder: "Örn. t-testi, birleştir, ki-kare",
    empty: "Eşleşen araç bulunamadı. Başka bir kelime deneyin.",
    hint: "Aramak için yazın",
    close: "Kapat",
    stats: "İstatistik",
    pdf: "PDF",
  },
  footer: {
    statsHeading: "İstatistik",
    pdfHeading: "PDF araçları",
    siteHeading: "StatPDF",
    legalHeading: "Yasal",
    about: "Hakkımızda",
    contact: "İletişim",
    privacy: "Gizlilik politikası",
    cookies: "Çerez politikası",
    terms: "Kullanım koşulları",
    cookiePrefs: "Çerez tercihleri",
    note: IS_APP ? "Dosyalar ve veriler cihazınızda işlenir; hiçbir yere yüklenmez." : "Dosyalar ve veriler tarayıcınızda işlenir; sunucuya yüklenmez.",
    rights: "Tüm hakları saklıdır.",
  },
  consent: {
    title: "Çerez tercihleri",
    body:
      "Siteyi geliştirmek için ziyaret istatistiklerini ölçmek ve reklam göstermek üzere çerez kullanmak istiyoruz. Zorunlu olmayan çerezler yalnızca izninizle çalışır.",
    accept: "Tümünü kabul et",
    reject: "Reddet",
    customize: "Tercihleri ayarla",
    save: "Tercihleri kaydet",
    necessary: "Zorunlu",
    necessaryBody: "Tema ve çerez tercihinizi hatırlamak için gereklidir. Kapatılamaz.",
    analytics: "Analitik",
    analyticsBody: "Hangi araçların kullanıldığını anonim olarak ölçer (Google Analytics).",
    ads: "Reklam",
    adsBody: "Reklamların gösterilmesi ve ölçülmesi için kullanılır (Google Ads, AdSense).",
    policy: "Çerez politikası",
  },
  notFound: {
    title: "Sayfa bulunamadı",
    body: "Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir.",
    home: "Ana sayfaya dön",
    stats: "İstatistik araçları",
    pdf: "PDF araçları",
  },
  legal: {
    updated: "Son güncelleme",
  },
  breadcrumbs: "Sayfa yolu",
};

export type Ui = typeof tr;

const en: Ui = {
  skipToContent: "Skip to content",
  nav: {
    home: "Home",
    stats: "Statistics",
    pdf: "PDF tools",
    guides: "Guides",
    search: "Search tools",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    themeToDark: "Switch to dark theme",
    themeToLight: "Switch to light theme",
    switchLanguage: "Türkçe",
    switchLanguageLabel: "Türkçeye geç",
  },
  home: {
    title: "Statistics calculators and PDF tools",
    description:
      "Run t-tests, ANOVA, chi-square, correlation, regression and normality tests with APA-ready reports, and merge, split, compress or edit PDF files right in your browser.",
    heading: "Both meanings of PDF, in one place",
    lead:
      "In statistics a PDF is a probability density function; on your desktop it is a document format. StatPDF has tools for both: calculators for thesis and paper analyses, and PDF tools for your documents.",
    ctaStats: "Open statistics tools",
    ctaPdf: "Open PDF tools",
    demoCaption: "Drag the critical value: the shaded area is the p-value.",
    demoZ: "Critical z",
    demoTwoTailed: "Two-tailed p",
    demoOneTailed: "One-tailed p",
    demoAria: "Critical value on the standard normal distribution",
    popularHeading: "Most used",
    statsHeading: "Statistics calculators",
    statsLead: "Paste raw data and get the test statistic, p-value, effect size and an APA sentence.",
    pdfHeading: "PDF tools",
    pdfLead: "Your files never leave your device. Everything runs inside your browser.",
    seeAllStats: "All statistics tools",
    seeAllPdf: "All PDF tools",
    whyHeading: "How it works",
    why: [
      {
        title: "Files and data stay with you",
        body: "PDF files and the data you enter are not sent to a server. Calculation and conversion happen in your browser.",
      },
      {
        title: "Results are ready to report",
        body: "Every test returns degrees of freedom, p-value, confidence interval and effect size, plus a sentence in APA 7 style.",
      },
      {
        title: "Verified calculations",
        body: "The calculation engine is covered by automated tests that compare it against SciPy reference values and published critical value tables.",
      },
      {
        title: "No sign-up, nothing to install",
        body: "Use every tool without an account or a download. It works on phones too.",
      },
    ],
    guidesHeading: "Guides",
    guidesLead: "Short walkthroughs, from choosing a test to APA reporting and preparing a thesis PDF.",
    seeAllGuides: "All guides",
  },
  hubs: {
    stats: {
      title: "Statistics calculators",
      metaTitle: "Online statistics calculators: t-test, ANOVA, chi-square, regression",
      description:
        "Free statistics calculators for academic research: t-tests, ANOVA, chi-square, correlation, regression, normality tests, Cronbach's alpha, sample size and power analysis.",
      lead:
        "Copy your data from Excel or SPSS and paste it in. Each tool returns the test statistic, p-value, effect size and a report sentence in APA 7 style.",
    },
    pdf: {
      title: "PDF tools",
      metaTitle: "Free PDF tools: merge, split, compress, edit, convert",
      description:
        "Merge, split, compress, edit and sign PDFs, add watermarks and page numbers, convert PDF to JPG and JPG to PDF. Files are processed in your browser and never uploaded.",
      lead:
        "Choose a file, let your browser do the work, download the result. Nothing is uploaded to a server.",
    },
  },
  groups: {
    descriptive: { name: "Descriptive statistics", blurb: "Summarize your data and look at its distribution." },
    parametric: { name: "Parametric tests", blurb: "Compare means with t-tests and ANOVA." },
    nonparametric: { name: "Nonparametric tests", blurb: "For non-normal data and categorical variables." },
    relationship: { name: "Relationships and models", blurb: "Correlation and regression analyses." },
    measurement: { name: "Measurement, sampling and power", blurb: "Reliability, sample size and effect size." },
    probability: { name: "Probability and tables", blurb: "Distributions, p-values and critical value tables." },
    helper: { name: "Choosing a test", blurb: "Find the test that fits your data." },
    organize: { name: "Page layout", blurb: "Merge, split and reorder pages." },
    convert: { name: "Convert", blurb: "Between PDF and images, text or Word." },
    edit: { name: "Edit", blurb: "Add text, signatures, watermarks and page numbers." },
    secure: { name: "Size and security", blurb: "Shrink a file, add a password or remove one." },
  },
  tool: {
    experimental: "Experimental",
    experimentalNote:
      "This tool is experimental. Results depend on how the file is built; read the limits below.",
    privacyStats: IS_APP ? "The data you enter never leaves your device." : "The data you enter never leaves your browser.",
    privacyPdf: IS_APP ? "Your file is not uploaded anywhere; it is processed on your device." : "Your file is not uploaded; it is processed in your browser.",
    free: "Free, no sign-up",
    howTo: "How to use it",
    faq: "Frequently asked questions",
    related: "Related tools",
    loading: "Loading the tool…",
    adLabel: "Advertisement",
  },
  guides: {
    title: "Guides",
    metaTitle: "Statistics and PDF guides",
    description:
      "Short, practical guides on choosing a statistical test, reading p-values, APA 7 reporting, checking normality, sample size and preparing a thesis PDF.",
    lead: "Short, practical answers to the questions that come up most while analysing data and preparing documents.",
    published: "Published",
    toolsUsed: "Tools mentioned in this guide",
    minutes: "min read",
  },
  search: {
    title: "Search tools",
    placeholder: "e.g. t-test, merge, chi-square",
    empty: "No matching tool. Try another word.",
    hint: "Type to search",
    close: "Close",
    stats: "Statistics",
    pdf: "PDF",
  },
  footer: {
    statsHeading: "Statistics",
    pdfHeading: "PDF tools",
    siteHeading: "StatPDF",
    legalHeading: "Legal",
    about: "About",
    contact: "Contact",
    privacy: "Privacy policy",
    cookies: "Cookie policy",
    terms: "Terms of use",
    cookiePrefs: "Cookie preferences",
    note: IS_APP ? "Files and data are processed on your device and are never uploaded." : "Files and data are processed in your browser and are never uploaded.",
    rights: "All rights reserved.",
  },
  consent: {
    title: "Cookie preferences",
    body:
      "We would like to use cookies to measure visits and show ads so we can keep improving the site. Non-essential cookies only run with your permission.",
    accept: "Accept all",
    reject: "Reject",
    customize: "Choose preferences",
    save: "Save preferences",
    necessary: "Necessary",
    necessaryBody: "Needed to remember your theme and cookie choice. Cannot be turned off.",
    analytics: "Analytics",
    analyticsBody: "Measures anonymously which tools are used (Google Analytics).",
    ads: "Advertising",
    adsBody: "Used to show and measure ads (Google Ads, AdSense).",
    policy: "Cookie policy",
  },
  notFound: {
    title: "Page not found",
    body: "The page you are looking for may have moved or never existed.",
    home: "Back to home",
    stats: "Statistics tools",
    pdf: "PDF tools",
  },
  legal: {
    updated: "Last updated",
  },
  breadcrumbs: "Breadcrumb",
};

// The app's copy says "on your device" where the site's says "in your browser".
const dictionaries: Record<Locale, Ui> = IS_APP
  ? { tr: forDeviceDeep(tr, "tr"), en: forDeviceDeep(en, "en") }
  : { tr, en };

export function getUi(locale: Locale): Ui {
  return dictionaries[locale];
}
