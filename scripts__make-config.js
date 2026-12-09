// google-services.json -> src/fbconfig.js
const fs = require("fs");
if (!fs.existsSync("google-services.json")) {
  console.error("HATA: google-services.json bulunamadı. Dosyayı deponun ana klasörüne yükle.");
  process.exit(1);
}
const g = JSON.parse(fs.readFileSync("google-services.json", "utf8"));
const c = g.client.find(x => x.client_info.android_client_info.package_name === "com.prensesimm.app") || g.client[0];
if (c.client_info.android_client_info.package_name !== "com.prensesimm.app")
  console.warn("UYARI: Firebase'deki paket adı com.prensesimm.app olmalı.");
const cfg = {
  apiKey: c.api_key[0].current_key,
  appId: c.client_info.mobilesdk_app_id,
  projectId: g.project_info.project_id,
  messagingSenderId: g.project_info.project_number,
  storageBucket: g.project_info.storage_bucket,
  authDomain: g.project_info.project_id + ".firebaseapp.com"
};
fs.writeFileSync("src/fbconfig.js", "export default " + JSON.stringify(cfg) + ";\n");
console.log("fbconfig.js hazır:", cfg.projectId);
