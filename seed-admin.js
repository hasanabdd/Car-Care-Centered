import admin from "firebase-admin";
import { readFileSync } from "fs";

const serviceAccount = JSON.parse(readFileSync("./serviceAccount.json", "utf8"));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const centers = [
  {
    name: "AutoShine Amman",
    description: "Premium car wash and detailing center in the heart of Amman.",
    city: "Amman", area: "Abdoun",
    address: "Abdoun Circle, Amman",
    phone: "+962791234567", whatsapp: "+962791234567",
    rating: 4.8, reviewCount: 124, startingPrice: 15,
    category: "Wash & Detailing",
    images: ["https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=800"],
    isActive: true, createdAt: admin.firestore.Timestamp.now(),
    location: { lat: 31.9722, lng: 35.8694 },
    openingHours: {
      monday: { open: "08:00", close: "20:00" },
      tuesday: { open: "08:00", close: "20:00" },
      wednesday: { open: "08:00", close: "20:00" },
      thursday: { open: "08:00", close: "20:00" },
      friday: { open: "09:00", close: "18:00" },
      saturday: { open: "08:00", close: "20:00" },
      sunday: { open: "08:00", close: "20:00" }
    }
  },
  {
    name: "SpeedLube Center",
    description: "Fast oil changes and maintenance. In and out in 30 minutes.",
    city: "Amman", area: "Sweifieh",
    address: "Sweifieh, Amman",
    phone: "+962792345678", whatsapp: "+962792345678",
    rating: 4.6, reviewCount: 89, startingPrice: 25,
    category: "Oil Change & Maintenance",
    images: ["https://images.unsplash.com/photo-1635273051868-b6b8ead30a9a?w=800"],
    isActive: true, createdAt: admin.firestore.Timestamp.now(),
    location: { lat: 31.9641, lng: 35.8724 },
    openingHours: {
      monday: { open: "08:00", close: "19:00" },
      tuesday: { open: "08:00", close: "19:00" },
      wednesday: { open: "08:00", close: "19:00" },
      thursday: { open: "08:00", close: "19:00" },
      friday: { closed: true, open: "00:00", close: "00:00" },
      saturday: { open: "08:00", close: "19:00" },
      sunday: { open: "08:00", close: "19:00" }
    }
  },
  {
    name: "TireKing Jordan",
    description: "All tire brands, balancing, and alignment specialists.",
    city: "Amman", area: "Marka",
    address: "Marka Industrial Zone, Amman",
    phone: "+962793456789", whatsapp: "+962793456789",
    rating: 4.7, reviewCount: 203, startingPrice: 20,
    category: "Tires & Alignment",
    images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800"],
    isActive: true, createdAt: admin.firestore.Timestamp.now(),
    location: { lat: 31.9877, lng: 35.9501 },
    openingHours: {
      monday: { open: "07:30", close: "20:00" },
      tuesday: { open: "07:30", close: "20:00" },
      wednesday: { open: "07:30", close: "20:00" },
      thursday: { open: "07:30", close: "20:00" },
      friday: { open: "09:00", close: "17:00" },
      saturday: { open: "07:30", close: "20:00" },
      sunday: { open: "07:30", close: "20:00" }
    }
  },
  {
    name: "Elite Auto Spa",
    description: "Luxury detailing and ceramic coating for premium vehicles.",
    city: "Amman", area: "Dabouq",
    address: "Dabouq, West Amman",
    phone: "+962794567890", whatsapp: "+962794567890",
    rating: 5.0, reviewCount: 57, startingPrice: 80,
    category: "Detailing & Ceramic Coating",
    images: ["https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=800"],
    isActive: true, createdAt: admin.firestore.Timestamp.now(),
    location: { lat: 31.9993, lng: 35.8201 },
    openingHours: {
      monday: { open: "09:00", close: "18:00" },
      tuesday: { open: "09:00", close: "18:00" },
      wednesday: { open: "09:00", close: "18:00" },
      thursday: { open: "09:00", close: "18:00" },
      friday: { closed: true, open: "00:00", close: "00:00" },
      saturday: { open: "09:00", close: "18:00" },
      sunday: { closed: true, open: "00:00", close: "00:00" }
    }
  },
  {
    name: "Amman Auto Care",
    description: "Full-service garage for all makes and models. Honest pricing.",
    city: "Amman", area: "Zarqa Road",
    address: "Zarqa Road, East Amman",
    phone: "+962795678901", whatsapp: "+962795678901",
    rating: 4.4, reviewCount: 311, startingPrice: 10,
    category: "Full Service Garage",
    images: ["https://images.unsplash.com/photo-1625047509248-ec889cbff17f?w=800"],
    isActive: true, createdAt: admin.firestore.Timestamp.now(),
    location: { lat: 31.9712, lng: 35.9801 },
    openingHours: {
      monday: { open: "08:00", close: "21:00" },
      tuesday: { open: "08:00", close: "21:00" },
      wednesday: { open: "08:00", close: "21:00" },
      thursday: { open: "08:00", close: "21:00" },
      friday: { open: "10:00", close: "18:00" },
      saturday: { open: "08:00", close: "21:00" },
      sunday: { open: "08:00", close: "21:00" }
    }
  }
];

