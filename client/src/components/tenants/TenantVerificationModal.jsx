import React, { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  Building2,
  Phone,
  Mail,
  User,
  Home,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default function TenantVerificationModal({ tenant, open, onOpenChange, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');

  if (!tenant) return null;

  const handleApprove = async () => {
    setError('');
    setLoading(true);
    try {
      await api.patch(`/tenants/${tenant.id}/approve`);
      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      setError(err.message || 'Failed to approve tenant');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setError('');
    setLoading(true);
    try {
      await api.patch(`/tenants/${tenant.id}/reject`, {
        rejection_reason: rejectionReason || 'Application details could not be validated.',
      });
      onSuccess?.();
      onOpenChange(false);
      setRejecting(false);
      setRejectionReason('');
    } catch (err) {
      setError(err.message || 'Failed to reject application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-6 w-6" />
            <DialogTitle className="text-xl">Review Tenant Verification</DialogTitle>
          </div>
          <DialogDescription>
            Inspect the information submitted by <strong>{tenant.full_name}</strong> and approve or request revisions.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-lg bg-destructive/15 text-destructive border border-destructive/20 text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4 py-2">
          {/* Status Badge */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground">Current Application Status:</span>
              <Badge
                variant={
                  tenant.status === 'ACTIVE'
                    ? 'success'
                    : tenant.status === 'REJECTED'
                    ? 'destructive'
                    : 'warning'
                }
                className="text-xs"
              >
                {tenant.status === 'ACTIVE'
                  ? 'Active / Approved'
                  : tenant.status === 'REJECTED'
                  ? 'Rejected'
                  : 'Pending Verification'}
              </Badge>
            </div>
            {tenant.applied_at && (
              <span className="text-xs text-muted-foreground">
                Submitted on {formatDate(tenant.applied_at)}
              </span>
            )}
          </div>

          {/* 1. Identity & Credentials */}
          <div className="space-y-2 border rounded-xl p-3.5 bg-card">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-primary" /> Identity & Background
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Full Legal Name:</span>
                <span className="font-semibold text-foreground">{tenant.full_name}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Contact Phone:</span>
                <span className="font-mono font-medium text-foreground">{tenant.phone}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Email Address:</span>
                <span className="font-medium text-foreground">{tenant.email || 'None provided'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">National ID (NID):</span>
                <span className="font-mono font-bold text-foreground">
                  {tenant.nid_number || 'Not provided'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Father's Name:</span>
                <span className="font-medium text-foreground">{tenant.father_name || '—'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Occupation:</span>
                <span className="font-medium text-foreground">{tenant.occupation || '—'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-muted-foreground block">Permanent Address:</span>
                <span className="font-medium text-foreground">{tenant.permanent_address || '—'}</span>
              </div>
            </div>
          </div>

          {/* 2. Property & Unit Selected */}
          <div className="space-y-2 border rounded-xl p-3.5 bg-card">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-primary" /> Property Application Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Applied Building:</span>
                <span className="font-semibold text-foreground">
                  {tenant.building_name || (tenant.applied_building_id ? `Building #${tenant.applied_building_id}` : 'General Inquiry')}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Applied Unit:</span>
                <span className="font-semibold text-foreground">
                  {tenant.unit_no ? `Unit ${tenant.unit_no}` : 'Landlord to Assign'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Emergency Contact Name:</span>
                <span className="font-medium text-foreground">
                  {tenant.emergency_contact_name || 'None provided'}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Emergency Phone & Relation:</span>
                <span className="font-mono font-medium text-foreground">
                  {tenant.emergency_contact_phone
                    ? `${tenant.emergency_contact_phone} (${tenant.emergency_contact_relation || 'Family'})`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Document Links */}
          {(tenant.nid_image_url || tenant.photo_url) && (
            <div className="space-y-2 border rounded-xl p-3.5 bg-card">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" /> Submitted Documents
              </h4>
              <div className="flex flex-wrap gap-3">
                {tenant.nid_image_url && (
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                    <a href={tenant.nid_image_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" /> View NID Document
                    </a>
                  </Button>
                )}
                {tenant.photo_url && (
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5">
                    <a href={tenant.photo_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" /> View Photo
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Rejection Note Form (If Rejecting) */}
          {rejecting && (
            <div className="space-y-2 border border-destructive/40 rounded-xl p-3.5 bg-destructive/5">
              <Label htmlFor="rejection_reason" className="text-xs font-semibold text-destructive">
                Rejection Note / Feedback for Resident
              </Label>
              <Textarea
                id="rejection_reason"
                placeholder="Explain why the application is rejected or what information the resident needs to correct..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="text-xs h-20"
              />
              <p className="text-[11px] text-muted-foreground">
                This note will be shown to the resident on their onboarding portal so they can update and resubmit.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t">
          {!rejecting ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="text-destructive hover:bg-destructive/10 border-destructive/30 text-xs"
                onClick={() => setRejecting(true)}
                disabled={loading}
              >
                <XCircle className="h-4 w-4 mr-1.5" /> Reject Application
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs"
                  onClick={handleApprove}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve & Validate Tenant
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRejecting(false)}
                disabled={loading}
              >
                Back
              </Button>
              <Button
                type="button"
                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs gap-1.5"
                onClick={handleReject}
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Confirm Rejection
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
