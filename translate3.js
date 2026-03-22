import { readFileSync, writeFileSync } from 'fs';
const base = '/Users/hasanabdallah/Desktop/car-care-centered/src';

const patch = (filepath, pairs) => {
  let content = readFileSync(filepath, 'utf8');
  for (const [from, to] of pairs) {
    content = content.split(from).join(to);
  }
  writeFileSync(filepath, content);
  console.log('✅ ' + filepath.split('/').pop());
};

// AUTH
patch(base + '/features/auth/pages/AuthScreen.tsx', [
  ['placeholder="Email address"', 'placeholder={t("auth.emailPlaceholder")}'],
  ['placeholder="Password"', 'placeholder={t("auth.passwordPlaceholder")}'],
  ['"Don\'t have an account?"', 't("auth.noAccount")'],
  ['"Already have an account?"', 't("auth.haveAccount")'],
  ["\"Don't have an account?\"", 't("auth.noAccount")'],
  ["\"Already have an account?\"", 't("auth.haveAccount")'],
  ["Don't have an account?", '{t("auth.noAccount")}'],
  ["Already have an account?", '{t("auth.haveAccount")}'],
]);

// Also add useLanguage to AuthScreen if missing
let auth = readFileSync(base + '/features/auth/pages/AuthScreen.tsx', 'utf8');
if (!auth.includes('useLanguage')) {
  auth = auth.replace(
    /^(import .+\n)/m,
    `$1import { useLanguage } from '../../../contexts/LanguageContext';\n`
  );
  auth = auth.replace(
    /const \w+ = \(\) => \{/,
    m => m + '\n  const { t } = useLanguage();'
  );
  writeFileSync(base + '/features/auth/pages/AuthScreen.tsx', auth);
}

// CENTER DETAILS - UI labels
patch(base + '/features/centers/pages/CenterDetails.tsx', [
  ['>Available Services<', '>{t("center.availableServices")}<'],
  ['>SELECT<', '>{t("center.select")}<'],
  ['>Book Appointment<', '>{t("center.bookAppointment")}<'],
  ['>Customer Reviews<', '>{t("center.customerReviews")}<'],
  ['">DISTANCE<', '">{t("center.distance")}<'],
  ['">OPEN UNTIL<', '">{t("center.openUntil")}<'],
  ['>DISTANCE<', '>{t("center.distance")}<'],
  ['>OPEN UNTIL<', '>{t("center.openUntil")}<'],
  ['>REVIEWS<', '>{t("center.reviews")}<'],
  ['>Write a Review<', '>{t("center.writeReview")}<'],
  ['>Submit Review<', '>{t("center.submitReview")}<'],
  ['>No reviews yet<', '>{t("center.noReviews")}<'],
  ['>MIN <', '>{t("center.min")} <'],
  ['alert("Link copied!")', 'alert(t("general.linkCopied"))'],
  ['alert("You can only review after completing a service.")', 'alert(t("center.reviewEligibility"))'],
]);

// HOME - remaining
patch(base + '/features/centers/pages/Home.tsx', [
  ['>Trending This Week<', '>{t("home.trending")}<'],
  ['>Top Rated Near You<', '>{t("home.topRated")}<'],
  ['>Become a Partner<', '>{t("profile.becomePartner")}<'],
  ['>Add New<', '>{t("home.addNew")}<'],
  ['"Could not get your location. Please enable location services."', 't("home.locationError")'],
  ['"Geolocation is not supported by your browser."', 't("home.geoError")'],
]);

// MYBOOKINGS
patch(base + '/features/bookings/pages/MyBookings.tsx', [
  ['"Are you sure you want to cancel this booking?"', 't("bookings.confirmCancel")'],
  ['title="Reschedule"', '{...{title: t("bookings.reschedule")}}'],
  ['title="Cancel"', '{...{title: t("bookings.cancel")}}'],
  ['title="Review"', '{...{title: t("bookings.review")}}'],
  ['title="Rebook"', '{...{title: t("bookings.rebook")}}'],
]);

// BOOKING PAGE - alerts
patch(base + '/features/bookings/pages/BookingPage.tsx', [
  ['"This specialist is already booked for this time slot. Please select another time or specialist."', 't("booking.slotTaken")'],
  ['"Booking failed. Please try again."', 't("booking.failed")'],
  ['>Confirm Booking<', '>{t("booking.confirm")}<'],
  ['>Next<', '>{t("general.next")}<'],
  ['>Back<', '>{t("general.back")}<'],
  ['`Step ${step} of 5`', '`${t("booking.step")} ${step} ${t("booking.of")} 5`'],
]);

// SEARCH FILTER
patch(base + '/features/search/components/CarCareFilters.tsx', [
  ['>No results found.<', '>{t("search.noResults")}<'],
  ['"Add Filter"', 't("search.addFilter")'],
  ["'Add Filter'", "t('search.addFilter')"],
]);

// PROFILE - remaining
patch(base + '/features/profile/pages/Profile.tsx', [
  ['>Profile<', '>{t("profile.title")}<'],
  ['>CUSTOMER<', '>{t("profile.customer")}<'],
  ['>TOTAL SPENT<', '>{t("profile.totalSpent")}<'],
  ['>VEHICLES<', '>{t("profile.vehicles")}<'],
  ['>BOOKINGS<', '>{t("profile.bookings")}<'],
  ['>Add your first vehicle<', '>{t("profile.addFirstVehicle")}<'],
  ['>Seed Demo Data<', '>{t("profile.seedDemo")}<'],
  ['>Become a Partner<', '>{t("profile.becomePartner")}<'],
  ['>Add New<', '>{t("home.addNew")}<'],
]);

// Update LanguageContext
const langPath = base + '/contexts/LanguageContext.tsx';
let lang = readFileSync(langPath, 'utf8');

const newEn = `
    'auth.emailPlaceholder': 'Email address',
    'auth.passwordPlaceholder': 'Password',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    'center.availableServices': 'Available Services',
    'center.select': 'SELECT',
    'center.bookAppointment': 'Book Appointment',
    'center.customerReviews': 'Customer Reviews',
    'center.distance': 'DISTANCE',
    'center.openUntil': 'OPEN UNTIL',
    'center.reviews': 'REVIEWS',
    'center.writeReview': 'Write a Review',
    'center.submitReview': 'Submit Review',
    'center.noReviews': 'No reviews yet',
    'center.min': 'MIN',
    'center.reviewEligibility': 'You can only review after completing a service.',
    'general.linkCopied': 'Link copied!',
    'general.next': 'Next',
    'general.back': 'Back',
    'booking.confirm': 'Confirm Booking',
    'booking.slotTaken': 'This specialist is already booked for this time slot. Please select another time or specialist.',
    'booking.failed': 'Booking failed. Please try again.',
    'bookings.confirmCancel': 'Are you sure you want to cancel this booking?',
    'bookings.reschedule': 'Reschedule',
    'bookings.cancel': 'Cancel',
    'bookings.review': 'Review',
    'bookings.rebook': 'Rebook',
    'search.noResults': 'No results found.',
    'search.addFilter': 'Add Filter',
    'profile.title': 'Profile',
    'profile.customer': 'CUSTOMER',
    'profile.totalSpent': 'TOTAL SPENT',
    'profile.vehicles': 'VEHICLES',
    'profile.bookings': 'BOOKINGS',
    'profile.addFirstVehicle': 'Add your first vehicle',
    'profile.seedDemo': 'Seed Demo Data',
    'profile.becomePartner': 'Become a Partner',
    'home.locationError': 'Could not get your location. Please enable location services.',
    'home.geoError': 'Geolocation is not supported by your browser.',`;

const newAr = `
    'auth.emailPlaceholder': 'البريد الإلكتروني',
    'auth.passwordPlaceholder': 'كلمة المرور',
    'auth.noAccount': 'ليس لديك حساب؟',
    'auth.haveAccount': 'لديك حساب بالفعل؟',
    'center.availableServices': 'الخدمات المتاحة',
    'center.select': 'اختر',
    'center.bookAppointment': 'احجز موعداً',
    'center.customerReviews': 'تقييمات العملاء',
    'center.distance': 'المسافة',
    'center.openUntil': 'مفتوح حتى',
    'center.reviews': 'تقييم',
    'center.writeReview': 'اكتب تقييماً',
    'center.submitReview': 'إرسال التقييم',
    'center.noReviews': 'لا توجد تقييمات بعد',
    'center.min': 'دقيقة',
    'center.reviewEligibility': 'يمكنك التقييم فقط بعد إتمام الخدمة.',
    'general.linkCopied': 'تم نسخ الرابط!',
    'general.next': 'التالي',
    'general.back': 'رجوع',
    'booking.confirm': 'تأكيد الحجز',
    'booking.slotTaken': 'هذا المتخصص محجوز في هذا الوقت. يرجى اختيار وقت أو متخصص آخر.',
    'booking.failed': 'فشل الحجز. يرجى المحاولة مجدداً.',
    'bookings.confirmCancel': 'هل أنت متأكد أنك تريد إلغاء هذا الحجز؟',
    'bookings.reschedule': 'إعادة جدولة',
    'bookings.cancel': 'إلغاء',
    'bookings.review': 'تقييم',
    'bookings.rebook': 'حجز مجدد',
    'search.noResults': 'لا توجد نتائج.',
    'search.addFilter': 'إضافة فلتر',
    'profile.title': 'الملف الشخصي',
    'profile.customer': 'عميل',
    'profile.totalSpent': 'إجمالي الإنفاق',
    'profile.vehicles': 'السيارات',
    'profile.bookings': 'الحجوزات',
    'profile.addFirstVehicle': 'أضف سيارتك الأولى',
    'profile.seedDemo': 'بيانات تجريبية',
    'profile.becomePartner': 'انضم كشريك',
    'home.locationError': 'تعذّر تحديد موقعك. يرجى تفعيل خدمات الموقع.',
    'home.geoError': 'متصفحك لا يدعم تحديد الموقع الجغرافي.',`;

lang = lang.replace("'general.reviews': 'reviews',", "'general.reviews': 'reviews'," + newEn);
lang = lang.replace("'general.reviews': 'تقييم',", "'general.reviews': 'تقييم'," + newAr);
writeFileSync(langPath, lang);
console.log('✅ LanguageContext.tsx');
console.log('\n🎉 Full Arabic coverage done!');
