# 🏠 RoomMate – Paylaşımlı Ev Uygulaması

Ev arkadaşlarının kira, aidat, fatura ve ortak harcamalarını adil şekilde paylaştığı, ev işlerini sırayla yürüttüğü, **çok kullanıcılı ve canlı senkronize** uygulama. **Android ve iOS mobil uygulaması** (React Native + Expo) ve web arayüzü aynı sunucuyu kullanır.

## Özellikler

| Modül | Ne yapar? |
|---|---|
| **Hesap & Ev** | E-posta/şifre ile kayıt ve giriş. Ev kurma, **davet koduyla** eve katılma. Önceden eklenmiş isimlerden "Bu benim" diyerek kendini seçme |
| **Canlı senkron** | Bir ev arkadaşı harcama, ödeme veya görev girince diğerlerinin ekranı sayfa yenilemeden güncellenir (Server-Sent Events) |
| **Panel** | Bakiyen, bu ayki ev harcaması, bekleyen ödemeler, sıradaki görevlerin, son harcamalar, sabitlenmiş duyurular |
| **Kira & Faturalar** | Kira, aidat, elektrik, su, doğalgaz, internet gibi aylık tekrarlayan ödemeler. Son ödeme günü, gecikme uyarısı, "Ödendi işaretle" ile otomatik paylaştırma. **Ağırlıklı paylaşım**: büyük odadaki kişi 1,5 kat ödeyebilir |
| **Harcamalar** | Ortak harcama ekleme, düzenleme, silme. Eşit bölme veya kişi başı tutar. Ay ve kategori filtresi, kategori dağılım grafiği |
| **Borçlar** | Net bakiyeler, **borç sadeleştirme** (en az ödemeyle herkes ödeşir), ödeşme kaydı ve geçmişi |
| **Görevler** | Çöp, bulaşık, banyo gibi işler için dönüşümlü sıra, gecikme uyarısı, katkı istatistiği |
| **Alışveriş** | Ortak liste; alınanları tek tıkla harcamaya dönüştürme |
| **Pano** | Ev kuralları ve duyurular, sabitleme |
| **Ayarlar** | Davet kodu (kopyala / yenile), ev arkadaşı ekleme ve çıkarma (borcu olan çıkarılamaz), veri indirme, evden ayrılma |

## Çalıştırma

Gereken: **Node.js 22.13 veya üstü** (yerleşik SQLite modülü için). Ayrı bir veritabanı kurulumu gerekmez.

```bash
npm install
npm run seed     # (isteğe bağlı) örnek ev ve demo hesaplar
npm run dev      # ön yüz http://localhost:5173 + API http://localhost:3001
```

**Demo hesaplar** (`npm run seed` sonrası, şifre hepsi için `demo123`):
`ayse@demo.com`, `mehmet@demo.com`, `zeynep@demo.com`, `can@demo.com` · davet kodu `DEMO26`

Canlı senkronu göstermek için: bir tarayıcıda Ayşe, gizli pencerede Mehmet olarak gir; birinin eklediği harcama diğerinde anında görünür.

```bash
npm test                 # birim + API testleri
npm run build            # ön yüzü dist/ klasörüne derler
npm start                # tek sunucu: API + derlenmiş ön yüz (http://localhost:3001)
```

Ortam değişkenleri (isteğe bağlı): `PORT` (varsayılan 3001), `DB_FILE` (varsayılan `data/roommate.db`), `JWT_SECRET` (verilmezse `data/.secret` içinde otomatik üretilir).

## 📱 Mobil uygulama (Android + iOS)

`mobile/` klasöründe **React Native + Expo (SDK 58, Expo Router)** ile yazıldı. Web sürümüyle aynı özellikler, aynı sunucu ve aynı hesaplama kodu (`src/lib`) kullanılır.

**Telefonda açmak için** (Android Studio veya Xcode gerekmez):

1. Telefona **Expo Go** uygulamasını kur (Play Store / App Store).
   Expo Go'da ücretsiz bir **Expo hesabıyla giriş yap**, bilgisayarda da aynı hesapla bir kez `cd mobile && npx expo login` çalıştır. iPhone'daki güncel Expo Go, iki taraf aynı hesapta değilse projeyi açmıyor.
