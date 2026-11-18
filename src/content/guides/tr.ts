import type { GuideContentMap } from "./types";

export const trGuides: GuideContentMap = {
  "choosing-a-test": {
    title: "Hangi istatistik testi ne zaman kullanılır?",
    description:
      "Araştırma sorunuza uygun istatistik testini seçmek için pratik rehber: değişken türü, grup sayısı, bağımlılık ve normallik durumuna göre karar tablosu.",
    summary: "Değişken türü, grup sayısı ve varsayımlara göre karar tablosu.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Yanlış test seçimi, analizdeki en yaygın ve en zor fark edilen hatadır. Doğru testi bulmak için dört soruyu sırayla yanıtlamak yeterlidir. İsterseniz aynı soruları [[test-selector|test seçme aracında]] adım adım yanıtlayabilirsiniz.",
      },
      { type: "h2", text: "1. Ne yapmak istiyorsunuz?" },
      {
        type: "ul",
        items: [
          "Grupları karşılaştırmak: 'Deney ve kontrol grubunun puanları farklı mı?'",
          "İlişki incelemek: 'Kaygı arttıkça başarı azalıyor mu?'",
          "Yordamak: 'Çalışma süresi ve devam durumu sınav puanını ne kadar açıklıyor?'",
        ],
      },
      { type: "h2", text: "2. Bağımlı değişkeniniz hangi türde?" },
      {
        type: "p",
        text: "Sürekli değişkenler (ölçek puanı, süre, boy) ortalama üzerinden analiz edilir. Sıralı değişkenler (tek bir Likert maddesi, sıralama) sıra temelli testler ister. Kategorik değişkenler (evet-hayır, bölüm, cinsiyet) frekanslarla analiz edilir.",
      },
      { type: "h2", text: "3. Kaç grup var, ölçümler bağımsız mı?" },
      {
        type: "p",
        text: "Her katılımcı yalnızca bir gruptaysa ölçümler bağımsızdır. Aynı kişilerden birden çok ölçüm alındıysa (ön test – son test) ölçümler bağımlıdır ve farklı bir test ailesi gerekir.",
      },
      { type: "h2", text: "4. Parametrik varsayımlar sağlanıyor mu?" },
      {
        type: "p",
        text: "Parametrik testler verinin her grupta yaklaşık normal dağılmasını ister. Bunu [[normality-test|normallik testiyle]] kontrol edin. Varsayım sağlanmıyorsa ve örneklem küçükse tablonun sağ sütunundaki karşılığı kullanın.",
      },
      {
        type: "table",
        head: ["Durum", "Parametrik test", "Parametrik olmayan karşılığı"],
        rows: [
          ["Tek grup, bilinen değerle karşılaştırma", "[[one-sample-t-test|Tek örneklem t-testi]]", "Wilcoxon işaretli sıralar"],
          ["İki bağımsız grup", "[[independent-t-test|Bağımsız örneklemler t-testi]]", "[[mann-whitney-u|Mann-Whitney U]]"],
          ["İki bağımlı ölçüm", "[[paired-t-test|Eşleştirilmiş t-testi]]", "[[wilcoxon-signed-rank|Wilcoxon işaretli sıralar]]"],
          ["Üç ve üzeri bağımsız grup", "[[one-way-anova|Tek yönlü ANOVA]]", "[[kruskal-wallis|Kruskal-Wallis]]"],
          ["Üç ve üzeri bağımlı ölçüm", "[[repeated-measures-anova|Tekrarlı ölçümler ANOVA]]", "[[friedman|Friedman]]"],
          ["İki faktörün birlikte etkisi", "[[two-way-anova|İki yönlü ANOVA]]", "—"],
          ["İki sürekli değişken arası ilişki", "[[correlation|Pearson korelasyonu]]", "Spearman korelasyonu"],
          ["İki kategorik değişken arası ilişki", "—", "[[chi-square-independence|Ki-kare bağımsızlık testi]]"],
          ["Sürekli sonucu yordama", "[[multiple-regression|Doğrusal regresyon]]", "—"],
          ["İki sonuçlu değişkeni yordama", "[[logistic-regression|Lojistik regresyon]]", "—"],
        ],
      },
      { type: "h2", text: "Sık yapılan hatalar" },
      {
        type: "ul",
        items: [
          "Üç grubu ikişer ikişer t-testiyle karşılaştırmak: I. tip hata oranını yükseltir; bunun yerine ANOVA ve çoklu karşılaştırma kullanın.",
          "Ön test – son test verisini bağımsız gruplar testiyle analiz etmek: ölçümler bağımlıdır, eşleştirilmiş test gerekir.",
          "Normalliği tüm veri üzerinde test etmek: varsayım her grubun kendi içinde normal dağılmasıdır.",
          "Yalnızca p-değerini raporlamak: her testle birlikte [[effect-size|etki büyüklüğü]] de verilmelidir.",
        ],
      },
    ],
  },

  "p-value": {
    title: "p değeri nedir, nasıl yorumlanır?",
    description:
      "p-değerinin ne anlama geldiği, 0,05 eşiğinin nereden geldiği, sık yapılan yorum hataları ve etki büyüklüğü ile güven aralığının neden birlikte raporlanması gerektiği.",
    summary: "p-değerinin anlamı, 0,05 eşiği ve yaygın yorum hataları.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "p-değeri, sıfır hipotezi doğru olsaydı elinizdeki kadar ya da daha uç bir sonucu görme olasılığıdır. Küçük bir p-değeri, verinin sıfır hipoteziyle uyumsuz olduğunu gösterir.",
      },
      { type: "h2", text: "Bir örnekle" },
      {
        type: "p",
        text: "İki öğretim yöntemini karşılaştırdınız ve t(48) = 2,31, p = 0,025 buldunuz. Bu şu demektir: iki yöntem arasında gerçekte hiçbir fark olmasaydı, bu büyüklükte ya da daha büyük bir farkı yalnızca şans eseri gözleme olasılığınız %2,5 olurdu. Bu olasılık, önceden belirlediğiniz 0,05 düzeyinden küçük olduğu için sıfır hipotezini reddedersiniz.",
      },
      { type: "h2", text: "p-değeri ne değildir" },
      {
        type: "ul",
        items: [
          "Sıfır hipotezinin doğru olma olasılığı değildir. p = 0,03, 'hipotezin doğru olma ihtimali %3' anlamına gelmez.",
          "Etkinin büyüklüğünü göstermez. Çok büyük örneklemlerde önemsiz farklar bile p < 0,001 verir.",
          "Sonucun tekrarlanma olasılığı değildir.",
          "p > 0,05, 'fark yoktur' demek değildir; yalnızca farkı gösterecek yeterli kanıt bulunamamıştır.",
        ],
      },
      { type: "h2", text: "0,05 nereden geliyor?" },
      {
        type: "p",
        text: "0,05 eşiği bir doğa yasası değil, Ronald Fisher'ın önerdiği ve zamanla yerleşen bir uzlaşıdır. Anlamlılık düzeyi (alfa), veri toplanmadan önce belirlenir ve gerçekte fark yokken fark bulma riskini (I. tip hata) ifade eder. Tıp gibi yanlış pozitifin maliyetinin yüksek olduğu alanlarda 0,01 kullanılır.",
      },
      { type: "h2", text: "p-değeriyle birlikte ne raporlanmalı?" },
      {
        type: "ul",
        items: [
          "Etki büyüklüğü: farkın ya da ilişkinin ne kadar büyük olduğunu söyler (Cohen d, eta kare, r). [[effect-size|Etki büyüklüğü hesaplayıcısı]] ile dönüştürebilirsiniz.",
          "Güven aralığı: kestirimin ne kadar kesin olduğunu gösterir. [[confidence-interval|Güven aralığı hesaplayıcısı]]na bakın.",
          "Tam p-değeri: 'p < 0,05' yerine 'p = 0,032' yazın; yalnızca çok küçük değerler için 'p < 0,001' kullanın.",
        ],
      },
      {
        type: "p",
        text: "Elinizde yalnızca bir test istatistiği varsa [[p-value|p-değeri hesaplayıcısı]] t, z, F ya da ki-kare değerinden p-değerini verir.",
      },
    ],
  },

  "apa-reporting": {
    title: "APA 7'ye göre istatistik sonuçları nasıl raporlanır?",
    description:
      "t-testi, ANOVA, ki-kare, korelasyon ve regresyon sonuçlarını APA 7 biçiminde raporlama: örnek cümleler, ondalık ve p-değeri kuralları.",
    summary: "t-testi, ANOVA, ki-kare, korelasyon ve regresyon için örnek cümleler.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "APA 7, her test için test istatistiğini, serbestlik derecesini, tam p-değerini ve etki büyüklüğünü birlikte ister. StatPDF'teki her hesaplayıcı bu cümleyi sizin verinizle hazır üretir; aşağıdaki kalıplar cümlenin nasıl kurulduğunu gösterir.",
      },
      { type: "h2", text: "Genel kurallar" },
      {
        type: "ul",
        items: [
          "İstatistik simgeleri italik yazılır: t, F, p, r, M, SS, N. Yunan harfleri (χ², η², α, β) italik yazılmaz.",
          "Test istatistikleri (t, F, χ²) iki ondalık, p-değerleri iki ya da üç ondalık basamakla verilir.",
          "p-değeri tam yazılır (p = ,032). Yalnızca 0,001'den küçükse p < ,001 kullanılır; p = ,000 yazılmaz.",
          "1'i aşamayan değerlerde (p, r, α, η²) baştaki sıfır yazılmaz; aşabilenlerde (M, SS, d, t) yazılır.",
          "Türkçe yazılan tezlerde ondalık ayırıcı olarak virgül kullanılır; enstitünüzün yazım kılavuzunu izleyin.",
        ],
      },
      { type: "h2", text: "t-testleri" },
      {
        type: "example",
        text: "Deney grubunun puanları (Ort. = 78,40, SS = 9,12) kontrol grubundan (Ort. = 71,25, SS = 10,48) anlamlı düzeyde yüksektir, t(58) = 2,82, p = ,007, d = 0,73.",
      },
      {
        type: "p",
        text: "Varyanslar eşit değilse Welch düzeltmeli serbestlik derecesi ondalıklı yazılır: t(46,3) = 2,74. Hesaplamak için: [[independent-t-test|bağımsız örneklemler t-testi]], [[paired-t-test|eşleştirilmiş t-testi]].",
      },
      { type: "h2", text: "ANOVA" },
      {
        type: "example",
        text: "Öğretim yönteminin başarı üzerinde anlamlı bir etkisi vardır, F(2, 87) = 5,94, p = ,004, η² = ,12. Tukey HSD testine göre proje temelli grup (Ort. = 81,3) düz anlatım grubundan (Ort. = 72,6) anlamlı düzeyde yüksektir, p = ,003.",
      },
      {
        type: "p",
        text: "İki serbestlik derecesi parantez içinde virgülle ayrılır: önce gruplar arası, sonra gruplar içi. [[one-way-anova|Tek yönlü ANOVA]] aracı çoklu karşılaştırmaları da raporlar.",
      },
      { type: "h2", text: "Ki-kare" },
      {
        type: "example",
        text: "Cinsiyet ile tercih edilen bölüm arasında anlamlı bir ilişki vardır, χ²(2, N = 180) = 9,47, p = ,009, Cramér V = ,23.",
      },
      { type: "h2", text: "Korelasyon" },
      {
        type: "example",
        text: "Sınav kaygısı ile akademik başarı arasında orta düzeyde, negatif ve anlamlı bir ilişki vardır, r(118) = −,42, p < ,001.",
      },
      {
        type: "p",
        text: "Parantez içindeki değer serbestlik derecesidir (n − 2). [[correlation|Korelasyon hesaplayıcısı]] güven aralığını da verir.",
      },
      { type: "h2", text: "Regresyon" },
      {
        type: "example",
        text: "Model anlamlıdır ve başarıdaki varyansın %31'ini açıklamaktadır, R² = ,31, F(3, 146) = 21,87, p < ,001. Çalışma süresi başarıyı anlamlı düzeyde yordamaktadır, β = ,38, t(146) = 5,12, p < ,001.",
      },
      { type: "h2", text: "Parametrik olmayan testler" },
      {
        type: "example",
        text: "Mann-Whitney U testine göre iki grubun puanları arasında anlamlı fark vardır, U = 284,50, z = −2,61, p = ,009, r = ,34.",
      },
      {
        type: "p",
        text: "Bu testlerde ortalama yerine medyan ve sıra ortalaması raporlanır. Bkz. [[mann-whitney-u|Mann-Whitney U]], [[kruskal-wallis|Kruskal-Wallis]].",
      },
    ],
  },

  normality: {
    title: "Normallik varsayımı nasıl kontrol edilir?",
    description:
      "Normallik varsayımını test etmenin üç yolu: Shapiro-Wilk ve Kolmogorov-Smirnov testleri, çarpıklık-basıklık değerleri ve grafikler. Sağlanmadığında ne yapılır?",
    summary: "Testler, çarpıklık-basıklık ve grafiklerle üç yönlü kontrol.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "t-testi, ANOVA ve Pearson korelasyonu gibi parametrik testler, verinin (ya da artıkların) yaklaşık normal dağıldığını varsayar. Varsayımı tek bir sayıya dayanarak değil, üç kaynağı birlikte değerlendirerek kontrol edin. [[normality-test|Normallik testi aracı]] üçünü de tek ekranda verir.",
      },
      { type: "h2", text: "1. Normallik testleri" },
      {
        type: "ul",
        items: [
          "Shapiro-Wilk: küçük ve orta örneklemlerde en güçlü testtir. n < 50 için ilk tercih olmalıdır.",
          "Kolmogorov-Smirnov (Lilliefors düzeltmeli): büyük örneklemlerde kullanılır; SPSS iki testi birlikte verir.",
        ],
      },
      {
        type: "p",
        text: "Her iki testte de sıfır hipotezi 'veri normal dağılır' biçimindedir. p > 0,05 ise normallik reddedilmez. Dikkat: örneklem büyüdükçe testler çok hassaslaşır ve önemsiz sapmalar bile anlamlı çıkar; küçük örneklemde ise gerçek sapmaları kaçırabilir.",
      },
      { type: "h2", text: "2. Çarpıklık ve basıklık" },
      {
        type: "p",
        text: "Normal dağılımda çarpıklık ve basıklık sıfıra yakındır. Sosyal bilimlerde yaygın ölçüt, her iki değerin ±1,5 (Tabachnick ve Fidell) ya da ±2 (George ve Mallery) aralığında olmasıdır. Değerleri [[descriptive-statistics|tanımlayıcı istatistikler]] aracından alabilirsiniz.",
      },
      { type: "h2", text: "3. Grafikler" },
      {
        type: "ul",
        items: [
          "Histogram: çan biçimine yakın, tek tepeli ve simetrik olmalıdır.",
          "Q-Q grafiği: noktalar köşegen doğru üzerinde dizilmelidir. Uçlardaki sapmalar kuyruk sorunlarına, S biçimi çarpıklığa işaret eder.",
          "Kutu grafiği: aykırı değerleri ve simetriyi gösterir.",
        ],
      },
      { type: "h2", text: "Nasıl karar verilir?" },
      {
        type: "table",
        head: ["Örneklem", "Öneri"],
        rows: [
          ["n < 30", "Shapiro-Wilk sonucuna ve Q-Q grafiğine bakın. Sağlanmıyorsa parametrik olmayan test kullanın."],
          ["30 ≤ n ≤ 200", "Test sonucunu çarpıklık-basıklık ve grafiklerle birlikte değerlendirin."],
          ["n > 200", "Testler aşırı hassastır; çarpıklık-basıklık ve grafikleri esas alın. Merkezi limit teoremi gereği ortalamaya dayalı testler dayanıklıdır."],
        ],
      },
      { type: "h2", text: "Varsayım sağlanmazsa" },
      {
        type: "ul",
        items: [
          "Parametrik olmayan karşılığı kullanın: [[mann-whitney-u|Mann-Whitney U]], [[wilcoxon-signed-rank|Wilcoxon]], [[kruskal-wallis|Kruskal-Wallis]], [[friedman|Friedman]], Spearman korelasyonu.",
          "Veriyi dönüştürün: sağa çarpık verilerde logaritma ya da karekök dönüşümü dağılımı normale yaklaştırabilir.",
          "Aykırı değerleri inceleyin: veri giriş hatası varsa düzeltin; gerçek değerse analizi aykırı değerle ve aykırı değersiz raporlayın.",
        ],
      },
      {
        type: "p",
        text: "Normallik her grup için ayrı test edilir. Regresyonda ise bağımlı değişkenin değil, artıkların normalliğine bakılır.",
      },
    ],
  },

  "sample-size": {
    title: "Örneklem büyüklüğü nasıl belirlenir? Güç analizi rehberi",
    description:
      "Tarama araştırmaları için Cochran formülü ve hipotez testleri için güç analizi: etki büyüklüğü, alfa ve güce göre örneklem büyüklüğü belirleme adımları.",
    summary: "Tarama için Cochran, hipotez testleri için güç analizi.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "'Kaç kişiye ulaşmalıyım?' sorusunun yanıtı araştırmanın amacına bağlıdır. Bir oranı ya da ortalamayı kestirmek istiyorsanız hata payına dayalı formüller, gruplar arası fark ya da ilişki sınayacaksanız güç analizi kullanılır. İkisi farklı sorulara yanıt verir.",
      },
      { type: "h2", text: "Tarama araştırmaları: Cochran formülü" },
      {
        type: "p",
        text: "Amaç evrendeki bir oranı (örneğin memnuniyet oranı) belirli bir hata payıyla kestirmekse üç bilgi gerekir: güven düzeyi (genellikle %95), kabul edilebilir hata payı (genellikle %5) ve beklenen oran (bilinmiyorsa 0,50).",
      },
      { type: "example", text: "n₀ = z² · p(1 − p) / e² = 1,96² · 0,25 / 0,05² ≈ 385" },
      {
        type: "p",
        text: "Evren küçükse sonlu evren düzeltmesi uygulanır: 2.000 kişilik bir evren için gereken örneklem 323'e düşer. [[sample-size|Örneklem büyüklüğü hesaplayıcısı]] Cochran ve Yamane sonuçlarını birlikte verir ve yanıt oranını hesaba katar.",
      },
      { type: "h2", text: "Hipotez testleri: güç analizi" },
      {
        type: "p",
        text: "Fark ya da ilişki sınayan araştırmalarda örneklem büyüklüğünü dört değer belirler. Üçünü bilirseniz dördüncüsü hesaplanır:",
      },
      {
        type: "ul",
        items: [
          "Etki büyüklüğü: yakalamak istediğiniz farkın ya da ilişkinin büyüklüğü (d, f, r).",
          "Anlamlılık düzeyi (alfa): genellikle 0,05.",
          "Güç (1 − beta): gerçek bir etkiyi bulma olasılığı; genellikle 0,80.",
          "Örneklem büyüklüğü.",
        ],
      },
      { type: "h2", text: "Etki büyüklüğü nereden alınır?" },
      {
        type: "ol",
        items: [
          "Aynı konudaki önceki çalışmalardan ya da meta-analizlerden. Makalede bildirilmemişse ortalama ve standart sapmalardan [[effect-size|etki büyüklüğü hesaplayıcısı]] ile hesaplayın.",
          "Pilot çalışmanızdan.",
          "Hiçbiri yoksa alanınızda anlamlı sayılan en küçük etkiden. Son çare olarak Cohen'in 'orta etki' değerini kullanın ve bunu yönteminizde belirtin.",
        ],
      },
      { type: "h2", text: "Sık kullanılan değerler" },
      {
        type: "table",
        head: ["Test", "Orta etki", "Gereken örneklem (α = ,05, güç = ,80)"],
        rows: [
          ["Bağımsız örneklemler t-testi", "d = 0,50", "Grup başına 64, toplam 128"],
          ["Eşleştirilmiş t-testi", "dz = 0,50", "34 çift"],
          ["Tek yönlü ANOVA (3 grup)", "f = 0,25", "Toplam 159"],
          ["Korelasyon", "r = ,30", "Yaklaşık 85"],
          ["Ki-kare (sd = 1)", "w = 0,30", "88"],
        ],
      },
      {
        type: "p",
        text: "Kendi değerlerinizle hesaplamak için [[power-analysis|güç analizi aracını]] kullanın. Veri kaybına karşı hesaplanan sayıya %10–20 eklemek iyi bir uygulamadır.",
      },
      { type: "h2", text: "Raporlama örneği" },
      {
        type: "example",
        text: "Örneklem büyüklüğü a priori güç analiziyle belirlenmiştir. Orta düzeyde etki büyüklüğü (d = 0,50), α = ,05 ve ,80 güç için bağımsız örneklemler t-testinde grup başına en az 64 katılımcı gerektiği hesaplanmıştır.",
      },
    ],
  },

  "thesis-pdf": {
    title: "Tez PDF'ini teslime hazırlama: birleştirme, sayfa numarası, boyut",
    description:
      "Tezinizi tek bir PDF dosyası olarak teslime hazırlamak için adım adım rehber: bölümleri birleştirme, sayfa numarası, dosya boyutunu küçültme, meta veri ve son kontroller.",
    summary: "Bölümleri birleştirme, numaralandırma, boyut ve son kontroller.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Enstitüler ve tez arşivleri, tezin tek bir PDF dosyası olarak ve belirli teknik koşullarla teslim edilmesini ister. Koşullar kurumdan kuruma değişir; önce enstitünüzün ve teslim edeceğiniz arşivin güncel kılavuzunu okuyun. Aşağıdaki adımlar en sık karşılaşılan gereksinimleri karşılar.",
      },
      { type: "h2", text: "1. Bölümleri tek dosyada toplayın" },
      {
        type: "p",
        text: "Kapak, onay sayfası, özet, ana metin ve ekler ayrı dosyalardaysa [[merge-pdf|PDF birleştirme]] aracıyla doğru sırada birleştirin. Sıra yanlışsa ya da araya boş sayfa girmişse [[organize-pdf|sayfaları düzenle]] aracında sürükleyerek düzeltin.",
      },
      { type: "h2", text: "2. Metnin seçilebilir olduğundan emin olun" },
      {
        type: "p",
        text: "Tezi Word'den 'PDF olarak kaydet' ile dışa aktarın; yazdırıp taramayın. Taranmış sayfalarda metin aranamaz ve arşivler bunu genellikle kabul etmez. İmzalı onay sayfası gibi taranması gereken sayfalar varsa yalnızca o sayfaları tarayıp araya ekleyin.",
      },
      { type: "h2", text: "3. Sayfa numaralarını kontrol edin" },
      {
        type: "p",
        text: "Farklı dosyaları birleştirdiyseniz numaralar kopmuş olabilir. [[page-numbers|Sayfa numarası ekleme]] aracıyla numaralandırmayı istediğiniz sayfadan ve istediğiniz sayıdan başlatabilir, ön bölüm için Roma rakamı kullanabilirsiniz.",
      },
      { type: "h2", text: "4. Dosya boyutunu sınırın altına indirin" },
      {
        type: "p",
        text: "Sistemlerin çoğunda yükleme sınırı vardır. Boyutu en çok yüksek çözünürlüklü görseller ve taranmış sayfalar büyütür. Önce [[compress-pdf|PDF sıkıştırma]] aracının hafif (kayıpsız) seçeneğini deneyin; metin seçilebilir kalır. Yeterli olmazsa görselleri Word'de küçültüp yeniden dışa aktarmak, tüm sayfaları görsele çeviren güçlü sıkıştırmadan daha iyi sonuç verir.",
      },
      { type: "h2", text: "5. Meta veriyi ve korumayı kontrol edin" },
      {
        type: "ul",
        items: [
          "[[pdf-metadata|Meta veri düzenleme]] aracıyla başlık ve yazar alanlarını doldurun; arşivler ve Google Scholar bu bilgiyi kullanır.",
          "Dosya şifreli ya da kısıtlı olmamalıdır. Öyleyse [[unlock-pdf|şifre kaldırma]] aracını kullanın.",
          "Kılavuz imza, T.C. kimlik numarası gibi kişisel verilerin dosyada yer almamasını istiyorsa ilgili sayfaları çıkarın ya da imzasız sürümünü kullanın.",
        ],
      },
      { type: "h2", text: "Son kontrol listesi" },
      {
        type: "ol",
        items: [
          "Dosya tek parça ve sayfa sırası doğru.",
          "İçindekiler tablosundaki sayfa numaraları gerçek sayfalarla tutuyor.",
          "Metin seçilebiliyor ve Ctrl+F ile aranabiliyor.",
          "Şekil ve tablolar okunaklı; Türkçe karakterler doğru görünüyor.",
          "Dosya boyutu sınırın altında, dosya adı kılavuzdaki biçimde.",
          "Dosya şifresiz açılıyor.",
        ],
      },
      {
        type: "p",
        text: "Tüm bu işlemler tarayıcınızda yapılır; teziniz yayımlanmadan önce hiçbir sunucuya yüklenmez.",
      },
    ],
  },
};
