import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';
import { ArrowRight, Clock, Mail, MapPin, Menu, X } from 'lucide-react';

const LANG_STORAGE_KEY = 'homebase-public-lang';

const LAYOUT_COPY = {
  en: {
    features: 'Features',
    pricing: 'Pricing',
    about: 'About',
    contact: 'Contact',
    login: 'Login',
    openWorkspace: 'Open Workspace',
    footerTagline:
      'Apartment management software for landlords and building committees in Bangladesh. Track flat rent, DESCO/DPDC meter bills, repairs, and tenant records in one place.',
    companyHeading: 'Company',
    platformHeading: 'Platform',
    contactHeading: 'Contact',
    aboutUs: 'About us',
    residentPortal: 'Resident Portal',
    liveDemo: 'Live Demo',
    superAdmin: 'Platform Admin',
    location: 'Dhaka, Bangladesh',
    hours: 'Sun–Thu · 10 AM – 7 PM',
    email: 'support@homebase.com.bd',
    contactLink: 'Send a message',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
  },
  bn: {
    features: 'সুবিধাসমূহ',
    pricing: 'প্যাকেজ',
    about: 'আমাদের সম্পর্কে',
    contact: 'যোগাযোগ',
    login: 'লগইন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    footerTagline:
      'বাংলাদেশের বাড়িওয়ালা ও ফ্ল্যাট মালিকদের জন্য অ্যাপার্টমেন্ট ম্যানেজমেন্ট সফটওয়্যার। মাসিক ভাড়া, বিদ্যুৎ মিটার বিল, মেরামত ও ভাড়াটিয়ার হিসাব রাখুন সহজেই।',
    companyHeading: 'প্রতিষ্ঠান',
    platformHeading: 'প্ল্যাটফর্ম',
    contactHeading: 'যোগাযোগ',
    aboutUs: 'আমাদের সম্পর্কে',
    residentPortal: 'ভাড়াটিয়া পোর্টাল',
    liveDemo: 'লাইভ ডেমো',
    superAdmin: 'সুপার অ্যাডমিন',
    location: 'ঢাকা, বাংলাদেশ',
    hours: 'রবি–বৃহঃ · সকাল ১০ – সন্ধ্যা ৭',
    email: 'support@homebase.com.bd',
    contactLink: 'বার্তা পাঠান',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
  },
};

