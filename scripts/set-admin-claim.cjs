/**
 * Админд Firebase Auth token дээр custom claim `admin: true` өгнө.
 * Ингэснээр Firestore дүрэм `request.auth.token.admin`-аар жагсаалт уншихад get()-гүй ажиллана.
 *
 * Алхам:
 * 1. Firebase Console → Project settings → Service accounts → Generate new private key → JSON татах
 * 2. Төслийн хавтасанд хадгал (жишээ: serviceAccount.json) — GIT-д битгий push хий
 * 3. Терминал:
 *    cd network-olympiad
 *    npm install   # firebase-admin суух
 *    node scripts/set-admin-claim.cjs ./serviceAccount.json таны@и-мэйл.com
 * 4. Дүрмийг Publish (firebase/firestore.rules)
 * 5. Апп дээр Гарах → дахин Нэвтрэх (шинэ token авахын тулд)
 */

const path = require("path");
const admin = require("firebase-admin");

const keyPath = process.argv[2];
const emailOrUid = process.argv[3];

if (!keyPath || !emailOrUid) {
  console.error(
    "Хэрэглээ: node scripts/set-admin-claim.cjs <serviceAccount.json> <и-мэйл эсвэл UID>"
  );
  process.exit(1);
}

const absKey = path.isAbsolute(keyPath) ? keyPath : path.join(process.cwd(), keyPath);
const serviceAccount = require(absKey);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

async function main() {
  let uid = emailOrUid;
  if (emailOrUid.includes("@")) {
    const u = await admin.auth().getUserByEmail(emailOrUid);
    uid = u.uid;
  }
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  console.log("Амжилттай: admin claim тохирууллаа. UID:", uid);
  console.log("Одоо апп дээр гараад дахин нэвтэрнэ үү.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
