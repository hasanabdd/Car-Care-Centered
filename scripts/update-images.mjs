import { initializeApp } from 'firebase/app';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey:            'AIzaSyAFaouvKSDiq2svsIrOhv7Niwj-HF7_ums',
  authDomain:        'car-care-centered.firebaseapp.com',
  projectId:         'car-care-centered',
  storageBucket:     'car-care-centered.firebasestorage.app',
  messagingSenderId: '869479121288',
  appId:             '1:869479121288:web:e14c4f7d4be908dc5aba3d',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const updates = {
  'cupra-care':      'https://i.ibb.co/b5CwfnLP/Whats-App-Image-2026-03-20-at-06-42-37-1.jpg',
  'dipmaster':       'https://i.ibb.co/xKkr7Q4T/Whats-App-Image-2026-03-20-at-06-42-37-2.jpg',
  'sccc':            'https://i.ibb.co/ytbshHs/Whats-App-Image-2026-03-20-at-06-42-37-3.jpg',
  'experts-ghuneim': 'https://i.ibb.co/7t9jn7wR/Whats-App-Image-2026-03-20-at-06-42-37.jpg',
  'carfather':       'https://i.ibb.co/sdRtTgNF/Whats-App-Image-2026-03-20-at-06-42-38-1.jpg',
  'royal-ccc':       'https://i.ibb.co/q346VR3t/Whats-App-Image-2026-03-20-at-06-42-38.jpg',
  'deviate':         'https://i.ibb.co/s9z7rwH5/Whats-App-Image-2026-03-20-at-06-43-33.jpg',
};

for (const [id, url] of Object.entries(updates)) {
  await updateDoc(doc(db, 'centers', id), { images: [url] });
  console.log(`  updated: ${id}`);
}

console.log('\nDone — all 7 images updated.');
process.exit(0);
