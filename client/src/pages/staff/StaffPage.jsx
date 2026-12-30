import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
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
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  ShieldCheck,
  UserPlus,
  Users,
  KeyRound,
  Shield,
  UserCheck,
  UserX,
  Loader2,
  AlertCircle,
  Trash2,
  Pencil,
  MoreHorizontal,
  RefreshCw,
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

const TOTAL_PERMISSION_CODES = PERMISSION_GROUPS.reduce(
  (sum, g) => sum + g.permissions.length,
  0
);

const ROLE_PRESETS = [
  {
    key: 'full_manager',
    label: 'Full Property Manager',
    desc: '12 operational permissions',
    codes: [
      'building.manage',
      'unit.manage',
      'tenant.manage',
      'agreement.manage',
      'meter.enter',
      'invoice.manage',
      'payment.collect',
      'expense.manage',
      'report.view',
      'maintenance.manage',
      'complaint.manage',
      'notice.manage',
    ],
  },
  {
    key: 'accounts_manager',
    label: 'Accounts & Billing Manager',
    desc: 'Meters, invoices, payments, expenses & reports',
    codes: [
      'meter.enter',
      'invoice.manage',
      'payment.collect',
      'expense.manage',
      'report.view',
    ],
  },
  {
    key: 'maintenance_staff',
    label: 'Maintenance & Field Staff',
    desc: 'Maintenance, complaints & notices',
    codes: [
      'maintenance.manage',
      'complaint.manage',
      'notice.manage',
    ],
  },
];

function isPresetActive(selectedCodes, presetCodes) {
  if (!Array.isArray(selectedCodes)) return false;
  if (selectedCodes.length !== presetCodes.length) return false;
  return presetCodes.every((c) => selectedCodes.includes(c));
}

