import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { InfoCallout } from '@/components/ui/InfoCallout';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Copy,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

export default function TenantInviteModal({ isOpen, onClose, tenant, onInviteSuccess }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [inviteResult, setInviteResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (tenant) {
      setEmail(tenant.email || '');
      setError('');
      setCopied(false);
      if (tenant.invite_token && tenant.invite_status === 'PENDING') {
        const clientOrigin = window.location.origin;
        setInviteResult({
          invite_url: `${clientOrigin}/invite?token=${tenant.invite_token}`,
          expires_at: tenant.invite_expires_at,
          email: tenant.email,
        });
      } else {
        setInviteResult(null);
      }
    }
  }, [tenant, isOpen]);

  if (!tenant) return null;

  const handleGenerateInvite = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!email || !email.includes('@')) {
      setError('Please provide a valid email address for the tenant.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post(`/tenants/${tenant.id}/invite`, {
        email: email.trim(),
      });
      if (res.success && res.data) {
        setInviteResult(res.data);
        if (onInviteSuccess) {
          onInviteSuccess(res.data);
        }
      } else {
        setError(res.message || 'Failed to generate invitation.');
      }
    } catch (err) {
      setError(err.message || 'Error creating invitation link.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!inviteResult?.invite_url) return;
    try {
      await navigator.clipboard.writeText(inviteResult.invite_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      const input = document.getElementById('generated-invite-input');
      if (input) {
        input.select();
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
          <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
            Resident portal invitation
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#475569]">
            Invite <strong>{tenant.full_name}</strong> to self-onboard for billing, receipts, and service requests.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs rounded-lg bg-[#FEF2F2] text-[#D63333] border border-[#FECACA]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tenant.user_id ? (
            <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F3F4F6]/60 p-4 space-y-2 text-center">
              <div className="inline-flex p-2 rounded-full bg-[#ECFDF5] text-[#059669]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="text-[13px] font-bold text-[#0F172A]">Tenant Account Active</h4>
              <p className="text-[11px] text-[#475569]">
                {tenant.full_name} is already onboarded on the Resident Portal ({tenant.email || 'Email Linked'}).
              </p>
            </div>
          ) : (
            <>
              <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
                INVITATION EMAIL
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tenant-invite-email" className="text-[12px] font-semibold text-[#0F172A]">
                  Tenant Email Address *
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="tenant-invite-email"
                    type="email"
                    placeholder="tenant@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="h-9 border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateInvite}
                    disabled={loading}
                    size="sm"
                    className="gap-1.5 shrink-0 bg-[#0E2620] hover:bg-[#173B32] text-white"
                  >
                    {loading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {inviteResult ? 'Refresh' : 'Generate Link'}
                  </Button>
                </div>
              </div>

              {inviteResult && (
                <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F3F4F6]/60 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#0F172A]">
                      Active Onboarding Link
                    </span>
                    <StatusBadge status="ACTIVE" label="Valid 7 days" />
                  </div>

                  <div className="flex gap-2">
                    <Input
                      id="generated-invite-input"
                      readOnly
                      value={inviteResult.invite_url}
                      className="h-9 font-mono text-xs bg-white border-[#D4DCDF]"
                    />
                    <Button
                      type="button"
                      variant={copied ? 'default' : 'outline'}
                      size="sm"
                      onClick={handleCopyLink}
                      className={`gap-1.5 shrink-0 ${
                        copied ? 'bg-[#0E2620] text-white' : 'border-[#E5E7EB]'
                      }`}
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <InfoCallout
                title="Portal Self-Onboarding"
                description="Share this link via WhatsApp, SMS, or email. The tenant verifies their details, sets a password, and accesses their portal."
              />
            </>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-[#E5E7EB] flex sm:justify-between items-center gap-2">
          {inviteResult?.invite_url && !tenant.user_id ? (
            <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs border-[#E5E7EB]">
              <a href={inviteResult.invite_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Test Link
              </a>
            </Button>
          ) : (
            <div />
          )}
          <Button variant="outline" onClick={onClose} size="sm" className="border-[#E5E7EB]">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
