import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import { AlertCircle, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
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
    <div className="relative min-h-screen w-full flex flex-col bg-[#0C2522] text-[#0C2522] overflow-x-clip">
      {/* Full-Width Original Dhaka Skyline Backdrop */}
      {!bgFailed && (
        <img
          src={BD_APARTMENT_IMAGES.dhakaSkyline.src}
          alt={BD_APARTMENT_IMAGES.dhakaSkyline.alt}
          onError={() => setBgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
      )}
      {/* Light-touch directional scrim: readable left copy, crystal-clear skyline */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-r from-[#071815]/75 via-[#091F1C]/35 to-transparent pointer-events-none"
      />

      {/* Minimal Top Bar: Logo Icon Only */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 flex items-center">
        <Link
          to="/"
          aria-label="HomeBase Home"
          className="inline-flex items-center justify-center rounded-xl bg-[#0C2522]/70 backdrop-blur-md border border-white/15 p-2 hover:bg-[#123B36]/90 transition-colors"
        >
          <HomeBaseIcon size={28} />
        </Link>
      </header>

      {/* Main Split Content — Minimal & Zero-Scroll */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Side: Clean h1 & h2 Only */}
          <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-center space-y-3 text-white pr-4 max-w-lg">
            <h1 className="text-[34px] xl:text-[40px] font-extrabold font-display tracking-[-0.03em] leading-[1.12] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              Platform control for every building.
            </h1>
            <h2 className="text-[15.5px] font-normal text-[#E4EEEA] leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              Manage owner accounts, building licenses, setup inquiries, and renewal plans.
            </h2>
          </div>

          {/* Right Side: Compact Floating White Admin Card */}
          <div className="lg:col-span-6 xl:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[380px] rounded-2xl bg-white/95 backdrop-blur-md border border-white/75 shadow-[0_24px_60px_-15px_rgba(9,30,27,0.55)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-5">
                <h2 className="text-[22px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
                  Admin Sign In
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] px-2.5 py-0.5 text-[11px] font-semibold text-[#123B36] shrink-0">
                  <ShieldCheck className="h-3 w-3 text-[#3E8E7E]" />
                  <span>Admin</span>
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {error && (
                  <div className="flex items-start gap-2 p-2.5 text-[12.5px] rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <Label htmlFor="sa-email" className="text-[12.5px] font-semibold text-[#2F4844]">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F7B75] pointer-events-none" />
                    <Input
                      id="sa-email"
                      type="email"
                      placeholder="superadmin@homebase.com.bd"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      className="h-10 pl-9 bg-white text-[13.5px]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="sa-password"
                    className="text-[12.5px] font-semibold text-[#2F4844]"
                  >
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F7B75] z-10 pointer-events-none" />
                    <Input
                      id="sa-password"
                      type="password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="h-10 pl-9 pr-10 bg-white text-[13.5px]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#123B36] hover:bg-[#194E47] text-white font-semibold rounded-xl h-10 text-[13.5px] shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 mt-1"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Sign In</span>
                </button>
              </form>

              <div className="mt-4 pt-3 border-t border-[#E4EEEA] flex items-center justify-between text-[12px] text-[#5F7B75]">
                <span>Not a platform admin?</span>
                <Link
                  to="/login"
                  className="font-semibold text-[#3E8E7E] hover:text-[#123B36] hover:underline"
                >
                  Building Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