2. Telefon ve bilgisayar **aynı Wi-Fi ağında** olsun.
3. Bilgisayarda iki terminal aç:

```bash
npm run dev:api        # sunucu (port 3001)
```

```bash
npm run mobile         # Expo; ekranda QR kod çıkar
```

4. Android'de Expo Go içinden, iPhone'da kamera uygulamasıyla QR kodu okut. Uygulama açılır.
5. `ayse@demo.com` / `demo123` ile giriş yap.

Uygulama sunucuyu bilgisayarın IP adresinde (`http://<bilgisayar-ip>:3001`) otomatik bulur. Giriş ekranındaki ⚙️ **Sunucu** satırına dokunarak adres elle değiştirilebilir.

**Sorun giderme:**
- iPhone'da Expo Go "Local Network Access Needed" diyorsa: Ayarlar → Gizlilik ve Güvenlik → Yerel Ağ → Expo Go'yu aç.
- "You need to be signed in to Expo Go and Expo CLI" hatası: yukarıdaki hesap adımını yap, sonra `npm run mobile`'ı yeniden başlat.
- "Sunucuya ulaşılamadı" hatasında Windows Güvenlik Duvarı Node.js'e izin istemiş olabilir; **Özel ağlar** için izin ver.
- Kampüs Wi-Fi'ı cihazlar arası bağlantıyı engelliyorsa telefonun hotspot'una bağlan ya da `npx expo start --tunnel` kullan. Tunnel yalnız Expo bağlantısını taşır; API için yine aynı ağ gerekir.
- Mobil arayüzü bilgisayarda denemek için: `cd mobile && npx expo start --web`.

### Android APK (Expo Go olmadan kurulum)

APK, Expo'nun bulut derleme servisi (EAS Build) ile üretilir; bilgisayarda Android Studio gerekmez.

```bash
cd mobile
npx eas-cli@latest build --platform android --profile preview
```

Derleme bitince verilen bağlantıdan `.apk` indirilir, telefona atılıp kurulur ("bilinmeyen kaynaklardan yüklemeye izin ver" istenebilir).

- APK sunucuyu `eas.json` içindeki `EXPO_PUBLIC_API_URL` adresinde arar (şu an `http://192.168.1.13:3001`). Bilgisayarın IP'si değişirse uygulamanın giriş ekranındaki ⚙️ **Sunucu** satırından yeni adresi gir.
- Yerel ağdaki sunucu `http://` kullandığı için `expo-build-properties` ile Android'in düz HTTP izni açıldı (`usesCleartextTraffic`).
- iPhone için kurulabilir dosya (IPA) üretmek ücretli Apple Developer hesabı ister; iPhone'da Expo Go ile çalıştırmaya devam edilir.

Mobil uygulama oturum için çerez yerine **Bearer token** kullanır (cihazda `expo-secure-store` ile şifreli saklanır). Canlı senkron `react-native-sse` ile sağlanır.

Mobil ekranlar: Panel · Faturalar · Harcamalar · Borçlar · Diğer (Görevler, Alışveriş, Pano, Ayarlar). Davet kodu telefonun paylaşım menüsüyle WhatsApp vb. üzerinden gönderilebilir.

## Mimari

```
Mobil uygulama (React Native) ──HTTP/JSON + Bearer token──┐
                                                          ▼
Web (React)  ──HTTP/JSON + httpOnly çerez──▶  Express API  ──▶  SQLite (data/roommate.db)
     ▲                                             │
     └──────── SSE "değişti" bildirimi (ikisine de) ┘
```

- **Ön yüz:** React 18 + TypeScript + Vite. Sayfalar durumu saf fonksiyonlarla değiştirir; `store.tsx` eski ve yeni durum arasındaki farkı bulup yalnız değişen kayıtları `PUT`, silinenleri `DELETE` olarak gönderir (iyimser güncelleme, hata olursa sunucudaki duruma geri döner).
- **Arka uç:** Node.js + Express + `node:sqlite`. Şifreler `scrypt` ile tuzlanıp saklanır; oturum, `httpOnly` çerezde JWT ile tutulur.
- **Yetkilendirme:** Her ev isteğinde kullanıcının o evin üyesi olduğu kontrol edilir; başka evin verisine erişim `403` döner.
- **Sunucu tarafı doğrulama:** Tutarlar pozitif tam sayı (kuruş), payların toplamı tutara eşit, kişiler o evin üyesi, kategori ve tarih biçimi geçerli olmalı. Borcu olan üye çıkarılamaz.
- **Para:** Tüm tutarlar **kuruş cinsinden tam sayı**. Bölüştürmede kalan kuruşlar "en büyük kalan" yöntemiyle dağıtılır.