export default function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch (_) {
      return 'en';
    }
  });

  const setLang = (nextLang) => {
    const valid = nextLang === 'bn' ? 'bn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, valid);
    } catch (_) {
      // ignore storage restrictions
    }
  };

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const t = LAYOUT_COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

  const navLinkClass = ({ isActive }) =>
    `text-[14px] px-3.5 py-2 rounded-xl transition-all duration-150 ${
      isActive
        ? 'bg-[#E4EEEA] text-[#123B36] font-semibold ring-1 ring-[#A9CDB8]'
        : 'text-[#425B57] font-medium hover:text-[#123B36] hover:bg-[#F2F7F5]'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `px-3.5 py-2.5 rounded-xl text-[14px] transition-colors ${
      isActive
        ? 'bg-[#E4EEEA] text-[#123B36] font-semibold ring-1 ring-[#A9CDB8]'
        : 'text-[#123B36] font-medium hover:bg-[#F2F7F5]'
    }`;

  return (
    <div
      className={`min-h-screen flex flex-col bg-white text-[#0C2522] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Sticky Translucent Topbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#D8E5DF] supports-[backdrop-filter]:bg-white/85">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <HomeBaseIcon size={30} />
            <span className="text-[18px] font-bold font-display tracking-[-0.02em] text-[#123B36] group-hover:text-[#3E8E7E] transition-colors">
              HomeBase
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <NavLink to="/features" className={navLinkClass}>
              {t.features}
            </NavLink>
            <NavLink to="/pricing" className={navLinkClass}>
              {t.pricing}
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              {t.about}
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              {t.contact}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center rounded-full border border-[#D8E5DF] bg-[#F7FAF8] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-full transition-all ${
                  lang === 'bn'
                    ? 'bg-[#123B36] text-white shadow-sm'
                    : 'text-[#425B57] hover:text-[#123B36]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full transition-all ${
                  lang === 'en'
                    ? 'bg-[#123B36] text-white shadow-sm'
                    : 'text-[#425B57] hover:text-[#123B36]'
                }`}
              >
                EN
              </button>
            </div>

            {isAuthenticated ? (
              <Link
                to={workspaceRoute}
                className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold shadow-sm transition-all active:scale-[0.99]"
              >
                {t.openWorkspace}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center h-10 px-4 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold shadow-sm transition-all active:scale-[0.99]"
              >
                {t.login}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D8E5DF] bg-white text-[#123B36] hover:bg-[#F2F7F5] transition-colors"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#D8E5DF] bg-white px-4 py-4 space-y-3 shadow-lg">
            <div className="flex flex-col gap-1">
              <NavLink to="/features" className={mobileLinkClass}>
                {t.features}
              </NavLink>
              <NavLink to="/pricing" className={mobileLinkClass}>
                {t.pricing}
              </NavLink>
              <NavLink to="/about" className={mobileLinkClass}>
                {t.about}
              </NavLink>
              <NavLink to="/contact" className={mobileLinkClass}>
                {t.contact}
              </NavLink>
            </div>
            <div className="pt-2 border-t border-[#D8E5DF]">
              {isAuthenticated ? (
                <Link
                  to={workspaceRoute}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold transition-colors"
                >
                  {t.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center h-10 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[13.5px] font-semibold transition-colors"
                >
                  {t.login}
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet context={{ lang, setLang }} />
      </main>

      {/* Dark Architectural Forest Footer (#123B36) */}
      <footer className="bg-[#123B36] text-white pt-16 pb-10 mt-auto border-t border-[#A9CDB8]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <HomeBaseIcon size={28} />
              <span className="text-[17px] font-bold font-display tracking-[-0.02em] text-white">
                HomeBase
              </span>
            </Link>
            <p className="text-[13.5px] text-[#C8DFD6] leading-relaxed">
              {t.footerTagline}
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
              {t.companyHeading}
            </div>
            <ul className="space-y-2.5 text-[13.5px] text-[#E4EEEA]">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t.aboutUs}
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-white transition-colors">
                  {t.features}
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-white transition-colors">
                  {t.pricing}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
              {t.platformHeading}
            </div>
            <ul className="space-y-2.5 text-[13.5px] text-[#E4EEEA]">
              <li>
                <Link
                  to="/w/md-azizul-haques-workspace/register"
                  className="hover:text-white transition-colors"
                >
                  {t.residentPortal}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  {t.liveDemo}
                </Link>
              </li>
              <li>
                <Link to="/super-admin/login" className="hover:text-white transition-colors">
                  {t.superAdmin}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
              {t.contactHeading}
            </div>
            <ul className="space-y-2.5 text-[13.5px] text-[#E4EEEA]">
              <li className="flex items-center gap-2.5">
                <MapPin className="h-3.5 w-3.5 text-[#A9CDB8] shrink-0" />
                <span>{t.location}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-3.5 w-3.5 text-[#A9CDB8] shrink-0" />
                <span>{t.hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 text-[#A9CDB8] shrink-0" />
                <a href={`mailto:${t.email}`} className="hover:text-white transition-colors">
                  {t.email}
                </a>
              </li>
              <li className="pt-1">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 text-[#A9CDB8] hover:text-white font-semibold transition-colors"
                >
                  {t.contactLink}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] text-[#A9CDB8]">
          <span>{t.copyright}</span>
          <span className="text-[12px]">Built for modern residential buildings in Bangladesh</span>
        </div>
      </footer>
    </div>
  );
}
