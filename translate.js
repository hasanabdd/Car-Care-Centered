import { readFileSync, writeFileSync } from 'fs';

const files = {
  home: '/Users/hasanabdallah/Desktop/car-care-centered/src/features/centers/pages/Home.tsx',
  booking: '/Users/hasanabdallah/Desktop/car-care-centered/src/features/bookings/pages/BookingPage.tsx',
  mybookings: '/Users/hasanabdallah/Desktop/car-care-centered/src/features/bookings/pages/MyBookings.tsx',
  lang: '/Users/hasanabdallah/Desktop/car-care-centered/src/contexts/LanguageContext.tsx',
};

// 1. Add imports and t() to each file
const addLanguageHook = (content, existingImport) => {
  if (content.includes('useLanguage')) return content;
  content = content.replace(
    "import { useAuth } from '../../../contexts/AuthContext';",
    "import { useAuth } from '../../../contexts/AuthContext';\nimport { useLanguage } from '../../../contexts/LanguageContext';"
  );
  // Add t to first useAuth line
  content = content.replace(
    /const \{([^}]+)\} = useAuth\(\);/,
    (match) => match + '\n  const { t } = useLanguage();'
  );
  return content;
};

// 2. Replace hardcoded strings
const replacements = {
  home: [
    ['>Welcome back,<', '>{t("home.welcomeBack")}<'],
    ['>Find Car Care Near Me<', '>{t("home.findCare")}<'],
    ['Discover the best car care centers around your current location.', '{t("home.discoverText")}'],
    ['>Popular Services<', '>{t("home.popularServices")}<'],
    ['>See All<', '>{t("home.seeAll")}<'],
    ['>No more centers found in Amman yet.<', '>{t("home.noCenters")}<'],
    ['Hide Map', '{t("home.hideMap")}'],
    ['Show Map', '{t("home.showMap")}'],
    ['From JD', '{t("general.from")} JD'],
  ],
  booking: [
    ['>Book Service<', '>{t("booking.title")}<'],
    ['`Step ${step} of 5`', '`${t("booking.step")} ${step} ${t("booking.of")} 5`'],
    ['>Select Service<', '>{t("booking.selectService")}<'],
    ['>Select Specialist<', '>{t("booking.selectSpecialist")}<'],
    ['>Any Specialist<', '>{t("booking.anySpecialist")}<'],
    ['Choose the first available expert', '{t("booking.anySpecialistDesc")}'],
    ['>Select Date & Time<', '>{t("booking.selectDateTime")}<'],
    ['>No available slots for this date.<', '>{t("booking.noSlots")}<'],
    ['>Select Vehicle<', '>{t("booking.selectVehicle")}<'],
    ['>No vehicles found<', '>{t("booking.noVehicles")}<'],
    ['>Booking Summary<', '>{t("booking.summary")}<'],
    ['>Service<', '>{t("booking.service")}<'],
    ['>Vehicle<', '>{t("booking.vehicleLabel")}<'],
    ['>Specialist<', '>{t("booking.specialistLabel")}<'],
    ['>Date<', '>{t("booking.date")}<'],
    ['>Time<', '>{t("booking.time")}<'],
    ['>Total Price<', '>{t("booking.totalPrice")}<'],
    ['>Request Sent!<', '>{t("booking.success")}<'],
    ['Your booking request has been sent to the center. You will be notified once they confirm it.', '{t("booking.successDesc")}'],
    ['>Manual Approval<', '>{t("booking.manualApproval")}<'],
  ],
  mybookings: [
    ['>My Bookings<', '>{t("bookings.title")}<'],
    ['>Appointment is soon!<', '>{t("bookings.soon")}<'],
    ['Book your first service', '{t("bookings.bookFirst")}'],
  ],
};

// Apply home
let home = readFileSync(files.home, 'utf8');
home = addLanguageHook(home);
for (const [from, to] of replacements.home) {
  home = home.split(from).join(to);
}
writeFileSync(files.home, home);
console.log('✅ Home.tsx updated');

