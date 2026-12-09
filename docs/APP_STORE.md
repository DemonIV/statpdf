# StatPDF iOS uygulaması ve App Store yayını

Bu belge, sitenin iOS uygulamasının nasıl çalıştığını, nasıl derlendiğini ve App Store'a nasıl gönderileceğini anlatır. Web sitesi ücretsiz kalır ve hiçbir yerinde değişiklik olmaz; ücret yalnızca uygulamada alınır.

## Satış modeli

- Uygulama App Store'da **ücretsiz indirilir.** Tam sürüm, uygulama içinden **149,99 TL'lik tek seferlik bir satın almayla** (non-consumable in-app purchase) açılır. Abonelik yoktur.
- Neden "ücretli uygulama" değil: App Store'da peşin ücretli bir uygulama indirilmeden denenemez, dolayısıyla "bir ücretsiz hak" verilemez. Apple'ın bu durum için önerdiği yol, ücretsiz indirme + uygulama içi satın almadır. Fiyatı yine siz belirlersiniz (App Store Connect'te 149,99 TL).
- Ürün kimliği: **`statpdf.full`** (`src/lib/paywall/policy.ts` içinde `PRODUCT_ID`). App Store Connect'teki ürün kimliği bununla birebir aynı olmalıdır.
- Fiyat koda yazılmaz. Ekranda görünen fiyat StoreKit'ten gelir ve kullanıcının ülkesine göre biçimlenir.

## Ücretsiz hak nasıl işler

Kurallar `src/lib/paywall/policy.ts` dosyasındadır ve birim testleriyle korunur (`policy.test.ts`).

1. **Ücretsiz hak = bir araç ziyareti.** Kullanıcı bir araçta ilk kez **kendi verisiyle** sonuç aldığında (bir istatistik sonucu ya da bitmiş bir PDF) hak harcanır. O sayfada kaldığı sürece yaptığı her şey ücretsizdir: veriyi değiştirmek, yeniden hesaplamak, indirmek, kopyalamak.
2. Sayfadan ayrılınca ziyaret biter. Bundan sonra kendi verisiyle alınan her sonucun yerine ödeme ekranı (paywall) çıkar. Hesaplama cihazda yapılır ama sonuç gösterilmez; PDF araçlarında dosya hazırlanır, indirme düğmesi yerine ödeme ekranı gelir.
3. **Her zaman ücretsiz olanlar:** "Örnek veri" düğmesiyle yüklenen veriler, aracın varsayılan girdileri ve "Hangi test?" sihirbazı (`FREE_TOOLS`). Kullanıcı satın almadan önce her aracı deneyebilir.
4. Ücretsiz hakkın harcandığı bilgisi ve tam sürüm durumu cihazın **Anahtar Zinciri'nde (Keychain)** saklanır. Uygulamayı silip yeniden yüklemek hakkı yenilemez.
5. Tam sürüm her açılışta StoreKit ile doğrulanır. İnternet yokken son bilinen durum kullanılır. Apple bir iadeyi onaylarsa tam sürüm bir sonraki doğrulamada kapanır.
6. Ödeme ekranında **"Satın alımları geri yükle"** düğmesi vardır (Apple bunu zorunlu tutar). Aynı Apple Kimliği ile giriş yapılmış başka bir cihazda tam sürüm bununla açılır. Ayrıca sayfa altında "Tam sürüm" bölümü durumu gösterir ve satın alma/geri yükleme sunar.

## Kod nasıl düzenlendi

Tek kaynak kod, iki derleme hedefi:

| | Web sitesi | iOS uygulaması |
|---|---|---|
| Komut | `npm run build` | `npm run build:app` |
| Çıktı | Next.js sunucusu (`.next`) | Statik dışa aktarım (`out/`), Capacitor bunu uygulamaya gömer |
| Ödeme ekranı | Yok (kod pakete hiç girmez) | Var |
| Google etiketleri, reklam, çerez bandı | Kimlik girilmişse var | Hiç yok (kod pakete hiç girmez) |
| Gizlilik, koşullar, hakkımızda | Site metinleri | Uygulamaya özel metinler |

- `NEXT_PUBLIC_BUILD_TARGET=app` derleme anında koda yazılır (`src/lib/app/target.ts` → `IS_APP`).
- Yalnızca uygulamada olan modüllerin yanında, aynı dışa aktarımlara sahip bir **`*.web.ts(x)` taslağı** vardır (ör. `ResultGate.web.tsx`). Web derlemesi bu taslağı seçer; StoreKit ve Capacitor kodu web paketlerine hiç girmez. Tersi için `*.app.tsx` kullanılır (`GoogleTags.app.tsx`). Ayar: `next.config.ts` içindeki `turbopack.resolveExtensions`.
- Statik dışa aktarımın kaldıramadığı rota ayarları yüzünden bazı rota dosyaları `page.web.tsx` / `page.app.tsx` ikilisi olarak durur (ayrıntı `next.config.ts` başındaki açıklamada).
- iOS tarafında `ios/App/App/CapacitorView.swift` içindeki `StaticExportRouter`, `/pdf/pdf-birlestir` gibi adresleri `pdf/pdf-birlestir.html` dosyasına yönlendirir.
- İndirmeler: iOS web görünümü tarayıcı indirmelerini desteklemez. Uygulama dosyayı önbelleğe yazar ve paylaşım ekranını açar (Dosyalar'a kaydet, AirDrop, Mail…). Bkz. `src/lib/download.ts`, `src/lib/app/share-file.ts`.

## Gerekenler

- **Bir Mac ve güncel Xcode.** App Store Connect yüklemeler için Xcode 26 veya üstünü istiyor. iOS derlemesi Linux'ta veya Windows'ta yapılamaz.
- **Node.js 24 veya üstü** (yalnızca Capacitor komut satırı aracı için; site Node 20.9 ile de derlenir). Node 24 kurmak istemezseniz `cap` komutlarını şöyle çalıştırabilirsiniz: `npx -y -p node@24 node node_modules/@capacitor/cli/bin/capacitor sync ios`.
- **Apple Developer Program üyeliği** (yıllık ücretli).
- App Store Connect'te **Ücretli Uygulamalar Sözleşmesi (Paid Apps Agreement)**, banka ve vergi bilgileri. Bunlar tamamlanmadan uygulama içi satın alma çalışmaz, sandbox testlerinde bile fiyat gelmez.

## 1. Uygulamayı derleyip Xcode'da açmak

```bash
npm install
```

```bash
npm run build:app
```

```bash
npm run cap:sync
```

```bash
npm run cap:open
```

`build:app` derlemenin sonunda çıktıyı denetler: test mağazası ve Google etiketleri içeren bir derleme reddedilir.

Xcode'da:

1. Sol üstte **App** projesini, ardından **App** hedefini seçin. **Signing & Capabilities** sekmesinde **Team** olarak geliştirici hesabınızı seçin.
2. **Bundle Identifier** şu an `com.statpdf.app`. Başka biri kullanıyorsa kendinize ait bir kimlik yazın (ör. `com.alanadiniz.statpdf`) ve aynısını `capacitor.config.ts` içindeki `appId` alanına da yazın.
3. **In-App Purchase** yeteneği App ID'lerde varsayılan olarak açıktır; ayrıca eklemeniz gerekmez.
4. **General** sekmesinde **Version** (ör. 1.0) ve **Build** (her yüklemede bir artan sayı) değerlerini ayarlayın.

Simgeler ve açılış görseli `scripts/app_icons.py` ile sitenin logosundan üretilmiştir (`python3 scripts/app_icons.py`, Pillow gerekir). Kendi tasarımınızı kullanmak isterseniz `ios/App/App/Assets.xcassets` içindeki dosyaları değiştirin. Simge 1024×1024 olmalı ve saydamlık içermemelidir.

## 2. App Store Connect'te uygulama kaydı

1. **Uygulamalar › + › Yeni Uygulama**: platform iOS, ad (ör. "StatPDF"; alınmışsa "StatPDF: İstatistik ve PDF"), birincil dil Türkçe, Bundle ID Xcode'dakiyle aynı, SKU serbest (ör. `statpdf-ios`).
2. **Fiyatlandırma ve Kullanılabilirlik**: uygulama fiyatı **Ücretsiz**.
3. **Uygulama Gizliliği**:
   - Gizlilik politikası adresi: `https://alan-adiniz/gizlilik-politikasi` (İngilizce: `/en/privacy`).
   - Veri toplama sorusuna **"Hayır, bu uygulamadan veri toplamıyoruz"** yanıtı verilir. Uygulamada analitik, reklam ya da izleme yoktur. Satın almayı Apple işler ve bu Apple'ın bildirimidir, sizin değil. Uygulamanın içindeki `PrivacyInfo.xcprivacy` dosyası da aynısını söyler.
4. **Uygulama Bilgileri**: kategori **Eğitim** (ikincil: Verimlilik), yaş sınırı anketi (hiçbir hassas içerik yok → 4+), destek adresi `https://alan-adiniz/iletisim`.
5. Web sitesini **`NEXT_PUBLIC_IOS_APP=1`** ile yeniden yayınlayın. Böylece sitedeki gizlilik politikası ve kullanım koşulları uygulamayı da kapsar ("iOS uygulaması" ve "uygulama içi satın alma" bölümleri eklenir). App Store bu sayfaya bağlantı verir.

## 3. Uygulama içi satın almayı tanımlamak

**Uygulamanız › Para Kazanma › Uygulama İçi Satın Almalar › +**

| Alan | Değer |
|---|---|
| Tür | **Tüketilmeyen (Non-Consumable)** |
| Referans adı | Tam sürüm (yalnızca size görünür) |
| Ürün kimliği | **`statpdf.full`** |
| Fiyat | Taban ülke **Türkiye**, **149,99 TL** fiyat noktası. Diğer ülkelerin fiyatları Apple tarafından otomatik hesaplanır; isterseniz tek tek değiştirebilirsiniz. |
| Görünen ad / açıklama (TR) | "Tam sürüm" / "Tüm istatistik ve PDF araçları, sınırsız ve tek seferlik ödemeyle." |
| Görünen ad / açıklama (EN) | "Full version" / "Every statistics and PDF tool, unlimited, for a one-time price." |
| İnceleme için ekran görüntüsü | Ödeme ekranının bir görüntüsü (aşağıdaki testte alabilirsiniz) |
| İnceleme notu | "Unlocks all results. Sample data and the first tool used with your own data are free; after that results show this purchase screen." |

Ürün durumu **"Gönderilmeye hazır"** olmalı ve ilk sürüm gönderilirken sürüm sayfasındaki **"Uygulama İçi Satın Almalar ve Abonelikler"** bölümünden sürüme eklenmelidir. İlk satın alma ürünü yalnızca bir uygulama sürümüyle birlikte incelemeye gidebilir.

Apple'ın komisyonu %30'dur; **App Store Small Business Program**'a başvurursanız (yıllık geliri 1 milyon USD altı geliştiriciler) %15'e iner. Net gelirinizi fiyat ekranında görürsünüz.

## 4. Sandbox ile test

1. **Kullanıcılar ve Erişim › Sandbox › Test Hesapları** bölümünde bir test hesabı açın (gerçek bir Apple Kimliği olmayan bir e-posta).
2. iPhone'u Mac'e bağlayın, Xcode'da cihazı seçip **Run** (▶) ile kurun.
3. Cihazda **Ayarlar › Geliştirici › Sandbox Apple Hesabı** bölümünde test hesabıyla oturum açın.
4. Şunları deneyin:
   - İlk açılış: araç sayfasında "1 ücretsiz kullanım hakkınız var" yazıyor.
   - Bir araçta "Örnek veri": sonuç görünüyor, hak harcanmıyor.
   - Kendi verinizle sonuç: görünüyor, "Ücretsiz kullanım hakkınızı bu araçta kullanıyorsunuz" notu çıkıyor.
   - Başka bir araçta kendi verinizle: ödeme ekranı ve fiyat (149,99 TL) çıkıyor.
   - Satın almayı iptal etmek: ödeme ekranı yerinde kalıyor, hata yok.
   - Satın almak: sonuç açılıyor, "Tam sürüm açıldı" mesajı geliyor.
   - Uygulamayı silip yeniden kurmak: tam sürüm "Satın alımları geri yükle" ile geri geliyor; ücretsiz hak yenilenmiyor.
   - Uçak modunda açmak: tam sürüm açık kalıyor, araçlar çalışıyor (OCR dahil; dil verisi uygulamanın içinde).
   - "Ask to Buy" (sandbox ayarlarından): "Satın alma onay bekliyor" mesajı çıkıyor.
   - PDF araçlarında **İndir**: paylaşım ekranı açılıyor, "Dosyalar'a Kaydet" çalışıyor. Grafiklerin SVG/PNG indirmesi ve APA metnini kopyalama da çalışıyor.
   - Çentikli/Dinamik Adalı bir iPhone'da başlık ve alt kısım güvenli alanın içinde; koyu tema; iPad'de yatay ve dikey görünüm.

Mac'te tarayıcıda hızlı bir önizleme için (gerçek mağaza olmadan, satın alma bir onay penceresidir):

```bash
npm run build:app -- --mock
```

```bash
npm run preview:app
```

Ardından <http://localhost:4321> adresini açın. Ödeme akışının otomatik testi: `node scripts/app-paywall-e2e.mjs` (Playwright gerekir). **Bu test derlemesini Xcode'a aktarmayın;** göndermeden önce `npm run build:app` ve `npm run cap:sync` komutlarını yeniden çalıştırın. `build:app` her zaman test mağazası içermeyen derlemeyi üretir.

## 5. Ekran görüntüleri ve sürüm bilgileri

App Store'un istediği iki boyut için hazır bir set üretilir: **6,9 inç iPhone** (1320×2868) ve **13 inç iPad** (2064×2752; proje iPad'i de desteklediği için gerekli). Türkçe ve İngilizce, her biri altı ekran:

1. Ana sayfa · 2. APA raporu (t-testi) · 3. Grafik (ANOVA) · 4. "Hangi test?" sihirbazı · 5. PDF düzenleyici · 6. PDF birleştirme

```bash
npm run build:app
```

```bash
npm run preview:app
```

Ardından başka bir terminalde:

```bash
npm run screenshots:app
```

Çıktı `app-store-screenshots/{tr,en}/{iphone,ipad}/` klasörüne yazılır (git'e eklenmez). Klasördeki görüntüler mağaza için başlıklıdır (mavi zemin üzerinde bir başlık ve ekranın kendisi); `raw/` alt klasöründe başlıksız hâlleri vardır. App Store Connect'te Türkçe seti **Türkçe** yerelleştirmeye, İngilizce seti **İngilizce (ABD)** yerelleştirmeye yükleyin. Başlıklar `scripts/app-screenshots.mjs` içindeki `captions` alanındadır. PDF ekranlarında görünen belgeler betik tarafından üretilen örnek tez sayfalarıdır.

- iPad'i desteklemek istemezseniz Xcode'da **Supported Destinations** listesinden iPad'i kaldırın; o zaman iPad görüntüleri gerekmez.
- Ödeme ekranını mağaza görüntülerine koymayın.
- Alt başlık (en fazla 30 karakter), ör. "APA istatistik ve PDF araçları".
- Anahtar sözcükler (en fazla 100 karakter, virgülle), ör. `istatistik,spss,apa,t testi,anova,korelasyon,pdf birleştir,pdf düzenle,tez,akademik`.
- Açıklamanın ilk satırlarında "ücretsiz indirme, tek seferlik tam sürüm" modelini açıkça yazın: "Örnek verilerle tüm araçları deneyin, bir aracı kendi verinizle ücretsiz kullanın; tam sürüm tek seferlik 149,99 TL."

## 6. Şifreleme (ihracat uyumluluğu)

Uygulama, **PDF'i şifrele** ve **PDF şifresini kaldır** araçlarında PDF standardının şifreleme algoritmalarını (AES-128/256, RC4) kullanır. Bu yüzden `Info.plist` içine `ITSAppUsesNonExemptEncryption` anahtarı bilerek eklenmedi: App Store Connect her yüklemede şifreleme sorularını sorar. Sorulara Apple'ın [şifreleme ihracat kuralları belgesine](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations) göre yanıt verin; uygulama Apple'ın işletim sistemindeki şifrelemenin yanında standart algoritmalar kullanmaktadır. Yanıttan emin değilseniz bir uzmana danışın.

## 7. İnceleme notları ve riskler

**App Review Information › Notes** alanına şunu yazmanız önerilir:

> StatPDF is a fully offline toolkit: 35 statistics calculators with APA-formatted output and 20 PDF tools (merge, edit, sign, compress, OCR…). Everything runs on the device; no account or server is involved. Monetization: free download, one non-consumable in-app purchase (statpdf.full) unlocks all results. To reach the purchase screen: open any statistics tool (e.g. Statistics › Standard deviation), type your own numbers (this uses the one free use), then open a different tool and type numbers again. "Sample data" is always free. "Restore purchases" is on the purchase screen and at the bottom of every page.

- **Kılavuz 4.2 (asgari işlev / web sitesi paketi):** Apple, bir web sitesini yalnızca saran uygulamaları reddedebilir. Bu uygulama internetsiz çalışır, hiçbir web sayfası yüklemez, dosyaları cihazda işler, iOS paylaşım ekranını, Anahtar Zinciri'ni ve StoreKit'i kullanır; notta bunu vurgulayın. Ret gelirse yanıtta aynı noktaları sıralayın.
- **Kılavuz 3.1.1:** dijital özellik kilidi yalnızca uygulama içi satın almayla açılıyor, geri yükleme düğmesi var, fiyat StoreKit'ten geliyor. Uygulamada sitedeki ücretsiz sürüme yönlendiren bir bağlantı ya da ifade yok (uygulamadaki metinler bu yüzden ayrı).
- **Gizlilik politikası:** uygulamanın içinde (sayfa altı) ve App Store Connect'te bağlantılı.

## 8. Gönderme ve güncellemeler

1. Xcode'da hedef cihaz olarak **Any iOS Device (arm64)** seçin, **Product › Archive**.
2. Açılan **Organizer** penceresinde **Distribute App › App Store Connect › Upload**.
3. Yükleme işlendikten sonra (birkaç dakika) App Store Connect'te sürüm sayfasında yapıyı seçin, satın alma ürününü ekleyin ve **İncelemeye Gönder**.
4. İsterseniz önce **TestFlight** ile kendi cihazınızda ya da test kullanıcılarıyla deneyin. TestFlight'taki satın almalar sandbox ortamında yapılır ve ücret alınmaz.

Sitede bir değişiklik yaptığınızda uygulamayı güncellemek için:

```bash
npm run build:app
```

```bash
npm run cap:sync
```

Ardından Xcode'da Build numarasını artırıp yeniden arşivleyin. Uygulama siteden içerik çekmez; değişiklikler yalnızca yeni sürümle kullanıcılara ulaşır.

## Elle doğrulanması gerekenler

Otomatik testler (birim testleri, ödeme akışının Playwright testi, iki derleme) Linux'ta Chromium üzerinde çalıştı. Şunlar yalnızca gerçek cihazda doğrulanabilir:

- StoreKit ile gerçek satın alma, iptal, bekleyen satın alma ve geri yükleme;
- Anahtar Zinciri kaydının yeniden kurulumdan sonra kalması;
- paylaşım ekranı ve Dosyalar'a kaydetme;
- WKWebView'de PDF düzenleyici, imza ve OCR'nin performansı (özellikle büyük PDF'lerde bellek);
- güvenli alanlar, klavye açıkken giriş alanlarının görünmesi, iPad düzeni.
