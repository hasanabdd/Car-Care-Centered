import { readFileSync, writeFileSync } from 'fs';

const base = '/Users/hasanabdallah/Desktop/car-care-centered/src';

const files = {
  lang: base + '/contexts/LanguageContext.tsx',
  addVehicle: base + '/features/profile/pages/AddVehicle.tsx',
  myVehicles: base + '/features/profile/pages/MyVehicles.tsx',
  editProfile: base + '/features/profile/pages/EditProfile.tsx',
  notifications: base + '/features/profile/pages/NotificationsSettings.tsx',
  support: base + '/features/profile/pages/Support.tsx',
  partner: base + '/features/profile/pages/PartnerOnboarding.tsx',
  centerDetails: base + '/features/centers/pages/CenterDetails.tsx',
  home: base + '/features/centers/pages/Home.tsx',
};

const addHook = (content, path) => {
  if (content.includes('useLanguage')) return content;
  const importLine = path.includes('profile') ? "import { useAuth }" : null;
  if (importLine && content.includes("import { useAuth }")) {
    content = content.replace(
      /import \{ useAuth \} from '\.\.\/\.\.\/\.\.\/contexts\/AuthContext';/,
      "import { useAuth } from '../../../contexts/AuthContext';\nimport { useLanguage } from '../../../contexts/LanguageContext';"
    );
  } else if (!content.includes('useLanguage')) {
    const firstImport = content.match(/^import .+$/m);
    if (firstImport) {
      const hookPath = path.includes('features/centers') ? '../../../contexts/LanguageContext' : '../../../contexts/LanguageContext';
      content = content.replace(firstImport[0], firstImport[0] + "\nimport { useLanguage } from '" + hookPath + "';");
    }
  }
  // Add t to component
  if (!content.includes('const { t }') && !content.includes('const {t}')) {
    content = content.replace(
      /const \w+ = \(\) => \{/,
      (m) => m + '\n  const { t } = useLanguage();'
    ).replace(
      /const \w+: React\.FC[^=]* = \([^)]*\) => \{/,
      (m) => m + '\n  const { t } = useLanguage();'
    );
  }
  return content;
};

// Add Vehicle
let av = readFileSync(files.addVehicle, 'utf8');
av = addHook(av, files.addVehicle);
av = av
  .split('>Add New Vehicle<').join('>{t("vehicle.addNew")}<')
  .split('>Save Vehicle<').join('>{t("vehicle.save")}<')
  .split("'NICKNAME (OPTIONAL)'").join("t('vehicle.nickname')")
  .split("'MAKE & MODEL'").join("t('vehicle.makeModel')")
  .split("'COLOR'").join("t('vehicle.color')")
  .split("'YEAR'").join("t('vehicle.year')")
  .split("'PLATE NUMBER (OPTIONAL)'").join("t('vehicle.plate')")
  .split('"NICKNAME (OPTIONAL)"').join('{t("vehicle.nickname")}')
  .split('"MAKE & MODEL"').join('{t("vehicle.makeModel")}')
  .split('"COLOR"').join('{t("vehicle.color")}')
  .split('"YEAR"').join('{t("vehicle.year")}')
  .split('"PLATE NUMBER (OPTIONAL)"').join('{t("vehicle.plate")}')
  .split('>Make<').join('>{t("vehicles.make")}<')
  .split('>Model<').join('>{t("vehicles.model")}<')
  .split('>Black<').join('>{t("vehicle.black")}<')
writeFileSync(files.addVehicle, av);
console.log('✅ AddVehicle.tsx');

// My Vehicles
let mv = readFileSync(files.myVehicles, 'utf8');
mv = addHook(mv, files.myVehicles);
mv = mv
  .split('>My Vehicles<').join('>{t("vehicles.title")}<')
  .split('>No vehicles added yet<').join('>{t("vehicles.empty")}<')
  .split('>Add your first car<').join('>{t("vehicles.addFirst")}<')
  .split('>Default<').join('>{t("vehicles.default")}<')
writeFileSync(files.myVehicles, mv);
console.log('✅ MyVehicles.tsx');

// Edit Profile
let ep = readFileSync(files.editProfile, 'utf8');
ep = addHook(ep, files.editProfile);
ep = ep
  .split('>Edit Profile<').join('>{t("profile.editProfile")}<')
  .split('>Save Changes<').join('>{t("profile.saveChanges")}<')
  .split('"FULL NAME"').join('{t("profile.fullName")}')
  .split('"EMAIL ADDRESS"').join('{t("profile.emailAddress")}')
  .split('"PHONE NUMBER"').join('{t("profile.phoneNumber")}')
  .split("'FULL NAME'").join("t('profile.fullName')")
  .split("'EMAIL ADDRESS'").join("t('profile.emailAddress')")
  .split("'PHONE NUMBER'").join("t('profile.phoneNumber')")
writeFileSync(files.editProfile, ep);
console.log('✅ EditProfile.tsx');

// Notifications
let notif = readFileSync(files.notifications, 'utf8');
notif = addHook(notif, files.notifications);
notif = notif
  .split('>Notifications<').join('>{t("notif.title")}<')
  .split('>Push Notifications<').join('>{t("notif.push")}<')
  .split('>Email Notifications<').join('>{t("notif.email")}<')
  .split('>SMS Notifications<').join('>{t("notif.sms")}<')
  .split('>WhatsApp Updates<').join('>{t("notif.whatsapp")}<')
  .split('>Promotions & Offers<').join('>{t("notif.promotions")}<')
  .split('>Booking Reminders<').join('>{t("notif.reminders")}<')
  .split('>Get notified about discounts and deals<').join('>{t("notif.promotionsDesc")}<')
  .split('>Receive alerts for upcoming appointments<').join('>{t("notif.remindersDesc")}<')
  .split('"CHANNELS"').join('{t("notif.channels")}')
  .split('"PREFERENCES"').join('{t("notif.preferences")}')
  .split("'CHANNELS'").join("t('notif.channels')")
  .split("'PREFERENCES'").join("t('notif.preferences')")
writeFileSync(files.notifications, notif);
console.log('✅ NotificationsSettings.tsx');

// Support
let sup = readFileSync(files.support, 'utf8');
sup = addHook(sup, files.support);
sup = sup
  .split('>Email Us<').join('>{t("support.email")}<')
  .split('>Call Us<').join('>{t("support.call")}<')
  .split('>Frequently Asked Questions<').join('>{t("support.faq")}<')
  .split('>Terms & Conditions<').join('>{t("support.terms")}<')
  .split('>How do I cancel a booking?<').join('>{t("support.q1")}<')
  .split('>What happens if I arrive late?<').join('>{t("support.q2")}<')
  .split('>Are the cleaning products safe for my car?<').join('>{t("support.q3")}<')
  .split('>Can I change the service type after booking?<').join('>{t("support.q4")}<')
writeFileSync(files.support, sup);
console.log('✅ Support.tsx');

// Partner Onboarding
let po = readFileSync(files.partner, 'utf8');
po = addHook(po, files.partner);
po = po
  .split('>Partner Onboarding<').join('>{t("partner.title")}<')
  .split(">Join Amman's premium car care network<").join('>{t("partner.subtitle")}<')
  .split('>Business Information<').join('>{t("partner.bizInfo")}<')
  .split('>Location<').join('>{t("partner.location")}<')
  .split('>Services & Details<').join('>{t("partner.services")}<')
  .split('"CENTER NAME"').join('{t("partner.centerName")}')
  .split('"PHONE NUMBER"').join('{t("profile.phoneNumber")}')
  .split('"OWNER NAME"').join('{t("partner.ownerName")}')
  .split('"EMAIL ADDRESS"').join('{t("profile.emailAddress")}')
  .split('"ADDRESS / AREA"').join('{t("partner.address")}')
  .split('"CITY"').join('{t("partner.city")}')
  .split('"MAIN SERVICES"').join('{t("partner.mainServices")}')
  .split('"SHORT DESCRIPTION"').join('{t("partner.description")}')
  .split("'CENTER NAME'").join("t('partner.centerName')")
  .split("'OWNER NAME'").join("t('partner.ownerName')")
writeFileSync(files.partner, po);
console.log('✅ PartnerOnboarding.tsx');

// Home — remaining English
let home = readFileSync(files.home, 'utf8');
if (!home.includes('useLanguage')) {
  home = home.replace(
    /import { useAuth } from '\.\.\/\.\.\/\.\.\/contexts\/AuthContext';/,
    "import { useAuth } from '../../../contexts/AuthContext';\nimport { useLanguage } from '../../../contexts/LanguageContext';"
  );
  home = home.replace(
    /const { user, profile, isDemoMode } = useAuth\(\);/,
    "const { user, profile, isDemoMode } = useAuth();\n  const { t } = useLanguage();"
  );
}
home = home
  .split('>Trending This Week<').join('>{t("home.trending")}<')
  .split('>Top Rated Near You<').join('>{t("home.topRated")}<')
  .split('>Add New<').join('>{t("home.addNew")}<')
  .split('>Become a Partner<').join('>{t("profile.becomePartner")}<')
writeFileSync(files.home, home);
console.log('✅ Home.tsx extras');

// Update LanguageContext with all new keys
let lang = readFileSync(files.lang, 'utf8');
const enKeys = `
    'vehicle.addNew': 'Add New Vehicle',
    'vehicle.save': 'Save Vehicle',
    'vehicle.nickname': 'NICKNAME (OPTIONAL)',
    'vehicle.makeModel': 'MAKE & MODEL',
    'vehicle.color': 'COLOR',
    'vehicle.year': 'YEAR',
    'vehicle.plate': 'PLATE NUMBER (OPTIONAL)',
    'vehicle.black': 'Black',
    'vehicles.empty': 'No vehicles added yet',
    'vehicles.addFirst': 'Add your first car',
    'profile.saveChanges': 'Save Changes',
    'profile.fullName': 'FULL NAME',
    'profile.emailAddress': 'EMAIL ADDRESS',
    'profile.phoneNumber': 'PHONE NUMBER',
    'notif.title': 'Notifications',
    'notif.channels': 'CHANNELS',
    'notif.preferences': 'PREFERENCES',
    'notif.push': 'Push Notifications',
    'notif.email': 'Email Notifications',
    'notif.sms': 'SMS Notifications',
    'notif.whatsapp': 'WhatsApp Updates',
    'notif.promotions': 'Promotions & Offers',
    'notif.reminders': 'Booking Reminders',
    'notif.promotionsDesc': 'Get notified about discounts and deals',
    'notif.remindersDesc': 'Receive alerts for upcoming appointments',
    'support.email': 'Email Us',
    'support.call': 'Call Us',
    'support.faq': 'Frequently Asked Questions',
    'support.terms': 'Terms & Conditions',
    'support.q1': 'How do I cancel a booking?',
    'support.q2': 'What happens if I arrive late?',
    'support.q3': 'Are the cleaning products safe for my car?',
    'support.q4': 'Can I change the service type after booking?',
    'partner.title': 'Partner Onboarding',
    'partner.subtitle': "Join Amman's premium car care network",
    'partner.bizInfo': 'Business Information',
    'partner.location': 'Location',
    'partner.services': 'Services & Details',
    'partner.centerName': 'CENTER NAME',
    'partner.ownerName': 'OWNER NAME',
    'partner.address': 'ADDRESS / AREA',
    'partner.city': 'CITY',
    'partner.mainServices': 'MAIN SERVICES',
    'partner.description': 'SHORT DESCRIPTION',
    'home.trending': 'Trending This Week',
    'home.topRated': 'Top Rated Near You',
    'home.addNew': 'Add New',`;

const arKeys = `
    'vehicle.addNew': 'إضافة سيارة جديدة',
    'vehicle.save': 'حفظ السيارة',
    'vehicle.nickname': 'الاسم المختصر (اختياري)',
    'vehicle.makeModel': 'الماركة والموديل',
    'vehicle.color': 'اللون',
    'vehicle.year': 'السنة',
    'vehicle.plate': 'رقم اللوحة (اختياري)',
    'vehicle.black': 'أسود',
    'vehicles.empty': 'لا توجد سيارات مضافة بعد',
    'vehicles.addFirst': 'أضف سيارتك الأولى',
    'profile.saveChanges': 'حفظ التغييرات',
    'profile.fullName': 'الاسم الكامل',
    'profile.emailAddress': 'البريد الإلكتروني',
    'profile.phoneNumber': 'رقم الهاتف',
    'notif.title': 'الإشعارات',
    'notif.channels': 'القنوات',
    'notif.preferences': 'التفضيلات',
    'notif.push': 'إشعارات الجهاز',
    'notif.email': 'إشعارات البريد',
    'notif.sms': 'إشعارات الرسائل',
    'notif.whatsapp': 'تحديثات واتساب',
    'notif.promotions': 'العروض والخصومات',
    'notif.reminders': 'تذكيرات الحجز',
    'notif.promotionsDesc': 'احصل على إشعارات بالخصومات والعروض',
    'notif.remindersDesc': 'تلقّ تنبيهات بالمواعيد القادمة',
    'support.email': 'راسلنا',
    'support.call': 'اتصل بنا',
    'support.faq': 'الأسئلة الشائعة',
    'support.terms': 'الشروط والأحكام',
    'support.q1': 'كيف أتلغي حجزي؟',
    'support.q2': 'ماذا يحدث إذا تأخرت؟',
    'support.q3': 'هل منتجات التنظيف آمنة على سيارتي؟',
    'support.q4': 'هل يمكنني تغيير نوع الخدمة بعد الحجز؟',
    'partner.title': 'انضم كشريك',
    'partner.subtitle': 'انضم إلى شبكة عمّان للعناية بالسيارات',
    'partner.bizInfo': 'معلومات الشركة',
    'partner.location': 'الموقع',
    'partner.services': 'الخدمات والتفاصيل',
    'partner.centerName': 'اسم المركز',
    'partner.ownerName': 'اسم المالك',
    'partner.address': 'العنوان / المنطقة',
    'partner.city': 'المدينة',
    'partner.mainServices': 'الخدمات الرئيسية',
    'partner.description': 'وصف مختصر',
    'home.trending': 'الأكثر رواجاً هذا الأسبوع',
    'home.topRated': 'الأعلى تقييماً بالقرب منك',
    'home.addNew': 'إضافة جديد',`;

lang = lang.replace("'general.reviews': 'reviews',", "'general.reviews': 'reviews'," + enKeys);
lang = lang.replace("'general.reviews': 'تقييم',", "'general.reviews': 'تقييم'," + arKeys);
writeFileSync(files.lang, lang);
console.log('✅ LanguageContext.tsx updated');
console.log('\n🎉 All 7 pages translated!');