### Veritabanı şeması

| Tablo | Açıklama |
|---|---|
| `users` | Hesaplar (e-posta, ad, şifre özeti) |
| `houses` | Evler ve davet kodları |
| `members` | Ev arkadaşları. `user_id` boşsa henüz katılmamış; `left_at` doluysa evden ayrılmış (geçmişte adı görünür) |
| `expenses` + `expense_splits` | Harcamalar ve kişi başı paylar (1-N) |
| `payments` | Ödeşmeler (kimden → kime) |
| `bills` | Tekrarlayan ödemeler (kira, aidat, faturalar), paylaşım ağırlıkları |
| `chores` | Görevler, sıra ve geçmiş |
| `shopping_items`, `notes` | Alışveriş listesi ve duyurular |

### API

| Yöntem | Yol | Açıklama |
|---|---|---|
| POST | `/api/auth/register` · `/login` · `/logout` | Hesap işlemleri |
| GET | `/api/auth/me` | Oturumdaki kullanıcı ve evi |
| POST | `/api/houses` | Ev kur |
| GET / POST | `/api/invites/:code` · `/api/invites/:code/join` | Davet kodunu önizle / eve katıl |
| GET | `/api/houses/:id/state` | Evin tüm verisi |
| GET | `/api/houses/:id/events` | Canlı değişiklik akışı (SSE) |
| PUT / DELETE | `/api/houses/:id/:koleksiyon/:kayıtId` | Kayıt ekle-güncelle / sil (`members`, `expenses`, `payments`, `bills`, `chores`, `shopping`, `notes`) |
| PATCH / POST | `/api/houses/:id` · `/invite-code` · `/leave` | Ev adı, yeni davet kodu, evden ayrılma |

### Klasörler

```
server/
  index.ts      sunucuyu başlatır, üretimde dist/ klasörünü de sunar
  app.ts        Express rotaları (auth, ev, davet, kayıtlar)
  db.ts         SQLite bağlantısı ve şema
  repo.ts       tablo ↔ nesne dönüşümü ve doğrulama
  auth.ts       şifre özeti, JWT çerezi, giriş zorunluluğu
  events.ts     SSE ile canlı bildirim
  seed.ts       demo verisi
  api.test.ts   API testleri
src/
  api.ts, auth.tsx, store.tsx   sunucu iletişimi, oturum, durum + senkron
  lib/                          para, bakiye, tarih, fatura, senkron hesapları (web + mobil ortak)
  pages/, components/           web ekranları
mobile/
  src/app/                      Expo Router ekranları (login, house-setup, (app)/(tabs)/...)
  src/api.ts, auth.tsx, store.tsx   token'lı API, güvenli depo, canlı senkron
  src/ui.tsx                    mobil arayüz bileşenleri
  src/shared.ts                 ../src/lib ortak kodunu mobil uygulamaya bağlar
```

## Borç sadeleştirme algoritması

1. Her harcamada ödeyen kişiye `+tutar`, payı olan herkese `−pay` yazılır; ödeşmeler de bakiyeye eklenir.
2. Bakiyesi negatif olanlar (borçlular) ve pozitif olanlar (alacaklılar) ayrılır.
3. Her adımda en çok borçlu olan, en çok alacaklı olana ödeyebileceği kadar öder ve sıfırlanan taraf listeden çıkar.

Böylece N kişilik evde en fazla N−1 ödeme ile herkes ödeşir.

## Geliştirme fikirleri

- Ödeme günü yaklaşınca e-posta / push bildirimi
- Fiş fotoğrafı yükleme
- Şifre sıfırlama ve giriş denemesi sınırlama
- Bulutta yayınlama (Render / Railway gibi bir Node barındırma servisi)
