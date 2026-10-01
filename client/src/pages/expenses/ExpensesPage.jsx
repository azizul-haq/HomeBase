import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Receipt,
  PlusCircle,
  Building2,
  Calendar,
  DollarSign,
  Search,
  Filter,
  Trash2,
  Wrench,
  TrendingDown,
  Layers,
  ArrowUpDown,
} from 'lucide-react';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedBuilding, setSelectedBuilding] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Add / Edit Expense Modal State
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseSubmitting, setExpenseSubmitting] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    category_id: '',
    building_id: '',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    description: '',
    paid_to: '',
  });

  // Category Manager Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catSubmitting, setCatSubmitting] = useState(false);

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
      const params = {};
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
    fetchExpenses();
  }, [selectedCategory, selectedBuilding, fromDate, toDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchExpenses();
  };

  const handleOpenAddModal = () => {
    setEditingExpenseId(null);
    setExpenseForm({
      category_id: categories[0]?.id ? String(categories[0].id) : '',
      building_id: 'corporate',
      amount: '',
      expense_date: new Date().toISOString().split('T')[0],
      description: '',
      paid_to: '',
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

  const handleDeleteExpense = async (id) => {
    if (!confirm('Are you sure you want to delete this expense record?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      toast.success('Expense deleted successfully');
      fetchExpenses();
    } catch (err) {
      console.error('Failed to delete expense:', err);
      toast.error(err.response?.data?.message || 'Failed to delete expense');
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

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Expense Management</h2>
          <p className="text-muted-foreground text-sm">
            Track building operational overheads, utility charges, repairs, and corporate spending.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCatModalOpen(true)}
            className="gap-1.5"
          >
            <Layers className="h-4 w-4" /> Categories
          </Button>
          <Button size="sm" onClick={handleOpenAddModal} className="gap-1.5">
            <PlusCircle className="h-4 w-4" /> Record Expense
          </Button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-destructive">
              {formatMoney(summary?.total_amount || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Across {summary?.total_count || 0} recorded entries in view
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Building Operational</CardTitle>
            <Building2 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">
              {formatMoney(
                (summary?.by_building || [])
                  .filter((b) => b.building_id !== 0)
                  .reduce((sum, b) => sum + b.total_amount, 0)
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Assigned directly to property operations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Corporate & General</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">
              {formatMoney(
                (summary?.by_building || [])
                  .find((b) => b.building_id === 0)?.total_amount || 0
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Unassigned workspace overheads
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search description, recipient, or property..."
                className="pl-9 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48 text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
              <SelectTrigger className="w-full sm:w-48 text-xs">
                <SelectValue placeholder="All Properties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Properties</SelectItem>
                <SelectItem value="corporate">Corporate / General</SelectItem>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <Input
                type="date"
                className="text-xs h-9 w-32"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                title="From Date"
              />
              <span className="text-muted-foreground text-xs">&rarr;</span>
              <Input
                type="date"
                className="text-xs h-9 w-32"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                title="To Date"
              />
            </div>

            <Button type="submit" size="sm" variant="secondary" className="text-xs">
              Filter
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Expenses Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Property Assignment</TableHead>
                <TableHead>Description & Recipient</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-muted-foreground">
                    Loading expenses...
                  </TableCell>
                </TableRow>
              ) : expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                    No expense records found matching current criteria.
                  </TableCell>
                </TableRow>
              ) : (
                expenses.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {formatDate(exp.expense_date)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs font-normal">
                        {exp.category_name}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {exp.building_name ? (
                        <div className="flex items-center gap-1.5 text-xs text-foreground font-medium">
                          <Building2 className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                          <span className="truncate max-w-[160px]">{exp.building_name}</span>
                        </div>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Corporate / General
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium text-foreground flex items-center gap-2">
                          <span>{exp.description || 'No description provided'}</span>
                          {exp.maintenance_request_id && (
                            <Badge variant="outline" className="text-[9px] gap-1 border-primary/40 text-primary">
                              <Wrench className="h-2.5 w-2.5" /> Ticket #{exp.maintenance_request_id}
                            </Badge>
                          )}
                        </p>
                        {exp.paid_to && (
                          <p className="text-[11px] text-muted-foreground">Paid to: {exp.paid_to}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-sm text-foreground">
                      {formatMoney(exp.amount)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteExpense(exp.id)}
                        title="Delete expense"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* RECORD / EDIT EXPENSE MODAL */}
      <Dialog open={expenseModalOpen} onOpenChange={setExpenseModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" /> Record Operational Expense
            </DialogTitle>
            <DialogDescription>
              Enter the financial details and recipient for this expense item.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="category_id">Expense Category</Label>
              <Select
                value={expenseForm.category_id}
                onValueChange={(val) => setExpenseForm({ ...expenseForm, category_id: val })}
                required
              >
                <SelectTrigger id="category_id">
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
              <Label htmlFor="building_id">Property / Location</Label>
              <Select
                value={expenseForm.building_id}
                onValueChange={(val) => setExpenseForm({ ...expenseForm, building_id: val })}
              >
                <SelectTrigger id="building_id">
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="amount">Amount (৳)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  required
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="expense_date">Expense Date</Label>
                <Input
                  id="expense_date"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  required
                  value={expenseForm.expense_date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="paid_to">Paid To (Vendor / Staff / Utility Provider)</Label>
              <Input
                id="paid_to"
                placeholder="e.g. DESCO, Cleaner Rahim, ABC Hardware"
                value={expenseForm.paid_to}
                onChange={(e) => setExpenseForm({ ...expenseForm, paid_to: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Notes / Description</Label>
              <Input
                id="description"
                placeholder="Details of item, repair, or invoice reference"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setExpenseModalOpen(false)}
                disabled={expenseSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={expenseSubmitting}>
                {expenseSubmitting ? 'Saving...' : 'Save Expense'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CATEGORY MANAGER MODAL */}
      <Dialog open={catModalOpen} onOpenChange={setCatModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" /> Manage Expense Categories
            </DialogTitle>
            <DialogDescription>
              Create or manage custom categories for tracking property expenditures.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <Input
              placeholder="New category name..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="text-xs"
            />
            <Button type="submit" size="sm" disabled={catSubmitting || !newCatName.trim()}>
              Add
            </Button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto divide-y">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2 text-xs">
                <span className="font-medium text-foreground">{c.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDeleteCategory(c.id)}
                  title="Delete category"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button size="sm" onClick={() => setCatModalOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
