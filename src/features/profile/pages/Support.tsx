import React, { useState } from 'react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Phone, Mail, HelpCircle, ChevronDown, Shield, FileText } from 'lucide-react';
import Layout from '../../../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';
import { LegalDialog } from '../../../components/ui/legal-dialog';

type LegalType = 'terms-conditions' | 'privacy' | 'service-terms' | null;

const LEGAL_CONTENT: Record<
  'terms-conditions' | 'privacy' | 'service-terms',
  { title: string; sections: { title: string; body: string }[] }
> = {
  'terms-conditions': {
    title: 'Terms & Conditions',
    sections: [
      { title: '1. Introduction and Acceptance', body: 'Welcome to Car Care Centered. These Terms and Conditions govern your use of our application and services in the Hashemite Kingdom of Jordan. By accessing or using our platform, you agree to be bound by these terms, which comply with the Jordanian Electronic Transactions Law No. 15 of 2015 and the Consumer Protection Law No. 7 of 2017.' },
      { title: '2. Service Provision and Liability', body: 'Car Care Centered acts as an intermediary platform connecting vehicle owners with independent car care service providers ("Centers"). We do not directly provide car care services and are not liable for the quality, safety, or legality of the services provided by the Centers. Any disputes regarding service quality or damage to vehicles must be resolved directly with the respective Center, subject to the Jordanian Civil Code.' },
      { title: '3. Booking and Cancellations', body: 'Bookings are subject to availability and confirmation by the Center. Users may cancel bookings up to 2 hours before the scheduled time without penalty. Repeated no-shows may result in account suspension.' },
      { title: '4. Data Protection and Privacy', body: 'We collect and process your personal data in accordance with our Privacy Policy and the Jordanian Cybercrime Law No. 27 of 2015. We implement appropriate technical and organizational measures to protect your data against unauthorized access or disclosure.' },
      { title: '5. Governing Law and Jurisdiction', body: 'These Terms and Conditions shall be governed by and construed in accordance with the laws of the Hashemite Kingdom of Jordan. Any disputes arising from or in connection with these terms shall be subject to the exclusive jurisdiction of the Courts of Central Amman.' },
      { title: '6. Amendments', body: 'We reserve the right to modify these terms at any time. Continued use of the application following any changes constitutes acceptance of the new terms.' },
    ],
  },
  'privacy': {
    title: 'Privacy Policy',
    sections: [
      { title: 'Information We Collect', body: 'We collect information you provide when creating an account (name, email, phone number), booking services (vehicle details, selected services, appointment times), and interacting with the platform. We also collect usage data such as pages visited and actions taken within the app.' },
      { title: 'How We Use Your Information', body: 'Your information is used to process and confirm bookings, communicate appointment details and reminders, personalise your experience, improve our platform, and send you relevant updates about your bookings or account. We do not sell your personal data to third parties.' },
      { title: 'Data Sharing', body: 'We share your booking details (name, vehicle info, selected service) with the car care center you book with — solely to fulfill your appointment. We use Firebase (Google) for authentication and database services, and they process data in accordance with their privacy policy.' },
      { title: 'Data Retention', body: 'We retain your account and booking data for as long as your account is active or as needed to provide our services. You may request deletion of your account and associated data at any time by contacting us.' },
      { title: 'Your Rights', body: 'You have the right to access, correct, or delete your personal data. You may also opt out of non-essential communications at any time through your profile notification settings.' },
      { title: 'Contact', body: 'For any privacy-related questions or requests, contact us at hasannazeeh321@gmail.com or via WhatsApp at +962 79 160 3083.' },
    ],
  },
  'service-terms': {
    title: 'Terms of Service',
    sections: [
      { title: 'Acceptance of Terms', body: 'By accessing or using Car Care Centered, you agree to be bound by these Terms of Service. If you do not agree, please do not use the platform.' },
      { title: 'Bookings & Appointments', body: "When you book a service through our platform, you are entering into a service agreement with the selected car care center. Car Care Centered acts as an intermediary marketplace. Please arrive on time for your appointment. Late arrivals may result in shortened service time or cancellation at the center's discretion." },
      { title: 'Cancellations & Rescheduling', body: "You may cancel or reschedule a booking up to 2 hours before the scheduled appointment time. Cancellations within 2 hours of the appointment are subject to the individual center's cancellation policy. Car Care Centered is not liable for any charges imposed by the service center." },
      { title: 'Service Quality', body: 'While we vet every partner center before listing them on our platform, Car Care Centered does not directly perform any car care services. If you are unsatisfied with a service, please contact us and we will work with the center to resolve the issue.' },
      { title: 'User Responsibilities', body: 'You are responsible for providing accurate vehicle information when booking. You must ensure your vehicle is accessible and available at the agreed time. Any damage caused by inaccurate information provided by the user is not the responsibility of Car Care Centered.' },
      { title: 'Limitation of Liability', body: 'Car Care Centered is not liable for any direct or indirect damages arising from the use of our platform or services provided by partner centers beyond the amount paid for the booking in question.' },
      { title: 'Changes to Terms', body: 'We reserve the right to update these terms at any time. Continued use of the platform after changes constitutes acceptance of the new terms. We will notify users of significant changes via email or in-app notification.' },
      { title: 'Contact', body: 'For any questions about these terms, reach us at hasannazeeh321@gmail.com or +962 79 160 3083.' },
    ],
  },
};

