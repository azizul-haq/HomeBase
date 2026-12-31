import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { Check, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  'Multi-building rent & metered utility ledger',
  'Verified NID onboarding with Workspace Join Codes',
  'Official PDF Invoices, Receipts & Lease Agreements',
];

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#081A15] via-[#0B221C] to-[#11332A] text-white flex-col justify-between p-10 xl:p-12 border-r border-white/10">
        <Link to="/" className="inline-flex items-center gap-3 w-fit">
          <HomeBaseIcon size={34} />
          <div>
            <div className="text-[18px] font-bold font-display tracking-[-0.02em] text-white leading-tight">
              HomeBase
            </div>
            <div className="text-[11.5px] text-[#8FB4A8] leading-tight">
              Property Management Platform
            </div>
          </div>
        </Link>

        <div className="max-w-md space-y-6 my-12">
          <div className="space-y-3">
            <h1 className="text-[32px] xl:text-[36px] font-bold font-display leading-[1.14] tracking-[-0.025em] text-white">
              Property operations, simplified for Bangladesh.
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#CBE0D9]">
              Manage residential buildings, metered utility billing, verified resident records, and printable PDF receipts from one structured workspace.
            </p>
          </div>

          <ul className="space-y-3 pt-2">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13.5px] text-[#E2F1EC]"
              >
                <span className="h-5 w-5 rounded-full bg-[#17CF97]/20 text-[#17CF97] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between gap-4 text-[12px] text-[#8FB4A8]">
          <span>© 2026 HomeBase · Dhaka</span>
          <Link
            to="/super-admin/login"
            className="text-[#CBE0D9] hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            Platform Super Admin
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col min-h-screen bg-[#F8FAFC]/40">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-5 py-3.5 bg-[#0B221C] text-white">
          <Link to="/" className="flex items-center gap-2.5">
            <HomeBaseIcon size={28} />
            <span className="text-[15px] font-bold font-display tracking-tight text-white">
              HomeBase
            </span>
          </Link>
          <Link to="/" className="text-[12px] font-medium text-[#CBE0D9] hover:text-white">
            Home
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[420px]">
            <Outlet />
          </div>
        </main>

        {/* Mobile Footer */}
        <footer className="lg:hidden px-6 py-4 border-t border-slate-200 flex items-center justify-between text-[11.5px] text-slate-500">
          <span>© 2026 HomeBase</span>
          <Link
            to="/super-admin/login"
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
          >
            Platform Super Admin
            <ArrowRight className="h-3 w-3" />
          </Link>
        </footer>
      </div>
    </div>
  );
}
