import type { GuideBlock } from "@/content/guides/types";
import type { LegalContentMap, LegalContext } from "./types";

// Turkish legal texts. Every statement about third parties is conditional on
// the service actually being configured, so the policy never claims more (or
// less) than the site does.

const when = (cond: boolean, ...blocks: GuideBlock[]): GuideBlock[] => (cond ? blocks : []);

function controller(ctx: LegalContext): string {
  const parts = [ctx.operator];
  if (ctx.address) parts.push(ctx.address);
  return parts.join(", ");
}

function emailLink(ctx: LegalContext): string {
  return ctx.email ? `[[mailto:${ctx.email}|${ctx.email}]]` : `[[${ctx.paths.contact}|iletişim sayfası]]`;
}

function googleNames(ctx: LegalContext): string[] {
  const names: string[] = [];
  if (ctx.services.analytics) names.push("Google Analytics 4");
  if (ctx.services.ads) names.push("Google Ads");
  if (ctx.services.adsense) names.push("Google AdSense");
  return names;
}

export function buildTrLegal(ctx: LegalContext): LegalContentMap {
  const google = googleNames(ctx);
  const anyGoogle = google.length > 0;
  const advertising = ctx.services.ads || ctx.services.adsense;
  const contact = emailLink(ctx);

  const consentSentence =
    ctx.consentMode === "advanced"
      ? "Onay vermediğiniz sürece Google etiketleri çerez yazmaz ve okumaz; Google'ın İzin Modu (Consent Mode v2) gereği yalnızca çerezsiz, tanımlayıcı içermeyen sinyaller (ör. sayfanın yüklendiği, onay durumunun ne olduğu) gönderilir."
      : "Onay vermediğiniz sürece Google etiketleri hiç yüklenmez; tarayıcınızdan Google'a herhangi bir istek gitmez.";

  const cookieRows: string[][] = [
    ["statpdf-theme", "Bu site (yerel depolama)", "Seçtiğiniz açık/koyu temayı hatırlar.", "Siz silene kadar", "Zorunlu"],
    ...(anyGoogle
      ? [["statpdf-consent", "Bu site (yerel depolama)", "Çerez tercihinizi hatırlar.", "Siz silene kadar", "Zorunlu"]]
      : []),
    ...(ctx.services.analytics
      ? [
          ["_ga", "Google Analytics", "Ziyaretçileri ayırt etmek için rastgele bir kimlik saklar.", "2 yıl", "Analitik"],
          ["_ga_<kimlik>", "Google Analytics", "Oturum durumunu saklar.", "2 yıl", "Analitik"],
        ]
      : []),
    ...(ctx.services.ads
      ? [["_gcl_au", "Google Ads", "Reklam tıklamalarını dönüşümlerle eşleştirir.", "90 gün", "Reklam"]]
      : []),
    ...(ctx.services.adsense
      ? [
          ["__gads, __gpi", "Google AdSense", "Reklam gösterimini ve sıklığını ölçer.", "13 aya kadar", "Reklam"],
          ["IDE, test_cookie", "Google (doubleclick.net)", "Reklamları kişiselleştirir ve ölçer; tarayıcının çerez desteğini sınar.", "13 aya kadar", "Reklam"],
        ]
      : []),
  ];

  return {
    about: {
      title: "Hakkımızda",
      description: `${ctx.site}; akademik araştırmalar için ücretsiz istatistik hesaplayıcıları ve tarayıcıda çalışan PDF araçları sunan bir web sitesidir.`,
      blocks: [
        {
          type: "p",
          text: `${ctx.site}, tez ve makale yazan öğrencilerin, araştırmacıların ve akademisyenlerin iki gündelik ihtiyacını tek yerde karşılamak için hazırlandı: verileri doğru analiz edip APA biçiminde raporlamak ve belgeleri teslime hazır hâle getirmek. Sitede ${ctx.statsCount} istatistik aracı ve ${ctx.pdfCount} PDF aracı bulunur.`,
        },
        { type: "h2", text: "Neden iki ayrı araç ailesi?" },
        {
          type: "p",
          text: "PDF kısaltmasının iki anlamı var: istatistikte olasılık yoğunluk fonksiyonu (probability density function), bilgisayarda ise belge biçimi (Portable Document Format). Bir araştırmanın sonu genellikle ikisini birden gerektirir: analizler yapılır, sonra bulgular bir PDF belgesinde teslim edilir.",
        },
        { type: "h2", text: "İlkelerimiz" },
        {
          type: "ul",
          items: [
            "Veriler ve dosyalar sizde kalır. Hesaplamalar ve PDF işlemleri tarayıcınızda yapılır; girdiğiniz veriler ve seçtiğiniz dosyalar sunucumuza yüklenmez.",
            "Doğrulanabilir hesaplama. İstatistik motoru, SciPy ile üretilmiş referans değerlerle ve yayımlanmış kritik değer tablolarıyla karşılaştırılan otomatik testlerden geçer.",
            "Rapora hazır çıktı. Her test serbestlik derecesi, p-değeri, etki büyüklüğü ve güven aralığıyla birlikte APA 7 biçiminde bir cümle üretir.",
            "Kayıt yok. Hiçbir aracı kullanmak için hesap açmanız gerekmez.",
          ],
        },
        { type: "h2", text: "Sınırlar" },
        {
          type: "p",
          text: `Araçlar, analizlerinizi kolaylaştırmak ve kontrol etmek için tasarlandı; bir istatistik danışmanının ya da danışman hocanızın değerlendirmesinin yerini tutmaz. Sonuçları raporlamadan önce test seçiminin ve varsayımların araştırmanıza uygun olduğundan emin olun. Ayrıntılar için [[${ctx.paths.terms}|kullanım koşullarına]] bakın.`,
        },
        { type: "h2", text: "Bize ulaşın" },
        {
          type: "p",
          text: `Hata bildirimi, yeni araç önerisi ya da hesaplamalarla ilgili sorularınız için ${contact} üzerinden yazabilirsiniz.`,
        },
      ],
    },

    contact: {
      title: "İletişim",
      description: `${ctx.site} ile iletişim: hata bildirimi, araç önerisi, kişisel veri başvuruları ve diğer sorular.`,
      blocks: [
        ctx.email
          ? {
              type: "p",
              text: `Bize e-posta ile ulaşabilirsiniz: ${contact}. Mesajlara genellikle birkaç iş günü içinde yanıt veriyoruz.`,
            }
          : {
              type: "p",
              text: "İletişim adresi henüz yayımlanmadı. Kısa süre içinde bu sayfaya eklenecektir.",
            },
        { type: "h2", text: "Hata bildirirken" },
        {
          type: "p",
          text: "Sorunu hızlıca bulabilmemiz için şunları eklemeniz yeterli:",
        },
        {
          type: "ul",
          items: [
            "Kullandığınız aracın adı ya da sayfa adresi,",
            "Beklediğiniz sonuç ve aldığınız sonuç (karşılaştırma için SPSS, R ya da Jamovi çıktısı varsa ekleyin),",
            "Tarayıcınız ve cihazınız.",
          ],
        },
        {
          type: "p",
          text: "Lütfen araştırma verilerinizi ya da kişisel bilgi içeren PDF dosyalarını e-postaya eklemeyin. Sorunu gösteren küçük, anonim bir örnek çoğu zaman yeterlidir.",
        },
        { type: "h2", text: "Kişisel veri başvuruları" },
        {
          type: "p",
          text: `KVKK'nın 11. maddesi ve GDPR kapsamındaki haklarınızı kullanmak için de aynı adrese yazabilirsiniz. Başvurunuzda adınızı, iletişim bilginizi ve talebinizi belirtin. Hangi verilerin işlendiği [[${ctx.paths.privacy}|gizlilik politikasında]] açıklanmıştır.`,
        },
        ...when(Boolean(ctx.address), { type: "h2", text: "Adres" }, { type: "p", text: controller(ctx) }),
      ],
    },

    privacy: {
      title: "Gizlilik politikası",
      description: `${ctx.site} gizlilik politikası ve KVKK aydınlatma metni: hangi verilerin işlendiği, amaçları, hukuki sebepleri, aktarımlar ve haklarınız.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: `Bu metin, ${ctx.url} adresindeki ${ctx.site} web sitesini kullanırken kişisel verilerinizin nasıl işlendiğini açıklar. 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) 10. maddesi uyarınca aydınlatma metni, Avrupa Birliği Genel Veri Koruma Tüzüğü (GDPR) 13. maddesi uyarınca bilgilendirme niteliğindedir.`,
        },
        { type: "h2", text: "1. Veri sorumlusu" },
        {
          type: "p",
          text: `Veri sorumlusu: ${controller(ctx)}. İletişim: ${contact}.`,
        },
        { type: "h2", text: "2. Kısaca" },
        {
          type: "ul",
          items: [
            "Hesap, üyelik ya da kayıt formu yoktur; adınızı veya e-postanızı istemeyiz.",
            "İstatistik araçlarına girdiğiniz veriler ve PDF araçlarında seçtiğiniz dosyalar tarayıcınızda işlenir; sunucumuza gönderilmez ve saklanmaz.",
            anyGoogle
              ? `Zorunlu olmayan çerezler (${google.join(", ")}) yalnızca açık rızanızla çalışır.`
              : "Sitede analitik ya da reklam amaçlı üçüncü taraf çerezi kullanılmaz.",
          ],
        },
        { type: "h2", text: "3. Tarayıcınızda işlenen veriler" },
        {
          type: "p",
          text: "Hesaplayıcılara yapıştırdığınız sayılar, değişken adları ve seçtiğiniz PDF, görsel ya da Word dosyaları yalnızca cihazınızın belleğinde, tarayıcınızın içinde işlenir. Sonuç dosyası da cihazınızda oluşturulur. Bu veriler bize ulaşmadığı için tarafımızca kişisel veri olarak işlenmez. Sayfayı kapattığınızda bellekten silinir.",
        },
        {
          type: "p",
          text: "OCR (metin tanıma) aracını kullandığınızda, seçtiğiniz dile ait tanıma modeli bir içerik dağıtım ağından (varsayılan olarak jsDelivr) indirilir. Bu istekte dosyanız gönderilmez; yalnızca tarayıcınızın standart bağlantı bilgileri (IP adresi, tarayıcı türü) iletilir.",
        },
        { type: "h2", text: "4. Sunucu kayıtları" },
        {
          type: "p",
          text: "Siteyi barındıran altyapı sağlayıcısı, her sayfa isteğinde IP adresinizi, istenen adresi, zamanı ve tarayıcı bilgisini teknik günlük kayıtlarında kısa süreyle tutar. Bu kayıtlar sitenin güvenliğini sağlamak, kötüye kullanımı ve hataları tespit etmek için işlenir ve sağlayıcının saklama süresi sonunda otomatik olarak silinir.",
        },
        {
          type: "p",
          text: "Hukuki sebep: KVKK m. 5/2-f (veri sorumlusunun meşru menfaati) ve GDPR m. 6/1-f.",
        },
        { type: "h2", text: "5. Tarayıcınızda saklanan tercihler" },
        {
          type: "p",
          text: `Tema seçiminiz${anyGoogle ? " ve çerez tercihiniz" : ""} tarayıcınızın yerel depolamasında (localStorage) saklanır. Bu bilgiler sunucuya gönderilmez ve sitenin istediğiniz biçimde çalışması için gereklidir.`,
        },
        ...when(
          anyGoogle,
          { type: "h2", text: "6. Analitik ve reklam (Google)" },
          {
            type: "p",
            text: `Sitede şu Google hizmetleri kullanılır: ${google.join(", ")}. Hizmet sağlayıcı, Avrupa Ekonomik Alanı ve Türkiye'deki kullanıcılar için Google Ireland Limited'dir (Gordon House, Barrow Street, Dublin 4, İrlanda).`,
          },
          {
            type: "ul",
            items: [
              ...(ctx.services.analytics
                ? [
                    "Google Analytics 4: hangi sayfaların ziyaret edildiğini, hangi araçların kullanıldığını (ör. bir hesaplamanın tamamlandığı), yaklaşık konumu (ülke/şehir), cihaz ve tarayıcı türünü ölçer. IP adresleri Google tarafından kısaltılır ve saklanmaz. Girdiğiniz veriler ve dosya içerikleri Google'a gönderilmez.",
                  ]
                : []),
              ...(ctx.services.ads
                ? [
                    "Google Ads: Google reklamlarına tıklayarak gelen ziyaretlerin bir aracı kullanmayla sonuçlanıp sonuçlanmadığını (dönüşüm) ölçer.",
                  ]
                : []),
              ...(ctx.services.adsense
                ? [
                    "Google AdSense: sitede reklam gösterir. Rıza vermeniz hâlinde reklamlar ilgi alanlarınıza göre kişiselleştirilebilir; Google'ın reklam ayarlarından ([[https://adssettings.google.com|adssettings.google.com]]) kişiselleştirmeyi kapatabilirsiniz.",
                  ]
                : []),
            ],
          },
          {
            type: "p",
            text: `${consentSentence} Rızanızı istediğiniz zaman sayfanın altındaki "Çerez tercihleri" bağlantısından geri alabilirsiniz. Kullanılan çerezlerin listesi [[${ctx.paths.cookies}|çerez politikasındadır]].`,
          },
          {
            type: "p",
            text: "Hukuki sebep: açık rızanız (KVKK m. 5/1, GDPR m. 6/1-a). Rıza vermemeniz sitenin hiçbir özelliğini kısıtlamaz.",
          },
        ),
        { type: "h2", text: `${anyGoogle ? "7" : "6"}. Yurt dışına aktarım` },
        {
          type: "p",
          text: anyGoogle
            ? "Barındırma sağlayıcısı ve Google, verileri Türkiye dışındaki (ABD dahil) sunucularda işleyebilir. Barındırma kayıtları için aktarım, KVKK m. 9 ve GDPR m. 46 kapsamındaki standart sözleşmelere dayanır. Google hizmetleri için aktarım, çerez bandında verdiğiniz açık rızaya ve Google'ın taahhüt ettiği standart sözleşme hükümlerine dayanır."
            : "Barındırma sağlayıcısı sunucu kayıtlarını Türkiye dışındaki sunucularda işleyebilir. Bu aktarım, KVKK m. 9 ve GDPR m. 46 kapsamındaki standart sözleşmelere dayanır.",
        },
        { type: "h2", text: `${anyGoogle ? "8" : "7"}. E-posta yazışmaları` },
        {
          type: "p",
          text: "Bize e-posta gönderirseniz adınız, e-posta adresiniz ve mesajınızın içeriği yalnızca talebinizi yanıtlamak için işlenir ve yazışma tamamlandıktan sonra en geç bir yıl içinde silinir. Hukuki sebep: bir hakkın tesisi ve talebinizin yanıtlanması için zorunlu olması (KVKK m. 5/2-f, GDPR m. 6/1-f).",
        },
        { type: "h2", text: `${anyGoogle ? "9" : "8"}. Haklarınız` },
        {
          type: "p",
          text: "KVKK m. 11 ve GDPR m. 15–22 uyarınca şu haklara sahipsiniz:",
        },
        {
          type: "ul",
          items: [
            "Kişisel verilerinizin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme,",
            "İşleme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,",
            "Yurt içinde ve yurt dışında aktarıldığı üçüncü kişileri bilme,",
            "Eksik veya yanlış işlenmişse düzeltilmesini, şartları oluştuğunda silinmesini isteme,",
            "Rızaya dayanan işlemler için rızanızı geri alma; meşru menfaate dayanan işlemlere itiraz etme,",
            "Otomatik sistemlerle analiz sonucu aleyhinize bir sonuç doğmasına itiraz etme,",
            "Kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme,",
            "Kişisel Verileri Koruma Kurumu'na ya da bulunduğunuz AB ülkesinin denetim makamına şikâyette bulunma.",
          ],
        },
        {
          type: "p",
          text: `Başvurularınızı ${contact} üzerinden iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak yanıtlanır.`,
        },
        { type: "h2", text: `${anyGoogle ? "10" : "9"}. Çocuklar` },
        {
          type: "p",
          text: "Site 16 yaşın altındaki çocuklara yönelik değildir ve bilerek çocuklara ait kişisel veri işlemez.",
        },
        { type: "h2", text: `${anyGoogle ? "11" : "10"}. Değişiklikler` },
        {
          type: "p",
          text: "Bu politika, sitede kullanılan hizmetler değiştiğinde güncellenir. Güncel tarih sayfanın başında yer alır.",
        },
      ],
    },

    cookies: {
      title: "Çerez politikası",
      description: `${ctx.site} çerez politikası: hangi çerezlerin ve yerel depolama kayıtlarının neden kullanıldığı ve tercihlerinizi nasıl değiştirebileceğiniz.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: "Çerezler, ziyaret ettiğiniz sitelerin tarayıcınıza kaydettiği küçük metin dosyalarıdır. Yerel depolama (localStorage) da benzer şekilde tarayıcınızda bilgi saklar, ancak sunucuya otomatik olarak gönderilmez. Bu sayfa, sitemizin ikisini nasıl kullandığını açıklar.",
        },
        { type: "h2", text: "Kullandığımız kayıtlar" },
        {
          type: "table",
          head: ["Ad", "Sağlayıcı", "Amaç", "Süre", "Tür"],
          rows: cookieRows,
        },
        ...when(
          !anyGoogle,
          {
            type: "p",
            text: "Sitede şu anda analitik ya da reklam çerezi kullanılmaz. Bu nedenle çerez onay bandı gösterilmez.",
          },
        ),
        ...when(
          anyGoogle,
          { type: "h2", text: "Rıza ve tercihleriniz" },
          {
            type: "p",
            text: `Siteyi ilk ziyaretinizde bir çerez bandı görürsünüz. "Tümünü kabul et", "Reddet" ya da "Tercihleri ayarla" seçeneklerinden birini seçebilirsiniz; analitik ve reklam çerezlerini ayrı ayrı açıp kapatabilirsiniz. Reddetmek, kabul etmek kadar kolaydır ve sitenin hiçbir özelliğini kısıtlamaz.`,
          },
          { type: "p", text: consentSentence },
          {
            type: "p",
            text: "Kararınızı istediğiniz zaman sayfanın altındaki \"Çerez tercihleri\" bağlantısından değiştirebilirsiniz. Rızanızı geri aldığınızda yeni çerez yazılmaz; daha önce yazılmış Google çerezlerini tarayıcı ayarlarından silebilirsiniz.",
          },
          ...(advertising
            ? ([
                {
                  type: "p",
                  text: "Google'ın verileri nasıl kullandığı hakkında: [[https://policies.google.com/technologies/partner-sites|policies.google.com/technologies/partner-sites]].",
                },
              ] satisfies GuideBlock[])
            : []),
        ),
        { type: "h2", text: "Tarayıcı ayarları" },
        {
          type: "p",
          text: "Tüm tarayıcılar çerezleri ve site verilerini silmenize ya da engellemenize izin verir (genellikle Ayarlar › Gizlilik ve güvenlik). Zorunlu kayıtları silerseniz tema seçiminiz sıfırlanır ve çerez bandı yeniden görünür.",
        },
        { type: "h2", text: "Daha fazla bilgi" },
        {
          type: "p",
          text: `Kişisel verilerinizin işlenmesine ilişkin ayrıntılar [[${ctx.paths.privacy}|gizlilik politikasındadır]]. Sorularınız için: ${contact}.`,
        },
      ],
    },

    terms: {
      title: "Kullanım koşulları",
      description: `${ctx.site} kullanım koşulları: hizmetin kapsamı, sorumluluğun sınırları, dosyalarınız ve fikri mülkiyet.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: `${ctx.url} adresindeki ${ctx.site} sitesini kullanarak aşağıdaki koşulları kabul etmiş olursunuz. Koşulları kabul etmiyorsanız lütfen siteyi kullanmayın.`,
        },
        { type: "h2", text: "1. Hizmet" },
        {
          type: "p",
          text: `${ctx.site}, ücretsiz istatistik hesaplayıcıları, PDF düzenleme ve dönüştürme araçları ve bilgilendirici rehber yazıları sunar. Hizmet "olduğu gibi" sağlanır; araçlar önceden haber verilmeksizin değiştirilebilir, eklenebilir ya da kaldırılabilir.`,
        },
        { type: "h2", text: "2. Sonuçların doğruluğu" },
        {
          type: "p",
          text: "Hesaplama motoru referans değerlerle test edilir, ancak hatasız olduğu garanti edilemez. Sonuçlar; girdiğiniz verilere, seçtiğiniz teste ve testin varsayımlarının sağlanıp sağlanmadığına bağlıdır. Tez, makale, klinik ya da finansal kararlarda kullanmadan önce sonuçları doğrulamak ve uygun yöntemi seçmek sizin sorumluluğunuzdadır. Site, profesyonel istatistik danışmanlığı yerine geçmez.",
        },
        { type: "h2", text: "3. Dosyalarınız" },
        {
          type: "ul",
          items: [
            "PDF araçları dosyalarınızı tarayıcınızda işler; dosyalarınız sunucumuza yüklenmez ve tarafımızca görülemez.",
            "İşlediğiniz dosyalar üzerinde gerekli haklara sahip olmanız gerekir. Başkasına ait şifreli bir belgenin korumasını yetkisiz olarak kaldırmak ya da telif hakkıyla korunan içeriği izinsiz çoğaltmak gibi hukuka aykırı amaçlarla kullanım yasaktır.",
            "Deneysel olarak işaretlenen araçlar (ör. PDF'den Word'e dönüştürme, OCR) her dosyada aynı kalitede sonuç vermeyebilir. Önemli belgelerin her zaman bir yedeğini saklayın.",
          ],
        },
        { type: "h2", text: "4. Kabul edilebilir kullanım" },
        {
          type: "p",
          text: "Siteyi otomatik araçlarla aşırı yükleyen, güvenliğini aşmaya çalışan, reklam gösterimlerini veya tıklamalarını yapay olarak artıran ya da başkalarının hizmeti kullanmasını engelleyen davranışlar yasaktır.",
        },
        { type: "h2", text: "5. Fikri mülkiyet" },
        {
          type: "p",
          text: `Sitenin tasarımı, metinleri, rehber yazıları ve yazılımı ${ctx.operator} adına korunur. Araçların ürettiği sonuçları, APA cümlelerini ve grafikleri kendi çalışmalarınızda serbestçe kullanabilirsiniz. Rehber yazılarından kaynak göstererek kısa alıntı yapılabilir; metinlerin tamamının izinsiz kopyalanması yasaktır. Sitede kullanılan açık kaynak kütüphaneler kendi lisanslarına tabidir.`,
        },
        { type: "h2", text: "6. Sorumluluğun sınırlandırılması" },
        {
          type: "p",
          text: "Yürürlükteki hukukun izin verdiği ölçüde, sitenin kullanımından ya da kullanılamamasından, hatalı sonuçlardan, veri veya dosya kaybından doğan doğrudan ya da dolaylı zararlardan sorumluluk kabul edilmez. Bu sınırlama, kast ve ağır kusur hâllerinde ve tüketici mevzuatının sınırlandırılmasına izin vermediği durumlarda uygulanmaz.",
        },
        { type: "h2", text: "7. Bağlantılar ve reklamlar" },
        {
          type: "p",
          text: "Site, üçüncü taraf sitelere bağlantılar ve reklamlar içerebilir. Bu sitelerin içeriğinden ve gizlilik uygulamalarından sorumlu değiliz.",
        },
        { type: "h2", text: "8. Gizlilik" },
        {
          type: "p",
          text: `Kişisel verilerin işlenmesi [[${ctx.paths.privacy}|gizlilik politikası]] ve [[${ctx.paths.cookies}|çerez politikası]] ile düzenlenir.`,
        },
        { type: "h2", text: "9. Değişiklikler ve uygulanacak hukuk" },
        {
          type: "p",
          text: "Bu koşullar güncellenebilir; güncel tarih sayfanın başında yer alır. Koşullar Türkiye Cumhuriyeti hukukuna tabidir. Tüketicilerin kendi yerleşim yerlerindeki zorunlu tüketici koruma kurallarından doğan hakları saklıdır.",
        },
        { type: "h2", text: "10. İletişim" },
        { type: "p", text: `Sorularınız için: ${contact}.` },
      ],
    },
  };
}
