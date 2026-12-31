import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AlertCircle, ArrowLeft, Loader2, Lock, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';

export default function SuperAdminLoginPage() {
  const { login, logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bgFailed, setBgFailed] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'SUPER_ADMIN') {
      navigate('/super-admin', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role !== 'SUPER_ADMIN') {
        await logout();
        setError('Access denied: Super Admin credentials required');
        return;
      }
      navigate('/super-admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0E2620] flex flex-col items-center justify-center p-4 overflow-x-clip">
      {/* Full-Bleed Apartment Building Backdrop */}
      {!bgFailed && (
        <img
          src="/images/hero-dhaka-skyline.jpg"
          alt="Dhaka residential apartment buildings"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#0E2620]/70 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-[420px] space-y-5">
        {/* Crisp Elevated White Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-white/20 p-8">
          <div className="space-y-3 mb-7">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2.5">
                <HomeBaseIcon size={32} />
                <span className="text-[20px] font-bold tracking-tight text-[#0F172A]">
                  HomeBase
                </span>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#F3F4F6] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B5563]">
                Admin
              </span>
            </div>

            <div className="pt-1">
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                Admin Sign In
              </h1>
              <p className="text-sm text-[#4B5563] mt-1 leading-relaxed">
                Manage client workspaces and subscriptions.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 text-sm rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sa-email" className="text-xs font-medium text-[#374151]">
                Email address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] pointer-events-none" />
                <Input
                  id="sa-email"
                  type="email"
                  placeholder="superadmin@homebase.com.bd"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11 pl-10 bg-white border border-[#E5E7EB] focus:border-[#0E2620] focus-visible:ring-1 focus-visible:ring-[#0E2620] text-[#0F172A] placeholder:text-[#9CA3AF] rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-password" className="text-xs font-medium text-[#374151]">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] z-10 pointer-events-none" />
                <Input
                  id="sa-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11 pl-10 pr-10 bg-white border border-[#E5E7EB] focus:border-[#0E2620] focus-visible:ring-1 focus-visible:ring-[#0E2620] text-[#0F172A] placeholder:text-[#9CA3AF] rounded-xl"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0E2620] hover:bg-[#193B32] text-white font-semibold rounded-xl h-11 text-sm transition-colors disabled:opacity-60 mt-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>
        </div>

        {/* Subtle Back Link */}
        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to HomeBase</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
