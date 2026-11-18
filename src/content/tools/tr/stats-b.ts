import type { ToolContentMap } from "../types";

// Parametrik olmayan testler ile ilişki ve modelleme araçları.

export const trStatsB: ToolContentMap = {
  "mann-whitney-u": {
    name: "Mann-Whitney U testi",
    title: "Mann-Whitney U Testi Hesaplama",
    description:
      "Normal dağılmayan iki bağımsız grubu karşılaştırın. U, z, p-değeri, sıra ortalamaları, medyanlar ve etki büyüklüğü (r) ile APA raporu.",
    summary: "U, z, p, sıra ortalaması, r",
    intro:
      "Bağımsız örneklemler t-testinin parametrik olmayan karşılığıdır. İki bağımsız grubun dağılımlarını sıralar üzerinden karşılaştırır; normallik gerektirmez.",
    howTo: [
      "Her grubun verisini kendi kutusuna yapıştırın.",
      "Hipotezin yönünü ve anlamlılık düzeyini seçin.",
      "U, z ve p değerlerini, sıra ortalamalarını ve medyanları okuyun.",
      "APA cümlesini kopyalayın.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        bullets: [
          "Bağımlı değişken sıralı (ordinal) ölçekteyse, örneğin tek bir Likert maddesi.",
          "Sürekli veri normal dağılmıyorsa ve örneklem küçükse.",
          "Veride t-testini bozacak aykırı değerler varsa.",
        ],
      },
      {
        heading: "Hesaplama ve yorum",
        paragraphs: [
          "İki grubun tüm değerleri birlikte sıralanır; U istatistiği sıra toplamlarından hesaplanır. Bağlı (eşit) değerler için düzeltme ve süreklilik düzeltmesi uygulanan normal yaklaşımla z ve p elde edilir. Küçük örneklemlerde ve bağlı değer yokken kesin p-değeri de verilir.",
          "Etki büyüklüğü r = |z| / √N ile hesaplanır: 0,1 küçük, 0,3 orta, 0,5 büyük etki. Sonuç raporlanırken ortalama yerine medyan ve sıra ortalaması verilir.",
        ],
      },
    ],
    faq: [
      {
        q: "SPSS'teki U değeriyle aynı mı?",
        a: "Evet. SPSS iki U değerinden küçük olanı raporlar; araç her iki U değerini ve küçük olanı gösterir. z ve p değerleri bağlı değer düzeltmesiyle hesaplanır.",
      },
      {
        q: "Test medyanları mı karşılaştırıyor?",
        a: "Tam olarak değil. Test, bir gruptan rastgele seçilen değerin diğer gruptakinden büyük olma olasılığını sınar. İki dağılımın biçimi benzerse sonuç medyan farkı olarak yorumlanabilir.",
      },
    ],
    keywords: ["mann whitney", "wilcoxon sıra toplamı", "nonparametrik", "iki grup"],
  },

  "wilcoxon-signed-rank": {
    name: "Wilcoxon işaretli sıralar testi",
    title: "Wilcoxon İşaretli Sıralar Testi Hesaplama",
    description:
      "Eşleştirilmiş iki ölçümü normallik varsayımı olmadan karşılaştırın. Pozitif ve negatif sıralar, z, p-değeri ve etki büyüklüğü ile APA raporu.",
    summary: "Z, p, pozitif/negatif sıralar, r",
    intro:
      "Eşleştirilmiş örneklemler t-testinin parametrik olmayan karşılığıdır. Ön test – son test farklarını büyüklüklerine göre sıralayarak sınar.",
    howTo: [
      "Birinci ve ikinci ölçümü aynı sırayla iki kutuya yapıştırın.",
      "Hipotezin yönünü ve anlamlılık düzeyini seçin.",
      "Negatif ve pozitif sıraların sayısını ve toplamını, z ve p değerini okuyun.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Aynı kişilerden iki ölçüm aldığınızda ve farklar normal dağılmadığında, örneklem küçük olduğunda ya da veri sıralı ölçekte olduğunda.",
        ],
      },
      {
        heading: "Hesaplama",
        paragraphs: [
          "Her çift için fark alınır, farkı sıfır olan çiftler çıkarılır, mutlak farklar sıralanır ve işaretlerine göre toplanır. z değeri bağlı değer düzeltmesiyle normal yaklaşımdan hesaplanır; küçük örneklemlerde kesin p-değeri de gösterilir.",
          "Etki büyüklüğü r = |z| / √n ile verilir (n: farkı sıfır olmayan çift sayısı).",
        ],
      },
    ],
    faq: [
      {
        q: "Farkı sıfır olan çiftler ne olur?",
        a: "Analizden çıkarılır; SPSS'te 'eşit' (ties) olarak listelenen satırlar bunlardır. Etkin örneklem büyüklüğü bu çiftler düşüldükten sonraki sayıdır.",
      },
      {
        q: "İşaret testi ile farkı nedir?",
        a: "İşaret testi yalnızca farkın yönüne bakar; Wilcoxon farkın büyüklüğünü de hesaba kattığı için daha güçlüdür.",
      },
    ],
    keywords: ["wilcoxon", "işaretli sıra", "bağımlı gruplar", "nonparametrik", "ön test son test"],
  },

  "kruskal-wallis": {
    name: "Kruskal-Wallis H testi",
    title: "Kruskal-Wallis H Testi Hesaplama ve Dunn Çoklu Karşılaştırma",
    description:
      "Üç ve daha fazla bağımsız grubu normallik varsayımı olmadan karşılaştırın. H, serbestlik derecesi, p-değeri, sıra ortalamaları, Dunn testi ve etki büyüklüğü.",
    summary: "H, p, sıra ortalaması, Dunn",
    intro:
      "Tek yönlü ANOVA'nın parametrik olmayan karşılığıdır. Üç ya da daha fazla bağımsız grubun dağılımlarını sıralar üzerinden karşılaştırır.",
    howTo: [
      "Her grubun verisini ayrı sütuna gelecek şekilde yapıştırın ya da grupları tek tek girin.",
      "H istatistiğine ve p-değerine bakın.",
      "Sonuç anlamlıysa Dunn testinin Bonferroni düzeltmeli ikili karşılaştırmalarını inceleyin.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "ANOVA'nın normallik ya da varyans homojenliği varsayımları sağlanmadığında, örneklem küçük olduğunda ya da bağımlı değişken sıralı ölçekte olduğunda.",
        ],
      },
      {
        heading: "Hesaplama ve yorum",
        paragraphs: [
          "Tüm değerler birlikte sıralanır; H istatistiği grupların sıra ortalamaları arasındaki farktan hesaplanır ve bağlı değerler için düzeltilir. H, k − 1 serbestlik dereceli ki-kare dağılımıyla değerlendirilir.",
          "Etki büyüklüğü epsilon kare (ε²) ile verilir. Anlamlı sonuç en az bir grubun diğerlerinden farklı olduğunu söyler; hangisi olduğunu Dunn testi gösterir.",
        ],
      },
    ],
    faq: [
      {
        q: "Çoklu karşılaştırmada hangi test kullanılıyor?",
        a: "Dunn testi. Tüm veriden hesaplanan sıraları ve ortak varyansı kullanır; p-değerleri Bonferroni yöntemiyle düzeltilir. SPSS'in 'ikili karşılaştırmalar' çıktısıyla aynıdır.",
      },
      {
        q: "Mann-Whitney U ile ikili karşılaştırma yapabilir miyim?",
        a: "Yapılabilir ama her karşılaştırma için sıralar yeniden hesaplanır ve anlamlılık düzeyi karşılaştırma sayısına bölünmelidir. Dunn testi bu amaç için tasarlanmıştır.",
      },
    ],
    keywords: ["kruskal", "wallis", "nonparametrik anova", "dunn", "üç grup"],
  },

  friedman: {
    name: "Friedman testi",
    title: "Friedman Testi Hesaplama ve Kendall W",
    description:
      "Aynı kişilerden alınan üç ve daha fazla ölçümü normallik varsayımı olmadan karşılaştırın. Ki-kare, p-değeri, sıra ortalamaları, Kendall W ve ikili karşılaştırmalar.",
    summary: "χ², p, Kendall W, sıra ortalaması",
    intro:
      "Tekrarlı ölçümler ANOVA'nın parametrik olmayan karşılığıdır. Her katılımcının ölçümlerini kendi içinde sıralayarak koşullar arasındaki farkı sınar.",
    howTo: [
      "Veriyi her satır bir katılımcı, her sütun bir ölçüm olacak şekilde yapıştırın.",
      "Ki-kare istatistiğine, p-değerine ve sıra ortalamalarına bakın.",
      "Sonuç anlamlıysa Bonferroni düzeltmeli Wilcoxon ikili karşılaştırmalarını inceleyin.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Aynı kişilerden üç ya da daha fazla ölçüm alındığında ve tekrarlı ölçümler ANOVA'nın normallik varsayımı sağlanmadığında ya da veri sıralı ölçekte olduğunda.",
        ],
      },
      {
        heading: "Etki büyüklüğü",
        paragraphs: [
          "Kendall W (uyum katsayısı) 0 ile 1 arasında değişir: W = χ² / (n(k − 1)). 0,1 küçük, 0,3 orta, 0,5 büyük etki olarak yorumlanır.",
        ],
      },
    ],
    faq: [
      {
        q: "Eksik veri olan satırlar ne olur?",
        a: "Herhangi bir ölçümü eksik olan katılımcılar analizden çıkarılır.",
      },
      {
        q: "İkili karşılaştırmalar nasıl yapılıyor?",
        a: "Her ölçüm çifti için Wilcoxon işaretli sıralar testi uygulanır ve p-değerleri karşılaştırma sayısıyla çarpılır (Bonferroni).",
      },
    ],
    keywords: ["friedman", "kendall w", "tekrarlı ölçüm", "nonparametrik"],
  },

  "chi-square-independence": {
    name: "Ki-kare bağımsızlık testi",
    title: "Ki-Kare Bağımsızlık Testi Hesaplama (Çapraz Tablo)",
    description:
      "İki kategorik değişken arasındaki ilişkiyi çapraz tablodan sınayın. Ki-kare, p-değeri, beklenen frekanslar, Cramér V, Yates düzeltmesi ve Fisher kesin testi.",
    summary: "χ², p, Cramér V, Fisher",
    intro:
      "İki kategorik değişkenin (örneğin cinsiyet ve tercih) birbirinden bağımsız olup olmadığını çapraz tablo üzerinden sınar. 2×2 tablolarda Fisher kesin testini ve Yates düzeltmesini de verir.",
    howTo: [
      "Satır ve sütun sayısını seçin ya da çapraz tablonuzu Excel'den kopyalayıp yapıştırın.",
      "Hücrelere gözlenen frekansları (kişi sayılarını) girin; yüzde girmeyin.",
      "Ki-kare, serbestlik derecesi ve p-değerini okuyun.",
      "Beklenen frekansı 5'ten küçük hücre uyarısı varsa Fisher kesin testini raporlayın (2×2 tablolar).",
    ],
    sections: [
      {
        heading: "Varsayımlar",
        bullets: [
          "Her gözlem yalnızca bir hücrede yer alır; gözlemler bağımsızdır.",
          "Beklenen frekansların en fazla %20'si 5'ten küçük olabilir ve hiçbiri 1'den küçük olmamalıdır.",
          "Hücrelere yüzde değil sayım girilir.",
        ],
        formula: "χ² = Σ (G − B)² / B,   sd = (satır − 1)(sütun − 1)",
      },
      {
        heading: "Etki büyüklüğü ve artıklar",
        paragraphs: [
          "Cramér V ilişkinin gücünü 0–1 arasında gösterir; 2×2 tablolarda phi katsayısına eşittir. Düzeltilmiş standartlaştırılmış artıklar, anlamlı farkın hangi hücrelerden kaynaklandığını gösterir: mutlak değeri 1,96'dan büyük olan hücreler beklenenden anlamlı biçimde farklıdır.",
        ],
      },
    ],
    faq: [
      {
        q: "Ne zaman Fisher kesin testi kullanılır?",
        a: "2×2 tabloda beklenen frekansı 5'ten küçük olan hücre varsa ya da toplam örneklem küçükse (n < 20). Araç bu durumda uyarı verir ve Fisher sonucunu gösterir.",
      },
      {
        q: "Yates düzeltmesi gerekli mi?",
        a: "Yalnızca 2×2 tablolarda uygulanır ve ki-kareyi biraz küçültür. SPSS 'süreklilik düzeltmesi' satırında verir. Günümüzde küçük örneklemlerde bunun yerine Fisher kesin testi önerilir.",
      },
      {
        q: "Cramér V nasıl yorumlanır?",
        a: "Serbestlik derecesine bağlıdır; 2×2 tablo için 0,1 küçük, 0,3 orta, 0,5 büyük etki kabul edilir.",
      },
    ],
    keywords: ["ki kare", "kikare", "chi square", "çapraz tablo", "crosstab", "fisher", "cramer"],
  },

  "chi-square-goodness": {
    name: "Ki-kare uygunluk testi",
    title: "Ki-Kare Uygunluk (İyi Uyum) Testi Hesaplama",
    description:
      "Gözlenen frekansların beklenen dağılıma uyup uymadığını sınayın. Ki-kare, serbestlik derecesi, p-değeri, artıklar ve Cohen w.",
    summary: "χ², p, beklenen frekans, w",
    intro:
      "Tek bir kategorik değişkenin gözlenen dağılımının, eşit ya da sizin belirlediğiniz beklenen oranlara uyup uymadığını sınar.",
    howTo: [
      "Kategori adlarını ve gözlenen frekansları girin.",
      "Beklenen dağılımı seçin: eşit oranlar ya da kendi oranlarınız.",
      "Ki-kare ve p-değerini, hangi kategorilerin beklenenden saptığını gösteren artıkları okuyun.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Örnek: Bir zar hilesiz mi? Öğrencilerin dört bölüme dağılımı eşit mi? Örneklemdeki cinsiyet dağılımı evrendeki %52–48 oranına uyuyor mu?",
        ],
        formula: "χ² = Σ (G − B)² / B,   sd = k − 1",
      },
      {
        heading: "Koşullar",
        bullets: [
          "Tüm beklenen frekanslar en az 5 olmalıdır.",
          "Beklenen oranlar toplamı 1 (ya da %100) etmelidir; araç oranları otomatik ölçekler.",
        ],
      },
    ],
    faq: [
      {
        q: "Cohen w nedir?",
        a: "Uygunluk testinin etki büyüklüğüdür: w = √(χ² / n). 0,1 küçük, 0,3 orta, 0,5 büyük etki.",
      },
      {
        q: "Bağımsızlık testinden farkı ne?",
        a: "Uygunluk testi tek bir değişkenin dağılımını beklenen oranlarla karşılaştırır. Bağımsızlık testi iki değişken arasındaki ilişkiyi inceler.",
      },
    ],
    keywords: ["iyi uyum", "goodness of fit", "tek örneklem ki kare", "uyum iyiliği"],
  },

  mcnemar: {
    name: "McNemar testi",
    title: "McNemar Testi Hesaplama (Eşleştirilmiş 2×2 Tablo)",
    description:
      "Aynı kişilerin iki zamandaki evet-hayır yanıtlarını karşılaştırın. McNemar ki-karesi, süreklilik düzeltmesi, kesin binom p-değeri ve odds oranı.",
    summary: "Eşleştirilmiş oranlar, χ², kesin p",
    intro:
      "İki sonuçlu bir değişkenin aynı kişilerde iki ölçüm arasında değişip değişmediğini sınar: örneğin eğitim öncesi ve sonrası 'başarılı / başarısız' oranları.",
    howTo: [
      "2×2 tabloya dört sayıyı girin: iki ölçümde de evet, yalnızca ilkinde evet, yalnızca ikincide evet, ikisinde de hayır.",
      "Test yalnızca görüş değiştirenleri (uyumsuz çiftleri) kullanır.",
      "Uyumsuz çift sayısı 25'ten azsa kesin p-değerini raporlayın.",
    ],
    sections: [
      {
        heading: "Ne zaman kullanılır",
        paragraphs: [
          "Bağımlı (eşleştirilmiş) iki oranı karşılaştırmak için. Gruplar bağımsızsa ki-kare bağımsızlık testini kullanın.",
        ],
        formula: "χ² = (|b − c| − 1)² / (b + c),   sd = 1",
      },
      {
        heading: "Yorum",
        paragraphs: [
          "b ve c uyumsuz çiftlerin sayısıdır (evet→hayır ve hayır→evet). Değişim yoksa ikisinin eşit olması beklenir. Anlamlı sonuç, bir yöndeki değişimin diğerinden fazla olduğunu gösterir.",
        ],
      },
    ],
    faq: [
      {
        q: "Uyumlu çiftler neden kullanılmıyor?",
        a: "İki ölçümde de aynı yanıtı verenler değişim hakkında bilgi taşımaz. Test yalnızca yanıtı değişenlerin iki yöne eşit dağılıp dağılmadığına bakar.",
      },
    ],
    keywords: ["mcnemar", "bağımlı oran", "eşleştirilmiş ki kare"],
  },

  correlation: {
    name: "Korelasyon hesaplama",
    title: "Korelasyon Hesaplama: Pearson, Spearman ve Kendall",
    description:
      "İki değişken arasındaki ilişkiyi Pearson r, Spearman rho ve Kendall tau ile hesaplayın. p-değeri, güven aralığı, belirleme katsayısı ve saçılım grafiği.",
    summary: "r, rho, tau, p, saçılım grafiği",
    intro:
      "İki değişken arasındaki ilişkinin yönünü ve gücünü üç katsayıyla verir, saçılım grafiğini çizer. Hangi katsayının verinize uygun olduğunu sonuçların altındaki notlar belirtir.",
    howTo: [
      "X ve Y değişkenlerini aynı sırayla iki kutuya yapıştırın; her satır aynı kişiye ait olmalıdır.",
      "Pearson, Spearman ve Kendall katsayılarını ve p-değerlerini karşılaştırın.",
      "Saçılım grafiğinde ilişkinin doğrusal olup olmadığını ve aykırı değerleri kontrol edin.",
    ],
    sections: [
      {
        heading: "Hangi katsayıyı kullanmalıyım",
        bullets: [
          "Pearson r: iki değişken de sürekli, ilişki doğrusal ve veriler yaklaşık normal dağılıyorsa.",
          "Spearman rho: veriler sıralı ölçekteyse, normal dağılmıyorsa ya da ilişki doğrusal değil ama tekdüze (monoton) ise.",
          "Kendall tau-b: örneklem küçükse ve çok sayıda bağlı değer varsa.",
        ],
      },
      {
        heading: "Katsayı nasıl yorumlanır",
        paragraphs: [
          "Katsayı −1 ile +1 arasında değişir. İşaret ilişkinin yönünü, mutlak değer gücünü gösterir. Cohen'e göre 0,10 küçük, 0,30 orta, 0,50 büyük ilişkidir. r² (belirleme katsayısı), bir değişkendeki varyansın diğeriyle açıklanan oranıdır.",
          "Korelasyon nedensellik göstermez: iki değişkenin birlikte değişmesi, birinin diğerine yol açtığı anlamına gelmez.",
        ],
        formula: "r = Σ(x − x̄)(y − ȳ) / √( Σ(x − x̄)² · Σ(y − ȳ)² )",
      },
    ],
    faq: [
      {
        q: "Güven aralığı nasıl hesaplanıyor?",
        a: "Pearson r için Fisher z dönüşümüyle. Örneklem küçüldükçe aralık genişler; aralığın sıfırı içermesi ilişkinin anlamlı olmadığı anlamına gelir.",
      },
      {
        q: "Anlamlı ama zayıf korelasyon ne demek?",
        a: "Büyük örneklemlerde çok küçük korelasyonlar bile anlamlı çıkar. Anlamlılık ilişkinin sıfırdan farklı olduğunu söyler; pratik önemi için katsayının büyüklüğüne ve r² değerine bakın.",
      },
    ],
    keywords: ["pearson", "spearman", "kendall", "ilişki", "korelasyon katsayısı", "saçılım"],
  },

  "linear-regression": {
    name: "Basit doğrusal regresyon",
    title: "Basit Doğrusal Regresyon Hesaplama",
    description:
      "Bir bağımsız değişkenle doğrusal regresyon modeli kurun. Eğim, sabit, R², F testi, katsayıların anlamlılığı, güven aralıkları, artık grafiği ve tahmin.",
    summary: "Denklem, R², F, katsayılar, grafik",
    intro:
      "Bir bağımsız değişkenin bağımlı değişkeni ne ölçüde yordadığını gösterir: regresyon denklemini, açıklanan varyansı ve katsayıların anlamlılığını verir, doğruyu saçılım grafiğine çizer.",
    howTo: [
      "Bağımsız değişkeni (X) ve bağımlı değişkeni (Y) aynı sırayla iki kutuya yapıştırın.",
      "Regresyon denklemini, R² değerini ve ANOVA tablosunu okuyun.",
      "Artık grafiğinde belirgin bir örüntü olmadığını kontrol edin.",
      "İsterseniz bir X değeri girerek Y için tahmin ve tahmin aralığı alın.",
    ],
    sections: [
      {
        heading: "Model",
        formula: "Ŷ = b₀ + b₁X",
        paragraphs: [
          "b₁ (eğim), X bir birim arttığında Y'de beklenen değişimdir. b₀ (sabit), X sıfırken Y'nin beklenen değeridir. R², Y'deki varyansın X tarafından açıklanan oranıdır.",
        ],
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "İlişki doğrusaldır (saçılım grafiğinden kontrol edin).",
          "Artıklar bağımsızdır ve yaklaşık normal dağılır.",
          "Artıkların varyansı X'in her düzeyinde benzerdir (eş varyanslılık); artık grafiğinde huni biçimi olmamalıdır.",
        ],
      },
    ],
    faq: [
      {
        q: "Standartlaştırılmış katsayı (beta) nedir?",
        a: "Değişkenler z-puanına çevrildiğinde elde edilen eğimdir. Basit regresyonda Pearson korelasyon katsayısına eşittir.",
      },
      {
        q: "Tahmin aralığı ile güven aralığı farkı nedir?",
        a: "Güven aralığı, belirli bir X değerindeki ortalama Y için; tahmin aralığı ise tek bir yeni gözlem içindir ve her zaman daha geniştir.",
      },
    ],
    keywords: ["regresyon", "eğim", "yordama", "r kare", "doğrusal model"],
  },

  "multiple-regression": {
    name: "Çoklu doğrusal regresyon",
    title: "Çoklu Doğrusal Regresyon Hesaplama",
    description:
      "Birden çok bağımsız değişkenle regresyon modeli kurun. B, standart hata, beta, t, p, güven aralıkları, VIF, R², düzeltilmiş R², F ve Durbin-Watson.",
    summary: "B, β, t, p, VIF, R², Durbin-Watson",
    intro:
      "Birden fazla bağımsız değişkenin bağımlı değişkeni birlikte ne kadar açıkladığını ve her birinin kendi katkısını gösterir. Çoklu bağlantı ve otokorelasyon göstergelerini de verir.",
    howTo: [
      "Veri tablonuzu başlık satırıyla birlikte Excel'den kopyalayıp yapıştırın; her sütun bir değişkendir.",
      "Bağımlı değişkeni seçin; diğer sütunlardan modele girecek olanları işaretleyin.",
      "Model özetini (R², düzeltilmiş R², F) ve katsayılar tablosunu okuyun.",
      "VIF değerlerini kontrol edin: 10'dan (tutucu ölçüte göre 5'ten) büyük değerler çoklu bağlantıya işaret eder.",
    ],
    sections: [
      {
        heading: "Katsayılar tablosu nasıl okunur",
        bullets: [
          "B: diğer değişkenler sabitken, değişken bir birim arttığında Y'deki beklenen değişim.",
          "Beta (β): standartlaştırılmış katsayı; değişkenlerin göreli önemini karşılaştırmak için kullanılır.",
          "t ve p: katsayının sıfırdan farklı olup olmadığı.",
          "VIF ve tolerans: bağımsız değişkenler arasındaki çoklu bağlantı.",
        ],
        formula: "Ŷ = b₀ + b₁X₁ + b₂X₂ + … + bₖXₖ",
      },
      {
        heading: "Varsayımlar",
        bullets: [
          "Doğrusallık ve artıkların normalliği.",
          "Eş varyanslılık.",
          "Artıkların bağımsızlığı: Durbin-Watson değeri 1,5–2,5 arasında olmalıdır.",
          "Çoklu bağlantı olmaması: VIF < 10, tolerans > 0,10.",
          "Yeterli örneklem: değişken başına en az 10–15 gözlem önerilir.",
        ],
      },
    ],
    faq: [
      {
        q: "R² ile düzeltilmiş R² farkı nedir?",
        a: "R², modele değişken eklendikçe her zaman artar. Düzeltilmiş R² değişken sayısını cezalandırır ve farklı sayıda değişken içeren modelleri karşılaştırmak için daha uygundur.",
      },
      {
        q: "Kategorik değişken ekleyebilir miyim?",
        a: "İki kategorili değişkenleri 0–1 olarak kodlayarak ekleyebilirsiniz. Üç ve üzeri kategorili değişkenler için kategori sayısının bir eksiği kadar kukla (dummy) değişken oluşturun.",
      },
    ],
    keywords: ["çoklu regresyon", "vif", "beta", "durbin watson", "yordayıcı"],
  },

  "logistic-regression": {
    name: "Lojistik regresyon",
    title: "İkili Lojistik Regresyon Hesaplama (Odds Oranı)",
    description:
      "İki sonuçlu bağımlı değişken için lojistik regresyon. B, Wald, p, odds oranı ve güven aralığı, −2 log olabilirlik, Nagelkerke R² ve sınıflandırma tablosu.",
    summary: "OR, Wald, Nagelkerke R², sınıflandırma",
    intro:
      "Bağımlı değişken iki sonuçlu olduğunda (hasta / sağlıklı, geçti / kaldı) bağımsız değişkenlerin bu sonucun olasılığını nasıl değiştirdiğini modeller ve odds oranlarını verir.",
    howTo: [
      "Veri tablonuzu başlık satırıyla yapıştırın. Bağımlı değişken 0 ve 1 olarak kodlanmış olmalıdır.",
      "Bağımlı değişkeni ve modele girecek bağımsız değişkenleri seçin.",
      "Model ki-karesini, Nagelkerke R² değerini ve katsayılar tablosundaki odds oranlarını okuyun.",
      "Sınıflandırma tablosundan modelin doğru sınıflandırma yüzdesine bakın.",
    ],
    sections: [
      {
        heading: "Odds oranı nasıl yorumlanır",
        paragraphs: [
          "Exp(B), bağımsız değişken bir birim arttığında olayın gerçekleşme odds'unun kaç katına çıktığını gösterir. 1'den büyükse olasılık artar, küçükse azalır. Örneğin OR = 1,50, odds'un %50 arttığı anlamına gelir. Güven aralığı 1'i içeriyorsa etki anlamlı değildir.",
        ],
        formula: "ln( p / (1 − p) ) = b₀ + b₁X₁ + … + bₖXₖ",
      },
      {
        heading: "Koşullar",
        bullets: [
          "Bağımlı değişken iki kategorilidir ve 0–1 kodludur.",
          "Gözlemler bağımsızdır; bağımsız değişkenler arasında güçlü çoklu bağlantı yoktur.",
          "Az görülen sonuç için değişken başına en az 10 olay önerilir.",
          "Bir değişken sonucu kusursuz ayırıyorsa (tam ayrışma) model yakınsamaz; araç bu durumda uyarı verir.",
        ],
      },
    ],
    faq: [
      {
        q: "Nagelkerke R² nedir?",
        a: "Doğrusal regresyondaki R²'ye benzer bir 'sözde R²' ölçüsüdür ve 0–1 arasında değişir. Açıklanan varyans olarak değil, modelin göreli uyum göstergesi olarak yorumlanmalıdır.",
      },
      {
        q: "Tahminler nasıl hesaplanıyor?",
        a: "Katsayılar en çok olabilirlik yöntemiyle (Newton-Raphson iterasyonu) kestirilir. Sınıflandırma tablosunda kesme noktası 0,50'dir.",
      },
    ],
    keywords: ["lojistik", "logistic", "odds", "olasılık oranı", "wald", "nagelkerke", "ikili sonuç"],
  },
};
