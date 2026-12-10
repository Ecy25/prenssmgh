# Prensesimm – Android uygulaması

## 1) Firebase (bir kerelik, ücretsiz)
1. https://console.firebase.google.com → **Proje ekle**.
2. Projede **Android uygulaması ekle**, paket adı: `com.prensesimm.app`. İndirilen **google-services.json** dosyasını sakla.
3. **Build → Authentication → Başlayın → Anonim** girişi etkinleştir.
4. **Build → Firestore Database → Veritabanı oluştur** (production modu, konum fark etmez).
5. Firestore → **Kurallar** sekmesine bu depodaki `firestore.rules` içeriğini yapıştırıp **Yayınla**.

## 2) GitHub
1. github.com'da yeni (tercihen **Private**) bir depo aç.
2. Bu klasörün **tüm içeriğini** (+ `google-services.json` dosyasını ana klasöre) depoya yükle (Add file → Upload files). `.github` klasörü de yüklenmeli.
3. Depoda **Actions** sekmesi → **APK Derle** çalışır (~5-8 dk). Bitince çalıştırmanın altındaki **Prensesimm-APK** dosyasını indir, zip'ten `app-debug.apk` çıkar.
4. APK'yı telefona at, "bilinmeyen kaynaklardan kur" izni ver, kur. İki telefona da kur.

## Güncelleme (GitHub üzerinden)
- Depoya her yükleme (push) APK'yı otomatik derler ve **Releases** bölümüne `v1.N` olarak yayınlar.
- Uygulama açılışta yeni sürümü kontrol eder; ⚙️ Ayarlar → **Uygulama → Güncelleme** ile de elle bakılır. **İndir ve kur** APK'yı indirir, açıp kurman yeterli (veriler Firebase'de, kaybolmaz).
- `debug.keystore` dosyası depoda kalmalı: aynı imza sayesinde yeni APK eskisinin üstüne kurulur. (Bu sürümden önce kurulu eski APK'yı **bir kez** silip yenisini kur.)

## Şarkı / fotoğraf eklemek (artık uygulamadan)
`ecy2525` ile girince alttaki ♛ butonu → **Yönetim**:
- **Şarkılar** sekmesi: ses dosyası seç (en fazla 10 MB) veya mp3 linki yapıştır. APK'yı yeniden derlemek gerekmez, iki telefona da anında düşer. Şarkı adını listeden değiştirebilir, 🗑 ile silebilirsin.
- **Fotoğraflar** sekmesi: birden fazla fotoğraf seç; altyazı ve tarih düzenlenebilir.
- Uygulama içine gömülü şarkı (`www/media/song1.mp3`) olduğu gibi çalışır.
- Çalışmazsa ⚙️ Ayarlar'daki "Sunucuya bağlı" satırı sebebi yazar (ör. Anonim giriş kapalı, kurallar yayınlanmamış).

## Kapalıyken bildirim
Ücretsiz, Blaze planı gerekmez. Bir kez: Firebase → ⚙️ Proje ayarları → **Hizmet hesapları** → **Yeni özel anahtar oluştur**. İnen .json dosyasını uygulamada `ecy2525` ile ♛ → **Yönetim → 🔔 Bildirim** sekmesinden seç. Bu dosyayı GitHub'a yükleme.

## Canlı radyo
Üstteki oynatıcıda 📻 butonu → hazır Türk radyoları + arama. Bulduğun radyoyu 🤍 ile ikinizin listesine ekleyebilirsin. Varsayılan liste `www/media.json` içindeki `radios`.

## Not
Giriş yalnızca kullanıcı adıyla; Firebase kuralları "giriş yapmış herkes" içindir. Uygulamayı herkese dağıtma.
