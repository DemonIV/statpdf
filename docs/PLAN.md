# StatPDF — İstatistik hesaplayıcıları + PDF araçları web sitesi

## Bağlam

Boş bir klasörden (`pdf-istaitstik webpage`) başlayarak, akademik düzeyde istatistik
hesaplamaları ile PDF dönüştürme/düzenleme araçlarını tek çatı altında sunan, SEO'su güçlü,
Google Analytics / Google Ads / AdSense'e hazır bir web sitesi kurulacak. Hedef kitle: tez ve
makale yazan öğrenciler/araştırmacılar ile genel PDF kullanıcıları. Gelir aşaması (reklamların
açılması, premium, ödeme) bu planın **dışında**; ancak altyapı ona hazır bırakılacak.

Alınan kararlar (sorulara verdiğiniz yanıtlar):

| Konu | Karar |
|---|---|
| Dil | Türkçe (kök adres) + İngilizce (`/en`), yerelleştirilmiş URL'ler, hreflang |
| PDF kapsamı | Tamamı tarayıcıda çalışır; ek olarak **deneysel** PDF→Word ve OCR |
| Google | GA4 + Google Ads dönüşüm etiketi + AdSense alanları (kimlik girilene kadar gizli) + Consent Mode v2 çerez onayı + Search Console doğrulaması |
| Ad | StatPDF (ad/alan adı tek ayar dosyasından değişir) |

Varsayımlar: barındırma Vercel (Node çalışan her yerde de çalışır); hesap/üyelik yok;
siz istemeden git commit atılmaz.

## Teknoloji

- **Next.js 16** (App Router, Turbopack, React 19, TypeScript strict), **Tailwind CSS v4**
- Tüm sayfalar derleme anında statik üretilir (SEO + hız + sıfıra yakın sunucu maliyeti)
- UI kütüphanesi yok: küçük bir öz bileşen seti + yerel `<details>` / `<dialog>` (küçük JS, iyi Core Web Vitals)
- **İstatistik**: bağımlılıksız, kendi yazdığımız TypeScript motoru (`src/lib/stats`) + birim testleri (vitest)
- **PDF**: `@cantoo/pdf-lib` (şifreleme destekli pdf-lib çatalı) + `@pdf-lib/fontkit` (Türkçe karakter için gömülü Noto Sans),
  `pdfjs-dist` (önizleme/işleme; worker `public/` altına kopyalanır), `fflate` (zip), `@dnd-kit` (sürükle-bırak),
  `docx` (PDF→Word), `tesseract.js` (OCR, Türkçe + İngilizce)
- Ağır kütüphaneler yalnızca ilgili araç sayfasında ve kullanıldığı anda yüklenir

## Mimari

**URL yapısı** (ara katman/proxy yok; iki ayrı kök layout, her biri kendi `<html lang>` değeriyle):

| | Türkçe | İngilizce |
|---|---|---|
| Ana sayfa | `/` | `/en` |
| İstatistik | `/istatistik/bagimsiz-orneklem-t-testi` | `/en/statistics/independent-samples-t-test` |
| PDF | `/pdf/pdf-birlestir` | `/en/pdf/merge-pdf` |
| Rehber | `/rehber/...` | `/en/guides/...` |
| Kurumsal | `/hakkimizda`, `/iletisim`, `/gizlilik-politikasi`, `/cerez-politikasi`, `/kullanim-kosullari` | `/en/about` … |

**Klasörler**

```
src/app/(tr)/…            Türkçe rotalar (ince sarmalayıcılar → ortak görünümler)
src/app/en/…              İngilizce rotalar
src/app/{sitemap,robots,manifest}.ts, ads.txt/route.ts, icon.svg
src/lib/site.ts           ad, alan adı, ortam değişkenleri
src/lib/i18n/             diller, rota eşlemesi, ortak arayüz metinleri
src/lib/tools/registry.ts tek doğruluk kaynağı: araç kimliği, kategori, grup, iki dilde slug
src/content/tools/{tr,en} araç başına SEO içeriği (başlık, açıklama, nasıl yapılır, SSS, formül/varsayım)
src/content/guides/       rehber yazıları
src/lib/stats/            motor: special, distributions, descriptive, ttests, anova, nonparametric,
                          categorical, correlation, regression, normality, reliability, power, matrix
src/lib/pdf/              ops (saf fonksiyonlar: Uint8Array → Uint8Array), render, fonts, download
src/components/tools/     ToolRenderer (dinamik import haritası), stats/*, pdf/*
src/components/{layout,ui,charts,seo,analytics}/
scripts/copy-assets.mjs   pdf.js worker/cmaps ve OCR dosyalarını public/ altına kopyalar
```

