# StatPDF

Akademik düzeyde istatistik hesaplayıcıları ile tarayıcıda çalışan PDF araçlarını tek çatı altında sunan, Türkçe ve İngilizce bir web sitesi.

- **35 istatistik aracı:** t-testleri, ANOVA, parametrik olmayan testler, korelasyon ve regresyon, güvenirlik, örneklem büyüklüğü ve güç, dağılım tabloları. Her sonuç APA 7 biçiminde hazır bir rapor cümlesi ve indirilebilir SVG/PNG grafiklerle gelir. Hesap motoru bağımlılıksızdır ve SciPy ile karşılaştırılarak test edilir.
- **20 PDF aracı:** birleştir, böl, düzenle (PDF'teki metni yerinde değiştirme dahil), döndür, kırp, sıkıştır, şifrele, imzala, filigran, sayfa numarası, PDF↔görsel, PDF→metin, PDF→Word ve OCR. **Dosyalar sunucuya yüklenmez;** bütün işlemler kullanıcının tarayıcısında yapılır.
- **iOS uygulaması:** aynı kod, Capacitor ile App Store'a hazır bir uygulama olarak da derlenir. Uygulama ücretsiz indirilir; her kullanıcının bir ücretsiz kullanım hakkı vardır, sonrasında sonuçlar 149,99 TL'lik tek seferlik uygulama içi satın almayla açılır. Web sitesi ücretsiz kalır. Ayrıntılar ve yayın adımları: [`docs/APP_STORE.md`](docs/APP_STORE.md).
- **SEO ve gelir altyapısı:** her sayfa için özgün başlık ve açıklama, canonical, `hreflang`, JSON-LD, site haritası, otomatik Open Graph görselleri, Google Analytics 4, Google Ads dönüşümü, AdSense reklam alanları ve Consent Mode v2 ile çerez onayı.

Onaylı proje planı: [`docs/PLAN.md`](docs/PLAN.md).

## Gereksinimler

- Node.js 20.9 veya üstü (geliştirmede Node 22 kullanıldı) ve npm.
- Python 3 yalnızca test referans verilerini yeniden üretmek için gerekir (bkz. [Testler](#testler)).
- iOS uygulaması için ayrıca bir Mac, güncel Xcode ve Node.js 24 (Capacitor komut satırı aracı) gerekir.

## Kurulum

```bash
npm install
```

`npm install`, pdf.js ve tesseract.js çalışma dosyalarını, OCR dil verisini ve lisanslarını `public/vendor/` klasörüne kopyalar (`scripts/copy-assets.mjs`). Bu klasör git'e eklenmez; `npm run dev` ve `npm run build` öncesinde kendiliğinden yenilenir.

Ortam değişkenleri için örnek dosyayı kopyalayın:

```bash
cp .env.example .env.local
```

Geliştirme sunucusu:

```bash
npm run dev
```

Türkçe site <http://localhost:3000>, İngilizce site <http://localhost:3000/en> adresindedir.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu (Turbopack) |
| `npm run build` | Üretim derlemesi; tüm sayfalar derleme anında üretilir |
| `npm run start` | Derlenmiş siteyi sunar |
| `npm test` | Birim testleri (Vitest): istatistik motoru, PDF işlemleri, metin ayrıştırma |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript denetimi |
| `npm run copy-assets` | `public/vendor/` klasörünü yeniden oluşturur |
| `npm run build:app` | iOS uygulamasının statik derlemesi (`out/`); `-- --mock` ile tarayıcıda denemek için sahte mağazalı test derlemesi |
| `npm run cap:sync` | `out/` klasörünü ve eklentileri Xcode projesine (`ios/`) aktarır (Node 24 gerekir) |
| `npm run cap:open` | Xcode projesini açar (yalnızca Mac) |
| `npm run preview:app` | `out/` klasörünü iOS uygulamasının yönlendirmesiyle <http://localhost:4321> adresinde sunar |
| `npm run screenshots:app` | `preview:app` açıkken App Store ekran görüntülerini üretir (iPhone ve iPad, Türkçe ve İngilizce; `app-store-screenshots/`) |

## Ortam değişkenleri

Bütün ayarlar `NEXT_PUBLIC_*` değişkenleridir ve `.env.example` dosyasında açıklamalarıyla birlikte listelenir. Kurallar:

- **Boş bırakılan özellik kapalıdır.** Hiçbir Google kimliği girilmezse hiçbir Google betiği yüklenmez ve çerez bandı gösterilmez.
- **Değerler derleme anında koda yazılır.** Bir değeri değiştirdikten sonra siteyi yeniden derlemeniz (Vercel'de yeniden yayınlamanız) gerekir.

| Değişken | Ne işe yarar | Nereden alınır |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Sitenin tam adresi, sonunda `/` olmadan. Canonical, site haritası ve Open Graph adresleri bundan üretilir. Boşsa Vercel'in üretim adresi kullanılır. | Alan adınız, ör. `https://www.statpdf.com` |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 ölçüm kimliği (`G-…`) | GA4 › Yönetici › Veri akışları |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | Google Ads etiketi (`AW-…`) | Google Ads › Hedefler › Dönüşümler; dönüşüm işleminin etiket kurulumu ekranı |
| `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL` | İsteğe bağlı dönüşüm etiketi. Girilirse bir araç başarıyla kullanıldığında, her araç için sayfa başına bir kez dönüşüm gönderilir. | Aynı ekrandaki `AW-…/etiket` değerinin `/` sonrası |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | AdSense yayıncı kimliği (`ca-pub-…`). Girilince `/ads.txt` kendiliğinden üretilir; girilmezse `/ads.txt` 404 döner. | AdSense › Hesap › Hesap bilgileri |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL`, `…_CONTENT`, `…_HUB` | Araç sayfası, rehber yazısı ve kategori sayfası reklam birimleri | AdSense › Reklamlar › Reklam birimine göre |
| `NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS` | `1` yapılırsa, AdSense kimliği ya da reklam birimi girilmemiş alanların yeri kesik çizgili kutularla gösterilir (yerleşimi görmek için) | — |
| `NEXT_PUBLIC_CONSENT_MODE` | `advanced` (önerilen): onay yokken etiketler çerezsiz ölçüm yapar. `basic`: onay verilene kadar Google etiketleri hiç yüklenmez. | — |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`, `NEXT_PUBLIC_YANDEX_SITE_VERIFICATION` | Arama motoru doğrulama meta etiketleri (yalnızca `content` değeri) | Search Console, Bing Webmaster Tools, Yandex Webmaster |
| `NEXT_PUBLIC_CONTACT_EMAIL` | İletişim sayfasında ve gizlilik politikasında gösterilen e-posta | — |
| `NEXT_PUBLIC_OPERATOR_NAME`, `NEXT_PUBLIC_OPERATOR_ADDRESS` | Gizlilik politikasında "veri sorumlusu" olarak yazılacak ad/unvan ve adres (KVKK ve GDPR bunu ister). Ad boşsa site adı kullanılır. | — |
| `NEXT_PUBLIC_IOS_APP` | Uygulama App Store'da yayımlandığında `1` yapın: sitedeki gizlilik politikası ve kullanım koşulları uygulamayı ve uygulama içi satın almayı da kapsar. | — |
| `NEXT_PUBLIC_TESSDATA_URL` | OCR dil verisinin adresi. Boşsa veri sitenin kendi `/vendor/tessdata` klasöründen sunulur ve hiçbir üçüncü taraf sunucuya istek gitmez. | Yalnızca veriyi başka bir yerden sunmak istiyorsanız |

### Analytics olayları

Kimlikler girildiğinde site şu GA4 olaylarını gönderir. Önemli olanları GA4 › Yönetici › Etkinlikler ekranında "temel etkinlik" olarak işaretleyebilirsiniz.

| Olay | Ne zaman |
|---|---|
| `tool_calculate` | Bir istatistik aracı geçerli bir sonuç ürettiğinde |
| `file_process` | Bir PDF aracı işlemi başarıyla bitirdiğinde |
| `file_download` | Sonuç dosyası indirildiğinde (`file_kind`: pdf, zip, jpg, png, txt, docx) |
| `copy_result` | APA cümlesi ya da tablo kopyalandığında |
| `chart_download` | Bir grafik SVG ya da PNG olarak indirildiğinde |

## Yayınlama

### Vercel (önerilen)

1. Depoyu Vercel'e aktarın. Next.js ayarları kendiliğinden algılanır; derleme komutu `npm run build`, Node sürümü `package.json` içindeki `engines` alanından gelir.
2. **Settings › Environment Variables** ekranında değişkenleri **Production** ortamı için girin. En azından `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL` ve `NEXT_PUBLIC_OPERATOR_NAME` / `NEXT_PUBLIC_OPERATOR_ADDRESS` girilmelidir.
3. Yayınlayın, ardından **Settings › Domains** ekranından alan adınızı bağlayın. `NEXT_PUBLIC_SITE_URL` bu alan adıyla aynı olmalıdır; değiştirdiyseniz yeniden yayınlayın.
4. Google Search Console ve Bing Webmaster Tools'ta siteyi doğrulayın (doğrulama değişkenleriyle) ve `https://alan-adiniz/sitemap.xml` adresini gönderin.
5. AdSense başvurusu için `NEXT_PUBLIC_ADSENSE_CLIENT` değerini girip yeniden yayınlayın; `/ads.txt` kendiliğinden hazırlanır. Onaydan sonra reklam birimi değişkenlerini girin.

Önizleme (preview) yayınları `robots.txt` ile arama motorlarına kapatılır; yalnızca üretim yayını dizine eklenir.

### Başka bir sunucu

Node.js çalıştıran her ortamda:

```bash
npm ci
```

```bash
npm run build
```

```bash
npm run start
```

Sayfalar derleme anında üretilir ve sunucu yükü çok düşüktür. Yine de site statik dışa aktarma (`output: "export"`) ile değil, Next.js sunucusuyla çalışacak biçimde yapılandırılmıştır. Statik dışa aktarma yalnızca iOS uygulaması için kullanılır.

### iOS uygulaması (App Store)

Derleme, App Store Connect ayarları, uygulama içi satın almanın tanımlanması, sandbox testi ve gönderme adımları [`docs/APP_STORE.md`](docs/APP_STORE.md) belgesindedir. Kısaca:

```bash
npm run build:app
```

```bash
npm run cap:sync
```

```bash
npm run cap:open
```

Her iki derleme de `.next` klasörünü kullanır; uygulamayı derledikten sonra `npm start` için `npm run build` komutunu yeniden çalıştırın.

## Proje yapısı

```
src/app/(tr)/…              Türkçe rotalar (kökte: /istatistik, /pdf, /rehber)
src/app/en/…                İngilizce rotalar (/en/statistics, /en/pdf, /en/guides)
src/app/og/[...path]        Her sayfanın Open Graph görseli
src/app/{sitemap,robots,manifest}.ts, ads.txt/route.web.ts
src/app/**/page.web.tsx     Web rotası; yanındaki page.app.tsx onu uygulama derlemesine aktarır
src/views/                  Sayfa görünümleri; rota dosyaları bunları sarar
src/lib/site.ts             Site adı, adresi, içerik ve yasal metin tarihleri
src/lib/tools/registry.ts   Tek doğruluk kaynağı: araç kimliği, kategori, grup, iki dilde adres
src/lib/i18n/               Diller, rota eşlemesi, ortak arayüz metinleri (ui.ts)
src/lib/stats/              İstatistik motoru (bağımlılıksız TypeScript)
src/lib/pdf/                PDF işlemleri (bayt girer, bayt çıkar; DOM kullanmaz)
src/content/tools/{tr,en}/  Araç sayfalarının metinleri (açıklama, nasıl yapılır, SSS)
src/content/guides/         Rehber yazıları
src/content/legal/          Gizlilik, çerez ve kullanım koşulları metinleri
src/components/tools/       ToolRenderer (araç başına ayrı paket), stats/*, pdf/*
src/components/charts/      SVG grafikler (araç ipucu, tablo görünümü, SVG/PNG indirme)
public/fonts/               PDF çıktısına gömülen yazı tipleri (Arimo, Tinos, Caveat)
src/lib/paywall/            Uygulamanın ücretsiz hak kuralları (policy.ts), StoreKit ve Anahtar Zinciri bağdaştırıcıları
src/components/paywall/     Ödeme ekranı ve sonuç kilidi; *.web.tsx taslakları web derlemesinde onların yerini alır
src/lib/app/                Derleme hedefi (IS_APP), iOS paylaşım ekranı ve pano
ios/                        Xcode projesi (Capacitor); capacitor.config.ts
scripts/                    Varlık kopyalama, uygulama derlemesi ve önizlemesi, test referansı üreten betikler
```

## İçerik düzenleme ve yeni araç ekleme

- **Site adı ve adresi:** `src/lib/site.ts`. Ad değişince başlıklar, meta etiketleri ve yasal metinler kendiliğinden güncellenir.
- **Araç metinleri:** `src/content/tools/tr/*.ts` ve `src/content/tools/en/*.ts`. Metin içinde `[[araç-kimliği|bağlantı metni]]` yazımı başka bir araca bağlantı verir.
- **Rehber yazıları:** `src/content/guides/`. **Yasal metinler:** `src/content/legal/`. **Ortak arayüz metinleri:** `src/lib/i18n/ui.ts`.
- İçerik ya da yasal metinler değiştiğinde `src/lib/site.ts` içindeki `CONTENT_UPDATED` / `LEGAL_UPDATED` tarihlerini güncelleyin. Site haritası ve "son güncelleme" satırları bu tarihleri kullanır.
- **Yeni araç eklemek için:**
  1. `src/lib/tools/registry.ts` dosyasına bir satır ekleyin.
  2. Her iki dilde içeriğini `src/content/tools/` altına yazın.
  3. Bileşenini `src/components/tools/` altında yazıp `ToolRenderer.tsx` haritasına ekleyin.

  Sayfa, site haritası ve Open Graph görseli kayıt defterinden kendiliğinden oluşur.

## Testler

```bash
npm test
```

- **İstatistik motoru:** `src/lib/stats/__tests__/reference.json` dosyasındaki değerlerle karşılaştırılır. Bu dosyayı `scripts/stats_reference.py` SciPy ile üretir.
- **PDF işlemleri:** Node'da çalışır. Sonuçlar bizim kodumuzla değil, bağımsız bir okuyucu olan pdf.js ile denetlenir; sayfalar `@napi-rs/canvas` ile çizilip pikselleri de karşılaştırılır. Şifreli PDF'ler ve EXIF yönlü JPEG'ler `scripts/pdf_fixtures.py` ile pypdf ve Pillow kullanılarak üretilir (`src/lib/pdf/__fixtures__/`).

Referans dosyaları depoya eklidir; testleri çalıştırmak için Python gerekmez. Yeniden üretmek gerekirse:

```bash
pip install numpy scipy pypdf pillow cryptography
```

```bash
python scripts/stats_reference.py
```

```bash
python scripts/pdf_fixtures.py
```

## Gizlilik

- PDF dosyaları ve istatistik verileri kullanıcının cihazında işlenir; sunucuya gönderilmez.
- OCR motoru ve Türkçe/İngilizce dil verisi sitenin kendi sunucusundan, yalnızca araç kullanıldığında indirilir.
- iOS uygulamasında Google etiketleri, reklam ve çerez bandı yoktur; bu kod uygulama paketine hiç girmez. Ücretsiz hak ve satın alma durumu cihazın Anahtar Zinciri'nde tutulur; satın alma Apple tarafından işlenir.
- Google etiketleri yalnızca kimlik girilmişse yüklenir. Kullanıcının onayına göre Consent Mode v2 sinyalleri gönderilir. Gizlilik politikası yalnızca yapılandırılmış Google hizmetlerini listeler.

## Bilinen sınırlar

- **PDF→Word ve OCR deneyseldir.** Word dönüşümü metin katmanını kullanır: başlıklar, paragraflar, kalın ve italik yazı korunur; tablolar, görseller ve çok sütunlu düzen korunmaz.
- **Metni düzenle** sayfanın içerik akışındaki yazıyı yerinde değiştirir. Taranmış sayfalar, form nesnelerinin (XObject) içindeki yazı, Type 3 ve dikey yazı tipleri düzenlenemez. Değişiklik satırın içinde kalır; paragraf yeniden dizilmez. Belgenin alt küme yazı tipinde bulunmayan harfler içeren sözcükler Arimo ya da Tinos ile yazılır; italik yüz bulunmadığından bu sözcükler dik çıkar.
- **Birleştirme ve bölme yer imlerini taşımaz.** Sayfa düzeni araçları (sil, çıkar, sırala) mevcut belge bilgilerini ve formları korur.
- **Güçlü sıkıştırma sayfaları görsele çevirir;** metin seçilemez hâle gelir. Arayüz bunu açıkça belirtir; kayıpsız "hafif" seçenek de vardır.
- **Şifreleme:** yalnızca parola tabanlı standart PDF şifrelemesi desteklenir. Sertifikayla şifrelenmiş dosyalar açılamaz.
- **Tarayıcı desteği:** pdf.js'in geniş uyumlu ("legacy") sürümü kullanılır. Otomatik testler Chromium'da masaüstü ve telefon görünümünde yapılmıştır; Safari ve Firefox'ta elle denenmesi önerilir.

## Üçüncü taraf yazılım ve lisanslar

| Bileşen | Lisans |
|---|---|
| Arimo, Tinos, Caveat yazı tipleri | SIL Open Font License 1.1 (`public/fonts/OFL.txt`) |
| pdf.js (`pdfjs-dist`) | Apache-2.0 (`public/vendor/pdfjs/LICENSE`) |
| tesseract.js, tesseract.js-core | Apache-2.0 (`public/vendor/tesseract/`) |
| Tesseract dil verisi | Apache-2.0 (`public/vendor/tessdata/NOTICE.txt`) |
| `@cantoo/pdf-lib`, `@cantoo/fontkit`, `docx`, `fflate`, `@dnd-kit`, Next.js, React | MIT |
| Capacitor (`@capacitor/*`), `capacitor-secure-storage-plugin` (yalnızca iOS uygulaması) | MIT |
| `@capgo/native-purchases` (yalnızca iOS uygulaması) | MPL-2.0 |

## Plandan farklar

- **Yazı tipi işleme:** `@pdf-lib/fontkit` yerine `@cantoo/fontkit` kullanılıyor; önceki paket Türkçe karakterli yazı tiplerinin alt kümesini çıkarırken çöküyordu.
- **Yazı tipleri:** PDF çıktısı için Noto Sans yerine Arimo (Arial ölçülerinde), Tinos (Times ölçülerinde) ve imza için Caveat seçildi. Böylece düzenleyicide "Arial benzeri / Times benzeri" seçenekleri ekranda ve dosyada aynı görünür.
- **OCR dil verisi:** jsDelivr'den değil, sitenin kendi sunucusundan geliyor; "dosyanız cihazınızdan çıkmaz" sözüyle tutarlı olması için.
- **Dosya yolu:** pdf.js çalışma dosyaları planda yazan `public/pdfjs/` yerine `public/vendor/pdfjs/` altında, tesseract dosyalarıyla birlikte duruyor.
