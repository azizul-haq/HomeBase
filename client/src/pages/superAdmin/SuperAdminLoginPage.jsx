import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';

export default function SuperAdminLoginPage() {
  const { login, logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user?.role === 'SUPER_ADMIN') {
      navigate('/super-admin', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role !== 'SUPER_ADMIN') {
        await logout();
        const msg = 'Access denied: Super Admin credentials required';
        setError(msg);
        toast.error(msg);
        return;
      }
      navigate('/super-admin', { replace: true });
    } catch (err) {
      const msg = err.message || 'Invalid email or password';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#081515] flex flex-col items-center justify-center p-4 overflow-x-clip">
      {/* Subtle Dot-Grid Pattern */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {/* Soft Centered Emerald Radial Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(20, 122, 110, 0.22) 0%, rgba(8, 21, 21, 0) 62%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[420px] space-y-5">
        {/* Elevated Dark Admin Card */}
        <div className="bg-[#0E2222]/90 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl p-8">
          <div className="space-y-3 text-center mb-7">
            <div className="mx-auto inline-flex items-center justify-center h-12 w-12 rounded-xl bg-white/5 border border-white/10">
              <HomeBaseIcon size={30} />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full bg-[#17CF97]/10 text-[#17CF97] border border-[#17CF97]/20 px-3 py-1 text-[11px] font-semibold tracking-wider uppercase">
                RESTRICTED · PLATFORM OPS
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Super Admin Sign In
            </h1>
            <p className="text-sm text-[#A7C4C2] leading-relaxed">
              Sign in to manage workspaces, billing plans, and onboarding leads.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 text-sm rounded-xl bg-red-500/10 border border-red-400/30 text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sa-email" className="text-xs font-medium text-[#D1E5E4]">
                Administrator Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#89AAA8] pointer-events-none" />
                <Input
                  id="sa-email"
                  type="email"
                  placeholder="superadmin@homebase.com.bd"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11 pl-10 bg-[#081515]/80 border border-white/15 focus:border-[#17CF97] focus-visible:ring-2 focus-visible:ring-[#17CF97]/20 focus-visible:ring-offset-0 text-white placeholder:text-[#6F8F8D] rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-password" className="text-xs font-medium text-[#D1E5E4]">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#89AAA8] pointer-events-none" />
                <Input
                  id="sa-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-11 pl-10 pr-10 bg-[#081515]/80 border border-white/15 focus:border-[#17CF97] focus-visible:ring-2 focus-visible:ring-[#17CF97]/20 focus-visible:ring-offset-0 text-white placeholder:text-[#6F8F8D] rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#89AAA8] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#17CF97] hover:bg-[#14B885] text-[#081515] font-bold rounded-xl py-3 text-sm transition-colors disabled:opacity-60 mt-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>
        </div>

        {/* Minimal Security Footer */}
        <p className="flex items-center justify-center gap-1.5 text-xs text-[#89AAA8] text-center">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>Authorized operators only · All administrative sessions are audited</span>
        </p>
      </div>
    </div>
  );
}
