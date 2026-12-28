import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F8]">
      <header className="h-[58px] flex justify-between items-center px-6 border-b border-[#234949] bg-[#122D2D] text-white">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#DF7B22] flex items-center justify-center shrink-0">
            <Home className="h-4 w-4 text-white" strokeWidth={2.3} />
          </div>
          <div>
            <div className="text-[14px] font-bold text-white leading-tight">HomeBase</div>
            <div className="text-[10px] text-[#84A7A7] leading-tight">
              Apartment Management System
            </div>
          </div>
        </Link>
        <span className="text-[11px] font-medium text-[#C2D8D8] hidden sm:inline">
          Executive Property Platform
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          <Outlet />
        </div>
      </main>

      <footer className="py-3.5 text-center text-[11px] text-[#64748B] border-t border-[#E5EAEB] bg-white">
        HomeBase · Apartment Management System
      </footer>
    </div>
  );
}