const Support = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [legalModal, setLegalModal] = useState<LegalType>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    { q: t('support.faq1q'), a: t('support.faq1a') },
    { q: t('support.faq2q'), a: t('support.faq2a') },
    { q: t('support.faq4q'), a: t('support.faq4a') },
  ];

  const contacts = [
    { icon: Phone, label: t('support.call'), color: '#8B7355', bg: 'rgba(139,115,85,0.1)', border: 'rgba(139,115,85,0.2)', href: 'tel:+962791603083' },
    { icon: Mail, label: t('support.email'), color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)', border: 'rgba(107,139,94,0.2)', href: 'mailto:support@carcare.com' },
  ];

  const legalItems: { key: 'terms-conditions' | 'privacy' | 'service-terms'; icon: React.ElementType; label: string; color: string; bg: string }[] = [
    { key: 'terms-conditions', icon: HelpCircle, label: t('support.terms'), color: '#8B7355', bg: 'rgba(139,115,85,0.1)' },
    { key: 'privacy', icon: Shield, label: 'Privacy Policy', color: '#6B8B5E', bg: 'rgba(107,139,94,0.1)' },
    { key: 'service-terms', icon: FileText, label: 'Terms of Service', color: '#8B7355', bg: 'rgba(139,115,85,0.08)' },
  ];

  return (
    <Layout>
      <div className="pb-8">

        {/* Header */}
        <div className="relative overflow-hidden px-5 pt-8 pb-6"
          style={{ background: 'linear-gradient(135deg, #EAE4D8 0%, #F0EBE1 100%)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.12), transparent)', filter: 'blur(40px)' }} />
          <motion.div className="relative z-10 flex items-center gap-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <motion.button onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-2xl flex items-center justify-center warm-card"
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <ChevronLeft className="w-5 h-5" style={{ color: '#1C1A17' }} />
            </motion.button>
            <h1 className="font-display text-2xl font-light"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              {t('profile.support')}
            </h1>
          </motion.div>
        </div>

        <div className="px-5 space-y-5 mt-2">

          {/* Hero banner */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="relative overflow-hidden rounded-3xl p-6"
            style={{ background: 'rgba(139,115,85,0.07)', border: '1px solid rgba(139,115,85,0.15)' }}>
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(139,115,85,0.08), transparent)', filter: 'blur(20px)' }} />
            <span className="text-4xl block mb-3">🛠️</span>
            <h2 className="font-display text-xl font-light mb-1"
              style={{ color: '#1C1A17', fontFamily: 'Cormorant Garamond, Georgia, serif' }}>
              {t('support.howHelp')}
            </h2>
            <p className="text-sm" style={{ color: 'rgba(28,26,23,0.5)' }}>{t('support.helpDesc')}</p>
          </motion.div>

          {/* Contact options */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="grid grid-cols-2 gap-3">
            {contacts.map((c, i) => (
              <motion.a key={i} href={c.href}
                className="flex flex-col items-center gap-3 p-5 rounded-3xl"
                style={{ background: c.bg, border: `1px solid ${c.border}` }}
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: 'rgba(28,26,23,0.05)' }}>
                  <c.icon className="w-6 h-6" style={{ color: c.color }} />
                </div>
                <span className="font-semibold text-sm" style={{ color: '#1C1A17' }}>{c.label}</span>
              </motion.a>
            ))}
          </motion.div>

          {/* FAQ */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-3 ml-1"
              style={{ color: 'rgba(28,26,23,0.3)' }}>{t('support.faq')}</p>
            <div className="space-y-2">
              {faqs.map((faq, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.04 }}
                  className="rounded-2xl overflow-hidden"
                  style={{ border: '1px solid rgba(28,26,23,0.09)' }}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between p-4 text-left"
                    style={{ background: openFaq === i ? 'rgba(139,115,85,0.07)' : '#F5F1EB' }}>
                    <span className="font-semibold text-sm pr-4" style={{ color: '#1C1A17' }}>{faq.q}</span>
                    <motion.div animate={{ rotate: openFaq === i ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex-shrink-0">
                      <ChevronDown className="w-4 h-4" style={{ color: 'rgba(28,26,23,0.35)' }} />
                    </motion.div>
                  </button>
                  <AnimatePresence>
                    {openFaq === i && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                        className="overflow-hidden">
                        <p className="px-4 pb-4 text-xs leading-relaxed"
                          style={{ color: 'rgba(28,26,23,0.5)', borderTop: '1px solid rgba(28,26,23,0.07)' }}>
                          <span className="block pt-3">{faq.a}</span>
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Legal documents */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-3 ml-1"
              style={{ color: 'rgba(28,26,23,0.3)' }}>Legal</p>
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(28,26,23,0.09)' }}>
              {legalItems.map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.button key={item.key}
                    onClick={() => setLegalModal(item.key)}
                    className="w-full flex items-center gap-3 p-4 text-left"
                    style={{
                      background: i % 2 === 0 ? '#F5F1EB' : 'rgba(234,228,216,0.5)',
                      borderBottom: i < legalItems.length - 1 ? '1px solid rgba(28,26,23,0.06)' : 'none',
                    }}
                    whileHover={{ background: 'rgba(139,115,85,0.06)' }}
                    whileTap={{ scale: 0.99 }}>
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: item.bg }}>
                      <Icon className="w-4 h-4" style={{ color: item.color }} />
                    </div>
                    <span className="flex-1 font-semibold text-sm" style={{ color: '#1C1A17' }}>{item.label}</span>
                    <ChevronDown className="w-4 h-4 -rotate-90" style={{ color: 'rgba(28,26,23,0.2)' }} />
                  </motion.button>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* Legal dialog — shared for all 3 documents */}
      {legalModal && (
        <LegalDialog
          open={!!legalModal}
          onOpenChange={(open) => { if (!open) setLegalModal(null); }}
          title={LEGAL_CONTENT[legalModal].title}
          sections={LEGAL_CONTENT[legalModal].sections}
        />
      )}
    </Layout>
  );
};

export default Support;
