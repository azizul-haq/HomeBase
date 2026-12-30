import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';
import { ArrowRight, Menu, X } from 'lucide-react';

const LANG_STORAGE_KEY = 'homebase-public-lang';

const LAYOUT_COPY = {
  en: {
    features: 'Features',
    pricing: 'Pricing',
    about: 'About',
    contact: 'Contact',
    signIn: 'Sign In',
    getStarted: 'Get Started',
    openWorkspace: 'Open Workspace',
    footerTagline: 'Calm residential building management for apartment owners in Bangladesh.',
    productHeading: 'Product',
    accessHeading: 'Access',
    home: 'Home',
    residentJoin: 'Resident Join',
    superAdmin: 'Platform Admin',
    copyright: '© 2026 HomeBase · Dhaka, Bangladesh',
  },
  bn: {
    features: 'সুবিধাসমূহ',
    pricing: 'প্যাকেজ',
    about: 'আমাদের সম্পর্কে',
    contact: 'যোগাযোগ',
    signIn: 'লগইন',
    getStarted: 'শুরু করুন',
    openWorkspace: 'ড্যাশবোর্ডে যান',
    footerTagline: 'বাংলাদেশের আবাসিক ভবন মালিকদের জন্য সহজ ও নির্ভরযোগ্য পরিচালনা ব্যবস্থা।',
    productHeading: 'প্ল্যাটফর্ম',
    accessHeading: 'অ্যাক্সেস',
    home: 'হোম',
    residentJoin: 'ভাড়াটিয়া যোগ',
    superAdmin: 'সুপার অ্যাডমিন',
    copyright: '© ২০২৬ HomeBase · ঢাকা, বাংলাদেশ',
  },
};

export default function PublicLayout() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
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
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash]);

  const t = LAYOUT_COPY[lang];
  const workspaceRoute = getDefaultRouteForUser(user);

  const handlePricingClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById('pricing');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    navigate('/#pricing');
  };

  const navLinkClass = ({ isActive }) =>
    `text-[14px] font-medium transition-colors ${
      isActive ? 'text-[#147A6E] font-semibold' : 'text-[#334155] hover:text-[#147A6E]'
    }`;

  const isPricingActive = location.pathname === '/' && location.hash === '#pricing';

  return (
    <div
      className={`min-h-screen flex flex-col bg-white text-[#0F172A] overflow-x-clip ${
        lang === 'bn' ? "font-['Hind_Siliguri',sans-serif]" : ''
      }`}
    >
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <HomeBaseIcon size={30} />
            <span className="text-[17px] font-bold tracking-tight text-[#0F172A]">HomeBase</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <NavLink to="/features" className={navLinkClass}>
              {t.features}
            </NavLink>
            <a
              href="/#pricing"
              onClick={handlePricingClick}
              className={`text-[14px] font-medium transition-colors ${
                isPricingActive
                  ? 'text-[#147A6E] font-semibold'
                  : 'text-[#334155] hover:text-[#147A6E]'
              }`}
            >
              {t.pricing}
            </a>
            <NavLink to="/about" className={navLinkClass}>
              {t.about}
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              {t.contact}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  lang === 'en'
                    ? 'bg-[#122D2D] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  lang === 'bn'
                    ? 'bg-[#122D2D] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                বাং
              </button>
            </div>

            {isAuthenticated ? (
              <Link
                to={workspaceRoute}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13.5px] font-semibold transition-colors"
              >
                {t.openWorkspace}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center h-9 px-3.5 rounded-xl border border-[#CBD5E1] text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  {t.signIn}
                </Link>
                <Link
                  to="/contact"
                  className="hidden sm:inline-flex items-center h-9 px-4 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[13.5px] font-semibold transition-colors"
                >
                  {t.getStarted}
                </Link>
              </>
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
              <NavLink
                to="/features"
                className={({ isActive }) =>
                  `px-2 py-2 rounded-lg text-[14px] font-medium ${
                    isActive
                      ? 'bg-[#F8FAFC] text-[#147A6E] font-semibold'
                      : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`
                }
              >
                {t.features}
              </NavLink>
              <a
                href="/#pricing"
                onClick={handlePricingClick}
                className="px-2 py-2 rounded-lg text-[14px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                {t.pricing}
              </a>
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  `px-2 py-2 rounded-lg text-[14px] font-medium ${
                    isActive
                      ? 'bg-[#F8FAFC] text-[#147A6E] font-semibold'
                      : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`
                }
              >
                {t.about}
              </NavLink>
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  `px-2 py-2 rounded-lg text-[14px] font-medium ${
                    isActive
                      ? 'bg-[#F8FAFC] text-[#147A6E] font-semibold'
                      : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`
                }
              >
                {t.contact}
              </NavLink>
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] flex gap-2">
              {isAuthenticated ? (
                <Link
                  to={workspaceRoute}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#147A6E] text-white text-[13.5px] font-semibold"
                >
                  {t.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex-1 inline-flex items-center justify-center h-10 rounded-xl border border-[#CBD5E1] text-[13.5px] font-semibold text-[#0F172A]"
                  >
                    {t.signIn}
                  </Link>
                  <Link
                    to="/contact"
                    className="flex-1 inline-flex items-center justify-center h-10 rounded-xl bg-[#147A6E] text-white text-[13.5px] font-semibold"
                  >
                    {t.getStarted}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Public Content */}
      <main className="flex-1">
        <Outlet context={{ lang, setLang }} />
      </main>

      {/* Minimal 3-Column Footer */}
      <footer className="bg-[#122D2D] text-white py-12 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <HomeBaseIcon size={28} />
              <span className="text-[16px] font-bold">HomeBase</span>
            </div>
            <p className="text-[13.5px] text-[#D1E5E4] leading-relaxed max-w-xs">
              {t.footerTagline}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="text-[13px] font-semibold text-white">{t.productHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  {t.home}
                </Link>
              </li>
              <li>
                <Link to="/features" className="hover:text-white transition-colors">
                  {t.features}
                </Link>
              </li>
              <li>
                <a
                  href="/#pricing"
                  onClick={handlePricingClick}
                  className="hover:text-white transition-colors"
                >
                  {t.pricing}
                </a>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t.about}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-[13px] font-semibold text-white">{t.accessHeading}</div>
            <ul className="space-y-2 text-[13.5px] text-[#D1E5E4]">
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  {t.contact}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  {t.residentJoin}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  {t.signIn}
                </Link>
              </li>
              <li>
                <Link to="/super-admin/login" className="hover:text-white transition-colors">
                  {t.superAdmin}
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
