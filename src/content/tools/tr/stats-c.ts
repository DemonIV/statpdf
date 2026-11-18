import type { ToolContentMap } from "../types";

// Ölçme, örneklem ve güç; olasılık ve tablolar; test seçimi.

export const trStatsC: ToolContentMap = {
  "cronbach-alpha": {
    name: "Cronbach alfa hesaplama",
    title: "Cronbach Alfa Hesaplama: Ölçek Güvenirlik Analizi",
    description:
      "Ölçeğinizin iç tutarlılık güvenirliğini hesaplayın. Cronbach alfa, standartlaştırılmış alfa, madde-toplam korelasyonları ve madde silinirse alfa tablosu.",
    summary: "α, madde-toplam, madde silinirse α",
    intro:
      "Anket ya da ölçek maddelerinin aynı yapıyı ne kadar tutarlı ölçtüğünü gösterir. SPSS'in güvenirlik analizi çıktısındaki madde istatistiklerinin tamamını verir.",
    howTo: [
      "Veriyi her satır bir katılımcı, her sütun bir madde olacak şekilde Excel'den kopyalayıp yapıştırın. Başlık satırı varsa madde adları olarak kullanılır.",
      "Ters maddeleri yapıştırmadan önce ters kodlayın.",
      "Alfa değerini ve madde-toplam tablosunu inceleyin.",
      "Düzeltilmiş madde-toplam korelasyonu 0,30'un altında olan ya da silindiğinde alfayı belirgin yükselten maddeleri gözden geçirin.",
    ],
    sections: [
      {
        heading: "Alfa değeri nasıl yorumlanır",
        bullets: [
          "0,90 ve üzeri: mükemmel (çok yüksekse maddeler gereksiz yere benzer olabilir).",
          "0,80 – 0,89: iyi.",
          "0,70 – 0,79: kabul edilebilir.",
          "0,60 – 0,69: sınırda; keşfedici çalışmalarda kabul edilebilir.",
          "0,60'ın altı: zayıf.",
        ],
        formula: "α = (k / (k − 1)) · (1 − Σs²ᵢ / s²_toplam)",
      },
      {
        heading: "Madde istatistikleri",
        paragraphs: [
          "Düzeltilmiş madde-toplam korelasyonu, maddenin geri kalan maddelerin toplamıyla ilişkisidir; 0,30'un altı maddenin ölçekle uyumsuz olduğuna işaret eder. 'Madde silinirse alfa' sütunu, o madde çıkarıldığında güvenirliğin ne olacağını gösterir.",
          "Alfa madde sayısından etkilenir: az maddeli ölçeklerde düşük, çok maddeli ölçeklerde yüksek çıkma eğilimindedir. Çok boyutlu ölçeklerde alfayı her alt boyut için ayrı hesaplayın.",
        ],
      },
    ],
    faq: [
      {
        q: "Negatif alfa çıktı, neden?",
        a: "Genellikle ters kodlanması gereken maddeler kodlanmamıştır ya da maddeler farklı yapıları ölçmektedir. Negatif madde-toplam korelasyonu olan maddeleri kontrol edin.",
      },
      {
        q: "Eksik yanıtı olan katılımcılar ne olur?",
        a: "Herhangi bir maddesi boş olan satırlar analiz dışında bırakılır (liste bazında silme); kaç satırın çıkarıldığı bildirilir.",
      },
      {
        q: "İki maddelik ölçekte alfa kullanılır mı?",
        a: "Hesaplanabilir ama iki madde için Spearman-Brown katsayısı daha uygundur; araç yarıya bölme güvenirliğiyle birlikte bunu da raporlar.",
      },
    ],
    keywords: ["güvenirlik", "güvenilirlik", "iç tutarlılık", "ölçek", "anket", "alpha", "reliability"],
  },

  "cohen-kappa": {
    name: "Cohen kappa hesaplama",
    title: "Cohen Kappa Hesaplama: Değerlendiriciler Arası Uyum",
    description:
      "İki değerlendiricinin kategorik kararları arasındaki uyumu şansa göre düzelterek hesaplayın. Kappa, standart hata, güven aralığı ve uyum yüzdesi.",
    summary: "κ, %95 GA, uyum yüzdesi",
    intro:
      "İki kodlayıcının ya da iki ölçümün aynı birimleri aynı kategorilere ne ölçüde yerleştirdiğini, şans eseri uyumu çıkararak ölçer. Nitel kodlama ve tanı uyumu çalışmalarında kullanılır.",
    howTo: [
      "Kategori sayısını seçin ve uyum tablosunu doldurun: satırlar birinci, sütunlar ikinci değerlendiricidir.",
      "Köşegendeki hücreler iki değerlendiricinin aynı kararı verdiği birimlerdir.",
      "Kappa değerini, güven aralığını ve gözlenen uyum yüzdesini okuyun.",
    ],
    sections: [
      {
        heading: "Kappa nasıl yorumlanır",
        bullets: [
          "0,20'nin altı: zayıf uyum.",
          "0,21 – 0,40: düşük.",
          "0,41 – 0,60: orta.",
          "0,61 – 0,80: önemli düzeyde.",
          "0,81 – 1,00: neredeyse tam uyum (Landis ve Koch, 1977).",
        ],
        formula: "κ = (P_g − P_b) / (1 − P_b)",
      },
      {
        heading: "Neden yalnızca uyum yüzdesi yetmez",
        paragraphs: [
          "İki değerlendirici rastgele karar verse bile bir ölçüde uyuşur. Kappa, gözlenen uyumdan (P_g) şansa bağlı beklenen uyumu (P_b) çıkarır. Kategorilerden biri çok baskınsa yüksek uyum yüzdesine rağmen kappa düşük çıkabilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Sıralı kategoriler için ne kullanmalıyım?",
        a: "Kategoriler sıralıysa (örneğin hafif, orta, ağır) ağırlıklı kappa daha uygundur; araç doğrusal ağırlıklı kappayı da hesaplar.",
      },
      {
        q: "İkiden fazla değerlendirici varsa?",
        a: "Cohen kappa iki değerlendirici içindir. Üç ve üzeri değerlendirici için Fleiss kappa ya da sınıf içi korelasyon katsayısı gerekir.",
      },
    ],
    keywords: ["kappa", "kodlayıcı güvenirliği", "değerlendirici uyumu", "inter rater"],
  },

  "sample-size": {
    name: "Örneklem büyüklüğü hesaplama",
    title: "Örneklem Büyüklüğü Hesaplama: Cochran ve Yamane Formülleri",
    description:
      "Anket ve tarama araştırmaları için gerekli örneklem büyüklüğünü hesaplayın. Evren büyüklüğü, güven düzeyi ve hata payına göre Cochran ve Yamane formülleri.",
    summary: "Evren, güven düzeyi, hata payı → n",
    intro:
      "Bir evreni belirli bir hata payı ve güven düzeyiyle temsil etmek için kaç kişiye ulaşmanız gerektiğini hesaplar. Oran ve ortalama kestirimi için ayrı formüller sunar.",
    howTo: [
      "Evren büyüklüğünü girin (bilinmiyorsa ya da çok büyükse boş bırakın).",
      "Güven düzeyini (genellikle %95) ve kabul edilebilir hata payını (genellikle %5) seçin.",
      "Beklenen oranı girin; bilmiyorsanız en büyük örneklemi veren 0,50 değerini kullanın.",
      "Gerekli örneklem büyüklüğünü ve yanıt oranına göre ulaşmanız gereken kişi sayısını okuyun.",
    ],
    sections: [
      {
        heading: "Formüller",
        formula: "n₀ = z² · p(1 − p) / e²      n = n₀ / (1 + (n₀ − 1) / N)",
        paragraphs: [
          "Cochran formülü önce sonsuz evren için n₀ değerini bulur, sonra sonlu evren düzeltmesi uygular. Yamane formülü (n = N / (1 + N·e²)) %95 güven düzeyi ve p = 0,50 için bunun sadeleştirilmiş hâlidir; araç iki sonucu birlikte gösterir.",
        ],
      },
      {
        heading: "Bu hesap neyi kapsamaz",
        paragraphs: [
          "Bu formüller bir oranı ya da ortalamayı kestirmek (betimsel tarama) içindir. Gruplar arası fark ya da ilişki sınayacaksanız örneklem büyüklüğünü etki büyüklüğüne dayalı güç analiziyle belirleyin.",
        ],
        bullets: [
          "Evren büyüdükçe gereken örneklem sabitlenir: %95 güven ve %5 hata payı için en fazla 385.",
          "Hata payını yarıya indirmek örneklemi yaklaşık dört katına çıkarır.",
          "Küme örneklemesi gibi karmaşık desenlerde sonucu desen etkisiyle çarpın.",
        ],
      },
    ],
    faq: [
      {
        q: "Evren büyüklüğünü bilmiyorum, ne yapmalıyım?",
        a: "Alanı boş bırakın. Evren 100.000'den büyük olduğunda sonlu evren düzeltmesinin etkisi yok denecek kadar azdır.",
      },
      {
        q: "Neden p = 0,50 kullanılıyor?",
        a: "p(1 − p) çarpımı 0,50'de en büyük değerini alır; bu en tutucu, yani en büyük örneklemi veren varsayımdır. Önceki çalışmalardan bir oran biliyorsanız onu girerek daha küçük bir örneklemle yetinebilirsiniz.",
      },
      {
        q: "Yanıt oranı neden soruluyor?",
        a: "Ulaştığınız herkes anketi doldurmaz. Hesaplanan n, analiz edilebilir yanıt sayısıdır; araç bunu beklenen yanıt oranına bölerek kaç kişiye ulaşmanız gerektiğini gösterir.",
      },
    ],
    keywords: ["örneklem", "evren", "cochran", "yamane", "hata payı", "kaç kişi", "sample size"],
  },

  "power-analysis": {
    name: "Güç analizi",
    title: "Güç Analizi ve Örneklem Büyüklüğü Hesaplama (t-Testi, ANOVA, Korelasyon)",
    description:
      "t-testi, ANOVA, korelasyon, ki-kare ve regresyon için a priori örneklem büyüklüğü ve post hoc güç hesaplayın. Etki büyüklüğü, alfa ve güce göre güç eğrisi.",
    summary: "Etki büyüklüğü, α, güç → N",
    intro:
      "Planladığınız testin, beklediğiniz büyüklükteki bir etkiyi yakalayabilmesi için kaç katılımcı gerektiğini hesaplar ya da eldeki örneklemin gücünü verir. G*Power ile aynı merkezi olmayan dağılımları kullanır.",
    howTo: [
      "Testi seçin: bağımsız ya da eşleştirilmiş t-testi, tek yönlü ANOVA, korelasyon, ki-kare ya da çoklu regresyon.",
      "Hesap türünü seçin: gerekli örneklem (a priori) ya da elde edilen güç (post hoc).",
      "Etki büyüklüğünü, anlamlılık düzeyini (α) ve hedef gücü (genellikle 0,80) girin.",
      "Gerekli örneklem büyüklüğünü ve güç eğrisini okuyun.",
    ],
    sections: [
      {
        heading: "Etki büyüklüğü ölçütleri (Cohen, 1988)",
        bullets: [
          "t-testi için d: 0,20 küçük, 0,50 orta, 0,80 büyük.",
          "ANOVA için f: 0,10 küçük, 0,25 orta, 0,40 büyük.",
          "Korelasyon için r: 0,10 küçük, 0,30 orta, 0,50 büyük.",
          "Ki-kare için w: 0,10 küçük, 0,30 orta, 0,50 büyük.",
          "Regresyon için f²: 0,02 küçük, 0,15 orta, 0,35 büyük.",
        ],
      },
      {
        heading: "Güç nedir",
        paragraphs: [
          "İstatistiksel güç, gerçekte var olan bir etkiyi anlamlı bulma olasılığıdır (1 − β). 0,80 güç, gerçek bir etkiyi beş çalışmanın dördünde yakalamak demektir. Güç; örneklem büyüklüğü, etki büyüklüğü ve alfa düzeyi arttıkça artar.",
          "Etki büyüklüğünü mümkünse önceki çalışmalardan ya da pilot veriden alın. Hiç bilgi yoksa alanınızdaki tipik değeri (çoğunlukla orta etki) kullanın ve bunu yönteminizde belirtin.",
        ],
      },
    ],
    faq: [
      {
        q: "Post hoc güç analizi yapmalı mıyım?",
        a: "Gözlenen etki büyüklüğüyle hesaplanan post hoc güç, p-değerinin başka bir ifadesidir ve yeni bilgi vermez. Anlamlı olmayan sonuçları yorumlamak için güven aralığını ve duyarlılık analizini tercih edin; güç analizini veri toplamadan önce yapın.",
      },
      {
        q: "G*Power ile aynı sonucu verir mi?",
        a: "t-testi, ANOVA, ki-kare ve regresyon için merkezi olmayan t, F ve ki-kare dağılımları kullanılır ve sonuçlar G*Power ile örtüşür. Korelasyon için Fisher z yaklaşımı kullanıldığından sonuç bir iki katılımcı farklı olabilir.",
      },
    ],
    keywords: ["güç", "power", "gpower", "a priori", "örneklem büyüklüğü", "etki büyüklüğü"],
  },

  "effect-size": {
    name: "Etki büyüklüğü hesaplama",
    title: "Etki Büyüklüğü Hesaplama: Cohen d, Hedges g, Eta Kare, r",
    description:
      "Cohen d, Hedges g, eta kare, r ve odds oranını ortalamalardan ya da test istatistiklerinden hesaplayın ve birbirine dönüştürün.",
    summary: "d, g, η², r, dönüşümler",
    intro:
      "Makalelerde bildirilen ortalama, standart sapma ya da test istatistiklerinden etki büyüklüğünü hesaplar ve ölçüler arasında dönüştürür. Meta-analiz ve güç analizi hazırlığında işe yarar.",
    howTo: [
      "Elinizdeki bilgiye uygun sekmeyi seçin: iki grubun ortalama ve standart sapmaları, t değeri, F değeri ya da başka bir etki büyüklüğü.",
      "Değerleri girin.",
      "Cohen d, Hedges g, r, eta kare ve odds oranı karşılıklarını ve sözel yorumu okuyun.",
    ],
    sections: [
      {
        heading: "Hangi ölçü ne zaman",
        bullets: [
          "Cohen d: iki ortalama arasındaki farkın standart sapma cinsinden büyüklüğü.",
          "Hedges g: d'nin küçük örneklem yanlılığı düzeltilmiş hâli; meta-analizlerde tercih edilir.",
          "Eta kare (η²) ve kısmi eta kare: ANOVA'da açıklanan varyans oranı.",
          "r: korelasyon türünden etki büyüklüğü; farklı testleri ortak ölçekte karşılaştırmayı sağlar.",
        ],
        formula: "d = (x̄₁ − x̄₂) / s_birleşik      g = d · (1 − 3 / (4·sd − 1))",
      },
      {
        heading: "Yorum ölçütleri",
        paragraphs: [
          "Cohen'in ölçütleri (d için 0,2 – 0,5 – 0,8; η² için 0,01 – 0,06 – 0,14; r için 0,1 – 0,3 – 0,5) genel bir kılavuzdur. Mümkünse etkiyi kendi alanınızdaki tipik etki büyüklükleriyle karşılaştırarak yorumlayın.",
        ],
      },
    ],
    faq: [
      {
        q: "Neden p-değerine ek olarak etki büyüklüğü raporlanmalı?",
        a: "p-değeri örneklem büyüklüğüne bağlıdır: büyük örneklemde önemsiz farklar bile anlamlı çıkar. Etki büyüklüğü farkın ya da ilişkinin ne kadar büyük olduğunu gösterir. APA 7 her test için raporlanmasını ister.",
      },
      {
        q: "t değerinden d nasıl hesaplanır?",
        a: "Bağımsız gruplar için d = t · √(1/n₁ + 1/n₂). Grup büyüklükleri eşitse d ≈ 2t / √sd.",
      },
    ],
    keywords: ["cohen d", "hedges g", "eta kare", "etki", "effect size", "meta analiz"],
  },

  "confidence-interval": {
    name: "Güven aralığı hesaplama",
    title: "Güven Aralığı Hesaplama: Ortalama, Oran ve Fark",
    description:
      "Ortalama, oran, iki ortalama farkı, iki oran farkı ve korelasyon için güven aralığı hesaplayın. %90, %95 ve %99 güven düzeyleri.",
    summary: "Ortalama, oran, fark, korelasyon GA",
    intro:
      "Örneklemden elde ettiğiniz değerin evrendeki gerçek değeri hangi aralıkta ve hangi güvenle kapsadığını hesaplar. Özet istatistikleri girmeniz yeterlidir.",
    howTo: [
      "Kestirim türünü seçin: ortalama, oran, iki ortalamanın farkı, iki oranın farkı ya da korelasyon.",
      "Özet değerleri (ortalama, standart sapma, n ya da olay sayısı) ve güven düzeyini girin.",
      "Alt ve üst sınırı, hata payını okuyun.",
    ],
    sections: [
      {
        heading: "Hangi yöntem kullanılır",
        bullets: [
          "Ortalama: t dağılımı (evren standart sapması bilinmediğinde standart yöntem).",
          "Oran: Wilson aralığı; karşılaştırma için klasik Wald aralığı da gösterilir.",
          "İki ortalamanın farkı: Welch yöntemi (varyans eşitliği varsaymaz).",
          "Korelasyon: Fisher z dönüşümü.",
        ],
        formula: "x̄ ± t(α/2, n−1) · s / √n",
      },
      {
        heading: "Doğru yorum",
        paragraphs: [
          "%95 güven aralığı, aynı yöntemle çok sayıda örneklem çekilse aralıkların %95'inin gerçek değeri kapsayacağı anlamına gelir. 'Gerçek değer %95 olasılıkla bu aralıktadır' ifadesi yaygın ama teknik olarak yanlış bir yorumdur.",
          "İki ortalama farkının güven aralığı sıfırı içermiyorsa fark o güven düzeyinde anlamlıdır.",
        ],
      },
    ],
    faq: [
      {
        q: "z mi t mi kullanılmalı?",
        a: "Evren standart sapmasını bilmiyorsanız (neredeyse her zaman) t dağılımını kullanın. Örneklem büyüdükçe iki dağılım birbirine yaklaşır.",
      },
      {
        q: "Aralığı daraltmak için ne yapabilirim?",
        a: "Örneklemi büyütün ya da güven düzeyini düşürün. Aralık genişliği örneklem büyüklüğünün kareköküyle ters orantılıdır.",
      },
    ],
    keywords: ["güven aralığı", "confidence interval", "hata payı", "alt sınır", "üst sınır"],
  },

  "distribution-calculator": {
    name: "Olasılık dağılımı hesaplayıcı",
    title: "Olasılık Dağılımı Hesaplama: Normal, t, Ki-Kare, F, Binom, Poisson",
    description:
      "Normal, t, ki-kare, F, binom, Poisson ve diğer dağılımlarda olasılık ve yüzdelik değer hesaplayın. Taralı alan grafiğiyle P(X ≤ x), P(X ≥ x) ve aralık olasılıkları.",
    summary: "P(X ≤ x), yüzdelik, taralı alan",
    intro:
      "On iki dağılım için birikimli olasılıkları ve ters dağılım (yüzdelik) değerlerini hesaplar; istenen bölgeyi yoğunluk eğrisi üzerinde tarar.",
    howTo: [
      "Dağılımı seçin ve parametrelerini girin (örneğin normal için ortalama ve standart sapma).",
      "Olasılık türünü seçin: bir değerin altı, üstü ya da iki değer arası.",
      "Değeri girin; olasılık ve taralı grafik anında güncellenir.",
      "Tersini yapmak için olasılığı girip karşılık gelen değeri bulun.",
    ],
    sections: [
      {
        heading: "Desteklenen dağılımlar",
        bullets: [
          "Sürekli: normal, Student t, ki-kare, F, üstel, düzgün, gama, beta, log-normal.",
          "Kesikli: binom, Poisson, geometrik.",
          "Her dağılım için ortalama, varyans ve standart sapma da gösterilir.",
        ],
      },
      {
        heading: "Örnek sorular",
        bullets: [
          "Ortalaması 100, standart sapması 15 olan bir testte 130'un üstünde puan alma olasılığı nedir?",
          "20 denemede başarı olasılığı 0,3 iken en fazla 4 başarı elde etme olasılığı nedir?",
          "Saatte ortalama 3 çağrı gelen bir merkezde 5 ve daha fazla çağrı gelme olasılığı nedir?",
        ],
      },
    ],
    faq: [
      {
        q: "Kesikli dağılımlarda 'en fazla' ve 'küçük' farkı var mı?",
        a: "Evet. Binom ve Poisson gibi kesikli dağılımlarda P(X ≤ 4) ile P(X < 4) farklıdır; araç her ikisini ve P(X = 4) değerini ayrı ayrı gösterir.",
      },
      {
        q: "Sonuçlar ne kadar hassas?",
        a: "Birikimli dağılımlar tamamlanmamış gama ve beta fonksiyonlarıyla hesaplanır; sonuçlar en az 10 anlamlı basamağa kadar R ile uyumludur.",
      },
    ],
    keywords: ["normal dağılım", "binom", "poisson", "olasılık", "yoğunluk", "birikimli", "dağılım"],
  },

  "p-value": {
    name: "p-değeri hesaplama",
    title: "p-Değeri Hesaplama: z, t, Ki-Kare, F ve r Değerinden",
    description:
      "Test istatistiğinden p-değerini ya da anlamlılık düzeyinden kritik değeri hesaplayın. z, t, ki-kare, F ve korelasyon için tek ve çift yönlü sonuçlar.",
    summary: "z, t, χ², F → p ve kritik değer",
    intro:
      "Elle hesapladığınız ya da bir makalede gördüğünüz test istatistiğinin p-değerini bulur; tersine, belirli bir alfa için kritik değeri verir. Red bölgesini eğri üzerinde gösterir.",
    howTo: [
      "Dağılımı seçin: z, t, ki-kare, F ya da korelasyon (r).",
      "Test istatistiğini ve gerekiyorsa serbestlik derecesini girin.",
      "Tek ya da çift yönlü testi seçin; p-değeri ve grafik güncellenir.",
      "Kritik değer sekmesinde alfa düzeyini girerek tablo değerini bulun.",
    ],
    sections: [
      {
        heading: "p-değeri ne anlatır",
        paragraphs: [
          "Sıfır hipotezi doğruyken, gözlenen kadar ya da daha uç bir test istatistiği elde etme olasılığıdır. p, önceden belirlenen anlamlılık düzeyinden (genellikle 0,05) küçükse sıfır hipotezi reddedilir.",
          "p-değeri, sıfır hipotezinin doğru olma olasılığı değildir ve etkinin büyüklüğü hakkında bilgi vermez.",
        ],
      },
      {
        heading: "Tek yönlü ve çift yönlü",
        paragraphs: [
          "Çift yönlü p-değeri dağılımın iki kuyruğundaki alanı toplar. t ve z gibi simetrik dağılımlarda tek yönlü p, çift yönlünün yarısıdır. Ki-kare ve F testleri doğaları gereği sağ kuyrukta değerlendirilir.",
        ],
      },
    ],
    faq: [
      {
        q: "p = 0,000 olarak nasıl raporlanır?",
        a: "p hiçbir zaman tam sıfır değildir. APA 7'ye göre p < ,001 olarak yazılır; diğer durumlarda üç ondalık basamakla tam değer verilir (örneğin p = ,032).",
      },
      {
        q: "Korelasyonun p-değeri nasıl bulunur?",
        a: "r, t = r · √(n − 2) / √(1 − r²) dönüşümüyle n − 2 serbestlik dereceli t dağılımına çevrilir.",
      },
    ],
    keywords: ["p değeri", "anlamlılık", "kritik değer", "sig", "p value"],
  },

  "z-table": {
    name: "Z tablosu",
    title: "Z Tablosu (Standart Normal Dağılım Tablosu) ve Hesaplayıcı",
    description:
      "Standart normal dağılım tablosu: z değerlerine karşılık gelen birikimli olasılıklar. Negatif ve pozitif z tabloları ile anlık hesaplayıcı.",
    summary: "Standart normal dağılım olasılıkları",
    intro:
      "0,00'dan 3,49'a kadar z değerleri için standart normal dağılımın birikimli olasılıklarını verir. Tabloda aramak yerine üstteki hesaplayıcıya z değerini yazabilirsiniz.",
    howTo: [
      "z değerinizin ilk ondalığına kadar olan kısmını satırlardan bulun (örneğin 1,9).",
      "İkinci ondalığı sütunlardan bulun (örneğin 0,06).",
      "Kesişimdeki değer P(Z ≤ 1,96) = 0,9750 olasılığıdır.",
      "Üst kuyruk için bu değeri 1'den çıkarın; çift yönlü p için üst kuyruğu ikiyle çarpın.",
    ],
    sections: [
      {
        heading: "Tablo nasıl okunur",
        paragraphs: [
          "Tablodaki her değer, standart normal eğrinin z değerinin solunda kalan alanıdır. Negatif z değerleri için simetri kullanılır: P(Z ≤ −z) = 1 − P(Z ≤ z).",
        ],
        bullets: [
          "z = 1,645 → tek yönlü %5 kritik değeri.",
          "z = 1,96 → çift yönlü %5 kritik değeri.",
          "z = 2,576 → çift yönlü %1 kritik değeri.",
        ],
      },
    ],
    faq: [
      {
        q: "Tabloda olmayan bir z değeri için ne yapmalıyım?",
        a: "Sayfanın üstündeki hesaplayıcıya z değerini istediğiniz hassasiyette yazın; olasılık doğrudan hesaplanır.",
      },
      {
        q: "z tablosu ne zaman kullanılır?",
        a: "Evren standart sapması bilindiğinde ya da örneklem büyük olduğunda (oran testleri gibi). Standart sapma örneklemden kestiriliyorsa t tablosunu kullanın.",
      },
    ],
    keywords: ["z tablosu", "normal dağılım tablosu", "standart normal"],
  },

  "t-table": {
    name: "t tablosu",
    title: "t Tablosu (Student t Dağılımı Kritik Değerleri)",
    description:
      "Student t dağılımı kritik değerleri tablosu: serbestlik derecesi 1–120 ve sonsuz, tek ve çift yönlü anlamlılık düzeyleri. Anlık kritik değer hesaplayıcısı.",
    summary: "t kritik değerleri, sd 1–∞",
    intro:
      "Serbestlik derecesine ve anlamlılık düzeyine göre t dağılımının kritik değerlerini verir. Hesapladığınız t değeri tablodaki değerden büyükse sonuç anlamlıdır.",
    howTo: [
      "Serbestlik derecenizi (sd) satırlardan bulun.",
      "Testinizin tek ya da çift yönlü olmasına göre anlamlılık düzeyi sütununu seçin.",
      "Hesaplanan |t| kritik değerden büyükse sıfır hipotezi reddedilir.",
    ],
    sections: [
      {
        heading: "Serbestlik derecesi nasıl bulunur",
        bullets: [
          "Tek örneklem ve eşleştirilmiş t-testi: sd = n − 1.",
          "Bağımsız örneklemler t-testi: sd = n₁ + n₂ − 2.",
          "Korelasyon: sd = n − 2.",
          "Regresyon katsayısı: sd = n − k − 1 (k: bağımsız değişken sayısı).",
        ],
      },
    ],
    faq: [
      {
        q: "Serbestlik derecem tabloda yoksa?",
        a: "Üstteki hesaplayıcıya serbestlik derecesini yazın; kritik değer tam olarak hesaplanır. Elle tablo kullanırken bir küçük serbestlik derecesini almak tutucu yaklaşımdır.",
      },
      {
        q: "Sonsuz satırı neyi gösterir?",
        a: "Serbestlik derecesi büyüdükçe t dağılımı normal dağılıma yaklaşır; sonsuz satırı z kritik değerlerine eşittir (örneğin 1,96).",
      },
    ],
    keywords: ["t tablosu", "student t", "kritik değer", "serbestlik derecesi"],
  },

  "chi-square-table": {
    name: "Ki-kare tablosu",
    title: "Ki-Kare Tablosu (χ² Dağılımı Kritik Değerleri)",
    description:
      "Ki-kare dağılımı kritik değerleri tablosu: serbestlik derecesi 1–100 için 0,10, 0,05, 0,025, 0,01 ve 0,001 anlamlılık düzeyleri ile hesaplayıcı.",
    summary: "χ² kritik değerleri, sd 1–100",
    intro:
      "Serbestlik derecesine ve anlamlılık düzeyine göre ki-kare dağılımının sağ kuyruk kritik değerlerini verir.",
    howTo: [
      "Serbestlik derecenizi satırlardan bulun.",
      "Anlamlılık düzeyi sütununu seçin (genellikle 0,05).",
      "Hesaplanan ki-kare değeri kritik değerden büyükse sonuç anlamlıdır.",
    ],
    sections: [
      {
        heading: "Serbestlik derecesi nasıl bulunur",
        bullets: [
          "Bağımsızlık testi: sd = (satır sayısı − 1) × (sütun sayısı − 1).",
          "Uygunluk testi: sd = kategori sayısı − 1.",
          "Kruskal-Wallis ve Friedman: sd = grup ya da ölçüm sayısı − 1.",
        ],
        paragraphs: [
          "Örneğin 2×2 tablo için sd = 1 ve 0,05 düzeyinde kritik değer 3,841'dir; 3×4 tablo için sd = 6 ve kritik değer 12,592'dir.",
        ],
      },
    ],
    faq: [
      {
        q: "Ki-kare testi neden tek yönlü?",
        a: "Ki-kare istatistiği gözlenen ve beklenen frekanslar arasındaki farkların karesinden oluşur; farkın yönü ne olursa olsun değer büyür. Bu yüzden yalnızca sağ kuyruğa bakılır.",
      },
    ],
    keywords: ["ki kare tablosu", "kikare tablosu", "chi square table", "kritik değer"],
  },

  "f-table": {
    name: "F tablosu",
    title: "F Tablosu (F Dağılımı Kritik Değerleri)",
    description:
      "F dağılımı kritik değerleri tablosu: pay ve payda serbestlik derecelerine göre 0,05 ve 0,01 anlamlılık düzeyleri. ANOVA ve regresyon için hesaplayıcı.",
    summary: "F kritik değerleri, α = ,05 ve ,01",
    intro:
      "Pay (sd₁) ve payda (sd₂) serbestlik derecelerine göre F dağılımının kritik değerlerini verir. ANOVA ve regresyonda hesaplanan F değerini değerlendirmek için kullanılır.",
    howTo: [
      "Anlamlılık düzeyini seçin (0,05 ya da 0,01).",
      "Pay serbestlik derecesini (sd₁) sütunlardan, payda serbestlik derecesini (sd₂) satırlardan bulun.",
      "Hesaplanan F değeri kesişimdeki kritik değerden büyükse sonuç anlamlıdır.",
    ],
    sections: [
      {
        heading: "Serbestlik dereceleri nasıl bulunur",
        bullets: [
          "Tek yönlü ANOVA: sd₁ = grup sayısı − 1, sd₂ = toplam gözlem − grup sayısı.",
          "Regresyon: sd₁ = bağımsız değişken sayısı, sd₂ = n − bağımsız değişken sayısı − 1.",
          "Levene testi: ANOVA ile aynı serbestlik dereceleri.",
        ],
      },
    ],
    faq: [
      {
        q: "sd₁ ve sd₂ sırası önemli mi?",
        a: "Evet. F(2, 27) ile F(27, 2) farklı dağılımlardır. Birinci değer her zaman gruplar arası (model), ikinci değer gruplar içi (hata) serbestlik derecesidir.",
      },
      {
        q: "Tabloda olmayan serbestlik dereceleri için?",
        a: "Üstteki hesaplayıcıya iki serbestlik derecesini yazın; kritik değer ve p-değeri tam olarak hesaplanır.",
      },
    ],
    keywords: ["f tablosu", "f dağılımı", "anova tablosu", "kritik değer"],
  },

  "test-selector": {
    name: "Hangi istatistik testini kullanmalıyım?",
    title: "Hangi İstatistik Testi Kullanılır? Test Seçme Rehberi",
    description:
      "Birkaç soruyu yanıtlayın, verinize uygun istatistik testini bulun: araştırma amacı, değişken türü, grup sayısı ve normallik durumuna göre test önerisi.",
    summary: "Birkaç soruda doğru test",
    intro:
      "Araştırma sorunuza, değişkenlerinizin türüne ve grup yapınıza göre hangi testi kullanmanız gerektiğini adım adım gösterir ve sizi ilgili hesaplayıcıya götürür.",
    howTo: [
      "Amacınızı seçin: grupları karşılaştırmak, ilişki incelemek ya da yordamak.",
      "Bağımlı değişkeninizin türünü, grup sayısını ve grupların bağımsız olup olmadığını belirtin.",
      "Normallik varsayımının sağlanıp sağlanmadığını seçin; emin değilseniz önce normallik testini yapın.",
      "Önerilen testi ve gerekçesini okuyun, hesaplayıcıyı açın.",
    ],
    sections: [
      {
        heading: "Test seçiminin dayandığı sorular",
        bullets: [
          "Ne yapmak istiyorsunuz: fark mı, ilişki mi, yordama mı?",
          "Bağımlı değişken sürekli mi, sıralı mı, kategorik mi?",
          "Kaç grup ya da ölçüm var?",
          "Ölçümler bağımsız mı, aynı kişilerden mi?",
          "Parametrik test varsayımları (normallik, varyans homojenliği) sağlanıyor mu?",
        ],
      },
      {
        heading: "Hızlı özet",
        bullets: [
          "İki bağımsız grup: bağımsız örneklemler t-testi → sağlanmazsa Mann-Whitney U.",
          "İki bağımlı ölçüm: eşleştirilmiş t-testi → sağlanmazsa Wilcoxon.",
          "Üç ve üzeri bağımsız grup: tek yönlü ANOVA → sağlanmazsa Kruskal-Wallis.",
          "Üç ve üzeri bağımlı ölçüm: tekrarlı ölçümler ANOVA → sağlanmazsa Friedman.",
          "İki kategorik değişken: ki-kare bağımsızlık testi.",
          "İki sürekli değişken arası ilişki: Pearson → sağlanmazsa Spearman.",
        ],
      },
    ],
    faq: [
      {
        q: "Likert ölçeği verisi parametrik testle analiz edilebilir mi?",
        a: "Birden çok maddenin toplamı ya da ortalamasıyla elde edilen ölçek puanları genellikle sürekli kabul edilir ve normallik sağlanıyorsa parametrik testler kullanılır. Tek bir Likert maddesi sıralıdır; parametrik olmayan testler daha uygundur.",
      },
      {
        q: "Örneklem küçükse hangi test?",
        a: "Grup başına 30'un altında gözlem varsa normalliği test edin. Sağlanmıyorsa parametrik olmayan karşılığı seçin; bu testler küçük örneklemlerde daha güvenilirdir.",
      },
    ],
    keywords: ["hangi test", "test seçimi", "analiz seçimi", "karar ağacı"],
  },
};
