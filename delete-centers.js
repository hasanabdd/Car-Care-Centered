import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAFaouvKSDiq2svsIrOhv7Niwj-HF7_ums",
  authDomain: "car-care-centered.firebaseapp.com",
  projectId: "car-care-centered",
  storageBucket: "car-care-centered.firebasestorage.app",
  messagingSenderId: "869479121288",
  appId: "1:869479121288:web:e14c4f7d4be908dc5aba3d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function deleteCenters() {
  console.log("🗑️  Deleting all centers and their services...\n");
  const centersSnap = await getDocs(collection(db, "centers"));
  for (const centerDoc of centersSnap.docs) {
    const servicesSnap = await getDocs(collection(db, "centers", centerDoc.id, "services"));
    for (const serviceDoc of servicesSnap.docs) {
      await deleteDoc(doc(db, "centers", centerDoc.id, "services", serviceDoc.id));
    }
    await deleteDoc(doc(db, "centers", centerDoc.id));
    console.log(`✅ Deleted: ${centerDoc.data().name}`);
  }
  console.log("\n🎉 All centers deleted. Firestore is clean!");
  process.exit(0);
}

deleteCenters().catch(console.error);
