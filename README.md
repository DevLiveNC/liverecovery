# Müjde Recovery

Lefkoşa için Türkçe, tek sayfalık yol yardım sitesi. Metin, afiş ve iletişim bağlantıları sunulan HTML içindedir. JavaScript yalnızca fotoğraf büyütme ve galeride gezinme içindir; JavaScript kapalıyken görseller bağlantı olarak açılır. Sunucu, hesap, üçüncü taraf yazı tipi çağrısı, izleme veya konum izni yoktur.

## Yerel ön izleme

Node.js 20+ ile proje kökünde çalıştırın. Paket yüklemek gerekmez.

```sh
npm test
python -m http.server 8080 --directory dist
```

http://localhost:8080 adresini açın. Sadece derlemek için `npm run build` yeterlidir. Vercel ayarları `vercel.json` içindedir. Çıktı her derlemede sıfırdan üretilen `dist/` klasörüdür; bu klasörde kaynak tutmayın.

## Üç afiş fotoğrafını değiştirmek

1. Yeni fotoğrafları `public/assets/` içine alın. WebP, AVIF, JPEG ve PNG desteklenir. Dosya adında boşluk veya Türkçe karakter kullanmayın. Öneri: dikey, en az 500 × 1000 piksel.
2. `site.json` içindeki `panels` dizisinde soldan sağa ilgili `file`, `alt` ve `position` değerini güncelleyin. Örnek: `{"file":"vinc-yeni.webp","alt":"Vinç halatı","position":[50,75]}`. İlki yatay, ikincisi dikey yüzde kadrajıdır; 0 baş, 50 orta, 100 son demektir. CSS eğimli maskeyi ve yeşil geçişi otomatik uygular. Dosyaları logoyla veya çekiciyle birleştirmeyin.
3. Üstteki çekici ayrı bir şeffaf WebP olmalıdır. `truck` ve alfa kanallı PNG `logo` kaynakları ayrı tutulur. `public/truck-wordmark.svg`, mevcut çekici açısına göre ayarlanmış kapı yazısıdır; çekici fotoğrafı değişirse konumunu yeniden ayarlayın. Galeri kayıtlarındaki dosya adları bağımsızdır. Afiş ve galeri aynı adlı resmi kullanıyorsa dosyayı doğrudan değiştirmek her iki yerdeki görünümü de günceller. Yalnızca birinde değiştirmek için yeni dosya adı kullanın.
4. `npm test` sonrası dar ve geniş ekranda kadrajı teyit edin.

## Yayın kontrolü

- `site.json` içindeki `phone` ve `whatsapp` ayrı alanlardır. Metin, WhatsApp taslağıdır; otomatik gönderilmez. Konumu kullanıcı WhatsApp içinde kendisi paylaşır.
- Gerçek saha fotoğrafları, açıklamaları ve yayımlama izinleri geldikten sonra `work.items` bölümüne ekleyin. Gerekli plakaları ve kişisel bilgileri gizleyin. Tüm kayıtlar gerçek iş olduğunda `work.illustrative` değerini `false` yapın. Üstteki araç temsili olduğundan filo açıklaması ayrıca korunur.
- `preview: true` ile sayfa indekslenmeme talebi gönderir; bu erişim kısıtlaması değildir. Onaydan sonra yayına alınacak sürümde `false` yapın.
- Kaynaklar: [Görseller ve işletme bilgileri](GORSELLER.md). Yerel yazı tipleri Barlow Condensed, Space Grotesk ve Manrope’un Türkçe destekli WOFF alt kümeleridir; OFL lisansları `public/fonts/` içindedir.

## Paylaşım kapağı ve sekme ikonları

- Canlı ana sayfanın adresi değişirse `site.json` içindeki `share.url` değerini HTTPS kök adresiyle, sonunda `/` olacak şekilde değiştirin. Canonical, Open Graph ve sosyal görsel bağlantıları bu adresten üretilir.
- Kapak 1200 × 630 JPEG olmalı. Yeni kapak için `public/assets/` altında yeni bir dosya adı kullanın, `share.image` ve `share.alt` alanlarını güncelleyin; yeni ad, sosyal uygulamaların eski görseli kullanma ihtimalini azaltır.
- Vitrin ikonları: çok boyutlu `public/favicon.ico`, 32 × 32 `public/favicon-32.png` ve 180 × 180 `public/apple-touch-icon.png`. `npm test` canlı çıktı ve ön izleme ayrımını doğrular. Ön izleme sayfası yayın adresi veya sosyal medya kartı ilan etmez.


## V3 arayüzü

Masaüstünde arama ve WhatsApp bağlantıları solda, üç fotoğraflı çekici afişi sağdadır. Telefonlarda kalıcı iletişim şeridi görünür. İlk bölümün altında konum ve araç durumu için kısa arama rehberi bulunur.