// Apply booking
let booking = readFileSync(files.booking, 'utf8');
booking = addLanguageHook(booking);
for (const [from, to] of replacements.booking) {
  booking = booking.split(from).join(to);
}
writeFileSync(files.booking, booking);
console.log('✅ BookingPage.tsx updated');

// Apply mybookings
let mybookings = readFileSync(files.mybookings, 'utf8');
mybookings = addLanguageHook(mybookings);
for (const [from, to] of replacements.mybookings) {
  mybookings = mybookings.split(from).join(to);
}
writeFileSync(files.mybookings, mybookings);
console.log('✅ MyBookings.tsx updated');

// 3. Add new translation keys to LanguageContext
let lang = readFileSync(files.lang, 'utf8');
const newEnKeys = `
    'home.welcomeBack': 'Welcome back,',
    'home.findCare': 'Find Car Care Near Me',
    'home.discoverText': 'Discover the best car care centers around your current location.',
    'home.popularServices': 'Popular Services',
    'home.seeAll': 'See All',
    'home.noCenters': 'No more centers found in Amman yet.',
    'home.showMap': 'Show Map',
    'home.hideMap': 'Hide Map',
    'booking.step': 'Step',
    'booking.of': 'of',
    'booking.service': 'Service',
    'booking.vehicleLabel': 'Vehicle',
    'booking.specialistLabel': 'Specialist',
    'booking.date': 'Date',
    'booking.time': 'Time',
    'booking.totalPrice': 'Total Price',
    'booking.successDesc': 'Your booking request has been sent to the center. You will be notified once they confirm it.',
    'booking.anySpecialistDesc': 'Choose the first available expert',
    'booking.noSlots': 'No available slots for this date.',
    'booking.noVehicles': 'No vehicles found',
    'booking.manualApproval': 'Manual Approval',
    'bookings.soon': 'Appointment is soon!',
    'bookings.bookFirst': 'Book your first service',`;

const newArKeys = `
    'home.welcomeBack': 'أهلاً بعودتك،',
    'home.findCare': 'ابحث عن خدمات قريبة',
    'home.discoverText': 'اكتشف أفضل مراكز العناية بالسيارات بالقرب منك.',
    'home.popularServices': 'الخدمات الشائعة',
    'home.seeAll': 'عرض الكل',
    'home.noCenters': 'لا توجد مراكز أخرى في عمّان حتى الآن.',
    'home.showMap': 'عرض الخريطة',
    'home.hideMap': 'إخفاء الخريطة',
    'booking.step': 'خطوة',
    'booking.of': 'من',
    'booking.service': 'الخدمة',
    'booking.vehicleLabel': 'السيارة',
    'booking.specialistLabel': 'المتخصص',
    'booking.date': 'التاريخ',
    'booking.time': 'الوقت',
    'booking.totalPrice': 'السعر الإجمالي',
    'booking.successDesc': 'تم إرسال طلب حجزك إلى المركز. سيتم إشعارك بمجرد التأكيد.',
    'booking.anySpecialistDesc': 'اختر أول متخصص متاح',
    'booking.noSlots': 'لا توجد أوقات متاحة لهذا اليوم.',
    'booking.noVehicles': 'لا توجد سيارات مضافة',
    'booking.manualApproval': 'موافقة يدوية',
    'bookings.soon': 'موعدك قريب!',
    'bookings.bookFirst': 'احجز خدمتك الأولى',`;

lang = lang.replace("'general.reviews': 'reviews',", "'general.reviews': 'reviews'," + newEnKeys);
lang = lang.replace("'general.reviews': 'تقييم',", "'general.reviews': 'تقييم'," + newArKeys);
writeFileSync(files.lang, lang);
console.log('✅ LanguageContext.tsx updated with new keys');
console.log('\n🎉 All done! Toggle to Arabic to see the changes.');