const servicesByCenter = [
  [
    { name: "Basic Wash", price: 15, durationMinutes: 30, category: "Wash", description: "Exterior hand wash and dry" },
    { name: "Full Detail", price: 65, durationMinutes: 180, category: "Detailing", description: "Interior + exterior deep clean" },
    { name: "Interior Clean", price: 35, durationMinutes: 90, category: "Detailing", description: "Full interior vacuum and wipe down" },
    { name: "Wax & Polish", price: 45, durationMinutes: 120, category: "Polish", description: "Hand wax and machine polish" }
  ],
  [
    { name: "Oil Change (Synthetic)", price: 35, durationMinutes: 30, category: "Maintenance", description: "Full synthetic oil + filter" },
    { name: "Oil Change (Regular)", price: 25, durationMinutes: 30, category: "Maintenance", description: "Regular oil + filter change" },
    { name: "Brake Check", price: 15, durationMinutes: 20, category: "Brakes", description: "Full brake inspection" },
    { name: "Air Filter Replacement", price: 20, durationMinutes: 15, category: "Maintenance", description: "Engine air filter swap" }
  ],
  [
    { name: "Tire Change (x4)", price: 20, durationMinutes: 45, category: "Tires", description: "Mount and balance 4 tires" },
    { name: "Wheel Alignment", price: 30, durationMinutes: 60, category: "Alignment", description: "4-wheel computerized alignment" },
    { name: "Tire Rotation", price: 15, durationMinutes: 30, category: "Tires", description: "Rotate all 4 tires" },
    { name: "Flat Tire Repair", price: 10, durationMinutes: 20, category: "Tires", description: "Patch and reseal puncture" }
  ],
  [
    { name: "Ceramic Coating", price: 350, durationMinutes: 480, category: "Coating", description: "Professional 9H ceramic coat" },
    { name: "Paint Correction", price: 200, durationMinutes: 360, category: "Detailing", description: "Full paint decontamination and correction" },
    { name: "Luxury Detail Package", price: 120, durationMinutes: 240, category: "Detailing", description: "Premium full detail for luxury vehicles" },
    { name: "Window Tinting", price: 150, durationMinutes: 120, category: "Tinting", description: "Professional window film installation" }
  ],
  [
    { name: "Full Inspection", price: 25, durationMinutes: 60, category: "Inspection", description: "Comprehensive 50-point car check" },
    { name: "AC Service", price: 40, durationMinutes: 90, category: "AC", description: "AC gas refill and inspection" },
    { name: "Battery Replacement", price: 60, durationMinutes: 30, category: "Electrical", description: "Battery test and replacement" },
    { name: "Engine Diagnostics", price: 30, durationMinutes: 45, category: "Engine", description: "OBD scan and fault report" }
  ]
];

async function seed() {
  console.log("🌱 Seeding Firestore with Amman car care centers...\n");
  for (let i = 0; i < centers.length; i++) {
    const centerRef = await db.collection("centers").add(centers[i]);
    console.log(`✅ Added: ${centers[i].name} (${centerRef.id})`);
    for (const service of servicesByCenter[i]) {
      await db.collection("centers").doc(centerRef.id).collection("services").add({
        ...service, centerId: centerRef.id
      });
    }
    console.log(`   └─ Added ${servicesByCenter[i].length} services`);
  }
  console.log("\n🎉 Done! Firestore seeded with 5 real Amman centers.");
  process.exit(0);
}

seed().catch(console.error);