Araç sayfası tek bir sunucu bileşeni şablonudur: kırıntı yolu → H1 + giriş → araç →
(reklam alanı) → nasıl yapılır → formül/varsayım/yorum → SSS → ilgili araçlar → JSON-LD.
Yeni araç eklemek = registry'ye bir satır + içerik dosyası + bir bileşen.

## Kapsam: İstatistik araçları (35 sayfa × 2 dil)

Ortak özellikler: Excel/SPSS'ten yapıştırma, ondalık virgül/nokta algılama, örnek veri,
anlık hesaplama, **APA 7 biçiminde hazır rapor cümlesi** (kopyala), etki büyüklükleri ve yorumu,
varsayım uyarıları, SVG grafikler (PNG/SVG indir), sonuçları yazdır/PDF kaydet.

| Grup | Araçlar |
|---|---|
| Tanımlayıcı | Tanımlayıcı istatistikler (histogram, kutu grafiği, aykırı değer) · Standart sapma/varyans (adım adım) · Normallik testleri (Shapiro-Wilk, K-S/Lilliefors, Anderson-Darling, Jarque-Bera, çarpıklık-basıklık; Q-Q) · Z-puanı |
| Parametrik | Tek örneklem t · Bağımsız örneklemler t (Student/Welch, Levene; ham veri veya özet) · Eşleştirilmiş t · Tek yönlü ANOVA (Welch, Tukey HSD, Bonferroni/Holm, η², ω²) · Tekrarlı ölçümler ANOVA (Mauchly, Greenhouse-Geisser) · İki yönlü ANOVA (Tip III) · Oran testleri (tek/iki oran z, binom) |
| Parametrik olmayan | Mann-Whitney U · Wilcoxon işaretli sıralar · Kruskal-Wallis (+Dunn) · Friedman (+Kendall W) · Ki-kare bağımsızlık (Cramér V, Yates, Fisher kesin, artıklar) · Ki-kare uygunluk · McNemar |
| İlişki ve model | Korelasyon (Pearson/Spearman/Kendall, saçılım) · Basit doğrusal regresyon · Çoklu regresyon (β, VIF, Durbin-Watson) · Lojistik regresyon (OR, Wald, Nagelkerke R²) |
| Ölçme, örneklem, güç | Cronbach alfa (madde-toplam, madde silinirse alfa) · Cohen kappa · Örneklem büyüklüğü (Cochran, sonlu evren, Yamane) · Güç analizi (t, ANOVA, korelasyon, ki-kare, regresyon; a priori + post hoc, güç eğrisi) · Etki büyüklüğü dönüşümleri · Güven aralığı |
| Olasılık ve tablolar | Dağılım hesaplayıcı (normal, t, χ², F, binom, Poisson, üstel… taralı alan) · p-değeri ve kritik değer · Z, t, ki-kare, F tabloları (4 sayfa) |
| Yardımcı | "Hangi testi kullanmalıyım?" sihirbazı |

## Kapsam: PDF araçları (20 sayfa × 2 dil)

Dosyalar cihazdan çıkmaz; bu, sayfalarda güven unsuru olarak vurgulanır.

| Grup | Araçlar |
|---|---|
| Sayfa düzeni | Birleştir · Böl (aralık / her N sayfa / tek tek) · Sayfaları düzenle (sürükle-bırak, sil, döndür, çoğalt) · Döndür · Sayfa sil · Sayfa çıkar · Kırp |
| Dönüştür | PDF → JPG/PNG · JPG/PNG → PDF · PDF → metin · **PDF → Word (deneysel, metin tabanlı)** · **OCR: taranmış PDF/görsel → metin + aranabilir PDF (deneysel)** |
| Düzenle | PDF düzenle (metin, çizim, şekil, görsel, vurgulama, beyazla kapatma) · İmzala (çiz/yaz/yükle) · Filigran · Sayfa numarası · Meta veri düzenle/temizle |
| Optimize ve güvenlik | Sıkıştır (kalite seviyeleri) · Şifrele · Şifre kaldır |

Deneysel iki araç arayüzde "Deneysel" etiketiyle ve sınırları açıkça yazılarak sunulur.

## SEO

