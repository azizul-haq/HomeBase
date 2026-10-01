import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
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
import { Badge } from '@/components/ui/badge';
import {
  Mail,
  Copy,
  Check,
  ExternalLink,
  Send,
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
      // If tenant already has a pending invite token, prepare current link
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
      // Fallback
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
              <Mail className="h-4 w-4" />
            </div>
            <DialogTitle>Resident Portal Invitation</DialogTitle>
          </div>
          <DialogDescription>
            Invite <strong>{tenant.full_name}</strong> to self-onboard and access their tenant portal for billing, payments, and service requests.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && (
            <div className="flex items-center gap-2 p-2.5 text-xs rounded-md bg-destructive/15 text-destructive border border-destructive/20">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tenant.user_id ? (
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2 text-center">
              <div className="inline-flex p-2 rounded-full bg-emerald-500/10 text-emerald-600 mb-1">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="text-sm font-semibold">Tenant Account Active</h4>
              <p className="text-xs text-muted-foreground">
                {tenant.full_name} is already onboarded on the Resident Portal ({tenant.email || 'Email Linked'}).
              </p>
            </div>
          ) : (
            <>
              {/* Email specification */}
              <div className="space-y-1.5">
                <Label htmlFor="tenant-invite-email" className="text-xs">
                  Tenant Email Address
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="tenant-invite-email"
                    type="email"
                    placeholder="tenant@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="h-9"
                  />
                  <Button
                    type="button"
                    onClick={handleGenerateInvite}
                    disabled={loading}
                    size="sm"
                    className="gap-1.5 shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {inviteResult ? 'Refresh' : 'Generate Link'}
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  The invitation link will be tied to this email for registration.
                </p>
              </div>

              {/* Generated Invite Box */}
              {inviteResult && (
                <div className="rounded-lg border bg-muted/40 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      Active Onboarding Link
                    </span>
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px]">
                      Valid for 7 days
                    </Badge>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      id="generated-invite-input"
                      readOnly
                      value={inviteResult.invite_url}
                      className="h-9 font-mono text-xs bg-background selection:bg-primary selection:text-primary-foreground"
                    />
                    <Button
                      type="button"
                      variant={copied ? 'default' : 'outline'}
                      size="sm"
                      onClick={handleCopyLink}
                      className="gap-1.5 shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-white" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="text-[11px] text-muted-foreground bg-background/60 p-2 rounded border border-border/50">
                    <p className="font-medium text-foreground mb-0.5">How to share:</p>
                    <p>Copy this link and send it to your tenant via WhatsApp, SMS, or email. When opened, they will verify their info, create a password, and access their portal.</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter className="flex sm:justify-between items-center gap-2">
          {inviteResult?.invite_url && !tenant.user_id ? (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1 text-xs"
            >
              <a href={inviteResult.invite_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Test Link Preview
              </a>
            </Button>
          ) : (
            <div />
          )}
          <Button variant="secondary" onClick={onClose} size="sm">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
