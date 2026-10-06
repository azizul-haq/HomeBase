import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/utils';
import {
  ShieldCheck,
  UserPlus,
  MoreVertical,
  Shield,
  UserCheck,
  UserX,
  Loader2,
  AlertCircle,
  Building,
  Key,
  Trash2,
} from 'lucide-react';

const PERMISSION_GROUPS = [
  {
    category: 'Property & Units',
    permissions: [
      { code: 'building.manage', label: 'Manage Buildings', desc: 'Create, update, and manage buildings and floors' },
      { code: 'unit.manage', label: 'Manage Units', desc: 'Create, update units and track vacancy' },
    ],
  },
  {
    category: 'Tenancy & Leases',
    permissions: [
      { code: 'tenant.manage', label: 'Manage Tenants', desc: 'Register tenants, family members, verify NID' },
      { code: 'agreement.manage', label: 'Manage Agreements', desc: 'Process move-ins, renewals, and terminations' },
    ],
  },
  {
    category: 'Billing & Payments',
    permissions: [
      { code: 'meter.enter', label: 'Enter Meter Readings', desc: 'Input monthly consumption readings' },
      { code: 'invoice.manage', label: 'Manage Invoices', desc: 'Generate and adjust monthly invoices' },
      { code: 'payment.collect', label: 'Collect Payments', desc: 'Record incoming payments and issue receipts' },
      { code: 'payment.void', label: 'Void Payments', desc: 'Void payment receipts with reason audit' },
      { code: 'expense.manage', label: 'Manage Expenses', desc: 'Record operational property expenses' },
      { code: 'report.view', label: 'View Reports', desc: 'Access collection, due, and occupancy reports' },
    ],
  },
  {
    category: 'Operations',
    permissions: [
      { code: 'maintenance.manage', label: 'Manage Maintenance', desc: 'Assign mechanics and update repair tickets' },
      { code: 'complaint.manage', label: 'Manage Complaints', desc: 'Review and respond to tenant complaints' },
      { code: 'notice.manage', label: 'Manage Notices', desc: 'Create, pin, and publish building notices' },
    ],
  },
];

