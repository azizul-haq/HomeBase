import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { HomeBaseIcon } from '@/components/common/HomeBaseLogo';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  Home,
  ShieldCheck,
  UserCheck,
  ArrowRight,
} from 'lucide-react';

export default function TenantOnboardingPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { acceptInvite } = useAuth();

  const [loadingInvite, setLoadingInvite] = useState(true);
  const [inviteError, setInviteError] = useState('');
  const [inviteData, setInviteData] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setInviteError('No invitation token provided. Please check the link from your property manager.');
      setLoadingInvite(false);
      return;
    }

    async function fetchInvite() {
      try {
        setLoadingInvite(true);
        const res = await api.get(`/auth/invite/${token}`);
        if (res.success && res.data) {
          setInviteData(res.data);
          setName(res.data.tenant_name || '');
          setPhone(res.data.tenant_phone || '');
          setPermanentAddress(res.data.permanent_address || '');
        } else {
          setInviteError(res.message || 'Invitation is invalid or has expired.');
        }
      } catch (err) {
        setInviteError(err.message || 'Invalid or expired invitation link.');
      } finally {
        setLoadingInvite(false);
      }
    }

    fetchInvite();
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (password.length < 8) {
      setSubmitError('Password must be at least 8 characters long');
      return;
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setSubmitError('Password must contain at least one letter and one number');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match');
      return;
    }

    if (phone && !/^01[3-9]\d{8}$/.test(phone)) {
      setSubmitError('Phone must be a valid 11-digit BD number (e.g. 01712345678)');
      return;
    }

    setSubmitting(true);
    try {
      await acceptInvite({
        token,
        name: name.trim(),
        phone: phone.trim() || undefined,
        permanent_address: permanentAddress.trim() || undefined,
        password,
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/portal/dashboard', { replace: true });
      }, 1500);
    } catch (err) {
      setSubmitError(err.message || 'Failed to complete registration. Please try again.');
      setSubmitting(false);
    }
  };

  if (loadingInvite) {
    return (
      <Card className="shadow-lg border-muted text-center py-12">
        <CardContent className="space-y-4">
          <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Validating Invitation</h3>
            <p className="text-sm text-muted-foreground">
              Please wait while we verify your resident onboarding link...
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (inviteError) {
    return (
      <Card className="shadow-lg border-destructive/30">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-bold">Invitation Unavailable</CardTitle>
          <CardDescription className="text-destructive font-medium">
            {inviteError}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center text-sm text-muted-foreground">
          <p>
            This invitation link may have expired or already been accepted. Please contact your property manager or landlord to send a fresh invitation.
          </p>
        </CardContent>
        <CardFooter className="flex justify-center gap-3">
          <Button variant="outline" asChild>
            <Link to="/login">Go to Login</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (success) {
    return (
      <Card className="shadow-lg border-emerald-500/30 text-center py-10">
        <CardContent className="space-y-4">
          <div className="mx-auto h-14 w-14 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              Welcome Aboard!
            </h2>
            <p className="text-sm text-muted-foreground">
              Your resident account is now active. Directing you to your Resident Portal...
            </p>
          </div>
          <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-muted">
      <CardHeader className="space-y-1 text-center pb-4">
        <div className="mx-auto flex justify-center mb-1">
          <HomeBaseIcon className="h-10 w-10" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Resident Portal Onboarding</CardTitle>
        <CardDescription>
          Complete your profile and set a secure password to access your resident portal.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {submitError && (
            <div className="flex items-center gap-2 p-3 text-sm rounded-md bg-destructive/15 text-destructive border border-destructive/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Assigned Residence Preview */}
          <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between text-muted-foreground font-medium">
              <span className="flex items-center gap-1.5 text-foreground font-semibold">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                {inviteData?.building_name || 'Property'}
              </span>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-medium">
                Unit {inviteData?.unit_no || 'Assigned'}
              </Badge>
            </div>

            {inviteData?.building_address && (
              <p className="text-muted-foreground text-[11px] leading-tight">
                {inviteData.building_address}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50 text-[11px]">
              <div>
                <span className="text-muted-foreground">Manager / Owner: </span>
                <span className="font-medium text-foreground">{inviteData?.owner_name || 'Property Admin'}</span>
              </div>
              {inviteData?.monthly_rent && (
                <div className="text-right">
                  <span className="text-muted-foreground">Rent: </span>
                  <span className="font-semibold text-foreground">৳{Number(inviteData.monthly_rent).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Account Details */}
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs">Account Email (Verified)</Label>
            <Input
              id="email"
              type="email"
              value={inviteData?.email || ''}
              disabled
              className="bg-muted text-muted-foreground cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs">Full Name</Label>
            <Input
              id="name"
              type="text"
              placeholder="e.g. Tanvir Ahmed"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="01712345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address" className="text-xs">Permanent Address</Label>
              <Input
                id="address"
                type="text"
                placeholder="District, Village/City"
                value={permanentAddress}
                onChange={(e) => setPermanentAddress(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs">Set Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Min 8 chars (letters+numbers)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm_password" className="text-xs">Confirm Password</Label>
              <Input
                id="confirm_password"
                type="password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-1">
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>By completing registration, you agree to access your unit billing and maintenance portal.</span>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-3 pt-2">
          <Button type="submit" className="w-full gap-2" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <UserCheck className="h-4 w-4" />
                Complete Onboarding & Enter Portal
              </>
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Already have an active login?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">
              Sign In
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
