import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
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
import { KeyRound, Loader2 } from 'lucide-react';

export function ChangePasswordModal({ open, onOpenChange }) {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setSuccess('');
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Please enter your current password');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long');
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must contain at least one letter and one number');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setSuccess('Your password has been updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        onOpenChange(false);
        setSuccess('');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-modal-title"
        className="max-w-md p-0 overflow-hidden rounded-[14px]"
      >
        <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2 text-[#0F766E]">
            <KeyRound className="h-5 w-5" />
            <DialogTitle id="change-password-modal-title" className="text-[16px] font-bold text-[#0F172A]">Change Password</DialogTitle>
          </div>
          <DialogDescription className="text-[12px] text-[#475569]">
            Verify your current password and choose a new password for subsequent logins.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 text-xs bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] rounded-lg">
              {success}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="current_password" className="text-[12px] font-semibold text-[#0F172A]">
              Current Password
            </Label>
            <Input
              id="current_password"
              type="password"
              placeholder="Enter your current password"
              className="border-[#E5E7EB] focus:border-[#0E2620]"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new_password" className="text-[12px] font-semibold text-[#0F172A]">
              New Password
            </Label>
            <Input
              id="new_password"
              type="password"
              placeholder="Minimum 8 chars with letter & number"
              className="border-[#E5E7EB] focus:border-[#0E2620]"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm_password" className="text-[12px] font-semibold text-[#0F172A]">
              Confirm New Password
            </Label>
            <Input
              id="confirm_password"
              type="password"
              placeholder="Re-enter new password"
              className="border-[#E5E7EB] focus:border-[#0E2620]"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="border-[#E5E7EB]"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Save New Password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
