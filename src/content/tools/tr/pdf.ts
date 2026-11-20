import type { ToolContentMap } from "../types";

// PDF araçları. Tüm işlemler tarayıcıda yapılır; metinler bunu ve her aracın
// sınırlarını açıkça söyler.

export const trPdf: ToolContentMap = {
  "merge-pdf": {
    name: "PDF birleştir",
    title: "PDF Birleştirme: Dosyaları Tek PDF Yapın (Ücretsiz, Yüklemesiz)",
    description:
      "Birden çok PDF dosyasını istediğiniz sırayla tek dosyada birleştirin. Dosyalar tarayıcınızda işlenir, sunucuya yüklenmez; kalite kaybı olmaz.",
    summary: "Birden çok PDF'i tek dosya yapın",
    intro:
      "PDF dosyalarını sürükleyip bırakın, sırasını ayarlayın ve tek bir dosya olarak indirin. Sayfalar yeniden sıkıştırılmadan kopyalanır; metin, görsel ve yazı tipleri aynen korunur.",
    howTo: [
      "PDF dosyalarını alana sürükleyin ya da 'Dosya seç' ile ekleyin.",
      "Dosyaları sürükleyerek ya da ok düğmeleriyle istediğiniz sıraya getirin.",
      "'PDF'leri birleştir' düğmesine basın.",
      "Birleştirilmiş dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Ne zaman işe yarar",
        bullets: [
          "Tez bölümlerini, kapak ve ekleri tek dosyada toplamak.",
          "Taranmış belgeleri tek başvuru dosyası hâline getirmek.",
          "Fatura, dekont ya da sözleşme eklerini birleştirmek.",
        ],
      },
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Birleştirme kayıpsızdır: sayfaların içeriği değiştirilmez, çıktı boyutu yaklaşık olarak dosyaların toplamı kadardır. Şifreli dosyaları eklemeden önce 'PDF şifre kaldır' aracıyla açın. Yer imleri (içindekiler ağacı) birleştirilmiş dosyaya taşınmaz.",
        ],
      },
    ],
    faq: [
      {
        q: "Dosyalarım bir sunucuya yükleniyor mu?",
        a: "Hayır. Birleştirme işlemi tamamen tarayıcınızda yapılır; dosyalar cihazınızdan çıkmaz. İnternet bağlantınızı kesseniz bile araç çalışmaya devam eder.",
      },
      {
        q: "Kaç dosya birleştirebilirim, boyut sınırı var mı?",
        a: "Sabit bir sınır yok. Sınırı cihazınızın belleği belirler; yüzlerce sayfalık onlarca dosya masaüstü bilgisayarda sorunsuz birleşir.",
      },
      {
        q: "Yalnızca belirli sayfaları birleştirebilir miyim?",
        a: "Önce 'PDF sayfa çıkar' aracıyla istediğiniz sayfaları ayırın, sonra burada birleştirin. Sayfa düzeyinde tam denetim için 'Sayfaları düzenle' aracını kullanabilirsiniz.",
      },
    ],
    keywords: ["birleştirme", "pdf ekle", "pdf toplama", "merge", "tek dosya"],
  },

  "split-pdf": {
    name: "PDF böl",
    title: "PDF Bölme: Sayfaları Ayırın, Aralıklara Bölün",
    description:
      "PDF dosyasını sayfa aralıklarına, eşit parçalara ya da tek tek sayfalara bölün. Sonuçlar ZIP olarak iner. Dosyanız sunucuya yüklenmez.",
    summary: "Aralığa, parçaya ya da sayfalara bölün",
    intro:
      "Bir PDF'i istediğiniz yerlerden bölerek birden çok dosya elde edin: belirlediğiniz aralıklar, her N sayfada bir ya da her sayfa ayrı dosya.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Bölme yöntemini seçin: sayfa aralıkları (örneğin 1-3, 4-10), her N sayfada bir ya da her sayfayı ayır.",
      "'PDF'i böl' düğmesine basın.",
      "Parçaları tek tek ya da ZIP dosyası olarak indirin.",
    ],
    sections: [
      {
        heading: "Aralık yazımı",
        bullets: [
          "1-5 → birinci sayfadan beşinciye kadar bir dosya.",
          "1-5, 6-12 → iki ayrı dosya.",
          "8- → sekizinci sayfadan sona kadar.",
          "3 → yalnızca üçüncü sayfa.",
        ],
        paragraphs: ["Her aralık ayrı bir PDF olur. Virgülle ayırarak istediğiniz kadar aralık yazabilirsiniz."],
      },
    ],
    faq: [
      {
        q: "Bölünen dosyaların kalitesi düşer mi?",
        a: "Hayır. Sayfalar yeniden işlenmeden kopyalanır; metin seçilebilir kalır, görseller aynı çözünürlükte korunur.",
      },
      {
        q: "Tek bir sayfayı ayrı dosya olarak alabilir miyim?",
        a: "Evet. Aralık alanına yalnızca o sayfanın numarasını yazın ya da 'PDF sayfa çıkar' aracını kullanın.",
      },
    ],
    keywords: ["bölme", "ayırma", "parçalama", "split", "sayfa ayır"],
  },

  "organize-pdf": {
    name: "PDF sayfalarını düzenle",
    title: "PDF Sayfalarını Düzenleme: Sırala, Sil, Döndür, Çoğalt",
    description:
      "PDF sayfalarını küçük resimler üzerinden sürükleyerek yeniden sıralayın, silin, döndürün ve çoğaltın. Tarayıcınızda çalışır, dosya yüklenmez.",
    summary: "Sürükle-bırak sıralama, sil, döndür",
    intro:
      "Tüm sayfaları küçük resim olarak görün ve belgeyi yeniden kurun: sayfaları sürükleyerek taşıyın, gereksizleri silin, yan duranları döndürün, gerekirse çoğaltın.",
    howTo: [
      "PDF dosyanızı seçin; sayfaların küçük resimleri yüklenir.",
      "Sayfaları sürükleyerek yeni sırasına bırakın.",
      "Bir sayfanın üzerindeki düğmelerle döndürün, çoğaltın ya da silin.",
      "'Değişiklikleri uygula' düğmesine basıp yeni PDF'i indirin.",
    ],
    sections: [
      {
        heading: "Yapabilecekleriniz",
        bullets: [
          "Yanlış sırada taranmış sayfaları düzeltmek.",
          "Boş ya da gereksiz sayfaları çıkarmak.",
          "Tek tek sayfaları 90° döndürmek.",
          "Bir sayfayı çoğaltmak (örneğin boş form sayfası).",
          "Tüm sayfaları tek tıkla ters sıraya çevirmek.",
        ],
      },
    ],
    faq: [
      {
        q: "Dokunmatik ekranda çalışır mı?",
        a: "Evet. Telefon ve tablette sayfaya basılı tutup sürükleyebilirsiniz; klavyeyle de sıralama yapılabilir.",
      },
      {
        q: "Çok sayfalı dosyalarda yavaşlar mı?",
        a: "Küçük resimler yalnızca ekranda göründükçe oluşturulur; birkaç yüz sayfalık dosyalar rahatça düzenlenir.",
      },
    ],
    keywords: ["sayfa sırala", "sayfa taşı", "yeniden düzenle", "organize", "reorder"],
  },

  "rotate-pdf": {
    name: "PDF döndür",
    title: "PDF Döndürme: Sayfaları Kalıcı Olarak Çevirin",
    description:
      "PDF sayfalarını 90°, 180° ya da 270° döndürüp kalıcı olarak kaydedin. Tüm sayfaları ya da yalnızca seçtiklerinizi çevirin.",
    summary: "Sayfaları 90° / 180° döndürün",
    intro:
      "Yan ya da ters taranmış sayfaları düzeltin. Döndürme dosyaya kalıcı olarak kaydedilir; belgeyi kim açarsa açsın doğru yönde görünür.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Tüm sayfaları birlikte döndürün ya da tek tek sayfaların üzerindeki düğmeyi kullanın.",
      "'Döndürmeyi uygula' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Nasıl çalışır",
        paragraphs: [
          "Sayfa içeriği yeniden işlenmez; yalnızca sayfanın görüntüleme yönü bilgisi değiştirilir. Bu yüzden işlem anında tamamlanır ve kalite kaybı olmaz.",
        ],
      },
    ],
    faq: [
      {
        q: "Yalnızca yatay sayfaları döndürebilir miyim?",
        a: "Evet. 'Yatay sayfaları seç' düğmesiyle yatay sayfalar işaretlenir; ardından seçili sayfaları döndürebilirsiniz.",
      },
    ],
    keywords: ["çevir", "yan çevir", "rotate", "yatay dikey"],
  },

  "delete-pages": {
    name: "PDF sayfa sil",
    title: "PDF Sayfa Silme: İstenmeyen Sayfaları Çıkarın",
    description:
      "PDF dosyasından istemediğiniz sayfaları küçük resimlere tıklayarak ya da sayfa numarası yazarak silin. Dosya tarayıcınızda işlenir.",
    summary: "İstenmeyen sayfaları çıkarın",
    intro:
      "Boş sayfaları, reklam sayfalarını ya da paylaşmak istemediğiniz bölümleri belgeden çıkarın. Silinecek sayfaları küçük resimlerden seçin ya da numaralarını yazın.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Silmek istediğiniz sayfalara tıklayın ya da numaralarını yazın (örneğin 2, 5-7).",
      "'Seçili sayfaları sil' düğmesine basıp yeni dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Kalan sayfalar yeniden sıkıştırılmadan kopyalanır. Özgün dosyanız değişmez; silme işlemi indirdiğiniz yeni kopyaya uygulanır.",
        ],
      },
    ],
    faq: [
      {
        q: "Yanlış sayfayı seçersem?",
        a: "İndirmeden önce seçimi kaldırmak için sayfaya yeniden tıklayın. İndirdikten sonra da özgün dosyanız elinizde olduğundan işlemi baştan yapabilirsiniz.",
      },
    ],
    keywords: ["sayfa silme", "sayfa çıkarma", "kaldır", "delete pages"],
  },

  "extract-pages": {
    name: "PDF sayfa çıkar",
    title: "PDF'den Sayfa Çıkarma: Seçili Sayfalardan Yeni PDF",
    description:
      "PDF dosyasından seçtiğiniz sayfaları ayırıp yeni bir PDF olarak kaydedin. Sayfaları tıklayarak ya da aralık yazarak seçin.",
    summary: "Seçili sayfalardan yeni PDF",
    intro:
      "Uzun bir belgeden yalnızca ihtiyacınız olan sayfaları alın: bir makalenin tek bölümü, bir raporun özet sayfaları ya da imzalı tek sayfa.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Almak istediğiniz sayfalara tıklayın ya da aralık yazın (örneğin 3-8, 12).",
      "'Sayfaları çıkar' düğmesine basıp yeni dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Bölme ile farkı",
        paragraphs: [
          "'PDF böl' belgeyi birden çok dosyaya ayırır. Bu araç ise seçtiğiniz sayfaları, yazdığınız sırayla tek bir yeni dosyada toplar.",
        ],
      },
    ],
    faq: [
      {
        q: "Sayfaları farklı sırada çıkarabilir miyim?",
        a: "Evet. Aralık alanına sayfaları istediğiniz sırayla yazın (örneğin 10, 1-3); yeni dosya bu sırayla oluşur.",
      },
    ],
    keywords: ["sayfa ayıkla", "sayfa al", "extract", "sayfa kaydet"],
  },

  "crop-pdf": {
    name: "PDF kırp",
    title: "PDF Kırpma: Kenar Boşluklarını Kesin",
    description:
      "PDF sayfalarının kenar boşluklarını kırpın. Kırpma alanını önizleme üzerinde belirleyin, tüm sayfalara ya da seçtiklerinize uygulayın.",
    summary: "Kenar boşluklarını kesin",
    intro:
      "Geniş kenar boşluklarını, tarama sırasında oluşan kenar gölgelerini ya da sayfanın gereksiz kısımlarını kırpın. Kırpma alanını önizleme üzerinde sürükleyerek belirlersiniz.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Önizlemedeki çerçevenin kenarlarını sürükleyin ya da kenar boşluklarını milimetre olarak girin.",
      "Kırpmayı tüm sayfalara mı yalnızca geçerli sayfaya mı uygulayacağınızı seçin.",
      "'Kırp' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Kırpma, sayfanın görünen alanını (CropBox) değiştirir; kırpılan bölgedeki içerik dosyadan silinmez, yalnızca gizlenir. Gizli kalması gereken bilgileri bu yolla saklamayın; bunun yerine düzenleme aracındaki beyaz kutuyla kapatıp güçlü sıkıştırmayla görsele çevirin.",
        ],
      },
    ],
    faq: [
      {
        q: "E-kitap okuyucu için kenarları kırpabilir miyim?",
        a: "Evet, en yaygın kullanım budur. Kenarlar kırpıldığında metin küçük ekranda daha büyük görünür.",
      },
    ],
    keywords: ["kırpma", "kenar boşluğu", "crop", "kes"],
  },

  "pdf-to-image": {
    name: "PDF'den JPG'ye dönüştürme",
    title: "PDF'den JPG'ye (ve PNG'ye) Dönüştürme",
    description:
      "PDF sayfalarını yüksek çözünürlüklü JPG ya da PNG görsellere dönüştürün. Çözünürlüğü seçin, tüm sayfaları ZIP olarak indirin. Dosya yüklenmez.",
    summary: "Sayfaları JPG ya da PNG yapın",
    intro:
      "Her PDF sayfasını ayrı bir görsele çevirir. Sunumlara, sosyal medyaya ya da görsel isteyen başvuru formlarına sayfa eklemek için kullanın.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Biçimi (JPG ya da PNG) ve çözünürlüğü (72, 150 ya da 300 DPI) seçin.",
      "Tüm sayfaları ya da yalnızca seçtiklerinizi dönüştürün.",
      "Görselleri tek tek ya da ZIP dosyası olarak indirin.",
    ],
    sections: [
      {
        heading: "Hangi ayarı seçmeliyim",
        bullets: [
          "JPG: fotoğraf ağırlıklı sayfalar ve küçük dosya boyutu için.",
          "PNG: metin, çizim ve tablo içeren sayfalarda keskin kenarlar için; dosya daha büyük olur.",
          "72 DPI ekranda görüntüleme, 150 DPI genel kullanım, 300 DPI baskı içindir.",
        ],
      },
    ],
    faq: [
      {
        q: "Görseller neden bulanık çıktı?",
        a: "Çözünürlüğü yükseltin. 300 DPI'da A4 sayfa yaklaşık 2480 × 3508 piksel olur ve baskı kalitesindedir.",
      },
      {
        q: "PDF içindeki görselleri ayrı ayrı çıkarabilir miyim?",
        a: "Bu araç sayfanın tamamını görsele çevirir. Sayfadaki tek bir görseli almak için sayfayı dönüştürüp görseli kırpabilirsiniz.",
      },
    ],
    keywords: ["pdf jpg", "pdf png", "pdf resim", "pdf görsel", "pdf to jpg", "resme çevir"],
  },

  "image-to-pdf": {
    name: "JPG'den PDF'ye dönüştürme",
    title: "JPG'den PDF'ye Dönüştürme: Resimleri PDF Yapın",
    description:
      "JPG, PNG ve WebP görsellerini tek bir PDF dosyasına dönüştürün. Sayfa boyutu, yön ve kenar boşluğunu seçin, görselleri sıralayın. Dosyalar yüklenmez.",
    summary: "Resimleri tek PDF'te toplayın",
    intro:
      "Telefonla çektiğiniz belge fotoğraflarını ya da taranmış sayfaları tek bir PDF'te birleştirin. Her görsel bir sayfa olur.",
    howTo: [
      "Görselleri alana sürükleyin ya da seçin (JPG, PNG, WebP).",
      "Sürükleyerek sıralayın.",
      "Sayfa boyutunu (görsele sığdır, A4, Letter), yönü ve kenar boşluğunu seçin.",
      "'PDF oluştur' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Sayfa boyutu seçenekleri",
        bullets: [
          "Görsele sığdır: her sayfa görselin kendi boyutunda olur; kenar boşluğu kalmaz.",
          "A4 ya da Letter: görsel sayfaya oranı bozulmadan yerleştirilir; resmî başvurular için uygundur.",
          "Yön 'otomatik' seçilirse yatay görseller yatay sayfaya yerleştirilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Görsel kalitesi düşer mi?",
        a: "Hayır. JPG ve PNG dosyaları yeniden sıkıştırılmadan PDF'e gömülür. Dosya boyutunu küçültmek isterseniz sonrasında 'PDF sıkıştır' aracını kullanın.",
      },
      {
        q: "Telefon fotoğrafları yan duruyor, ne yapmalıyım?",
        a: "Fotoğrafın yön bilgisi otomatik uygulanır. Yine de yan duran sayfa olursa PDF'i oluşturduktan sonra 'PDF döndür' aracıyla düzeltin.",
      },
    ],
    keywords: ["jpg pdf", "png pdf", "resim pdf", "fotoğraf pdf", "jpg to pdf", "resimden pdf"],
  },

  "pdf-to-text": {
    name: "PDF'den metin çıkar",
    title: "PDF'den Metin Çıkarma (PDF'den TXT'ye)",
    description:
      "PDF dosyasındaki metni çıkarıp kopyalayın ya da TXT olarak indirin. Sayfa sayfa ayrılmış, Türkçe karakter destekli. Dosya yüklenmez.",
    summary: "Metni kopyalayın ya da TXT indirin",
    intro:
      "PDF içindeki metni düz metin olarak verir. Alıntı yapmak, metni başka bir programa aktarmak ya da kelime saymak için kullanın.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Metin sayfa sayfa çıkarılır ve önizlemede gösterilir.",
      "Metni panoya kopyalayın ya da TXT dosyası olarak indirin.",
    ],
    sections: [
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Araç, PDF'in içine gömülü metin katmanını okur. Taranmış belgelerde (sayfalar aslında fotoğraftır) metin katmanı yoktur; bu durumda OCR aracını kullanın.",
          "Çok sütunlu sayfalarda ve tablolarda satır sırası özgün düzenden farklı olabilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Türkçe karakterler bozuk çıkıyor, neden?",
        a: "Bazı PDF'lerde yazı tipinin karakter eşlemesi eksiktir ve metin hiçbir programla doğru kopyalanamaz. Bu durumda OCR aracıyla sayfayı yeniden okutmak doğru sonuç verir.",
      },
      {
        q: "Hiç metin çıkmadı, neden?",
        a: "Dosya büyük olasılıkla taranmış bir belgedir. OCR aracı görseldeki yazıyı tanıyarak metne çevirir.",
      },
    ],
    keywords: ["pdf metin", "pdf txt", "yazı kopyala", "metin ayıkla", "pdf to text"],
  },

  "pdf-to-word": {
    name: "PDF'den Word'e dönüştürme",
    title: "PDF'den Word'e Dönüştürme (DOCX) — Deneysel",
    description:
      "PDF dosyasındaki metni düzenlenebilir Word (DOCX) belgesine dönüştürün. Başlıklar ve paragraflar korunur; işlem tarayıcınızda yapılır, dosya yüklenmez.",
    summary: "Metni düzenlenebilir DOCX yapın",
    intro:
      "PDF'in metnini paragraflarına ve başlıklarına ayırarak Word'de düzenleyebileceğiniz bir DOCX dosyası oluşturur. Metin ağırlıklı belgelerde iyi sonuç verir.",
    howTo: [
      "PDF dosyanızı seçin.",
      "'Word'e dönüştür' düğmesine basın.",
      "DOCX dosyasını indirip Word, LibreOffice ya da Google Dokümanlar'da açın.",
    ],
    sections: [
      {
        heading: "Bu aracın sınırları",
        paragraphs: [
          "Dönüştürme tarayıcıda, metin katmanı üzerinden yapılır. Amaç metni düzenlenebilir hâle getirmektir; sayfanın görünümünü birebir kopyalamaz.",
        ],
        bullets: [
          "Korunur: paragraflar, başlık düzeyleri, kalın ve italik yazı, sayfa sonları.",
          "Korunmaz: görseller, tablolar, çok sütunlu düzen, üst ve alt bilgiler, dipnot bağlantıları, özgün yazı tipleri.",
          "Taranmış PDF'lerde metin katmanı olmadığından önce OCR aracını kullanın.",
        ],
      },
    ],
    faq: [
      {
        q: "Tablolar neden bozuk çıkıyor?",
        a: "PDF biçimi tablo yapısını saklamaz; yalnızca metnin sayfadaki konumunu bilir. Tabloyu güvenilir biçimde yeniden kurmak sunucu tarafında daha ağır bir işleme gerektirir. Bu araç tablo hücrelerini satır satır metin olarak aktarır.",
      },
      {
        q: "Birebir aynı görünümü istiyorsam?",
        a: "Belgeyi düzenlemeniz gerekmiyorsa PDF olarak bırakıp 'PDF düzenle' aracıyla üzerine metin ekleyebilirsiniz. Biçimlendirmeyi koruyan tam dönüşüm ileride eklenecek sunucu tabanlı sürümde sunulacaktır.",
      },
    ],
    keywords: ["pdf word", "pdf docx", "pdf to word", "word'e çevir", "düzenlenebilir"],
  },

  "ocr-pdf": {
    name: "PDF OCR (taranmış belgeden metin)",
    title: "PDF OCR: Taranmış PDF ve Görselden Metin Çıkarma — Deneysel",
    description:
      "Taranmış PDF ve görsellerdeki yazıyı optik karakter tanıma ile metne çevirin. Türkçe ve İngilizce destekli; aranabilir PDF ve TXT çıktısı. Dosya yüklenmez.",
    summary: "Taranmış sayfayı metne çevirin",
    intro:
      "Tarayıcıdan ya da telefon kamerasından gelen belgelerdeki yazıyı tanır. Sonucu düz metin olarak ya da üzerinde arama yapılabilen, metni seçilebilen bir PDF olarak alırsınız.",
    howTo: [
      "Taranmış PDF'i ya da görseli (JPG, PNG) seçin.",
      "Belgenin dilini seçin: Türkçe, İngilizce ya da ikisi birlikte.",
      "'Metni tanı' düğmesine basın; ilk kullanımda dil verisi indirilir.",
      "Metni kopyalayın, TXT olarak ya da aranabilir PDF olarak indirin.",
    ],
    sections: [
      {
        heading: "İyi sonuç için",
        bullets: [
          "Tarama çözünürlüğü en az 200, tercihen 300 DPI olsun.",
          "Sayfa düz, yazı yatay ve arka plan temiz olsun; eğik fotoğraflarda doğruluk düşer.",
          "Doğru dili seçin: Türkçe belgede yalnızca İngilizce seçilirse ş, ğ, ı gibi harfler yanlış tanınır.",
        ],
      },
      {
        heading: "Bu aracın sınırları",
        paragraphs: [
          "Tanıma işlemi tarayıcınızda çalışır; bu yüzden sayfa başına birkaç saniye sürer ve çok sayfalı belgelerde zaman alır. El yazısı tanınmaz. Tablolar ve çok sütunlu sayfalarda metin sırası karışabilir. Sonucu kullanmadan önce gözden geçirin.",
        ],
      },
    ],
    faq: [
      {
        q: "Aranabilir PDF nedir?",
        a: "Sayfanın görüntüsü aynen korunur, üzerine görünmez bir metin katmanı eklenir. Böylece belgede Ctrl+F ile arama yapabilir, metni seçip kopyalayabilirsiniz.",
      },
      {
        q: "Belgem internete gönderiliyor mu?",
        a: "Hayır. Yalnızca tanıma motoru ve dil verisi indirilir; belgeniz cihazınızda işlenir.",
      },
    ],
    keywords: ["ocr", "taranmış pdf", "resimden yazı", "görüntüden metin", "optik karakter tanıma", "aranabilir pdf"],
  },

  "edit-pdf": {
    name: "PDF düzenle",
    title: "PDF Düzenleme: Metni Değiştirin, Görsel ve Çizim Ekleyin",
    description:
      "PDF'teki metni yerinde değiştirin ya da silin; yazı, görsel ve çizim ekleyin, vurgulayın. Türkçe karakter destekli; dosya tarayıcınızda düzenlenir.",
    summary: "Metni değiştir, yazı ve görsel ekle",
    intro:
      "PDF'teki metni doğrudan düzeltin ya da sayfaya yeni içerik ekleyin: bir tarihi ya da adı değiştirin, form doldurun, not düşün, önemli satırları vurgulayın.",
    howTo: [
      "PDF dosyanızı seçin; sayfalar düzenleyicide açılır.",
      "Var olan bir yazıyı değiştirmek için 'Metni düzenle' aracıyla yazıya tıklayıp yazın; silmek için içini boşaltın.",
      "Yeni içerik için araç çubuğundan metin ekleme, çizim, dikdörtgen, vurgulama, beyaz kutu ya da görsel aracını seçip sayfaya tıklayın veya sürükleyin.",
      "'Kaydet ve indir' düğmesine basın.",
    ],
    sections: [
      {
        heading: "Araçlar",
        bullets: [
          "Metni düzenle: sayfadaki yazıya tıklayıp yerinde değiştirin ya da silin; yazı tipi, boyut, renk ve konum korunur.",
          "Metin ekle: Arial ya da Times benzeri yazı tipi, boyut ve renk seçimi; Türkçe karakterler tam desteklenir.",
          "Çizim: serbest elle çizgi; kalınlık ve renk ayarlanır.",
          "Dikdörtgen ve vurgulama: çerçeve ya da fosforlu kalem gibi vurgu.",
          "Beyaz kutu: bir alanı kapatıp üzerine yeniden yazmak için.",
          "Görsel: logo, kaşe ya da fotoğraf ekleme.",
        ],
      },
      {
        heading: "Var olan metni değiştirmek",
        paragraphs: [
          "'Metni düzenle' aracı yalnızca değişen kısmı yeniden yazar: satırın geri kalanı ve sayfadaki her şey olduğu yerde kalır. Değiştirdiğiniz ya da sildiğiniz yazı dosyadan gerçekten çıkarılır; düzenleyicide gördüğünüz önizleme, kaydedilecek dosyanın kendisidir.",
          "Yeni harfler belgenin kendi yazı tipiyle yazılır. Yazı tipi dosyaya yalnızca kullanılan harflerle gömülmüşse ve yazdığınız bir harf bulunmuyorsa, o sözcük benzer bir yazı tipiyle (Arial ya da Times benzeri) aynı boyut ve renkte yazılır. Değişiklik satırın içinde kalır; metin uzarsa yanındaki içeriğin üzerine taşabilir, paragraf yeniden dizilmez.",
        ],
      },
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Taranmış sayfalardaki yazı bir görüntüdür ve düzenlenemez; bu sayfalarda yazının üzerini beyaz kutuyla kapatıp yeni metni yazabilirsiniz. Beyaz kutunun altındaki özgün metin dosyada kalır; gizli bilgi kapatıyorsanız sonrasında güçlü sıkıştırmayla sayfaları görsele çevirin.",
        ],
      },
    ],
    faq: [
      {
        q: "PDF'teki mevcut bir yazıyı değiştirebilir miyim?",
        a: "Evet. 'Metni düzenle' aracıyla yazıya tıklayıp değiştirin ya da silin. Yazı tipi, boyut, renk ve konum korunur; belgenin yazı tipinde bulunmayan harfler benzer bir yazı tipiyle yazılır. Taranmış sayfalardaki yazı görüntü olduğu için bu yolla değiştirilemez.",
      },
      {
        q: "Eklediğim metin başka bilgisayarda doğru görünür mü?",
        a: "Evet. Kullandığınız yazı tipi dosyaya gömülür; belge her cihazda ve yazıcıda aynı görünür.",
      },
      {
        q: "PDF formlarını doldurabilir miyim?",
        a: "Evet. Metin ekleme aracıyla boş alanlara yazabilir, onay kutularına çizim aracıyla işaret koyabilirsiniz.",
      },
    ],
    keywords: ["pdf metin değiştirme", "pdf yazı düzenleme", "pdf metin silme", "pdf yazı yaz", "pdf form doldur", "pdf üzerine yazma", "edit", "düzenleme"],
  },

  "sign-pdf": {
    name: "PDF imzala",
    title: "PDF İmzalama: İmzanızı Çizin, Yazın ya da Yükleyin",
    description:
      "PDF belgelerine imzanızı ekleyin: fare ya da parmakla çizin, adınızı el yazısı biçiminde yazın ya da imza görseli yükleyin. Dosya cihazınızda kalır.",
    summary: "İmzanızı çizin ve belgeye yerleştirin",
    intro:
      "Belgeyi yazdırıp taramadan imzalayın. İmzanızı bir kez oluşturun, istediğiniz sayfalara yerleştirin, boyutunu ayarlayın ve imzalı PDF'i indirin.",
    howTo: [
      "PDF dosyanızı seçin.",
      "'İmza ekle' düğmesine basın; imzanızı çizin, yazın ya da görsel olarak yükleyin.",
      "İmzayı sayfada istediğiniz yere sürükleyin ve boyutlandırın. Gerekirse tarih ya da ad eklemek için metin aracını kullanın.",
      "'Kaydet ve indir' düğmesine basın.",
    ],
    sections: [
      {
        heading: "Hukuki geçerlilik hakkında",
        paragraphs: [
          "Bu araç belgeye imzanızın görüntüsünü ekler; ıslak imzanın taranmış hâline karşılık gelir. 5070 sayılı Kanun kapsamındaki güvenli elektronik imza (e-imza) ya da mobil imza değildir. Güvenli elektronik imza gerektiren resmî işlemler için yetkili sağlayıcıdan alınmış e-imza kullanmanız gerekir.",
        ],
      },
      {
        heading: "Gizlilik",
        paragraphs: [
          "İmzanız ve belgeniz sunucuya gönderilmez. İmza görseli yalnızca tarayıcınızın belleğinde tutulur ve sayfayı kapattığınızda silinir.",
        ],
      },
    ],
    faq: [
      {
        q: "Telefonda parmağımla imza atabilir miyim?",
        a: "Evet. Çizim alanı dokunmatik ekranı ve kalemi destekler.",
      },
      {
        q: "İmza görselinin arka planı beyaz, saydam yapabilir miyim?",
        a: "Görsel yüklerken 'beyaz arka planı kaldır' seçeneğini işaretleyin; kâğıt üzerindeki imza fotoğrafının arka planı saydamlaştırılır.",
      },
    ],
    keywords: ["imza", "imzalama", "sign", "imza ekle", "kaşe"],
  },

  "watermark-pdf": {
    name: "PDF'e filigran ekle",
    title: "PDF Filigran Ekleme: Metin ya da Logo Filigranı",
    description:
      "PDF sayfalarına metin ya da görsel filigran ekleyin. Saydamlık, açı, boyut ve konumu ayarlayın; tüm sayfalara ya da belirli aralığa uygulayın.",
    summary: "Metin ya da logo filigranı",
    intro:
      "Belgelerinize 'TASLAK', 'GİZLİDİR' gibi bir metin ya da logonuzu filigran olarak ekleyin. Görünümü önizlemede ayarlayıp tüm sayfalara uygulayın.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Filigran türünü seçin: metin ya da görsel.",
      "Saydamlığı, açıyı, boyutu ve konumu (ortada ya da döşeme) ayarlayın.",
      "'Filigran ekle' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Seçenekler",
        bullets: [
          "Metin filigranı: yazı, renk, boyut ve açı; Türkçe karakterler desteklenir.",
          "Görsel filigran: PNG ya da JPG logo; saydam PNG önerilir.",
          "Konum: sayfanın ortasında tek filigran ya da tüm sayfaya döşeme.",
          "Sayfa aralığı: tüm sayfalar ya da yazdığınız aralık.",
        ],
      },
    ],
    faq: [
      {
        q: "Filigran sonradan kaldırılabilir mi?",
        a: "Filigran sayfa içeriğine eklenir; gelişmiş PDF düzenleyicilerle kaldırılabilir. Kaldırılmasını zorlaştırmak için filigranı ekledikten sonra güçlü sıkıştırmayla sayfaları görsele çevirebilirsiniz.",
      },
    ],
    keywords: ["filigran", "watermark", "taslak", "logo ekle", "damga"],
  },

  "page-numbers": {
    name: "PDF'e sayfa numarası ekle",
    title: "PDF Sayfa Numarası Ekleme",
    description:
      "PDF dosyanıza sayfa numarası ekleyin. Konum, biçim, başlangıç numarası, yazı boyutu ve kapak sayfasını atlama seçenekleri. Tez ve raporlar için.",
    summary: "Konum, biçim ve başlangıç seçimi",
    intro:
      "Birleştirilmiş belgelere, tezlere ve raporlara tek adımda sayfa numarası ekleyin. Numaranın yerini, biçimini ve hangi sayfadan başlayacağını siz belirlersiniz.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Numaranın konumunu seçin: alt ya da üst; sol, orta ya da sağ.",
      "Biçimi ('1', '1 / 20', 'Sayfa 1'), başlangıç numarasını ve numaralandırmanın başlayacağı sayfayı ayarlayın.",
      "'Numaraları ekle' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Tezler için ipucu",
        paragraphs: [
          "Kapak ve onay sayfaları numaralandırılmaz. 'Numaralandırmaya şu sayfadan başla' seçeneğiyle ilk sayfaları atlayabilir, 'başlangıç numarası' ile sayımın kaçtan başlayacağını belirleyebilirsiniz. Ön bölüm için Roma rakamı (i, ii, iii) biçimi de seçilebilir.",
        ],
      },
    ],
    faq: [
      {
        q: "Numara sayfadaki içeriğin üzerine gelir mi?",
        a: "Numara kenar boşluğuna yerleştirilir. Kenardan uzaklığı ayarlayarak mevcut üst ve alt bilgilerle çakışmasını önleyebilirsiniz.",
      },
      {
        q: "Yatay sayfalarda da doğru yere gelir mi?",
        a: "Evet. Konum her sayfanın kendi boyutuna ve yönüne göre hesaplanır.",
      },
    ],
    keywords: ["sayfa numarası", "numaralandırma", "page number", "sayfa no"],
  },

  "pdf-metadata": {
    name: "PDF meta veri düzenle",
    title: "PDF Meta Verilerini Düzenleme: Başlık, Yazar, Anahtar Kelimeler",
    description:
      "PDF dosyasının başlık, yazar, konu ve anahtar kelime bilgilerini görüntüleyin, düzenleyin ya da tamamen temizleyin. Dosya tarayıcınızda işlenir.",
    summary: "Başlık, yazar, anahtar kelime",
    intro:
      "PDF dosyalarının içinde görünmeyen ama okuyucuların ve arama motorlarının kullandığı bilgiler bulunur. Bu araçla onları görür, düzeltir ya da paylaşmadan önce silersiniz.",
    howTo: [
      "PDF dosyanızı seçin; mevcut meta veriler gösterilir.",
      "Başlık, yazar, konu ve anahtar kelimeleri düzenleyin ya da 'Tümünü temizle' düğmesine basın.",
      "'Kaydet' düğmesine basıp dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Neden önemli",
        bullets: [
          "Akademik depolar ve Google Scholar, makalenin başlık ve yazar bilgisini meta veriden okur.",
          "Tarayıcı sekmesinde ve PDF okuyucuda dosya adı yerine başlık görünür.",
          "Meta veride bilgisayar kullanıcı adınız ya da kullandığınız yazılım yer alabilir; paylaşmadan önce temizlemek gizliliğinizi korur.",
        ],
      },
    ],
    faq: [
      {
        q: "Meta veriyi temizlemek belgeyi anonim yapar mı?",
        a: "Belge bilgilerini (başlık, yazar, oluşturan yazılım, tarihler) siler. Sayfa içeriğindeki adlar, yorumlar ve gömülü dosyalar bundan etkilenmez; kör hakemlik için metni de kontrol edin.",
      },
    ],
    keywords: ["meta veri", "metadata", "yazar bilgisi", "pdf özellikleri", "başlık"],
  },

  "compress-pdf": {
    name: "PDF sıkıştır",
    title: "PDF Sıkıştırma: Dosya Boyutunu Küçültün",
    description:
      "PDF dosya boyutunu küçültün. Kayıpsız hafif sıkıştırma ya da görselleri küçülten güçlü sıkıştırma; önce ve sonra boyutu görün. Dosya yüklenmez.",
    summary: "Dosya boyutunu küçültün",
    intro:
      "E-posta eki sınırını ya da başvuru sistemlerinin boyut sınırını aşan PDF'leri küçültün. İki yöntem arasından belgenize uygun olanı seçin ve kazancı indirmeden önce görün.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Sıkıştırma düzeyini seçin: hafif (kayıpsız) ya da güçlü (ekran, e-kitap ya da baskı kalitesi).",
      "'Sıkıştır' düğmesine basın; yeni boyut ve kazanç oranı gösterilir.",
      "Sonuçtan memnunsanız dosyayı indirin, değilseniz başka bir düzey deneyin.",
    ],
    sections: [
      {
        heading: "İki yöntem arasındaki fark",
        bullets: [
          "Hafif sıkıştırma: dosyanın iç yapısını yeniden düzenler. Metin seçilebilir kalır, görünüm değişmez; kazanç genellikle %5–20 arasındadır.",
          "Güçlü sıkıştırma: her sayfayı seçtiğiniz çözünürlükte görsele çevirir. Taranmış belgelerde ve fotoğraf ağırlıklı dosyalarda boyutu %50–90 küçültür.",
        ],
        paragraphs: [
          "Güçlü sıkıştırmadan sonra metin seçilemez ve aranamaz hâle gelir, bağlantılar çalışmaz. Metin ağırlıklı belgelerde (örneğin Word'den dışa aktarılmış tez) dosyayı büyütebilir; bu durumda araç sizi uyarır ve hafif yöntemi önerir.",
        ],
      },
    ],
    faq: [
      {
        q: "Hangi düzeyi seçmeliyim?",
        a: "Taranmış belge ya da fotoğraf içeren dosyalar için güçlü sıkıştırmanın 'e-kitap' (150 DPI) düzeyi iyi bir dengedir. Metni seçilebilir tutmanız gerekiyorsa hafif sıkıştırmayı kullanın.",
      },
      {
        q: "Dosya neden küçülmedi?",
        a: "Dosya zaten iyi sıkıştırılmış olabilir ya da boyutun çoğunu gömülü yazı tipleri oluşturuyordur. Fotoğraf içermeyen metin belgelerinde kazanç sınırlıdır.",
      },
    ],
    keywords: ["sıkıştırma", "küçült", "boyut düşür", "compress", "mb küçültme", "pdf küçültme"],
  },

  "protect-pdf": {
    name: "PDF şifrele",
    title: "PDF Şifreleme: Parola ile Koruyun (AES-256)",
    description:
      "PDF dosyanızı parola ile şifreleyin. Açma parolası, yazdırma ve kopyalama kısıtlamaları; AES-256 şifreleme. Parolanız ve dosyanız cihazınızdan çıkmaz.",
    summary: "Parola ve izin kısıtlamaları",
    intro:
      "Kişisel veri içeren belgeleri paylaşmadan önce parolayla koruyun. Belgeyi açmak için parola isteyebilir, yazdırmayı ve kopyalamayı kısıtlayabilirsiniz.",
    howTo: [
      "PDF dosyanızı seçin.",
      "Açma parolasını girin ve doğrulayın.",
      "İsterseniz yazdırma, kopyalama ve düzenleme izinlerini kısıtlayın.",
      "'Şifrele' düğmesine basıp korumalı dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Nasıl korur",
        paragraphs: [
          "Dosya içeriği AES-256 ile şifrelenir; parola olmadan içerik okunamaz. Parola dosyanın içinde saklanmaz ve hiçbir yere gönderilmez. Parolayı unutursanız dosyayı açmanın bir yolu yoktur; özgün dosyanızı saklayın.",
        ],
        bullets: [
          "Güçlü bir parola seçin: en az 12 karakter, tahmin edilemeyen bir ifade.",
          "Parolayı dosyayla aynı e-postada göndermeyin.",
          "İzin kısıtlamaları (yazdırma, kopyalama) PDF okuyucunun iyi niyetine dayanır; asıl koruma açma parolasıdır.",
        ],
      },
    ],
    faq: [
      {
        q: "Şifreli dosya her programda açılır mı?",
        a: "AES-256 şifreleme Adobe Acrobat, tarayıcıların yerleşik PDF görüntüleyicileri ve güncel tüm okuyucular tarafından desteklenir. 2008 öncesi çok eski yazılımlar açamayabilir.",
      },
      {
        q: "Parolamı görüyor musunuz?",
        a: "Hayır. Şifreleme tarayıcınızda yapılır; parola da dosya da sunucuya gönderilmez.",
      },
    ],
    keywords: ["şifreleme", "parola", "koruma", "kilitle", "protect", "password"],
  },

  "unlock-pdf": {
    name: "PDF şifre kaldır",
    title: "PDF Şifre Kaldırma: Parolayı ve Kısıtlamaları Kaldırın",
    description:
      "Parolasını bildiğiniz PDF dosyasının şifresini ve yazdırma, kopyalama kısıtlamalarını kaldırın. İşlem tarayıcınızda yapılır; dosya yüklenmez.",
    summary: "Bilinen parolayı kalıcı olarak kaldırın",
    intro:
      "Her açışta parola girmekten kurtulun ya da kısıtlı bir belgeyi birleştirme ve düzenleme araçlarında kullanılabilir hâle getirin. Parolayı bir kez girersiniz, şifresiz kopyayı indirirsiniz.",
    howTo: [
      "Şifreli PDF dosyanızı seçin.",
      "Dosya açma parolası istiyorsa parolayı girin.",
      "'Şifreyi kaldır' düğmesine basıp şifresiz dosyayı indirin.",
    ],
    sections: [
      {
        heading: "Bilmeniz gerekenler",
        paragraphs: [
          "Bu araç parola kırmaz. Açma parolası olan dosyalar için parolayı bilmeniz gerekir. Yalnızca yazdırma ya da kopyalama kısıtlaması olan (açılırken parola sormayan) dosyalarda parola gerekmez.",
          "Yalnızca sahibi olduğunuz ya da kullanım hakkına sahip olduğunuz belgelerin korumasını kaldırın.",
        ],
      },
    ],
    faq: [
      {
        q: "Parolayı unuttum, açabilir misiniz?",
        a: "Hayır. Güçlü şifrelenmiş bir PDF parola olmadan açılamaz; bu araç yalnızca bildiğiniz parolayı kalıcı olarak kaldırır.",
      },
      {
        q: "Şifresi kaldırılan dosyanın içeriği değişir mi?",
        a: "Hayır. Sayfalar, metin ve görseller aynen korunur; yalnızca şifreleme ve kısıtlamalar kaldırılır.",
      },
    ],
    keywords: ["şifre kaldırma", "parola kaldır", "kilidi aç", "unlock", "şifre kırma"],
  },
};