- Her sayfada özgün title/description, canonical, `hreflang` (tr, en, x-default→en), Open Graph/Twitter, araç başına üretilen OG görseli
- JSON-LD: Organization, WebSite, BreadcrumbList, WebApplication (ücretsiz), FAQPage, rehberlerde Article
- `sitemap.xml` (dil alternatifleriyle), `robots.txt`, web manifest, ikonlar
- Araç sayfalarında gerçek içerik: ne zaman kullanılır, varsayımlar, formül, yorumlama, SSS; grup içi çapraz bağlantılar; footer'da tüm araçlar
- 6 rehber yazısı × 2 dil: test seçimi · p-değeri yorumu · APA 7 raporlama · normallik varsayımı · örneklem büyüklüğü/güç · tez PDF'ini teslime hazırlama
- Statik HTML, `next/font`, reklam alanlarında yer ayırma (CLS yok), güvenlik başlıkları
- Search Console / Bing / Yandex doğrulama etiketleri ortam değişkeninden

## Ölçüm ve reklam altyapısı

Hepsi `.env` ile açılır; kimlik yoksa hiçbir Google betiği yüklenmez, çerez bandı çıkmaz.

```
NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_GA_ID (G-…), NEXT_PUBLIC_GOOGLE_ADS_ID (AW-…),
NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL, NEXT_PUBLIC_ADSENSE_CLIENT (ca-pub-…),
NEXT_PUBLIC_ADSENSE_SLOT_*, NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
NEXT_PUBLIC_CONSENT_MODE (advanced | basic), NEXT_PUBLIC_CONTACT_EMAIL
```

- **Consent Mode v2**: varsayılan "reddedildi"; KVKK/GDPR uyumlu çerez bandı (Kabul / Reddet / Tercihler: analitik, reklam ayrı ayrı), footer'da "Çerez tercihleri"
- **GA4 olayları**: `tool_calculate`, `file_process`, `file_download`, `copy_result`, `chart_download`, `tool_search`, `language_switch` (araç kimliği ve kategori parametreleriyle)
- **Google Ads**: `AW-` yapılandırması + araç tamamlama anında dönüşüm olayı
- **AdSense**: `AdSlot` bileşeni ve yerleşimler (araç altı, içerik arası, hub sayfaları) hazır ama kapalı; `/ads.txt` ortam değişkeninden üretilir

## Tasarım yönü

Fikir: "PDF"in iki anlamı — olasılık yoğunluk fonksiyonu ve belge. Görsel dil akademik dünyadan gelir.

- **Renk**: kâğıt `#F6F8FB`, mürekkep `#16233B`, kobalt `#2747C7` (istatistik), PDF kırmızısı `#CF3A32`,
  fosforlu sarı `#FFE55C` (anlamlı sonuçlar "fosforlu kalemle" işaretlenir), çizgi `#D6DDE8`; koyu tema ayrıca tanımlı
- **Yazı**: STIX Two Text (bilimsel yayın yazı tipi — başlık ve formüller) + IBM Plex Sans (arayüz, tablo rakamları)
- **Ana sayfa girişi**: bir sayfa üzerine çizilmiş çan eğrisi; kritik değeri sürükleyince taralı alan ve p-değeri anlık değişir
- **Araç dizinleri**: özdeş kart ızgarası yerine tez "İçindekiler" sayfası düzeni (noktalı kılavuz çizgili satırlar)
- **Sonuçlar**: APA tablo görünümü (yalnızca yatay çizgiler), teze doğrudan aktarılabilir
- Mobil uyum, klavye erişimi, görünür odak, `prefers-reduced-motion`, açık/koyu tema

```
Araç sayfası
┌ Ana sayfa › İstatistik › Bağımsız örneklemler t-testi ───────────┐
│ H1 + tek paragraf giriş                                          │
│ ┌ Veri girişi ───────────┐ ┌ Sonuçlar (APA tablosu) ───────────┐ │
│ │ Grup 1 [yapıştır]      │ │ t(28) = 2,45  p = ,021  d = 0,89  │ │
│ │ Grup 2 [yapıştır]      │ │ Levene · Welch · %95 GA           │ │
│ │ seçenekler · örnek veri│ │ grafik · APA cümlesi [kopyala]    │ │
│ └────────────────────────┘ └───────────────────────────────────┘ │
│ Nasıl yapılır · Varsayımlar · Formül · Yorum · SSS · İlgili      │
└──────────────────────────────────────────────────────────────────┘
```

## Uygulama sırası

Her adımın sonunda site derlenir ve çalışır durumdadır.