export default function StaffPage() {
  const { user } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPermsModalOpen, setEditPermsModalOpen] = useState(false);
  const [statusDialogTarget, setStatusDialogTarget] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [deleteStaffTarget, setDeleteStaffTarget] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    permission_codes: ['building.manage', 'unit.manage', 'meter.enter'],
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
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
      toast.success(`Removed staff account for ${deleteStaffTarget.name}`);
      setDeleteStaffTarget(null);
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete staff member');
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
      toast.success(`Created manager account for ${formData.name}`);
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
      toast.success(`Updated permissions for ${selectedStaff.name}`);
      setEditPermsModalOpen(false);
      fetchStaff();
    } catch (err) {
      toast.error(err.message || 'Failed to update permissions');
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
      toast.success(
        `${statusDialogTarget.name} has been ${statusDialogTarget.is_active ? 'deactivated' : 'activated'}`
      );
      setStatusDialogTarget(null);
      fetchStaff();
    } catch (err) {
      toast.error(err.message || 'Failed to change staff status');
    }
  };

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        formatEntityId('staff', s.id).toLowerCase().includes(q) ||
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.email || '').toLowerCase().includes(q) ||
        String(s.phone || '').toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? s.is_active : !s.is_active);
      return matchesSearch && matchesStatus;
    });
  }, [staffList, search, statusFilter]);

  const activeCount = staffList.filter((s) => s.is_active).length;
  const disabledCount = staffList.length - activeCount;

  const columns = [
    { key: 'id', label: 'STAFF ID' },
    { key: 'name', label: 'NAME' },
    { key: 'email', label: 'EMAIL' },
    { key: 'role', label: 'ROLE' },
    { key: 'permissions', label: 'PERMISSIONS' },
    { key: 'added', label: 'DATE ADDED' },
    { key: 'status', label: 'STATUS' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="STAFF ACCOUNTS"
          value={staffList.length}
          subtitle={`${activeCount} active · ${disabledCount} disabled in workspace`}
          icon={Users}
          accent="teal"
        />
        <KpiCard
          label="RBAC ROLES"
          value={3}
          subtitle="Owner, Manager (custom), Tenant"
          icon={ShieldCheck}
          accent="blue"
        />
        <KpiCard
          label="PERMISSION CODES"
          value={TOTAL_PERMISSION_CODES}
          subtitle="Granular module-level access control"
          icon={KeyRound}
          accent="purple"
        />
        <KpiCard
          label="YOUR ROLE"
          value={user?.role === 'OWNER' ? 'Owner' : user?.role || 'Staff'}
          subtitle="Full workspace & billing control"
          icon={Shield}
          accent="emerald"
        />
      </div>

      {error && (
        <div className="p-3.5 rounded-[10px] bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Workspace Staff Table */}
      <DataTableShell
        title="Workspace staff"
        subtitle="Toggle active status or customize any Manager's permission checkboxes"
        primaryAction={{
          label: 'New manager',
          icon: UserPlus,
          onClick: () => setCreateModalOpen(true),
        }}
        secondaryActions={[
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchStaff,
          },
        ]}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, email or phone..."
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        }
        columns={columns}
        isEmpty={!loading && filteredStaff.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No manager accounts yet</p>
            <p className="text-[11px] text-[#475569] mt-1">
              Click &quot;New manager&quot; to delegate maintenance, rent collection, or meter entries.
            </p>
          </div>
        }
        pagination={{
          from: filteredStaff.length === 0 ? 0 : 1,
          to: filteredStaff.length,
          total: filteredStaff.length,
          page: 1,
          totalPages: 1,
          onPageChange: () => {},
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={8} className="px-5 py-8 text-center text-[#475569]">
              Loading staff accounts...
            </td>
          </tr>
        ) : (
          filteredStaff.map((staff) => {
            const roleKey = String(staff.role || 'MANAGER').toUpperCase();
            return (
              <tr key={staff.id} className="hover:bg-[#F8FAFB] transition-colors">
                <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {formatEntityId('staff', staff.id)}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{staff.name}</div>
                  {staff.phone && (
                    <div className="text-[11px] text-[#475569] tabular-nums">{staff.phone}</div>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[#334155]">{staff.email}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge
                    status={roleKey === 'OWNER' ? 'OWNER' : 'MANAGER'}
                    label={roleKey === 'OWNER' ? 'Owner' : 'Manager'}
                  />
                </td>
                <td className="px-5 py-3.5 font-semibold text-[#0F172A] tabular-nums">
                  {roleKey === 'OWNER'
                    ? `All ${TOTAL_PERMISSION_CODES} / ${TOTAL_PERMISSION_CODES}`
                    : `${staff.permission_codes?.length || 0} of ${TOTAL_PERMISSION_CODES} codes`}
                </td>
                <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                  {formatDate(staff.created_at)}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge
                    status={staff.is_active ? 'ACTIVE' : 'INACTIVE'}
                    label={staff.is_active ? 'Active' : 'Inactive'}
                  />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPermissions(staff)}
                      title="Edit permissions"
                      className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] inline-flex items-center justify-center text-[#475569] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          title="More actions"
                          className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] inline-flex items-center justify-center text-[#475569] transition-colors"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => openEditPermissions(staff)}
                          className="gap-2 cursor-pointer text-xs"
                        >
                          <Shield className="h-3.5 w-3.5" /> Edit Permissions
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setStatusDialogTarget(staff)}
                          className={`gap-2 cursor-pointer text-xs ${
                            staff.is_active ? 'text-[#D63333]' : 'text-[#059669]'
                          }`}
                        >
                          {staff.is_active ? (
                            <>
                              <UserX className="h-3.5 w-3.5" /> Deactivate Staff
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" /> Activate Staff
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteStaffTarget(staff)}
                          className="gap-2 cursor-pointer text-xs text-[#D63333]"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete Staff Member
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </DataTableShell>

      {/* 1. Add Staff Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add manager account
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Create credentials for property staff and choose their module permissions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateStaff} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              MANAGER PROFILE
            </div>

            {formError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="staff_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Full Name *
                </Label>
                <Input
                  id="staff_name"
                  placeholder="e.g. Tariqul Islam"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_email" className="text-[12px] font-semibold text-[#0F172A]">
                  Email Address *
                </Label>
                <Input
                  id="staff_email"
                  type="email"
                  placeholder="manager@homebase.com"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_phone" className="text-[12px] font-semibold text-[#0F172A]">
                  BD Phone Number
                </Label>
                <Input
                  id="staff_phone"
                  placeholder="017XXXXXXXX"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_password" className="text-[12px] font-semibold text-[#0F172A]">
                  Temporary Password *
                </Label>
                <Input
                  id="staff_password"
                  type="password"
                  placeholder="Min 8 chars, letter & number"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
                  OPERATIONAL PERMISSIONS
                </span>
                <span className="text-[11px] font-semibold text-[#0F766E] tabular-nums">
                  {formData.permission_codes.length} of {TOTAL_PERMISSION_CODES} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ROLE_PRESETS.map((preset) => {
                  const active = isPresetActive(formData.permission_codes, preset.codes);
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          permission_codes: [...preset.codes],
                        }))
                      }
                      title={preset.desc}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        active
                          ? 'bg-[#147A6E] text-white border-[#147A6E]'
                          : 'bg-white text-[#334155] border-[#D4DCDF] hover:border-[#147A6E] hover:text-[#0F766E]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 border border-[#E5EAEB] rounded-[10px] p-3.5 bg-[#F8FAFB] max-h-60 overflow-y-auto">
                {PERMISSION_GROUPS.map((group) => (
                  <div key={group.category} className="space-y-1.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                      {group.category}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.permissions.map((p) => {
                        const checked = formData.permission_codes.includes(p.code);
                        return (
                          <div
                            key={p.code}
                            onClick={() => togglePermission(p.code, true)}
                            className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#F0FDFA] border-[#147A6E]/40'
                                : 'bg-white border-[#E5EAEB] hover:bg-[#F8FAFB]'
                            }`}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => togglePermission(p.code, true)}
                            />
                            <div className="space-y-0.5">
                              <p className="font-semibold text-[#0F172A] text-[11.5px]">{p.label}</p>
                              <p className="text-[10.5px] text-[#475569] leading-tight">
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

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateModalOpen(false)}
                disabled={saving}
                className="border-[#E5EAEB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Manager
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Edit Permissions Modal */}
      <Dialog open={editPermsModalOpen} onOpenChange={setEditPermsModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Manage permissions: {selectedStaff?.name}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Update operational privileges for this manager account.
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0F766E] tabular-nums">
                {currentPerms.length} of {TOTAL_PERMISSION_CODES} privileges active
              </span>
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

            <div className="flex flex-wrap gap-1.5">
              {ROLE_PRESETS.map((preset) => {
                const active = isPresetActive(currentPerms, preset.codes);
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setCurrentPerms([...preset.codes])}
                    title={preset.desc}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#147A6E] text-white border-[#147A6E]'
                        : 'bg-white text-[#334155] border-[#D4DCDF] hover:border-[#147A6E] hover:text-[#0F766E]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border border-[#E5EAEB] rounded-[10px] p-3.5 bg-[#F8FAFB] max-h-80 overflow-y-auto">
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.category} className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#334155]">
                    {group.category}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.permissions.map((p) => {
                      const checked = currentPerms.includes(p.code);
                      return (
                        <div
                          key={p.code}
                          onClick={() => togglePermission(p.code, false)}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#F0FDFA] border-[#147A6E]/40'
                              : 'bg-white border-[#E5EAEB] hover:bg-[#F8FAFB]'
                          }`}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => togglePermission(p.code, false)}
                          />
                          <div className="space-y-0.5">
                            <p className="font-semibold text-[#0F172A] text-[11.5px]">{p.label}</p>
                            <p className="text-[10.5px] text-[#475569] leading-tight">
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

          <DialogFooter className="px-6 py-4 border-t border-[#E5EAEB] gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditPermsModalOpen(false)}
              disabled={saving}
              className="border-[#E5EAEB] text-[#334155]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSavePermissions}
              disabled={saving}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
            >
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
                ? `Deactivating ${statusDialogTarget?.name} will immediately block their login sessions.`
                : `Reactivating ${statusDialogTarget?.name} will restore their login access.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleStatus}
              className={
                statusDialogTarget?.is_active
                  ? 'bg-[#D63333] text-white hover:bg-[#B91C1C]'
                  : 'bg-[#147A6E] text-white hover:bg-[#0F5E55]'
              }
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
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-foreground">{deleteStaffTarget?.name}</span>?
              This will immediately revoke all privileges and remove their account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingStaff}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStaff}
              disabled={deletingStaff}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deletingStaff ? 'Deleting...' : 'Delete Staff Member'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
