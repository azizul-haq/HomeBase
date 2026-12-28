import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Loader2, AlertCircle, Crown, Shield, Home, Sparkles, Eye, EyeOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/dashboard';

  const demoAccounts = [
    {
      role: 'Owner Admin',
      email: 'azizul@ams.com',
      password: 'Password123!',
      icon: Crown,
      badge: 'Full BI & Workspace',
      badgeClass: 'bg-primary/10 text-primary border-primary/20',
    },
    {
      role: 'Property Manager',
      email: 'manager.azizul@ams.com',
      password: 'Password123!',
      icon: Shield,
      badge: 'Operations & Staff',
      badgeClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    },
    {
      role: 'Tenant Resident',
      email: 'tanvir.ahmed@ams.com',
      password: 'Password123!',
      icon: Home,
      badge: 'Portal & Services',
      badgeClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    },
  ];

  const handleSelectDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(email, password);
      if (loggedUser?.role === 'SUPER_ADMIN') {
        navigate('/super-admin', { replace: true });
      } else if (loggedUser?.role === 'TENANT') {
        if (loggedUser.tenant_status !== 'ACTIVE') {
          navigate('/portal/onboarding', { replace: true });
        } else {
          navigate('/portal/dashboard', { replace: true });
        }
      } else {
        navigate(from === '/dashboard' || from === '/' ? '/dashboard' : from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-lg border-muted w-full max-w-lg mx-auto">
      <CardHeader className="space-y-1 text-center pb-3">
        <div className="mx-auto flex justify-center mb-2">
          <HomeBaseIcon className="h-12 w-12" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Sign In to HomeBase</CardTitle>
        <CardDescription>
          Access your property management workspace or resident tenant portal.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-sm rounded-md bg-destructive/15 text-destructive border border-destructive/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Demo Credentials */}
          <div className="rounded-xl border bg-muted/30 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>Quick Demo Accounts (Click to Fill)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {demoAccounts.map((acc) => {
                const Icon = acc.icon;
                const isSelected = email === acc.email;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleSelectDemo(acc)}
                    className={`flex flex-col items-start p-2 rounded-lg border text-left transition-all text-xs ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary'
                        : 'border-border/60 bg-card hover:bg-accent hover:border-muted-foreground/30'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 w-full font-medium text-foreground">
                      <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{acc.role}</span>
                    </div>
                    <Badge variant="outline" className={`mt-1.5 text-[9px] px-1 py-0 h-4 ${acc.badgeClass}`}>
                      {acc.badge}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your account password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="pr-9"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 pt-2">
          <Button type="submit" className="w-full gap-2" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Sign In
          </Button>

          <div className="text-xs text-center text-muted-foreground space-y-1">
            <p>
              New here?{' '}
              <Link to="/register" className="text-primary font-semibold hover:underline">
                Create an account
              </Link>{' '}
              (Property Owner or Tenant)
            </p>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
