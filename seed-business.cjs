const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccount.json');

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const USER_UID = process.argv[2];
if (!USER_UID) { console.error('Usage: node seed-business.cjs <uid>'); process.exit(1); }
const now = Date.now();

async function seed() {
  console.log('Seeding for UID:', USER_UID);
  await db.collection('centers').doc(USER_UID).set({ name:"AutoGloss Detailing", description:"Premium ceramic coating and interior detailing.", city:"Amman", area:"Abdoun", rating:4.8, reviewCount:42, startingPrice:25, isActive:true, category:"Detailing", address:"Abdoun Circle, Amman", phone:"+962 79 000 1111", ownerId:USER_UID, createdAt:admin.firestore.Timestamp.now() });
  console.log('✔ Center');
  for (const s of [{name:'Ahmad K.',role:'Master Detailer',rating:4.9},{name:'Samer J.',role:'Paint Specialist',rating:4.8},{name:'Omar R.',role:'Wash Expert',rating:4.7}])
    await db.collection('centers').doc(USER_UID).collection('staff').add({...s, centerId:USER_UID, image:`https://i.pravatar.cc/150?u=${s.name}`});
  console.log('✔ Staff');
  for (const s of [{name:'Full Detailing',price:45,durationMinutes:180,description:'Complete interior + exterior'},{name:'Exterior Wash',price:15,durationMinutes:30,description:'Full exterior wash and dry'},{name:'Ceramic Coating',price:250,durationMinutes:360,description:'9H ceramic protection'},{name:'Interior Detailing',price:60,durationMinutes:120,description:'Deep clean seats, carpets, dashboard'}])
    await db.collection('centers').doc(USER_UID).collection('services').add({...s, centerId:USER_UID});
  console.log('✔ Services');
  for (const b of [
    {userName:'Zaid M.',userId:'u1',serviceName:'Full Detailing',price:45,status:'pending',vehicleName:'Toyota Camry 2022',scheduledAt:admin.firestore.Timestamp.fromMillis(now+86400000)},
    {userName:'Laila S.',userId:'u2',serviceName:'Exterior Wash',price:15,status:'confirmed',vehicleName:'BMW X5 2021',scheduledAt:admin.firestore.Timestamp.fromMillis(now+172800000)},
    {userName:'Omar R.',userId:'u3',serviceName:'Ceramic Coating',price:250,status:'pending',vehicleName:'Mercedes C200',scheduledAt:admin.firestore.Timestamp.fromMillis(now+259200000)},
    {userName:'Sara A.',userId:'u4',serviceName:'Interior Detailing',price:60,status:'completed',vehicleName:'Kia Sportage',scheduledAt:admin.firestore.Timestamp.fromMillis(now-86400000)},
    {userName:'Khalid M.',userId:'u5',serviceName:'Exterior Wash',price:15,status:'completed',vehicleName:'Hyundai Tucson',scheduledAt:admin.firestore.Timestamp.fromMillis(now-172800000)},
  ]) await db.collection('bookings').add({...b, centerId:USER_UID, centerName:'AutoGloss Detailing', vehicleId:'', serviceId:'', createdAt:admin.firestore.Timestamp.now()});
  console.log('✔ Bookings');
  console.log('\n✅ Done! Refresh your dashboard.');
  process.exit(0);
}
seed().catch(e => { console.error('Error:', e.message); process.exit(1); });
