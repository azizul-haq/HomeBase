import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import { AlertCircle, ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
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
    <div className="relative min-h-screen bg-[#123B36] flex flex-col items-center justify-center p-4 overflow-x-clip">
      {/* Crisp Full-Bleed Dhaka Apartment Building Backdrop (Zero Blur Haze) */}
      {!bgFailed && (
        <img
          src={BD_APARTMENT_IMAGES.modernLobby.src}
          alt={BD_APARTMENT_IMAGES.modernLobby.alt}
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#0B2320]/55"
      />

      <div className="relative z-10 w-full max-w-[420px] space-y-5">
        {/* Crisp Elevated White Card */}
        <div className="bg-white rounded-2xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] border border-[#D8E5DF] p-7 sm:p-8">
          <div className="space-y-3 mb-7">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2.5">
                <HomeBaseIcon size={30} />
                <span className="text-[20px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
                  HomeBase
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] px-2.5 py-1 text-[11px] font-semibold text-[#123B36]">
                <Icons8Icon
                  name="user-shield"
                  size={15}
                  fallback={ShieldCheck}
                  fallbackClassName="h-3.5 w-3.5 text-[#3E8E7E]"
                />
                <span>Platform Admin</span>
              </span>
            </div>

            <div className="pt-1">
              <h1 className="text-[24px] font-bold font-display text-[#123B36] tracking-[-0.02em]">
                Admin Sign In
              </h1>
              <p className="text-[13.5px] text-[#425B57] mt-1 leading-relaxed">
                Manage owner accounts, building licenses, and subscription plans.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 text-sm rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sa-email" className="text-xs font-semibold text-[#2F4844]">
                Email address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F7B75] pointer-events-none" />
                <Input
                  id="sa-email"
                  type="email"
                  placeholder="superadmin@homebase.com.bd"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11 pl-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-password" className="text-xs font-semibold text-[#2F4844]">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F7B75] z-10 pointer-events-none" />
                <Input
                  id="sa-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11 pl-10 pr-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#123B36] hover:bg-[#194E47] text-white font-semibold rounded-xl h-11 text-sm shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 mt-2"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0C2522]/75 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#E4EEEA] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to HomeBase</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
