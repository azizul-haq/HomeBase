import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import { formatDate, getDocumentUrl } from '@/lib/utils';

export default function TenantVerificationModal({ tenant, open, onOpenChange, onSuccess }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');
  const [approvedSuccess, setApprovedSuccess] = useState(false);

  useEffect(() => {
    if (!open) {
      setApprovedSuccess(false);
      setRejecting(false);
      setRejectionReason('');
      setError('');
    }
  }, [open, tenant?.id]);

  if (!tenant) return null;

  const moveInHref = `/move-in?tenant_id=${tenant.id}${
    tenant.applied_unit_id ? `&unit_id=${tenant.applied_unit_id}` : ''
  }`;

  const handleApprove = async () => {
    setError('');
    setLoading(true);
    try {
      await api.patch(`/tenants/${tenant.id}/approve`);
      onSuccess?.();
      setApprovedSuccess(true);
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
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
          <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
            Review tenant verification
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#475569]">
            Inspect KYC details submitted by <strong>{tenant.full_name}</strong> and approve or reject.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-4 space-y-4">
          {approvedSuccess ? (
            <div className="py-5 text-center space-y-4">
              <div className="h-12 w-12 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-[16px] font-bold text-[#0F172A]">
                  Verification Approved!
                </h3>
                <p className="text-[12.5px] text-[#475569] max-w-sm mx-auto">
                  <strong>{tenant.full_name}</strong> is now verified and active. You can start
                  their lease move-in right away
                  {tenant.unit_no ? ` for Unit ${tenant.unit_no}` : ''}.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                <Button
                  type="button"
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-1.5 w-full sm:w-auto"
                  onClick={() => {
                    onOpenChange(false);
                    navigate(moveInHref);
                  }}
                >
                  Start Move-In for {tenant.full_name} <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-[#E5E7EB] text-[#334155] w-full sm:w-auto"
                  onClick={() => onOpenChange(false)}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] text-xs flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Status Strip */}
          <div className="flex items-center justify-between p-3 rounded-[10px] bg-[#F3F4F6]/60 border border-[#E5E7EB]">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#475569]">Status:</span>
              <StatusBadge status={tenant.status || 'PENDING'} />
            </div>
            {tenant.applied_at && (
              <span className="text-[11px] text-[#475569]">
                Submitted {formatDate(tenant.applied_at)}
              </span>
            )}
          </div>

          {/* Identity & Background */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              IDENTITY & BACKGROUND
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px] p-3.5 rounded-[10px] border border-[#E5E7EB] bg-white">
              <div>
                <span className="text-[11px] text-[#475569] block">Full Legal Name</span>
                <span className="font-semibold text-[#0F172A]">{tenant.full_name}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Contact Phone</span>
                <span className="font-medium text-[#0F172A] tabular-nums">{tenant.phone}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Email Address</span>
                <span className="font-medium text-[#0F172A]">{tenant.email || 'None provided'}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">National ID (NID)</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {tenant.nid_number || 'Not provided'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Father&apos;s Name</span>
                <span className="font-medium text-[#0F172A]">{tenant.father_name || '—'}</span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Occupation</span>
                <span className="font-medium text-[#0F172A]">{tenant.occupation || '—'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[11px] text-[#475569] block">Permanent Address</span>
                <span className="font-medium text-[#0F172A]">{tenant.permanent_address || '—'}</span>
              </div>
            </div>
          </div>

          {/* Property Application */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              PROPERTY APPLICATION DETAILS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px] p-3.5 rounded-[10px] border border-[#E5E7EB] bg-white">
              <div>
                <span className="text-[11px] text-[#475569] block">Applied Building</span>
                <span className="font-semibold text-[#0F172A]">
                  {tenant.building_name ||
                    (tenant.applied_building_id ? `Building #${tenant.applied_building_id}` : 'General Inquiry')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Applied Unit</span>
                <span className="font-semibold text-[#0F172A]">
                  {tenant.unit_no ? `Unit ${tenant.unit_no}` : 'Landlord to Assign'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Emergency Contact</span>
                <span className="font-medium text-[#0F172A]">
                  {tenant.emergency_contact_name || 'None provided'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#475569] block">Emergency Phone</span>
                <span className="font-medium text-[#0F172A] tabular-nums">
                  {tenant.emergency_contact_phone
                    ? `${tenant.emergency_contact_phone} (${tenant.emergency_contact_relation || 'Family'})`
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Submitted Documents */}
          {(tenant.nid_image_url || tenant.photo_url) && (
            <div className="flex flex-wrap gap-2.5">
              {tenant.nid_image_url && (
                <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-[#E5E7EB]">
                  <a href={getDocumentUrl(tenant.nid_image_url)} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" /> View NID Document
                  </a>
                </Button>
              )}
              {tenant.photo_url && (
                <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-[#E5E7EB]">
                  <a href={getDocumentUrl(tenant.photo_url)} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" /> View Photo
                  </a>
                </Button>
              )}
            </div>
          )}

          {rejecting && (
            <div className="space-y-2 border border-[#FECACA] rounded-[10px] p-3.5 bg-[#FEF2F2]">
              <Label htmlFor="rejection_reason" className="text-xs font-semibold text-[#D63333]">
                Rejection Note / Feedback for Resident
              </Label>
              <Textarea
                id="rejection_reason"
                placeholder="Explain why the application is rejected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="text-xs h-20 bg-white border-[#D4DCDF]"
              />
            </div>
          )}
            </>
          )}
        </div>

        {!approvedSuccess && (
        <DialogFooter className="px-6 py-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {!rejecting ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="text-[#D63333] hover:bg-[#FEF2F2] border-[#FECACA] text-xs"
                onClick={() => setRejecting(true)}
                disabled={loading}
              >
                <XCircle className="h-4 w-4 mr-1.5" /> Reject Application
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={loading}
                  className="border-[#E5E7EB] text-[#334155]"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-1.5 text-xs"
                  onClick={handleApprove}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve & Validate
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between w-full">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejecting(false)}
                disabled={loading}
                className="border-[#E5E7EB]"
              >
                Back
              </Button>
              <Button
                type="button"
                className="bg-[#D63333] hover:bg-[#B91C1C] text-white text-xs gap-1.5"
                onClick={handleReject}
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Confirm Rejection
              </Button>
            </div>
          )}
        </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
