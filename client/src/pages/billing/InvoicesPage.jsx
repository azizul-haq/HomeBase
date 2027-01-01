import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { InfoCallout } from '@/components/ui/InfoCallout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Receipt,
  Plus,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronRight,
  Loader2,
  Sliders,
} from 'lucide-react';

export default function InvoicesPage() {
  const navigate = useNavigate();
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [buildingFilter, setBuildingFilter] = useState(
    scopeBuildingId !== 'ALL' ? scopeBuildingId : ''
  );

  useEffect(() => {
    setBuildingFilter(scopeBuildingId !== 'ALL' ? scopeBuildingId : '');
    setPage(1);
  }, [scopeBuildingId]);

  const [buildings, setBuildings] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [precheck, setPrecheck] = useState({ missing_count: 0, units: [] });
  const [genForm, setGenForm] = useState({
    billing_month: (() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      return `${y}-${m}`;
    })(),
    building_id: '',
    auto_adjust_advance: true,
  });

  const fetchPrecheck = async (billingMonth, buildingId) => {
    try {
      const params = { billing_month: billingMonth };
      if (buildingId) params.building_id = buildingId;
      const res = await api.get('/invoices/precheck', { params });
      setPrecheck(res.data?.data || res.data || { missing_count: 0, units: [] });
    } catch (err) {
      console.warn('Precheck warning fetch failed:', err);
      setPrecheck({ missing_count: 0, units: [] });
    }
  };

  const fetchBuildings = async () => {
    try {
      const res = await api.get('/buildings');
      setBuildings(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    }
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (searchTerm) params.search = searchTerm;
      if (statusFilter) params.status = statusFilter;
      if (buildingFilter) params.building_id = buildingFilter;

      const res = await api.get('/invoices', { params });
      setInvoices(res.data?.data || res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      console.error('Failed to load invoices:', err);
      toast.error(isBn ? 'বিলের তালিকা লোড করা যায়নি' : 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    if (genForm.billing_month) {
      fetchPrecheck(genForm.billing_month, genForm.building_id);
    }
  }, [genForm.billing_month, genForm.building_id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInvoices();
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, statusFilter, buildingFilter, page]);

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    try {
      setGenerating(true);
      const payload = {
        billing_month: genForm.billing_month,
        auto_adjust_advance: genForm.auto_adjust_advance,
      };
      if (genForm.building_id) payload.building_id = Number(genForm.building_id);

      const res = await api.post('/invoices/generate', payload);
      const resPayload = res.data?.data || res.data || {};
      const generated_count = resPayload.generated_count || 0;
      const skipped_count = resPayload.skipped_count || 0;
      toast.success(
        isBn
          ? `${generated_count}টি বিল তৈরি হয়েছে, ${skipped_count}টি আগে থেকেই ছিল`
          : `${generated_count} bill(s) generated, ${skipped_count} already billed`
      );
      setGenerateModalOpen(false);
      fetchInvoices();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          (isBn ? 'মাসিক বিল তৈরি করা যায়নি' : 'Failed to generate monthly bills')
      );
    } finally {
      setGenerating(false);
    }
  };

  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + Number(inv.paid_amount || 0), 0);
  const totalDue = invoices.reduce((sum, inv) => sum + Number(inv.due_amount || 0), 0);
  const overdueCount = invoices.filter((inv) => inv.is_overdue).length;

  const statusTabs = [
    {
      key: '',
      label: isBn ? 'সব বিল' : 'All',
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'UNPAID',
      label: isBn ? 'বকেয়া' : 'Unpaid',
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
    {
      key: 'PARTIAL',
      label: isBn ? 'আংশিক' : 'Partial',
      dot: 'bg-blue-500',
      activeCls: 'bg-blue-600 text-white border-blue-600',
    },
    {
      key: 'PAID',
      label: isBn ? 'পরিশোধিত' : 'Paid',
      dot: 'bg-emerald-500',
      activeCls: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      key: 'CANCELLED',
      label: isBn ? 'বাতিল' : 'Cancelled',
      dot: 'bg-rose-500',
      activeCls: 'bg-rose-600 text-white border-rose-600',
    },
  ];

  const columns = [
    { key: 'invoice_no', label: isBn ? 'বিল নম্বর' : 'Bill No.' },
    { key: 'unit_resident', label: isBn ? 'ফ্ল্যাট ও ভাড়াটিয়া' : 'Flat & Tenant' },
    { key: 'month', label: isBn ? 'মাস' : 'Month' },
    { key: 'total', label: isBn ? 'মোট বিল' : 'Total', align: 'right' },
    { key: 'paid', label: isBn ? 'জমা' : 'Paid', align: 'right' },
    { key: 'balance', label: isBn ? 'বকেয়া' : 'Balance', align: 'right' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Action', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-Navigation Tabs: Monthly Bills | Bill Types */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-white border border-[#E2E8F0] p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <Link
            to="/billing/invoices"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#123B36] text-white text-[13px] font-semibold"
          >
            <Receipt className="h-3.5 w-3.5" />
            {isBn ? 'মাসিক বিল' : 'Monthly Bills'}
          </Link>
          <Link
            to="/billing/bill-types"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] text-[13px] font-semibold transition-colors"
          >
            <Sliders className="h-3.5 w-3.5" />
            {isBn ? 'বিলের ধরন ও রেট' : 'Bill Types & Rates'}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/billing/dues"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[13px] font-semibold text-[#334155] transition-colors"
          >
            {isBn ? 'বকেয়া তালিকা' : 'Due List'}
          </Link>
          <Button
            size="sm"
            onClick={() => setGenerateModalOpen(true)}
            className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5 text-[13px]"
          >
            <Plus className="h-4 w-4" />
            {isBn ? 'মাসিক বিল তৈরি করুন' : 'Generate Monthly Bills'}
          </Button>
        </div>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট বিল' : 'Total Billed'}
          value={formatMoney(totalBilled)}
          subtitle={
            isBn ? `এই পেজে ${invoices.length}টি বিল` : `${invoices.length} bills in current view`
          }
          icon={Receipt}
          accent="teal"
          highlight
        />
        <KpiCard
          label={isBn ? 'মোট আদায়' : 'Collected'}
          value={formatMoney(totalCollected)}
          subtitle={isBn ? 'নগদ, ব্যাংক ও অ্যাডভান্স' : 'Cash, mobile banking & advance'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'মোট বকেয়া' : 'Unpaid Balance'}
          value={formatMoney(totalDue)}
          subtitle={isBn ? 'আদায়ের অপেক্ষায়' : 'Remaining to collect'}
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label={isBn ? 'বিলম্বিত বিল' : 'Overdue Bills'}
          value={overdueCount}
          subtitle={isBn ? 'নির্ধারিত তারিখ পার হয়েছে' : 'Past due date'}
          icon={AlertTriangle}
          accent="red"
        />
      </div>

      {/* Missing Meter Readings Alert (only when needed) */}
      {precheck.missing_count > 0 && (
        <div className="bg-amber-50 rounded-2xl border border-amber-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-amber-900">
          <div className="flex items-center gap-2.5 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              {isBn
                ? `${genForm.billing_month} মাসের জন্য ${precheck.missing_count}টি মিটার রিডিং এখনো দেওয়া হয়নি।`
                : `${precheck.missing_count} meter reading(s) are still missing for ${genForm.billing_month}.`}
            </span>
          </div>
          <Link
            to="/billing/meter-readings"
            className="inline-flex items-center gap-1 font-semibold text-[#123B36] hover:underline"
          >
            {isBn ? 'মিটার রিডিং দিন' : 'Enter meter readings'} <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Invoices Table */}
      <DataTableShell
        primaryAction={{
          label: isBn ? 'বিল তৈরি' : 'Generate Bills',
          icon: Plus,
          onClick: () => setGenerateModalOpen(true),
        }}
        secondaryActions={[
          {
            label: isBn ? 'রিফ্রেশ' : 'Refresh',
            icon: RefreshCw,
            onClick: fetchInvoices,
          },
        ]}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder={
          isBn ? 'বিল নম্বর, ভাড়াটিয়া বা ফ্ল্যাট খুঁজুন...' : 'Search bill #, tenant, flat...'
        }
        filters={
          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key || 'ALL'}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors ${
                    active
                      ? tab.activeCls
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        }
        columns={columns}
        isEmpty={!loading && invoices.length === 0}
        emptyState={
          <div className="py-8">
            <p className="font-semibold text-[14px] text-[#0F172A]">
              {isBn ? 'কোনো বিল পাওয়া যায়নি' : 'No bills found'}
            </p>
            <p className="text-[13px] text-[#64748B] mt-1">
              {isBn
                ? 'নতুন মাসের বিল তৈরি করতে "মাসিক বিল তৈরি করুন" বাটনে ক্লিক করুন।'
                : 'Click "Generate Monthly Bills" to create bills for active leases.'}
            </p>
          </div>
        }
        pagination={{
          from: (meta.total || invoices.length) === 0 ? 0 : (page - 1) * (meta.limit || 10) + 1,
          to: Math.min(page * (meta.limit || 10), meta.total || invoices.length),
          total: meta.total || invoices.length,
          page,
          totalPages: meta.totalPages || 1,
          onPageChange: setPage,
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={8} className="px-5 py-8 text-center text-[13.5px] text-[#64748B]">
              {isBn ? 'বিলের তালিকা লোড হচ্ছে...' : 'Loading bills...'}
            </td>
          </tr>
        ) : (
          invoices.map((inv) => {
            const dueAmount = Number(inv.due_amount || 0);
            return (
              <tr
                key={inv.id}
                onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                className="hover:bg-[#F8FAFC] transition-colors cursor-pointer text-[13.5px]"
              >
                <td
                  className="px-5 py-3.5 whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    to={`/billing/invoices/${inv.id}`}
                    className="font-mono text-[12.5px] font-semibold text-[#0F766E] hover:underline tabular-nums"
                  >
                    {inv.invoice_no}
                  </Link>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">
                    {isBn ? `ফ্ল্যাট ${inv.unit_no}` : `Flat ${inv.unit_no}`} · {inv.tenant_name}
                  </div>
                  <div className="text-[12px] text-[#64748B] mt-0.5">
                    {inv.is_overdue ? (
                      <span className="text-rose-600 font-semibold">
                        {isBn ? `${inv.overdue_days} দিন বিলম্বিত` : `${inv.overdue_days}d overdue`}
                      </span>
                    ) : (
                      <span>{inv.building_name}</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                  {inv.billing_month?.slice(0, 7)}
                </td>
                <td className="px-5 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                  {formatMoney(inv.total)}
                </td>
                <td className="px-5 py-3.5 text-right font-semibold text-emerald-600 tabular-nums whitespace-nowrap">
                  {formatMoney(inv.paid_amount)}
                </td>
                <td className="px-5 py-3.5 text-right font-bold tabular-nums whitespace-nowrap">
                  {dueAmount > 0 ? (
                    <span className="text-[#D97706]">{formatMoney(dueAmount)}</span>
                  ) : (
                    <span className="text-[#94A3B8]">৳0</span>
                  )}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <StatusBadge
                    status={inv.status}
                    label={
                      inv.status === 'PAID'
                        ? isBn
                          ? 'পরিশোধিত'
                          : 'Paid'
                        : inv.status === 'PARTIAL'
                          ? isBn
                            ? 'আংশিক'
                            : 'Partial'
                          : inv.status === 'UNPAID'
                            ? isBn
                              ? 'বকেয়া'
                              : 'Unpaid'
                            : inv.status === 'CANCELLED'
                              ? isBn
                                ? 'বাতিল'
                                : 'Cancelled'
                              : inv.status
                    }
                  />
                </td>
                <td
                  className="px-5 py-3.5 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1] text-[12.5px] font-semibold text-[#0F766E] transition-colors"
                  >
                    {isBn ? 'খুলুন' : 'Open'} <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            );
          })
        )}
      </DataTableShell>

      {/* Modal: Generate Monthly Invoices */}
      <Dialog open={generateModalOpen} onOpenChange={setGenerateModalOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? 'মাসিক বিল তৈরি করুন' : 'Generate monthly bills'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? 'মাসিক ভাড়া, সার্ভিস চার্জ ও মিটার রিডিং অনুযায়ী স্বয়ংক্রিয় বিল তৈরি হবে।'
                : 'Calculate rent, service charges, and metered utilities for active leases.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleGenerateSubmit} className="px-6 py-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'বিলের মাস *' : 'Billing Month *'}
                </Label>
                <Input
                  type="month"
                  className="tabular-nums"
                  value={genForm.billing_month}
                  onChange={(e) => setGenForm({ ...genForm, billing_month: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'ভবন নির্বাচন' : 'Target Building'}
                </Label>
                <select
                  className="w-full flex h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
                  value={genForm.building_id}
                  onChange={(e) => setGenForm({ ...genForm, building_id: e.target.value })}
                >
                  <option value="">{isBn ? 'সব ভবন' : 'All Buildings'}</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
              <div className="space-y-0.5 pr-4">
                <Label className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'অ্যাডভান্স ভাড়া সমন্বয়' : 'Auto-Adjust Advance Rent'}
                </Label>
                <p className="text-[11.5px] text-[#64748B]">
                  {isBn
                    ? 'ভাড়াটিয়ার অ্যাডভান্স জমা থাকলে স্বয়ংক্রিয়ভাবে বিলের সাথে সমন্বয় হবে।'
                    : 'Automatically apply available tenant advance credit to cover the bill.'}
                </p>
              </div>
              <Switch
                checked={genForm.auto_adjust_advance}
                onCheckedChange={(checked) =>
                  setGenForm({ ...genForm, auto_adjust_advance: checked })
                }
              />
            </div>

            {precheck.missing_count > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] space-y-1.5">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {isBn
                      ? `${genForm.billing_month}-এর ${precheck.missing_count}টি মিটার রিডিং বাকি আছে`
                      : `${precheck.missing_count} missing meter reading(s) for ${genForm.billing_month}`}
                  </span>
                </div>
                <p className="text-[11.5px] text-amber-900/90 pl-6">
                  {precheck.units
                    .slice(0, 5)
                    .map((u) => `${u.building_name} #${u.unit_no} (${u.bill_type_name})`)
                    .join(', ')}
                  {precheck.units.length > 5 ? ` +${precheck.units.length - 5}` : ''}
                </p>
                <div className="pl-6">
                  <Link
                    to="/billing/meter-readings"
                    onClick={() => setGenerateModalOpen(false)}
                    className="inline-flex items-center gap-1 font-semibold text-[#123B36] hover:underline"
                  >
                    {isBn ? 'মিটার রিডিং পেজে যান →' : 'Go to Meter Readings →'}
                  </Link>
                </div>
              </div>
            )}

            <InfoCallout
              title={
                isBn
                  ? 'আগে তৈরি হওয়া বিল পুনরায় তৈরি হবে না'
                  : 'Already-billed flats are skipped automatically'
              }
              description={
                isBn
                  ? 'একই মাসের বিল আবার রান করলে কোনো ডুপ্লিকেট বিল তৈরি হবে না।'
                  : 'Re-running generation safely skips flats that already have a bill for this month.'
              }
            />

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateModalOpen(false)}
                disabled={generating}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={generating}
                className="bg-[#123B36] hover:bg-[#194E47] text-white gap-2"
              >
                {generating && <Loader2 className="h-4 w-4 animate-spin" />}
                {isBn ? 'বিল তৈরি করুন' : 'Generate Bills'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