export default function StaffPage() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPermsModalOpen, setEditPermsModalOpen] = useState(false);
  const [statusDialogTarget, setStatusDialogTarget] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [deleteStaffTarget, setDeleteStaffTarget] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(false);

  // New staff form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    permission_codes: ['building.manage', 'unit.manage', 'meter.enter'],
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit permissions state
  const [currentPerms, setCurrentPerms] = useState([]);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/staff');
      setStaffList(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load staff list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleDeleteStaff = async () => {
    if (!deleteStaffTarget) return;
    setDeletingStaff(true);
    try {
      await api.delete(`/staff/${deleteStaffTarget.id}`);
      setDeleteStaffTarget(null);
      fetchStaff();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete staff member');
    } finally {
      setDeletingStaff(false);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setFormError('');

    if (formData.password.length < 8) {
      setFormError('Password must be at least 8 characters long');
      return;
    }
    if (!/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
      setFormError('Password must contain at least one letter and one number');
      return;
    }

    setSaving(true);
    try {
      await api.post('/staff', formData);
      setCreateModalOpen(false);
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        permission_codes: ['building.manage', 'unit.manage', 'meter.enter'],
      });
      fetchStaff();
    } catch (err) {
      setFormError(err.message || 'Failed to create staff manager');
    } finally {
      setSaving(false);
    }
  };

  const openEditPermissions = (staff) => {
    setSelectedStaff(staff);
    setCurrentPerms(staff.permission_codes || []);
    setEditPermsModalOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!selectedStaff) return;
    setSaving(true);
    try {
      await api.put(`/staff/${selectedStaff.id}/permissions`, {
        permission_codes: currentPerms,
      });
      setEditPermsModalOpen(false);
      fetchStaff();
    } catch (err) {
      alert(err.message || 'Failed to update permissions');
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (code, isCreate = false) => {
    if (isCreate) {
      setFormData((prev) => ({
        ...prev,
        permission_codes: prev.permission_codes.includes(code)
          ? prev.permission_codes.filter((c) => c !== code)
          : [...prev.permission_codes, code],
      }));
    } else {
      setCurrentPerms((prev) =>
        prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
      );
    }
  };

  const handleToggleStatus = async () => {
    if (!statusDialogTarget) return;
    try {
      await api.patch(`/staff/${statusDialogTarget.id}/status`, {
        is_active: !statusDialogTarget.is_active,
      });
      setStatusDialogTarget(null);
      fetchStaff();
    } catch (err) {
      alert(err.message || 'Failed to change staff status');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-primary" />
            Staff & Permissions
          </h2>
          <p className="text-muted-foreground text-sm">
            Recruit managers and delegate fine-grained operational roles across your properties.
          </p>
        </div>

        <Button onClick={() => setCreateModalOpen(true)} className="gap-2">
          <UserPlus className="h-4 w-4" /> Add Manager
        </Button>
      </div>

      {/* Main Staff Card */}
      <Card>
        <CardHeader>
          <CardTitle>Manager Accounts</CardTitle>
          <CardDescription>
            All staff members below operate within your workspace. Only the permissions you grant are accessible to them.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="p-4 mb-4 rounded-md bg-destructive/15 text-destructive border border-destructive/20 text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : staffList.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-lg">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-base font-semibold">No manager accounts yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
                Create a manager account to delegate building maintenance, rent collection, and meter entries.
              </p>
              <Button onClick={() => setCreateModalOpen(true)} variant="outline" className="gap-2">
                <UserPlus className="h-4 w-4" /> Create First Staff Manager
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Contact Phone</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date Added</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffList.map((staff) => (
                  <TableRow key={staff.id}>
                    <TableCell>
                      <div className="font-medium text-foreground">{staff.name}</div>
                      <div className="text-xs text-muted-foreground">{staff.email}</div>
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {staff.phone || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="gap-1 font-normal">
                        <Key className="h-3 w-3" />
                        {staff.permission_codes?.length || 0} granted
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {staff.is_active ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <Badge variant="secondary" className="opacity-70">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(staff.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => openEditPermissions(staff)}
                            className="gap-2 cursor-pointer"
                          >
                            <Shield className="h-4 w-4" /> Edit Permissions
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setStatusDialogTarget(staff)}
                            className={`gap-2 cursor-pointer ${
                              staff.is_active ? 'text-destructive' : 'text-emerald-600'
                            }`}
                          >
                            {staff.is_active ? (
                              <>
                                <UserX className="h-4 w-4" /> Deactivate Staff
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-4 w-4" /> Activate Staff
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteStaffTarget(staff)}
                            className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" /> Delete Staff Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 1. Add Staff Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Add Manager Account
            </DialogTitle>
            <DialogDescription>
              Create credentials for your property staff and choose what modules they can access.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateStaff} className="space-y-4 py-2">
            {formError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="staff_name">Full Name</Label>
                <Input
                  id="staff_name"
                  placeholder="e.g. Tariqul Islam"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_email">Email Address (Login)</Label>
                <Input
                  id="staff_email"
                  type="email"
                  placeholder="manager@homebase.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_phone">BD Phone Number</Label>
                <Input
                  id="staff_phone"
                  placeholder="017XXXXXXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_password">Temporary Password</Label>
                <Input
                  id="staff_password"
                  type="password"
                  placeholder="Min 8 chars, letter & number"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Assign Operational Permissions</Label>
                <span className="text-xs text-muted-foreground">
                  {formData.permission_codes.length} selected
                </span>
              </div>

              <div className="space-y-4 border rounded-lg p-4 bg-muted/20">
                {PERMISSION_GROUPS.map((group) => (
                  <div key={group.category} className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {group.category}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.permissions.map((p) => {
                        const checked = formData.permission_codes.includes(p.code);
                        return (
                          <div
                            key={p.code}
                            onClick={() => togglePermission(p.code, true)}
                            className={`flex items-start gap-2.5 p-2 rounded-md border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-primary/5 border-primary/40'
                                : 'bg-card border-border hover:bg-muted/40'
                            }`}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => togglePermission(p.code, true)}
                            />
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">{p.label}</p>
                              <p className="text-[11px] text-muted-foreground leading-tight">
                                {p.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Staff Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Edit Permissions Modal */}
      <Dialog open={editPermsModalOpen} onOpenChange={setEditPermsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Manage Permissions: {selectedStaff?.name}
            </DialogTitle>
            <DialogDescription>
              Update operational privileges for this manager account.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{currentPerms.length} privileges active</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setCurrentPerms(
                      PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.code))
                    )
                  }
                  className="h-7 text-xs"
                >
                  Select All
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPerms([])}
                  className="h-7 text-xs"
                >
                  Deselect All
                </Button>
              </div>
            </div>

            <div className="space-y-4 border rounded-lg p-4 bg-muted/20">
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.category} className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {group.category}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.permissions.map((p) => {
                      const checked = currentPerms.includes(p.code);
                      return (
                        <div
                          key={p.code}
                          onClick={() => togglePermission(p.code, false)}
                          className={`flex items-start gap-2.5 p-2 rounded-md border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-primary/5 border-primary/40'
                              : 'bg-card border-border hover:bg-muted/40'
                          }`}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => togglePermission(p.code, false)}
                          />
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground">{p.label}</p>
                            <p className="text-[11px] text-muted-foreground leading-tight">
                              {p.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditPermsModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button onClick={handleSavePermissions} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Privileges
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Confirm Status Change AlertDialog */}
      <AlertDialog
        open={!!statusDialogTarget}
        onOpenChange={(open) => !open && setStatusDialogTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusDialogTarget?.is_active ? 'Deactivate' : 'Activate'} Staff Account?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusDialogTarget?.is_active
                ? `Deactivating ${statusDialogTarget?.name} will immediately block their login sessions and prevent them from accessing any workspace data.`
                : `Reactivating ${statusDialogTarget?.name} will restore their login access with their configured permissions.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleStatus}
              className={statusDialogTarget?.is_active ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}
            >
              Confirm {statusDialogTarget?.is_active ? 'Deactivation' : 'Activation'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 4. Confirm Delete Staff Account AlertDialog */}
      <AlertDialog
        open={!!deleteStaffTarget}
        onOpenChange={(open) => !open && setDeleteStaffTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Staff Member Account?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <span className="font-semibold text-foreground">{deleteStaffTarget?.name}</span>?
              This will immediately revoke all privileges and remove their account from your workspace. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingStaff}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStaff}
              disabled={deletingStaff}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingStaff ? 'Deleting...' : 'Delete Staff Member'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
