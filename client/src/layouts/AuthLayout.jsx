import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import { Check, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  'Monthly house rent, DESCO/DPDC sub-meters, Titas gas & WASA',
  'Tenant NID verification with private Building Join Codes & QR',
  'Printable PDF invoices, money receipts, and lease agreements',
];

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white text-[#0C2522]">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#0C2522] via-[#123B36] to-[#1B5149] text-white flex-col justify-between p-10 xl:p-12 border-r border-[#A9CDB8]/15">
        <Link to="/" className="inline-flex items-center gap-3 w-fit">
          <HomeBaseIcon size={34} />
          <div>
            <div className="text-[18px] font-bold font-display tracking-[-0.02em] text-white leading-tight">
              HomeBase
            </div>
            <div className="text-[11.5px] text-[#A9CDB8] leading-tight">
              Apartment Management · Bangladesh
            </div>
          </div>
        </Link>

        <div className="max-w-md space-y-6 my-8">
          <div className="rounded-2xl overflow-hidden border border-[#A9CDB8]/25 shadow-lg aspect-[16/9] bg-[#0C2522]">
            <img
              src={BD_APARTMENT_IMAGES.modernLobby.src}
              alt={BD_APARTMENT_IMAGES.modernLobby.alt}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-[28px] xl:text-[32px] font-bold font-display leading-[1.16] tracking-[-0.025em] text-white">
              Clear monthly rent and building records for Bangladesh.
            </h1>
            <p className="text-[14px] leading-relaxed text-[#D8E7E1]">
              Manage residential flats, utility meter billing, verified tenant profiles, and printable PDF receipts in one place.
            </p>
          </div>

          <ul className="space-y-2.5">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13.5px] text-[#E4EEEA]"
              >
                <span className="h-5 w-5 rounded-full bg-[#3E8E7E]/30 border border-[#A9CDB8]/40 text-[#A9CDB8] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-5 border-t border-white/15 flex items-center justify-between gap-4 text-[12px] text-[#A9CDB8]">
          <span>© 2026 HomeBase · Dhaka</span>
          <Link
            to="/super-admin/login"
            className="text-[#E4EEEA] hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            Platform Super Admin
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col min-h-screen bg-[#F7FAF8]">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-5 py-3.5 bg-[#123B36] text-white">
          <Link to="/" className="flex items-center gap-2.5">
            <HomeBaseIcon size={28} />
            <span className="text-[15px] font-bold font-display tracking-tight text-white">
              HomeBase
            </span>
          </Link>
          <Link to="/" className="text-[12.5px] font-medium text-[#E4EEEA] hover:text-white">
            Home
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[430px] rounded-2xl bg-white border border-[#D8E5DF] p-6 sm:p-8 shadow-card">
            <Outlet />
          </div>
        </main>

        {/* Mobile Footer */}
        <footer className="lg:hidden px-6 py-4 border-t border-[#D8E5DF] bg-white flex items-center justify-between text-[11.5px] text-[#5F7B75]">
          <span>© 2026 HomeBase</span>
          <Link
            to="/super-admin/login"
            className="inline-flex items-center gap-1 text-[#425B57] hover:text-[#123B36]"
          >
            Platform Super Admin
            <ArrowRight className="h-3 w-3" />
          </Link>
        </footer>
      </div>
    </div>
  );
}
