import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import { getDefaultRouteForUser } from '@/lib/utils';
import { ArrowLeft, LayoutDashboard } from 'lucide-react';

export default function NotFoundPage() {
  const { isAuthenticated, user } = useAuth();
  const showDashboardCta = Boolean(isAuthenticated && user?.role);
  const dashboardRoute = showDashboardCta ? getDefaultRouteForUser(user) : '/';

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6 text-[#0F172A]">
      <div className="w-full max-w-[440px] bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.05)] p-8 text-center space-y-5">
        <div className="mx-auto inline-flex items-center justify-center h-12 w-12 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB]">
          <HomeBaseIcon size={28} />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-[#E4FA94] px-3 py-0.5 text-[11px] font-bold tracking-wider uppercase text-[#0B0F19]">
            404 · Page Not Found
          </span>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            We could not find that page
          </h1>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            The link may be outdated or the page you are looking for does not exist.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#0E2620] hover:bg-[#193B32] text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>

          {showDashboardCta && (
            <Link
              to={dashboardRoute}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#0F172A] text-sm font-semibold transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Go to Dashboard</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
