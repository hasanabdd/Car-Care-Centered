import admin from "firebase-admin";
import { readFileSync } from "fs";

const serviceAccount = JSON.parse(readFileSync("./serviceAccount.json", "utf8"));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function deleteCenters() {
  console.log("🗑️  Deleting all centers and their services...\n");
  const centersSnap = await db.collection("centers").get();
  for (const centerDoc of centersSnap.docs) {
    const servicesSnap = await db.collection("centers").doc(centerDoc.id).collection("services").get();
    for (const serviceDoc of servicesSnap.docs) {
      await serviceDoc.ref.delete();
    }
    await centerDoc.ref.delete();
    console.log(`✅ Deleted: ${centerDoc.data().name}`);
  }
  console.log("\n🎉 All centers deleted. Firestore is clean!");
  process.exit(0);
}

deleteCenters().catch(console.error);
