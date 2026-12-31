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
      'Your building’s digital co-pilot. Manage monthly rent, utility meters, repairs, and residents in one calm workspace.',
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
      'আপনার ভবনের ডিজিটাল সহযোগী। মাসিক ভাড়া, মিটার বিল, মেরামত ও ভাড়াটিয়া পরিচালনা করুন এক জায়গায়।',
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
    `text-[14px] px-3.5 py-2 rounded-lg transition-colors ${
      isActive
        ? 'bg-[#E4FA94] text-[#0E2620] font-semibold'
        : 'text-[#334155] font-medium hover:text-[#0F766E] hover:bg-[#F3F4F6]/50'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `px-3 py-2.5 rounded-lg text-[14px] transition-colors ${
      isActive
        ? 'bg-[#E4FA94] text-[#0E2620] font-semibold'
        : 'text-[#0F172A] font-medium hover:bg-[#F8FAFC]'
    }`;

  return (
    <div
      className={`min-h-screen flex flex-col bg-white text-[#0F172A] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Sticky White Topbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon size={30} />
            <span className="text-[17px] font-bold tracking-tight text-[#0F172A]">HomeBase</span>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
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
              className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === 'bn'
                    ? 'bg-[#0E2620] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-full transition-colors ${
                  lang === 'en'
                    ? 'bg-[#0E2620] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                EN
              </button>
            </div>

            {isAuthenticated ? (
              <Link
                to={workspaceRoute}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0E2620] hover:bg-[#173B32] text-white text-[13.5px] font-semibold transition-colors"
              >
                {t.openWorkspace}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center h-9 px-4 rounded-xl bg-[#0E2620] hover:bg-[#173B32] text-white text-[13.5px] font-semibold transition-colors"
              >
                {t.login}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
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
            <div className="pt-2 border-t border-[#E2E8F0]">
              {isAuthenticated ? (
                <Link
                  to={workspaceRoute}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#0E2620] text-white text-[13.5px] font-semibold"
                >
                  {t.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center h-10 rounded-xl bg-[#0E2620] text-white text-[13.5px] font-semibold"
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

      {/* Dark Executive Teal 4-Column Footer */}
      <footer className="bg-[#0E2620] text-white py-14 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon size={28} />
              <span className="text-[16px] font-bold">HomeBase</span>
            </div>
            <p className="text-[13.5px] text-[#D1E5E4] leading-relaxed">
              {t.footerTagline}
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-[13px] font-semibold text-white">{t.companyHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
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

          <div className="space-y-3">
            <div className="text-[13px] font-semibold text-white">{t.platformHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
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

          <div className="space-y-3">
            <div className="text-[13px] font-semibold text-white">{t.contactHeading}</div>
            <ul className="space-y-2.5 text-[13.5px] text-[#D1E5E4]">
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <span>{t.location}</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <span>{t.hours}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#17CF97] shrink-0" />
                <a href={`mailto:${t.email}`} className="hover:text-white transition-colors">
                  {t.email}
                </a>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1 text-[#17CF97] hover:underline font-medium"
                >
                  {t.contactLink}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-white/15 text-[12.5px] text-[#D1E5E4]">
          {t.copyright}
        </div>
      </footer>
    </div>
  );
}