1. **İskelet**: Node sürümü kontrolü (≥ 20.9); klasör adında boşluk olduğu için `create-next-app` geçici alt klasörde çalıştırılıp köke taşınır; bağımlılıklar; `copy-assets` betiği; Noto Sans TTF'leri. Kod yazmadan önce `node_modules/next/dist/docs` içindeki güncel belgeler okunur.
2. **Çekirdek**: site ayarı, i18n, registry, iki kök layout, header/footer/arama (Ctrl+K)/dil ve tema değiştirici, SEO yardımcıları, sitemap/robots/manifest/OG, Google etiketleri + çerez bandı + AdSlot, ana sayfa, hub sayfaları, araç şablonu, kurumsal/yasal sayfalar, 404.
3. **İstatistik motoru + testler**: dağılımlar (normal, t, χ², F, binom, Poisson, merkezi olmayan t/F/χ², studentized range) ve tüm test fonksiyonları; R/SPSS çıktıları ve yayımlanmış kritik değerlerle karşılaştıran birim testleri.
4. **İstatistik arayüzleri + grafikler**: ortak veri girişi/sonuç bileşenleri, 35 araç, SVG grafik seti.
5. **PDF**: saf işlem fonksiyonları (Node'da test edilir) → sayfa düzeni araçları → dönüştürme → düzenleyici/imza → sıkıştır/şifrele → deneysel PDF→Word ve OCR.
6. **İçerik**: iki dilde araç içerikleri, rehber yazıları, test seçme sihirbazı.
7. **Doğrulama ve teslim**: aşağıdaki kontroller, `README.md` (kurulum, kimliklerin girilmesi, yayınlama), `.env.example`.

## Riskler ve yedekler

- **Şifre kaldırma**: `@cantoo/pdf-lib`'in şifreli PDF açma desteği kurulumda tip tanımlarından doğrulanır; yoksa `qpdf-wasm` kullanılır.
- **pdf.js + Turbopack**: worker paketleyiciye bırakılmaz, `public/pdfjs/` altından sunulur.
- **Sıkıştırma**: tarayıcıda güçlü sıkıştırma sayfaları görsele çevirir (metin seçilemez olur); arayüzde açıkça belirtilir, kayıpsız "hafif" seçenek de sunulur.
- **OCR**: dil verisi birkaç MB; yalnızca araç kullanılınca indirilir.
- **Sayısal doğruluk**: Shapiro-Wilk (Royston), Tukey HSD, Lilliefors gibi yaklaşık algoritmalar referans değerler + Monte Carlo (I. tip hata ≈ α) ile sınanır.
- **404 sayfası**: iki kök layout olduğundan dil başına `not-found` + yakalayıcı rota; `experimental.globalNotFound` kurulu sürümün belgelerine göre değerlendirilir.

## Doğrulama

1. `npx tsc --noEmit` ve `npm run lint` hatasız.
2. `npm test`: istatistik motoru referans değerleri (ör. t₀.₉₇₅,₁₀ = 2,2281; χ²₀.₉₅,₁ = 3,8415; Tukey q(.05; 3, 10) = 3,877; Shapiro-Wilk klasik örnek W ≈ 0,79) ve PDF işlemleri (birleştir/böl/döndür/filigran/sayfa no sonrası sayfa sayıları, geçerli PDF çıktısı).
3. `npm run build`: tüm sayfalar statik üretilir (≈ 140 sayfa), uyarısız.
4. `npm run start` + Chrome ile uçtan uca: TR ve EN ana sayfa; bir istatistik aracında örnek veriyle sonuç; bir PDF aracında test dosyası yükle → indir; düzenleyicide Türkçe karakterli metin ekle; konsol hatası yok.
5. Sayfa kaynağında title, canonical, hreflang, JSON-LD; `/sitemap.xml`, `/robots.txt`, `/ads.txt` kontrolü.
6. Sahte bir GA kimliğiyle çerez bandı akışı: reddet → etiket izinleri kapalı; kabul → `consent update` gönderilir.

## Bu planın dışında (sonraki aşamalar)

- **Yapıldı (2026-12-09): iOS uygulaması.** Aynı kod Capacitor ile App Store uygulaması olarak derlenir; ücretsiz indirme, bir ücretsiz kullanım hakkı, ardından 149,99 TL'lik tek seferlik uygulama içi satın alma. Site ücretsiz kalır. Ayrıntılar: [`APP_STORE.md`](APP_STORE.md).

- Gelir: AdSense'in açılması ve yerleşim ayarı, premium (reklamsız, toplu işlem), üyelik, ödeme (iyzico/Stripe)
- Sunucu tarafı Office dönüşümleri (Word/Excel/PowerPoint ↔ PDF)
- SPSS benzeri veri seti çalışma alanı (dosya yükle → değişken seç → analiz çalıştır)
- Ek diller, blog/CMS

Sizden şu an hiçbir hesap veya kimlik gerekmiyor; yayın öncesinde alan adı ile GA4 / Ads / AdSense kimliklerini `.env` dosyasına yazmanız yeterli olacak.
