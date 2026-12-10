// İSTEĞE BAĞLI: uygulama tamamen kapalıyken bile bildirim göndermek için (Firebase Blaze planı gerekir)
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
admin.initializeApp();
async function send(from, title, body) {
  const s = await admin.firestore().collection("tokens").get();
  const tokens = s.docs.filter(d => d.id !== from).map(d => d.data().token).filter(Boolean);
  if (tokens.length)
    await admin.messaging().sendEachForMulticast({ tokens, notification: { title, body }, android: { priority: "high" } });
}
exports.onMsg = onDocumentCreated("msgs/{id}", e => { const d = e.data.data(); return send(d.from, "💌 " + d.from, d.text || "📷 Fotoğraf"); });
exports.onAnn = onDocumentCreated("ann/{id}", e => { const d = e.data.data(); return send(d.from, "📣 Duyuru", "Mesaja bak 💛 — " + (d.text || "Yeni duyuru")); });
