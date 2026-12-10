// "npx cap sync" sonrası otomatik çalışır (package.json → capacitor:sync:after).
// Uygulama ikonu, bildirim ikonu ve radyo için gereken Android ayarlarını yapar.
const fs = require("fs");
const { execSync } = require("child_process");
const MAN = "android/app/src/main/AndroidManifest.xml";
const RES = "android/app/src/main/res";
if (!fs.existsSync(MAN)) process.exit(0);

// 1) Uygulama ikonu (assets/ klasöründeki resimlerden)
try {
  execSync("npx --yes @capacitor/assets@3.0.5 generate --android --assetPath assets", { stdio: "inherit" });
} catch (e) {
  console.warn("UYARI: ikon üretilemedi:", e.message);
}

// 2) Bildirim çubuğu için beyaz kalp ikonu + renk
fs.mkdirSync(RES + "/drawable", { recursive: true });
fs.mkdirSync(RES + "/values", { recursive: true });
fs.writeFileSync(RES + "/drawable/ic_stat_heart.xml",
`<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFFFFFFF" android:pathData="M12,21.35l-1.45,-1.32C5.4,15.36 2,12.28 2,8.5 2,5.42 4.42,3 7.5,3c1.74,0 3.41,0.81 4.5,2.09C13.09,3.81 14.76,3 16.5,3 19.58,3 22,5.42 22,8.5c0,3.78 -3.4,6.86 -8.55,11.54L12,21.35z"/>
</vector>
`);
fs.writeFileSync(RES + "/values/notif_color.xml",
`<?xml version="1.0" encoding="utf-8"?>
<resources><color name="notif_pink">#FF4F8B</color></resources>
`);

// 2b) Duyuru bildirim sesi ("Mesaja bak")
try{fs.mkdirSync(RES+"/raw",{recursive:true});if(fs.existsSync("assets/duyuru.wav"))fs.copyFileSync("assets/duyuru.wav",RES+"/raw/duyuru.wav")}catch(e){console.warn("UYARI: duyuru sesi kopyalanamadı:",e.message)}

// 3) Manifest: radyolar için http akışlarına izin + varsayılan bildirim ayarları
let m = fs.readFileSync(MAN, "utf8");
if (!m.includes("usesCleartextTraffic"))
  m = m.replace("<application", '<application android:usesCleartextTraffic="true"');
if (!m.includes("default_notification_icon"))
  m = m.replace(/<application[^>]*>/, s => s +
    '\n        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_heart"/>' +
    '\n        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/notif_pink"/>' +
    '\n        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="msg"/>');
for (const p of ["POST_NOTIFICATIONS", "VIBRATE", "WAKE_LOCK", "REQUEST_INSTALL_PACKAGES"])
  if (!m.includes("android.permission." + p))
    m = m.replace("</manifest>", `    <uses-permission android:name="android.permission.${p}"/>\n</manifest>`);
fs.writeFileSync(MAN, m);
console.log("Android ayarları hazır (ikon, bildirim ikonu, radyo izinleri).");
