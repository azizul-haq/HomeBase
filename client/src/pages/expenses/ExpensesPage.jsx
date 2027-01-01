import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { formatDate, formatMoney, formatEntityId, getTodayDhaka } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Wallet,
  Calendar,
  Layers,
  Wrench,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Loader2,
} from 'lucide-react';

export default function ExpensesPage() {
  const { user } = useAuth();
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const isOwner = user?.role === 'OWNER';
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedBuilding, setSelectedBuilding] = useState(
    scopeBuildingId !== 'ALL' ? scopeBuildingId : 'ALL'
  );

  useEffect(() => {
    setSelectedBuilding(scopeBuildingId !== 'ALL' ? scopeBuildingId : 'ALL');
    setPage(1);
  }, [scopeBuildingId]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseSubmitting, setExpenseSubmitting] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    category_id: '',
    building_id: '',
    amount: '',
    expense_date: getTodayDhaka(),
    description: '',
    paid_to: '',
  });

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/expense-categories');
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load expense categories:', err);
    }
  };

  const fetchBuildings = async () => {
    try {
      const res = await api.get('/buildings?limit=100');
      setBuildings(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (selectedCategory && selectedCategory !== 'ALL') params.category_id = selectedCategory;
      if (selectedBuilding && selectedBuilding !== 'ALL') params.building_id = selectedBuilding;
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const [expRes, sumRes] = await Promise.all([
        api.get('/expenses', { params }),
        api.get('/expenses/summary', { params }),
      ]);

      setExpenses(expRes.data?.data || expRes.data || []);
      if (expRes.meta) {
        setMeta(expRes.meta);
      }
      setSummary(sumRes.data?.data || sumRes.data || null);
    } catch (err) {
      console.error('Failed to load expenses:', err);
      toast.error('Failed to load expenses list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchBuildings();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchExpenses();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, selectedBuilding, fromDate, toDate, page]);

  const handleOpenAddModal = () => {
    setEditingExpenseId(null);
    setExpenseForm({
      category_id: categories[0]?.id ? String(categories[0].id) : '',
      building_id: 'corporate',
      amount: '',
      expense_date: getTodayDhaka(),
      description: '',
      paid_to: '',
    });
    setExpenseModalOpen(true);
  };

  const handleOpenEditModal = (exp) => {
    setEditingExpenseId(exp.id);
    setExpenseForm({
      category_id: exp.category_id ? String(exp.category_id) : '',
      building_id: exp.building_id ? String(exp.building_id) : 'corporate',
      amount: exp.amount !== undefined && exp.amount !== null ? String(exp.amount) : '',
      expense_date: exp.expense_date ? String(exp.expense_date).slice(0, 10) : '',
      description: exp.description || '',
      paid_to: exp.paid_to || '',
    });
    setExpenseModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    try {
      setExpenseSubmitting(true);
      const payload = {
        category_id: Number(expenseForm.category_id),
        building_id: expenseForm.building_id === 'corporate' ? null : Number(expenseForm.building_id),
        amount: Number(expenseForm.amount),
        expense_date: expenseForm.expense_date,
        description: expenseForm.description,
        paid_to: expenseForm.paid_to,
      };

      if (editingExpenseId) {
        await api.put(`/expenses/${editingExpenseId}`, payload);
        toast.success('Expense updated successfully');
      } else {
        await api.post('/expenses', payload);
        toast.success('Expense recorded successfully');
      }

      setExpenseModalOpen(false);
      fetchExpenses();
    } catch (err) {
      console.error('Failed to save expense:', err);
      toast.error(err.response?.data?.message || 'Failed to record expense');
    } finally {
      setExpenseSubmitting(false);
    }
  };

  const handleDeleteExpense = (id) => {
    setExpenseToDelete(id);
  };

  const confirmDeleteExpense = async () => {
    if (!expenseToDelete) return;
    setDeletingExpense(true);
    try {
      await api.delete(`/expenses/${expenseToDelete}`);
      toast.success('Expense deleted successfully');
      setExpenseToDelete(null);
      fetchExpenses();
    } catch (err) {
      console.error('Failed to delete expense:', err);
      toast.error(err.response?.data?.message || 'Failed to delete expense');
    } finally {
      setDeletingExpense(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      setCatSubmitting(true);
      await api.post('/expense-categories', { name: newCatName.trim() });
      toast.success('Category created');
      setNewCatName('');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.delete(`/expense-categories/${id}`);
      toast.success('Category removed');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete category in use');
    }
  };

  const kpis = useMemo(() => {
    const totalAmount = Number(summary?.total_amount ?? expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const thisMonthAmount = expenses
      .filter((e) => String(e.expense_date || '').startsWith(currentMonthPrefix))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const linkedRepairs = expenses.filter((e) => Boolean(e.maintenance_request_id));
    const linkedRepairsAmount = Number(
      summary?.linked_repairs_amount ??
        linkedRepairs.reduce((s, e) => s + (Number(e.amount) || 0), 0)
    );
    const linkedRepairsCount = Number(
      summary?.linked_repairs_count ?? linkedRepairs.length
    );
    return {
      totalAmount,
      totalCount: summary?.total_count ?? expenses.length,
      thisMonthAmount,
      categoriesCount: categories.length,
      linkedRepairsCount,
      linkedRepairsAmount,
    };
  }, [summary, expenses, categories.length]);

  const columns = [
    { key: 'id', label: isBn ? 'আইডি' : 'ID' },
    { key: 'date', label: isBn ? 'তারিখ' : 'Date' },
    { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
    { key: 'property', label: isBn ? 'ভবন' : 'Building' },
    { key: 'description', label: isBn ? 'বিবরণ ও প্রাপক' : 'Description & Paid To' },
    { key: 'amount', label: isBn ? 'টাকা' : 'Amount', align: 'right' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট খরচ' : 'Total Expenses'}
          value={formatMoney(kpis.totalAmount)}
          subtitle={isBn ? `${kpis.totalCount}টি খরচের এন্ট্রি` : `${kpis.totalCount} entries in view`}
          icon={Wallet}
          accent="teal"
          highlight
        />
        <KpiCard
          label={isBn ? 'এই মাসের খরচ' : 'This Month'}
          value={formatMoney(kpis.thisMonthAmount)}
          subtitle={isBn ? 'চলতি মাসের পরিচালনা ব্যয়' : 'Current month spend'}
          icon={Calendar}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'ক্যাটাগরি' : 'Categories'}
          value={kpis.categoriesCount}
          subtitle={isBn ? 'খরচের খাতসমূহ' : 'Expense categories'}
          icon={Layers}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'মেরামত খরচ' : 'Repair Costs'}
          value={formatMoney(kpis.linkedRepairsAmount)}
          subtitle={
            isBn
              ? `${kpis.linkedRepairsCount}টি মেরামত কাজ থেকে`
              : `From ${kpis.linkedRepairsCount} repair ticket(s)`
          }
          icon={Wrench}
          accent="amber"
        />
      </div>

      {/* Expenses Table */}
      <DataTableShell
        primaryAction={{
          label: isBn ? 'খরচ যোগ করুন' : 'Add Expense',
          icon: Plus,
          onClick: handleOpenAddModal,
        }}
        secondaryActions={[
          {
            label: isBn ? 'ক্যাটাগরি' : 'Categories',
            icon: Layers,
            onClick: () => setCatModalOpen(true),
          },
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchExpenses,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder={
          isBn ? 'বিবরণ, প্রাপক বা ভবন খুঁজুন...' : 'Search description, paid to, building...'
        }
        filters={
          <>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
            >
              <option value="ALL">{isBn ? 'সব ক্যাটাগরি' : 'All categories'}</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedBuilding}
              onChange={(e) => {
                setSelectedBuilding(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#0F766E] focus:border-[#0E2620]"
            >
              <option value="ALL">All properties</option>
              <option value="corporate">Corporate / General</option>
              {buildings.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {formatEntityId('building', b.id)} · {b.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              title="From date"
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[12px] text-[#334155] tabular-nums focus:outline-none focus:ring-1 focus:ring-[#0F766E]"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              title="To date"
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[12px] text-[#334155] tabular-nums focus:outline-none focus:ring-1 focus:ring-[#0F766E]"
            />
          </>
        }
        columns={columns}
        isEmpty={!loading && expenses.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No expense records found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              Click &quot;Record expense&quot; to log an operating or repair expenditure.
            </p>
          </div>
        }
        pagination={{
          from: (meta.total || expenses.length) === 0 ? 0 : (page - 1) * (meta.limit || 10) + 1,
          to: Math.min(page * (meta.limit || 10), meta.total || expenses.length),
          total: meta.total || expenses.length,
          page,
          totalPages: meta.totalPages || 1,
          onPageChange: setPage,
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
              Loading expenses...
            </td>
          </tr>
        ) : (
          expenses.map((exp) => (
            <tr key={exp.id} className="hover:bg-[#F9FAFB] transition-colors">
              <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                {formatEntityId('expense', exp.id)}
              </td>
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {formatDate(exp.expense_date)}
              </td>
              <td className="px-5 py-3.5">
                <StatusBadge status="ASSIGNED" label={exp.category_name} />
              </td>
              <td className="px-5 py-3.5 text-[#0F172A] font-medium">
                {exp.building_name || 'Corporate / General'}
              </td>
              <td className="px-5 py-3.5">
                <div className="font-semibold text-[#0F172A] flex items-center gap-2">
                  <span>{exp.description || 'No description provided'}</span>
                  {exp.maintenance_request_id && (
                    <StatusBadge
                      status="MAINTENANCE"
                      label={formatEntityId('maintenance', exp.maintenance_request_id)}
                    />
                  )}
                </div>
                {exp.paid_to && (
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    Paid to: {exp.paid_to}
                  </div>
                )}
              </td>
              <td className="px-5 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                {formatMoney(exp.amount)}
              </td>
              <td className="px-5 py-3.5 text-right">
                <div className="inline-flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(exp)}
                    title="Edit expense"
                    className="h-7 w-7 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] inline-flex items-center justify-center text-[#475569] transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      title="Delete expense"
                      className="h-7 w-7 rounded-md border border-[#FECACA] bg-white hover:bg-[#FEF2F2] inline-flex items-center justify-center text-[#D63333] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </DataTableShell>

      {/* RECORD / EDIT EXPENSE MODAL */}
      <Dialog open={expenseModalOpen} onOpenChange={setExpenseModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {editingExpenseId ? 'Edit operational expense' : 'Record operational expense'}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Enter financial details and recipient for this expenditure.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              EXPENSE DETAILS
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="category_id" className="text-[12px] font-semibold text-[#0F172A]">
                  Expense Category *
                </Label>
                <Select
                  value={expenseForm.category_id}
                  onValueChange={(val) => setExpenseForm({ ...expenseForm, category_id: val })}
                  required
                >
                  <SelectTrigger id="category_id" className="border-[#E5E7EB]">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="building_id" className="text-[12px] font-semibold text-[#0F172A]">
                  Property / Location
                </Label>
                <Select
                  value={expenseForm.building_id}
                  onValueChange={(val) => setExpenseForm({ ...expenseForm, building_id: val })}
                >
                  <SelectTrigger id="building_id" className="border-[#E5E7EB]">
                    <SelectValue placeholder="Select property" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corporate">Corporate / General Overhead</SelectItem>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-[12px] font-semibold text-[#0F172A]">
                  Amount (BDT ৳) *
                </Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  required
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="expense_date" className="text-[12px] font-semibold text-[#0F172A]">
                  Expense Date *
                </Label>
                <Input
                  id="expense_date"
                  type="date"
                  max={getTodayDhaka()}
                  required
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20 tabular-nums"
                  value={expenseForm.expense_date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="paid_to" className="text-[12px] font-semibold text-[#0F172A]">
                  Paid To (Vendor / Provider)
                </Label>
                <Input
                  id="paid_to"
                  placeholder="e.g. DESCO, Karim Plumber"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                  value={expenseForm.paid_to}
                  onChange={(e) => setExpenseForm({ ...expenseForm, paid_to: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-[12px] font-semibold text-[#0F172A]">
                  Notes / Description
                </Label>
                <Input
                  id="description"
                  placeholder="Details of item or repair"
                  className="border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5E7EB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setExpenseModalOpen(false)}
                disabled={expenseSubmitting}
                className="border-[#E5E7EB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={expenseSubmitting}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white gap-2"
              >
                {expenseSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingExpenseId ? 'Update Expense' : 'Save Expense'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CATEGORY MANAGER MODAL */}
      <Dialog open={catModalOpen} onOpenChange={setCatModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5E7EB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Manage expense categories
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Create or manage custom categories for tracking property expenditures.
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 space-y-4">
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <Input
                placeholder="New category name..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="text-xs border-[#E5E7EB] focus:border-[#0E2620] focus:ring-[#0F766E]/20"
              />
              <Button
                type="submit"
                size="sm"
                disabled={catSubmitting || !newCatName.trim()}
                className="bg-[#0E2620] hover:bg-[#173B32] text-white"
              >
                Add
              </Button>
            </form>

            <div className="space-y-1 max-h-60 overflow-y-auto divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-[10px] px-3">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="font-medium text-[#0F172A]">{c.name}</span>
                  <button
                    type="button"
                    className="h-6 w-6 rounded hover:bg-[#FFF1F2] flex items-center justify-center text-[#E11D48]"
                    onClick={() => handleDeleteCategory(c.id)}
                    title="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[#E5E7EB]">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCatModalOpen(false)}
              className="border-[#E5E7EB]"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!expenseToDelete}
        onOpenChange={(open) => !open && setExpenseToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this expense record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingExpense}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteExpense}
              disabled={deletingExpense}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deletingExpense ? 'Deleting...' : 'Delete Expense'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
