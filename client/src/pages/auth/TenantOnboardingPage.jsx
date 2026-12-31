import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import api from '@/api/axios';
import { Icons8Icon } from '@/components/common/Icons8Icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMoney } from '@/lib/utils';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  ShieldCheck,
} from 'lucide-react';

export default function TenantOnboardingPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { acceptInvite } = useAuth();

  const [loadingInvite, setLoadingInvite] = useState(true);
  const [inviteError, setInviteError] = useState('');
  const [inviteData, setInviteData] = useState(null);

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
      setInviteError('No invitation link token found. Please check the link from your landlord or manager.');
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
          setInviteError(res.message || 'This invitation link is invalid or has expired.');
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
      setSubmitError(err.message || 'Could not complete registration. Please try again.');
      setSubmitting(false);
    }
  };

  if (loadingInvite) {
    return (
      <div className="w-full py-12 text-center space-y-4">
        <Loader2 className="h-9 w-9 animate-spin mx-auto text-[#3E8E7E]" />
        <div className="space-y-1">
          <h2 className="text-[19px] font-bold font-display text-[#123B36]">
            Checking invitation
          </h2>
          <p className="text-[13.5px] text-[#425B57]">
            Verifying your tenant invitation link...
          </p>
        </div>
      </div>
    );
  }

  if (inviteError) {
    return (
      <div className="w-full space-y-5">
        <div className="h-11 w-11 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-[22px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
            Invitation unavailable
          </h2>
          <p className="text-[13.5px] text-rose-700 font-medium">{inviteError}</p>
          <p className="text-[13px] text-[#425B57] pt-1">
            This link may have expired or already been used. Ask your landlord or caretaker to send a new invitation link.
          </p>
        </div>
        <Button asChild className="h-11 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white px-6">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="w-full py-10 space-y-4 text-center">
        <div className="mx-auto h-12 w-12 rounded-full bg-[#E4EEEA] border border-[#A9CDB8] flex items-center justify-center text-[#123B36]">
          <CheckCircle2 className="h-6 w-6 text-[#3E8E7E]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-[22px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
            Account activated
          </h2>
          <p className="text-[13.5px] text-[#425B57]">
            Opening your tenant portal...
          </p>
        </div>
        <Loader2 className="h-5 w-5 animate-spin mx-auto text-[#3E8E7E]" />
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="space-y-1.5 mb-5">
        <h2 className="text-[24px] font-bold font-display tracking-[-0.02em] text-[#123B36]">
          Complete your tenant account
        </h2>
        <p className="text-[13.5px] text-[#425B57]">
          Confirm your contact details and set a password to access your flat bills and receipts.
        </p>
      </div>

      {/* Residence Summary */}
      <div className="rounded-xl border border-[#C8DDD3] bg-[#F7FAF8] p-3.5 text-[12.5px] space-y-2 mb-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-semibold text-[#123B36]">
            <Icons8Icon
              name="apartment"
              size={20}
              fallback={Building2}
              fallbackClassName="h-4 w-4 text-[#3E8E7E] shrink-0"
            />
            {inviteData?.building_name || 'Property'}
          </span>
          <span className="inline-flex items-center rounded-lg bg-[#E4EEEA] border border-[#A9CDB8] px-2.5 py-0.5 text-[11px] font-semibold text-[#123B36]">
            Flat {inviteData?.unit_no || 'Assigned'}
          </span>
        </div>
        {inviteData?.building_address && (
          <p className="text-[12px] text-[#425B57] leading-snug">{inviteData.building_address}</p>
        )}
        <div className="flex items-center justify-between pt-2 border-t border-[#D8E5DF] text-[12px]">
          <span className="text-[#425B57]">
            Manager:{' '}
            <span className="font-semibold text-[#123B36]">
              {inviteData?.owner_name || 'Building Manager'}
            </span>
          </span>
          {inviteData?.monthly_rent && (
            <span className="font-semibold text-[#123B36] tabular-nums">
              {formatMoney(inviteData.monthly_rent)}/mo
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <div className="flex items-start gap-2 p-3 text-[13px] rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[13px] font-semibold text-[#2F4844]">
            Account email (verified)
          </Label>
          <Input
            id="email"
            type="email"
            value={inviteData?.email || ''}
            disabled
            className="h-11 bg-[#F2F7F5] text-[#425B57] cursor-not-allowed"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-[13px] font-semibold text-[#2F4844]">
            Full name
          </Label>
          <Input
            id="name"
            type="text"
            placeholder="e.g. Tanvir Ahmed"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="h-11"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-[13px] font-semibold text-[#2F4844]">
              Mobile number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="01712345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address" className="text-[13px] font-semibold text-[#2F4844]">
              Permanent address
            </Label>
            <Input
              id="address"
              type="text"
              placeholder="District, City"
              value={permanentAddress}
              onChange={(e) => setPermanentAddress(e.target.value)}
              className="h-11"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] font-semibold text-[#2F4844]">
              Set password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Min 8 chars"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm_password" className="text-[13px] font-semibold text-[#2F4844]">
              Confirm password
            </Label>
            <Input
              id="confirm_password"
              type="password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="h-11"
            />
          </div>
        </div>

        <div className="flex items-start gap-2 text-[12px] text-[#425B57]">
          <ShieldCheck className="h-4 w-4 text-[#3E8E7E] shrink-0 mt-0.5" />
          <span>Your account connects directly to your assigned flat, bills, and repair requests.</span>
        </div>

        <Button
          type="submit"
          className="w-full h-11 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white font-semibold text-[14px]"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Activating account...
            </>
          ) : (
            'Activate Account & Open Portal'
          )}
        </Button>
      </form>

      <p className="text-[13px] text-[#425B57] mt-5">
        Already have an active login?{' '}
        <Link to="/login" className="text-[#3E8E7E] font-semibold hover:text-[#123B36] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
