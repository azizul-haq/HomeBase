import React, { useState } from 'react';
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
import { KeyRound, Loader2, Eye, EyeOff } from 'lucide-react';

export function ChangePasswordModal({ open, onOpenChange }) {
  const { changePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must contain at least one letter and one number');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await changePassword(newPassword);
      setSuccess('Your password has been updated successfully!');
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
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-[14px]">
        <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
          <div className="flex items-center gap-2 text-[#147A6E]">
            <KeyRound className="h-5 w-5" />
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">Change Password</DialogTitle>
          </div>
          <DialogDescription className="text-[12px] text-[#475569]">
            Update your account password. You will use this new password for subsequent logins.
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
            <Label htmlFor="new_password" className="text-[12px] font-semibold text-[#0F172A]">New Password</Label>
            <div className="relative">
              <Input
                id="new_password"
                type={showNewPassword ? 'text' : 'password'}
                placeholder="Minimum 8 chars with letter & number"
                className="border-[#D4DCDF] focus:border-[#147A6E] pr-9"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm_password" className="text-[12px] font-semibold text-[#0F172A]">Confirm New Password</Label>
            <div className="relative">
              <Input
                id="confirm_password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter new password"
                className="border-[#D4DCDF] focus:border-[#147A6E] pr-9"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0F172A]"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="border-[#E5EAEB]"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Save New Password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
