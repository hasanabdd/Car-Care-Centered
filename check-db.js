import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, updateDoc } from "firebase/firestore";

// Read from the same config used in lib/firebase.ts
import fs from 'fs';
const envFile = fs.readFileSync('.env.local', 'utf-8');
const envVars = {};
envFile.split('\n').forEach(line => {
  const [key, ...val] = line.split('=');
  if (key && val.length) envVars[key.trim()] = val.join('=').trim().replace(/['"]/g, '');
});

const firebaseConfig = {
  apiKey: envVars.VITE_FIREBASE_API_KEY,
  authDomain: envVars.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: envVars.VITE_FIREBASE_PROJECT_ID,
  storageBucket: envVars.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: envVars.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: envVars.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
  const ref = doc(db, 'centers', 'dipmaster');
  const snap = await getDoc(ref);
  if (snap.exists()) {
    console.log("Current images:", snap.data().images);
    await updateDoc(ref, { images: ['/images/centers/dipmaster-logo.png'] });
    console.log("Updated to /images/centers/dipmaster-logo.png");
  } else {
    console.log("Center not found in DB.");
  }
}
run();
