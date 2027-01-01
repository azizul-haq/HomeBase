import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Zap,
  Plus,
  Sliders,
  Trash2,
  Edit2,
  ShieldCheck,
  Flame,
  Droplets,
  Wifi,
  Trash,
  HelpCircle,
  FileCheck,
  Receipt,
} from 'lucide-react';

const getBillIcon = (name) => {
  const lower = name.toLowerCase();
  if (lower.includes('elec') || lower.includes('power')) return Zap;
  if (lower.includes('gas')) return Flame;
  if (lower.includes('water')) return Droplets;
  if (lower.includes('net') || lower.includes('wifi')) return Wifi;
  if (lower.includes('garb') || lower.includes('waste')) return Trash;
  return Sliders;
};

export default function BillTypesPage() {
  const { isBn } = useWorkspaceLang();
  const [billTypes, setBillTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    calc: 'FIXED',
    default_amount: '',
    fixed_service_charge: '0',
    is_active: true,
  });

  // Delete Alert State
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingType, setDeletingType] = useState(null);

  const fetchBillTypes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/bill-types');
      setBillTypes(res.data);
    } catch (err) {
      console.error('Failed to load bill types:', err);
      toast.error('Failed to load utility bill catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillTypes();
  }, []);

  const handleOpenAdd = () => {
    setEditingType(null);
    setFormData({
      name: '',
      calc: 'FIXED',
      default_amount: '',
      fixed_service_charge: '0',
      is_active: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (type) => {
    setEditingType(type);
    setFormData({
      name: type.name,
      calc: type.calc,
      default_amount: type.default_amount,
      fixed_service_charge: type.fixed_service_charge || '0',
      is_active: type.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        calc: formData.calc,
        default_amount: Number(formData.default_amount) || 0,
        fixed_service_charge: Number(formData.fixed_service_charge) || 0,
        is_active: formData.is_active,
      };

      if (editingType) {
        await api.put(`/bill-types/${editingType.id}`, payload);
        toast.success(`Updated "${payload.name}" configuration`);
      } else {
        await api.post('/bill-types', payload);
        toast.success(`Created "${payload.name}" utility category`);
      }

      setModalOpen(false);
      fetchBillTypes();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save bill type';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingType) return;
    try {
      await api.delete(`/bill-types/${deletingType.id}`);
      toast.success(`Deleted "${deletingType.name}"`);
      setDeleteAlertOpen(false);
      fetchBillTypes();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete bill category';
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-Navigation Tabs: Monthly Bills | Bill Types */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#E2E8F0] p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <Link
            to="/billing/invoices"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] text-[13px] font-semibold transition-colors"
          >
            <Receipt className="h-3.5 w-3.5" />
            {isBn ? 'মাসিক বিল' : 'Monthly Bills'}
          </Link>
          <Link
            to="/billing/bill-types"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#123B36] text-white text-[13px] font-semibold"
          >
            <Sliders className="h-3.5 w-3.5" />
            {isBn ? 'বিলের ধরন ও রেট' : 'Bill Types & Rates'}
          </Link>
        </div>

        <Button
          onClick={handleOpenAdd}
          size="sm"
          className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5 text-[13px]"
        >
          <Plus className="h-4 w-4" /> {isBn ? 'নতুন বিলের ধরন' : 'Add Bill Type'}
        </Button>
      </div>

      {/* Grid of Categories */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : billTypes.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent className="space-y-3">
            <Zap className="h-8 w-8 text-muted-foreground mx-auto" />
            <h3 className="text-base font-semibold">No utility bill categories found</h3>
            <p className="text-xs text-muted-foreground">
              Click &quot;Add Bill Category&quot; to initialize your building billing catalog.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {billTypes.map((type) => {
            const Icon = getBillIcon(type.name);

            return (
              <Card
                key={type.id}
                className={`relative flex flex-col justify-between transition-all hover:border-primary/40 ${
                  !type.is_active ? 'opacity-60 bg-muted/20' : ''
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{type.name}</CardTitle>
                        <CardDescription className="text-xs">
                          {type.is_system ? 'System Standard Utility' : 'Custom Workspace Utility'}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge
                        variant={type.calc === 'METERED' ? 'warning' : 'outline'}
                        className="text-[10px]"
                      >
                        {type.calc}
                      </Badge>
                      {type.is_system && (
                        <Badge variant="secondary" className="text-[9px] py-0">
                          Protected
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs py-2">
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Default Rate</span>
                    <span className="font-bold font-mono text-foreground">
                      {formatMoney(type.default_amount)}
                      {type.calc === 'METERED' ? ' / unit' : ' / month'}
                    </span>
                  </div>

                  {type.calc === 'METERED' && (
                    <div className="flex justify-between py-1 border-b">
                      <span className="text-muted-foreground">Fixed Svc Charge</span>
                      <span className="font-mono text-foreground">
                        {formatMoney(type.fixed_service_charge || 0)} / month
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Active in Leases</span>
                    <span className="font-medium text-foreground">
                      {type.active_lease_count || 0} active agreement(s)
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="pt-2 border-t flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {type.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEdit(type)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>

                    {!type.is_system && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setDeletingType(type);
                          setDeleteAlertOpen(true);
                        }}
                        className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal: Add / Edit Bill Type */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" />
                {editingType ? `Edit "${editingType.name}"` : 'Add Utility Bill Category'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Define the calculation model and default rates for this utility bill.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label>Category Name</Label>
                <Input
                  placeholder="e.g. Generator Backup, Security Fee, High-speed Internet"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={editingType?.is_system}
                  required
                />
                {editingType?.is_system && (
                  <p className="text-[10px] text-muted-foreground italic">
                    Pre-seeded system utility categories cannot be renamed.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Calculation Model</Label>
                <select
                  className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={formData.calc}
                  onChange={(e) => setFormData({ ...formData, calc: e.target.value })}
                  disabled={editingType?.is_system}
                >
                  <option value="FIXED">FIXED (Flat recurring monthly fee)</option>
                  <option value="METERED">METERED (Rate per unit consumed + service charge)</option>
                  <option value="ONE_TIME">ONE_TIME (Non-recurring flat fee)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>
                    {formData.calc === 'METERED' ? 'Rate Per Unit (৳)' : 'Default Amount (৳)'}
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.default_amount}
                    onChange={(e) => setFormData({ ...formData, default_amount: e.target.value })}
                    required
                  />
                </div>

                {formData.calc === 'METERED' && (
                  <div className="space-y-1.5">
                    <Label>Fixed Service Fee (৳)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.fixed_service_charge}
                      onChange={(e) =>
                        setFormData({ ...formData, fixed_service_charge: e.target.value })
                      }
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Label>Active Status</Label>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingType ? 'Update Category' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Alert: Delete Confirmation */}
      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Utility Category</AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Are you sure you want to delete &quot;{deletingType?.name}&quot;? If it is linked to any lease
              agreements or invoices, the deletion will be blocked and you must deactivate it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
