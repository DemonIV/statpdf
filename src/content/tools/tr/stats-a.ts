import type { ToolContentMap } from "../types";

// Tanımlayıcı istatistikler ve parametrik testler.

export const trStatsA: ToolContentMap = {
  "descriptive-statistics": {
    name: "Tanımlayıcı istatistikler",
    title: "Tanımlayıcı İstatistikler Hesaplama: Ortalama, Medyan, Standart Sapma",
    description:
      "Verinizi yapıştırın; ortalama, medyan, mod, standart sapma, varyans, çeyrekler, çarpıklık, basıklık ve güven aralığını histogram ve kutu grafiğiyle birlikte alın.",
    summary: "Ortalama, SS, çeyrekler, çarpıklık, grafik",
    intro:
      "Bir değişkenin merkezini, yayılımını ve dağılım biçimini tek ekranda özetler. Sonuçlar SPSS ve Excel ile aynı formülleri kullanır; tabloyu tezinize doğrudan aktarabilirsiniz.",
    howTo: [
      "Verinizi Excel ya da SPSS sütunundan kopyalayıp kutuya yapıştırın. Değerleri boşluk, satır sonu ya da noktalı virgülle ayırabilirsiniz.",
      "Ondalık ayırıcı olarak virgül de nokta da kabul edilir; algılanan değer sayısı kutunun altında görünür.",
      "Özet tabloyu, histogramı ve kutu grafiğini inceleyin. Aykırı değerler ayrıca listelenir.",
      "APA cümlesini kopyalayın ya da grafiği PNG olarak indirin.",
    ],
    sections: [
      {
        heading: "Hangi ölçüler hesaplanır",
        bullets: [
          "Merkez: aritmetik ortalama, medyan, mod, geometrik ortalama (tüm değerler pozitifse).",
          "Yayılım: standart sapma, varyans, standart hata, ranj, çeyrekler arası genişlik, değişim katsayısı.",
          "Biçim: çarpıklık ve basıklık (standart hatalarıyla), ortalamanın %95 güven aralığı.",
          "Konum: en küçük, en büyük, birinci ve üçüncü çeyrek.",
        ],
      },
      {
        heading: "Çarpıklık ve basıklık nasıl yorumlanır",
        paragraphs: [
          "Çarpıklık dağılımın simetrisini, basıklık kuyruk ağırlığını gösterir. Normal dağılımda ikisi de sıfıra yakındır. Sosyal bilimlerde sık kullanılan ölçüte göre her iki değerin de ±1,5 (Tabachnick ve Fidell) ya da ±2 (George ve Mallery) aralığında olması normalliğe yakınlık olarak kabul edilir.",
          "Burada raporlanan değerler SPSS ile aynı düzeltilmiş formüllerdir (G1 ve G2). Basıklık 'fazlalık basıklık'tır: normal dağılım için 0.",
        ],
      },
      {
        heading: "Aykırı değerler",
        paragraphs: [
          "Aykırı değerler Tukey çitleriyle belirlenir: Q1 − 1,5 × ÇAG değerinden küçük ya da Q3 + 1,5 × ÇAG değerinden büyük gözlemler işaretlenir. Kutu grafiğindeki noktalar bu gözlemlerdir. Aykırı değeri silmeden önce veri giriş hatası olup olmadığını kontrol edin.",
        ],
      },
    ],
    faq: [
      {
        q: "Örneklem mi evren mi standart sapması hesaplanıyor?",
        a: "Varsayılan olarak örneklem standart sapması (n − 1'e bölünen) raporlanır; araştırmalarda kullanılan budur. Evren standart sapması da tabloda ayrıca verilir.",
      },
      {
        q: "Çeyrekler hangi yöntemle hesaplanıyor?",
        a: "Excel'in ÇEYREK.DAHİL işlevi ve R'nin varsayılanı olan doğrusal enterpolasyon yöntemi (tip 7) kullanılır. SPSS ağırlıklı ortalama yöntemini kullandığı için küçük örneklemlerde çok az farklı değer verebilir.",
      },
      {
        q: "Kaç değer girebilirim?",
        a: "Bir sınır yok; on binlerce değer sorunsuz çalışır. Hesaplama tarayıcınızda yapıldığı için veriniz sunucuya gönderilmez.",
      },
    ],
    keywords: ["ortalama", "medyan", "mod", "betimsel", "çarpıklık", "basıklık", "histogram", "kutu grafiği", "aykırı değer"],
  },

  "standard-deviation": {
    name: "Standart sapma ve varyans",
    title: "Standart Sapma Hesaplama (Adım Adım) ve Varyans",
    description:
      "Standart sapma ve varyansı örneklem ve evren formülleriyle hesaplayın. Ortalama, sapmalar ve kareler toplamı adım adım gösterilir.",
    summary: "Örneklem ve evren SS, adım adım çözüm",
    intro:
      "Standart sapmayı yalnızca sonuç olarak değil, hesap tablosuyla birlikte verir: her değerin ortalamadan sapması, karesi ve kareler toplamı. Ödev ve sınav çözümlerini kontrol etmek için uygundur.",
    howTo: [
      "Değerleri kutuya yazın ya da yapıştırın.",
      "Örneklem (n − 1) ve evren (N) sonuçlarını yan yana görün.",
      "Adım adım tabloda ortalamayı, sapmaları ve kareler toplamını izleyin.",
    ],
    sections: [
      {
        heading: "Formül",
        formula: "s = √( Σ(xᵢ − x̄)² / (n − 1) )      σ = √( Σ(xᵢ − μ)² / N )",
        paragraphs: [
          "Verileriniz daha büyük bir kitleden çekilmiş bir örneklemse n − 1'e bölün (s). Elinizdeki veri kitlenin tamamıysa N'ye bölün (σ). Varyans, standart sapmanın karesidir.",
        ],
      },
      {
        heading: "Standart sapma ne anlatır",
        paragraphs: [
          "Değerlerin ortalamadan tipik olarak ne kadar uzaklaştığını, verinin kendi biriminde gösterir. Yaklaşık normal dağılan verilerde gözlemlerin %68'i ortalamanın ±1, %95'i ±2 standart sapma uzağında kalır.",
        ],
      },
    ],
    faq: [
      {
        q: "Neden n − 1'e bölünüyor?",
        a: "Örneklem ortalaması veriden hesaplandığı için sapmalar olduğundan küçük çıkar. n − 1'e bölmek (Bessel düzeltmesi) evren varyansının yansız kestirimini verir.",
      },
      {
        q: "Standart sapma ile standart hata aynı şey mi?",
        a: "Hayır. Standart sapma gözlemlerin yayılımını, standart hata (s / √n) ise örneklem ortalamasının belirsizliğini gösterir.",
      },
    ],
    keywords: ["varyans", "ss", "sapma", "kareler toplamı"],
  },

  "normality-test": {
    name: "Normallik testleri",
    title: "Normallik Testi: Shapiro-Wilk, Kolmogorov-Smirnov, Çarpıklık-Basıklık",
    description:
      "Verinizin normal dağılıp dağılmadığını Shapiro-Wilk, Kolmogorov-Smirnov (Lilliefors), Anderson-Darling ve Jarque-Bera testleriyle, Q-Q grafiğiyle birlikte kontrol edin.",
    summary: "Shapiro-Wilk, K-S, Q-Q grafiği",
    intro:
      "Parametrik testlerden önce normallik varsayımını sınar. Dört testi, çarpıklık-basıklık değerlerini, histogramı ve Q-Q grafiğini birlikte verir; karar için tek bir sayıya bağlı kalmazsınız.",
    howTo: [
      "Tek bir değişkenin değerlerini yapıştırın (en az 3, Shapiro-Wilk için en çok 5000 gözlem).",
      "Anlamlılık düzeyini seçin (varsayılan 0,05).",
      "Test tablosuna bakın: p değeri anlamlılık düzeyinden büyükse normallik reddedilmez.",
      "Q-Q grafiğinde noktaların doğruya ne kadar yakın olduğunu kontrol edin.",
    ],
    sections: [
      {
        heading: "Hangi testi raporlamalıyım",
        bullets: [
          "Shapiro-Wilk: küçük ve orta örneklemlerde (n < 50, pratikte 2000'e kadar) en güçlü testtir; çoğu durumda bunu raporlayın.",
          "Kolmogorov-Smirnov (Lilliefors düzeltmeli): SPSS çıktısındaki testtir; büyük örneklemlerde tercih edilir.",
          "Anderson-Darling: kuyruklardaki sapmalara duyarlıdır.",
          "Jarque-Bera: çarpıklık ve basıklığa dayanır; büyük örneklemler için uygundur.",
        ],
      },
      {
        heading: "Sonuç nasıl yorumlanır",
        paragraphs: [
          "Sıfır hipotezi verinin normal dağıldığıdır. p > 0,05 ise normallikten anlamlı bir sapma yoktur ve parametrik testler kullanılabilir. p ≤ 0,05 ise dağılım normalden anlamlı biçimde farklıdır.",
          "Büyük örneklemlerde (n > 200) testler önemsiz sapmaları bile anlamlı bulur. Bu durumda çarpıklık ve basıklık değerlerine, histograma ve Q-Q grafiğine bakarak karar verin.",
        ],
      },
    ],
    faq: [
      {
        q: "Normallik sağlanmazsa ne yapmalıyım?",
        a: "Parametrik olmayan karşılığını kullanın: bağımsız iki grup için Mann-Whitney U, eşleştirilmiş ölçümler için Wilcoxon, üç ve üzeri grup için Kruskal-Wallis. Alternatif olarak veriye logaritma ya da karekök dönüşümü uygulayabilirsiniz.",
      },
      {
        q: "Normallik her grup için ayrı mı test edilir?",
        a: "Evet. t-testi ve ANOVA'da varsayım her grubun kendi içinde normal dağılmasıdır; her grubun verisini ayrı ayrı test edin. Regresyonda ise artıkların normalliğine bakılır.",
      },
      {
        q: "SPSS ile aynı sonucu verir mi?",
        a: "Shapiro-Wilk için Royston (1995) algoritması, Kolmogorov-Smirnov için Lilliefors anlamlılık düzeltmesi kullanılır; SPSS ve R ile aynı istatistikleri üretir.",
      },
    ],
    keywords: ["shapiro", "kolmogorov", "smirnov", "lilliefors", "anderson", "jarque", "qq", "normal dağılım"],
  },

  "z-score": {
    name: "Z-puanı hesaplama",
    title: "Z-Puanı Hesaplama: Ham Puan, Z ve Yüzdelik Dönüşümü",
    description:
      "Ham puanı z-puanına, z-puanını yüzdeliğe ve olasılığa çevirin. Bir veri setindeki tüm değerlerin z-puanlarını tek seferde hesaplayın.",
    summary: "Ham puan ↔ z ↔ yüzdelik",
    intro:
      "Bir değerin ortalamadan kaç standart sapma uzakta olduğunu ve normal dağılımda hangi yüzdeliğe denk geldiğini hesaplar. Tek bir puan için ya da tüm veri seti için kullanabilirsiniz.",
    howTo: [
      "Ham puanı, ortalamayı ve standart sapmayı girin; z-puanı ve yüzdelik anında hesaplanır.",
      "Tersini yapmak için z-puanını girip ham puanı bulun.",
      "Veri seti sekmesinde değerleri yapıştırırsanız her biri için z-puanı ve T-puanı listelenir.",
    ],
    sections: [
      {
        heading: "Formül",
        formula: "z = (x − μ) / σ",
        paragraphs: [
          "z = 0 ortalamaya, z = 1 ortalamanın bir standart sapma üstüne karşılık gelir. T-puanı aynı bilginin ortalaması 50, standart sapması 10 olan ölçeğe taşınmış biçimidir: T = 50 + 10z.",
        ],
      },
      {
        heading: "Z-puanı ne için kullanılır",
        bullets: [
          "Farklı ölçeklerdeki puanları karşılaştırmak (örneğin iki farklı sınav).",
          "Aykırı değerleri belirlemek: |z| > 3 olan gözlemler genellikle aykırı kabul edilir.",
          "Bir puanın altında kalanların oranını (yüzdelik) bulmak.",
        ],
      },
    ],
    faq: [
      {
        q: "Yüzdelik nasıl hesaplanıyor?",
        a: "Standart normal dağılımın birikimli dağılım fonksiyonuyla. Örneğin z = 1,00 için yüzdelik %84,13'tür; yani değerlerin %84,13'ü bu puanın altındadır. Bu yorum verinin yaklaşık normal dağıldığını varsayar.",
      },
      {
        q: "Negatif z-puanı ne demek?",
        a: "Değerin ortalamanın altında olduğunu gösterir. z = −1,5, ortalamanın 1,5 standart sapma altı demektir.",
      },
    ],
    keywords: ["standart puan", "t puanı", "yüzdelik", "z skoru"],
  },

  "one-sample-t-test": {
    name: "Tek örneklem t-testi",
    title: "Tek Örneklem t-Testi Hesaplama",
    description:
      "Örneklem ortalamasını bilinen ya da varsayılan bir değerle karşılaştırın. t, serbestlik derecesi, p-değeri, güven aralığı ve Cohen d ile APA raporu.",
    summary: "t, sd, p, %95 GA, Cohen d",
    intro:
      "Bir grubun ortalamasının belirli bir test değerinden (örneğin ölçek orta noktası ya da ülke ortalaması) anlamlı biçimde farklı olup olmadığını sınar.",
    howTo: [
      "Ham veriyi yapıştırın ya da özet istatistikleri (ortalama, standart sapma, n) girin.",
      "Karşılaştırılacak test değerini (μ₀) yazın.",
      "Hipotezin yönünü ve anlamlılık düzeyini seçin.",
      "Sonuç tablosunu ve APA cümlesini kopyalayın.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Tek bir grubunuz ve karşılaştırmak istediğiniz sabit bir değer olduğunda. Örnek: Bir sınıfın sınav ortalaması ülke ortalaması olan 70'ten farklı mı? Ölçek puanları orta nokta olan 3'ten yüksek mi?",
        ],
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "Değişken sürekli ölçülmüştür (aralık ya da oran).",
          "Gözlemler birbirinden bağımsızdır.",
          "Veri yaklaşık normal dağılır; n ≥ 30 olduğunda test bu varsayıma karşı dayanıklıdır.",
        ],
        formula: "t = (x̄ − μ₀) / (s / √n),   sd = n − 1",
      },
    ],
    faq: [
      {
        q: "Cohen d nasıl yorumlanır?",
        a: "d = (x̄ − μ₀) / s. Cohen'in ölçütlerine göre 0,2 küçük, 0,5 orta, 0,8 büyük etkidir. p-değeri farkın var olup olmadığını, d ise ne kadar büyük olduğunu söyler.",
      },
      {
        q: "Tek yönlü mü çift yönlü mü seçmeliyim?",
        a: "Araştırma hipoteziniz farkın yönünü veri toplanmadan önce belirtiyorsa tek yönlü, yalnızca 'farklıdır' diyorsa çift yönlü test kullanın. Emin değilseniz çift yönlü seçin.",
      },
    ],
    keywords: ["tek grup", "one sample", "t test"],
  },

  "independent-t-test": {
    name: "Bağımsız örneklemler t-testi",
    title: "Bağımsız Örneklemler t-Testi Hesaplama (Student ve Welch)",
    description:
      "İki bağımsız grubun ortalamasını karşılaştırın. Levene testi, Student ve Welch t, p-değeri, güven aralığı, Cohen d ve hazır APA cümlesi.",
    summary: "t, Welch, Levene, Cohen d, APA",
    intro:
      "İki ayrı grubun (örneğin deney ve kontrol, kadın ve erkek) ortalamaları arasındaki farkın anlamlı olup olmadığını sınar. Varyansların eşitliğini Levene testiyle kontrol eder ve doğru satırı sizin için işaretler.",
    howTo: [
      "Her grubun verisini kendi kutusuna yapıştırın. Yalnızca özet değerleriniz varsa 'Özet istatistik' sekmesine ortalama, standart sapma ve n girin.",
      "Hipotezin yönünü ve anlamlılık düzeyini seçin.",
      "Levene testine bakın: p > 0,05 ise 'varyanslar eşit' satırını, değilse Welch satırını raporlayın. Araç uygun satırı işaretler.",
      "APA cümlesini kopyalayıp bulgular bölümünüze yapıştırın.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Bağımlı değişken sürekli, bağımsız değişken iki kategorili olduğunda ve her katılımcı yalnızca bir grupta yer aldığında. Aynı kişilerden iki ölçüm aldıysanız eşleştirilmiş örneklemler t-testini kullanın.",
        ],
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "Gözlemler bağımsızdır; gruplar birbirinden ayrıdır.",
          "Bağımlı değişken her grupta yaklaşık normal dağılır (her grup için n ≥ 30 ise test dayanıklıdır).",
          "Varyanslar homojendir. Sağlanmadığında Welch t-testi kullanılır; Welch testi varsayım sağlandığında da güvenle raporlanabilir.",
        ],
        formula: "t = (x̄₁ − x̄₂) / √( s²ₚ (1/n₁ + 1/n₂) ),   sd = n₁ + n₂ − 2",
      },
      {
        heading: "Etki büyüklüğü",
        paragraphs: [
          "Cohen d, ortalamalar arasındaki farkın birleştirilmiş standart sapmaya oranıdır: 0,2 küçük, 0,5 orta, 0,8 büyük. Küçük örneklemlerde yanlılığı düzelten Hedges g de raporlanır.",
        ],
      },
    ],
    faq: [
      {
        q: "Levene testi anlamlı çıkarsa ne yapmalıyım?",
        a: "Varyanslar eşit değildir; 'varyanslar eşit değil' (Welch) satırındaki t, serbestlik derecesi ve p değerini raporlayın. Welch testinde serbestlik derecesi ondalıklı çıkar, bu normaldir.",
      },
      {
        q: "Grup büyüklükleri eşit olmak zorunda mı?",
        a: "Hayır. Ancak gruplar çok dengesizse ve varyanslar farklıysa Student t yanıltıcı olabilir; bu durumda Welch testini kullanın.",
      },
      {
        q: "Normallik sağlanmıyorsa?",
        a: "Küçük örneklemde normallik bozuluyorsa Mann-Whitney U testini kullanın.",
      },
    ],
    keywords: ["bağımsız gruplar", "iki grup", "student", "welch", "levene", "independent"],
  },

  "paired-t-test": {
    name: "Eşleştirilmiş örneklemler t-testi",
    title: "Eşleştirilmiş (Bağımlı) Örneklemler t-Testi Hesaplama",
    description:
      "Ön test ve son test gibi eşleştirilmiş iki ölçümün ortalamasını karşılaştırın. t, p-değeri, farkın güven aralığı, Cohen d ve APA raporu.",
    summary: "Ön test – son test, t, p, d",
    intro:
      "Aynı kişilerden alınan iki ölçüm (ön test – son test) ya da eşleştirilmiş çiftler arasındaki ortalama farkın sıfırdan farklı olup olmadığını sınar.",
    howTo: [
      "Birinci ve ikinci ölçümü, aynı sırada olacak şekilde iki kutuya yapıştırın. Her satır aynı kişiye ait olmalıdır.",
      "Hipotezin yönünü ve anlamlılık düzeyini seçin.",
      "Ortalama farkı, t değerini, güven aralığını ve etki büyüklüğünü okuyun.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Ölçümler bağımlı olduğunda: aynı katılımcıların eğitim öncesi ve sonrası puanları, aynı hastanın iki farklı tedavi altındaki değerleri ya da eşleştirilmiş çiftler (ikizler, eşler).",
        ],
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "Çiftler birbirinden bağımsızdır.",
          "İki ölçüm arasındaki farklar yaklaşık normal dağılır. Ölçümlerin kendilerinin değil, farkların normalliği önemlidir.",
        ],
        formula: "t = d̄ / (s_d / √n),   sd = n − 1",
      },
    ],
    faq: [
      {
        q: "Hangi etki büyüklüğü raporlanır?",
        a: "d_z = d̄ / s_d, yani ortalama farkın farkların standart sapmasına oranı. Güç analizlerinde (G*Power) kullanılan değer de budur.",
      },
      {
        q: "İki kutudaki değer sayısı farklıysa?",
        a: "Eşleştirilmiş testte her gözlemin bir eşi olmalıdır. Sayılar farklıysa araç uyarı verir; eksik ölçümü olan kişileri iki listeden de çıkarın.",
      },
      {
        q: "Farklar normal dağılmıyorsa?",
        a: "Wilcoxon işaretli sıralar testini kullanın.",
      },
    ],
    keywords: ["bağımlı gruplar", "ön test", "son test", "paired", "eşli"],
  },

  "one-way-anova": {
    name: "Tek yönlü ANOVA",
    title: "Tek Yönlü ANOVA Hesaplama: F Testi, Tukey HSD ve Etki Büyüklüğü",
    description:
      "Üç ve daha fazla grubun ortalamasını karşılaştırın. ANOVA tablosu, Levene, Welch F, Tukey HSD, Games-Howell ve Bonferroni çoklu karşılaştırmaları, eta kare ve APA raporu.",
    summary: "F, η², Tukey HSD, Welch",
    intro:
      "Üç ya da daha fazla bağımsız grubun ortalamaları arasında fark olup olmadığını tek bir F testiyle sınar, farkın hangi gruplar arasında olduğunu çoklu karşılaştırmalarla gösterir.",
    howTo: [
      "Her grubun verisini ayrı bir sütuna gelecek şekilde yapıştırın (Excel'den sütunları birlikte kopyalayabilirsiniz) ya da grup ekleyip kutulara tek tek girin.",
      "ANOVA tablosundaki F ve p değerine bakın.",
      "Levene testi anlamlıysa Welch F ve Games-Howell sonuçlarını, değilse klasik F ve Tukey HSD sonuçlarını raporlayın.",
      "Çoklu karşılaştırma tablosundan hangi grupların farklılaştığını okuyun.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Bağımlı değişken sürekli, bağımsız değişken üç ya da daha fazla kategorili olduğunda. İki grup için sonuç t-testiyle aynıdır (F = t²). Birden çok t-testi yapmak I. tip hata oranını artırdığı için bunun yerine ANOVA kullanılır.",
        ],
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "Gözlemler bağımsızdır.",
          "Bağımlı değişken her grupta yaklaşık normal dağılır.",
          "Grup varyansları homojendir (Levene testi). Sağlanmazsa Welch ANOVA ve Games-Howell kullanın.",
        ],
        formula: "F = KO_gruplararası / KO_gruplariçi",
      },
      {
        heading: "Etki büyüklüğü",
        paragraphs: [
          "Eta kare (η²) toplam varyansın gruplarca açıklanan oranıdır: 0,01 küçük, 0,06 orta, 0,14 büyük etki. Omega kare (ω²) aynı şeyin daha az yanlı kestirimidir ve küçük örneklemlerde tercih edilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Tukey mi, Bonferroni mi, Games-Howell mı?",
        a: "Varyanslar homojense Tukey HSD standart seçimdir. Varyanslar homojen değilse Games-Howell kullanın. Bonferroni daha tutucudur; az sayıda planlı karşılaştırma için uygundur.",
      },
      {
        q: "F anlamlı ama çoklu karşılaştırmalarda fark çıkmıyor, neden?",
        a: "F testi tüm ortalamaların eşitliğini birlikte sınar; çoklu karşılaştırmalar ise hata oranını kontrol ettiği için daha tutucudur. Sınırda anlamlı F değerlerinde bu durum görülebilir.",
      },
      {
        q: "Grup büyüklükleri farklı olabilir mi?",
        a: "Evet. Eşit olmayan gruplarda Tukey-Kramer düzeltmesi otomatik uygulanır.",
      },
    ],
    keywords: ["varyans analizi", "anova", "tukey", "post hoc", "games howell", "bonferroni", "eta kare"],
  },

  "repeated-measures-anova": {
    name: "Tekrarlı ölçümler ANOVA",
    title: "Tekrarlı Ölçümler ANOVA Hesaplama (Mauchly ve Greenhouse-Geisser)",
    description:
      "Aynı kişilerden alınan üç ve daha fazla ölçümü karşılaştırın. Mauchly küresellik testi, Greenhouse-Geisser ve Huynh-Feldt düzeltmeleri, kısmi eta kare ve ikili karşılaştırmalar.",
    summary: "F, küresellik, GG düzeltmesi",
    intro:
      "Aynı katılımcılardan üç ya da daha fazla zamanda ya da koşulda alınan ölçümlerin ortalamaları arasındaki farkı sınar. Küresellik varsayımını test eder ve gerektiğinde düzeltilmiş sonuçları verir.",
    howTo: [
      "Veriyi her satır bir katılımcı, her sütun bir ölçüm olacak şekilde yapıştırın (Excel'den doğrudan kopyalayabilirsiniz).",
      "Mauchly testine bakın: p > 0,05 ise 'küresellik varsayıldı' satırını, değilse Greenhouse-Geisser satırını raporlayın.",
      "Bonferroni düzeltmeli ikili karşılaştırmalardan hangi ölçümlerin farklılaştığını okuyun.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Eşleştirilmiş t-testinin üç ve daha fazla ölçüme genişletilmiş hâlidir: ön test, son test ve izleme ölçümü; ya da aynı kişilerin üç farklı koşuldaki performansı.",
        ],
      },
      {
        heading: "Küresellik varsayımı",
        paragraphs: [
          "Ölçüm çiftleri arasındaki farkların varyanslarının eşit olması gerekir. Mauchly testi anlamlıysa varsayım bozulmuştur ve serbestlik dereceleri epsilon (ε) ile düzeltilir. Greenhouse-Geisser ε değeri 0,75'ten küçükse Greenhouse-Geisser, büyükse Huynh-Feldt düzeltmesi önerilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Eksik ölçümü olan katılımcılar ne olur?",
        a: "Herhangi bir ölçümü eksik olan satırlar analiz dışında bırakılır (liste bazında silme) ve kaç satırın çıkarıldığı bildirilir.",
      },
      {
        q: "Normallik sağlanmazsa?",
        a: "Parametrik olmayan karşılığı olan Friedman testini kullanın.",
      },
    ],
    keywords: ["tekrarlı ölçüm", "repeated", "mauchly", "greenhouse", "geisser", "küresellik", "bağımlı gruplar anova"],
  },

  "two-way-anova": {
    name: "İki yönlü ANOVA",
    title: "İki Yönlü ANOVA Hesaplama: Ana Etkiler ve Etkileşim",
    description:
      "İki bağımsız değişkenin ana etkilerini ve etkileşimini sınayın. Tip III kareler toplamı, F, p, kısmi eta kare ve hücre ortalamaları tablosu.",
    summary: "Ana etkiler, etkileşim, kısmi η²",
    intro:
      "İki kategorik bağımsız değişkenin (örneğin cinsiyet ve eğitim yöntemi) sürekli bir bağımlı değişken üzerindeki ayrı ayrı ve ortak etkisini sınar.",
    howTo: [
      "Veriyi üç sütun hâlinde yapıştırın: birinci faktör, ikinci faktör, bağımlı değişken. Her satır bir gözlemdir.",
      "Faktör düzeyleri metin ya da sayı olabilir (örneğin 'Kadın', 'Erkek' ya da 1, 2).",
      "ANOVA tablosunda önce etkileşim satırına bakın; anlamlıysa ana etkileri tek başına yorumlamayın.",
      "Hücre ortalamaları tablosundan etkileşimin yönünü inceleyin.",
    ],
    sections: [
      {
        heading: "Etkileşim ne demek",
        paragraphs: [
          "Bir faktörün etkisinin, diğer faktörün düzeyine göre değişmesidir. Örneğin bir öğretim yöntemi kız öğrencilerde başarıyı artırırken erkek öğrencilerde etkisizse etkileşim vardır. Etkileşim anlamlı olduğunda ana etkiler yanıltıcı olabilir; hücre ortalamalarını inceleyin.",
        ],
      },
      {
        heading: "Hesaplama yöntemi",
        paragraphs: [
          "Hücre büyüklükleri eşit olmasa da doğru sonuç vermesi için SPSS'in varsayılanı olan Tip III kareler toplamı kullanılır. Dengeli desenlerde tüm yöntemler aynı sonucu verir.",
        ],
        bullets: [
          "Varsayımlar: bağımsız gözlemler, her hücrede normallik, varyansların homojenliği.",
          "Her hücrede en az iki gözlem bulunmalıdır.",
        ],
      },
    ],
    faq: [
      {
        q: "Kısmi eta kare nedir?",
        a: "Bir etkinin, kendisi ve hata varyansı toplamı içindeki payıdır: KT_etki / (KT_etki + KT_hata). SPSS'in raporladığı etki büyüklüğüdür; 0,01 küçük, 0,06 orta, 0,14 büyük kabul edilir.",
      },
      {
        q: "Veriyi geniş formatta girebilir miyim?",
        a: "Hayır, bu araç uzun format ister: her satırda iki faktör düzeyi ve bir ölçüm. Excel'de verinizi bu biçime getirip üç sütunu birlikte kopyalayın.",
      },
    ],
    keywords: ["çift yönlü", "faktöriyel", "etkileşim", "two way", "2x2"],
  },

  "proportion-test": {
    name: "Oran testleri",
    title: "Oran Testi Hesaplama: Tek ve İki Oran z-Testi",
    description:
      "Bir oranı beklenen değerle ya da iki grubun oranını birbiriyle karşılaştırın. z-testi, kesin binom testi, güven aralıkları ve Cohen h.",
    summary: "Tek/iki oran z, binom, GA",
    intro:
      "Evet-hayır, başarılı-başarısız gibi iki sonuçlu verilerde oranları sınar: bir oran belirli bir değerden farklı mı, iki grubun oranı birbirinden farklı mı?",
    howTo: [
      "Tek oran ya da iki oran sekmesini seçin.",
      "Olay sayısını (örneğin 'evet' diyenler) ve toplam gözlem sayısını girin.",
      "Tek oran testinde karşılaştırılacak beklenen oranı yazın (örneğin 0,50).",
      "z, p-değeri ve güven aralığını okuyun.",
    ],
    sections: [
      {
        heading: "Hangi yöntem kullanılır",
        bullets: [
          "Tek oran: normal yaklaşıma dayalı z-testi ve küçük örneklemler için kesin binom testi birlikte verilir. Güven aralığı Wilson yöntemiyle hesaplanır.",
          "İki oran: birleştirilmiş oranla z-testi. Sonuç 2×2 ki-kare testiyle eşdeğerdir (z² = χ²).",
          "Etki büyüklüğü: Cohen h (0,2 küçük, 0,5 orta, 0,8 büyük).",
        ],
      },
      {
        heading: "Koşullar",
        paragraphs: [
          "Normal yaklaşımın geçerli olması için her grupta beklenen olay ve olay-dışı sayısı en az 5 (tercihen 10) olmalıdır. Sağlanmıyorsa tek oran için kesin binom sonucunu, iki oran için Fisher kesin testini kullanın.",
        ],
      },
    ],
    faq: [
      {
        q: "Wilson güven aralığı neden kullanılıyor?",
        a: "Klasik (Wald) aralık, oran 0 ya da 1'e yakınken ve küçük örneklemlerde hatalı sonuç verir. Wilson aralığı bu durumlarda da gerçek kapsama oranına yakındır ve günümüzde önerilen yöntemdir.",
      },
      {
        q: "Yüzdeleri girebilir miyim?",
        a: "Test sayımlarla çalışır. Yüzdeniz ve örneklem büyüklüğünüz varsa olay sayısını n × oran olarak hesaplayıp tam sayıya yuvarlayın.",
      },
    ],
    keywords: ["oran", "yüzde", "binom", "z testi", "proportion"],
  },
};
