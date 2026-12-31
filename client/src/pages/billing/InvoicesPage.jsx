import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useBuildingScope } from '@/context/BuildingScopeContext';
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
import { formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Receipt,
  Plus,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
} from 'lucide-react';

export default function InvoicesPage() {
  const navigate = useNavigate();
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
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
      if (res.meta) {
        setMeta(res.meta);
      }
    } catch (err) {
      console.error('Failed to load invoices:', err);
      toast.error('Failed to load invoices list');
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
    }, 300);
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
        `Invoice Generation: ${generated_count} generated, ${skipped_count} skipped (already billed)`
      );
      setGenerateModalOpen(false);
      fetchInvoices();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to generate monthly invoices';
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0);
  const totalCollected = invoices.reduce((sum, inv) => sum + Number(inv.paid_amount || 0), 0);
  const totalDue = invoices.reduce((sum, inv) => sum + Number(inv.due_amount || 0), 0);
  const overdueCount = invoices.filter((inv) => inv.is_overdue).length;

  const columns = [
    { key: 'invoice_no', label: 'INVOICE NO' },
    { key: 'unit_resident', label: 'UNIT & RESIDENT' },
    { key: 'month', label: 'MONTH' },
    { key: 'total', label: 'TOTAL DUE', align: 'right' },
    { key: 'paid', label: 'PAID', align: 'right' },
    { key: 'balance', label: 'BALANCE', align: 'right' },
    { key: 'status', label: 'STATUS' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="TOTAL INVOICED"
          value={formatMoney(totalBilled)}
          subtitle={`${invoices.length} invoices in current view`}
          icon={Receipt}
          accent="teal"
        />
        <KpiCard
          label="CASH COLLECTED"
          value={formatMoney(totalCollected)}
          subtitle="Paid via cash, bank & advance"
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label="OUTSTANDING DUES"
          value={formatMoney(totalDue)}
          subtitle="Pending tenant collections"
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label="OVERDUE INVOICES"
          value={overdueCount}
          subtitle="Past invoice due date"
          icon={AlertTriangle}
          accent="red"
        />
      </div>

      {/* Left-Bordered White CTA Banner (05_Rent_Roll_and_Billing.png) */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] border-l-4 border-l-[#147A6E] px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[14px] font-bold text-[#0F172A]">
            Monthly rent & utility invoice run
          </h2>
          <p className="text-[12px] text-[#475569]">
            Generates pro-rata rent, metered utilities & service charge, and auto-adjusts advance credit.
          </p>
          {overdueCount > 0 && (
            <p className="text-[11px] font-medium text-[#D97706]">
              Notice: {overdueCount} overdue invoice(s) in current list — review aging or assess late fees.
            </p>
          )}
          {precheck.missing_count > 0 && (
            <p className="text-[11px] font-medium text-[#B45309] flex flex-wrap items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
              <span>
                {precheck.missing_count} metered bill(s) missing readings for {genForm.billing_month}.
              </span>
              <Link
                to="/billing/meter-readings"
                className="underline font-semibold text-[#0F766E] hover:text-[#147A6E]"
              >
                Enter meter readings →
              </Link>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setGenerateModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold px-4 py-2 transition-colors"
          >
            Post monthly rent run
          </button>
          <Link
            to="/billing/dues"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#0F172A] text-[12px] font-semibold px-4 py-2 transition-colors"
          >
            Late fees & aging
          </Link>
        </div>
      </div>

      {/* Invoices Table */}
      <DataTableShell
        primaryAction={{
          label: 'Generate bill',
          icon: Plus,
          onClick: () => setGenerateModalOpen(true),
        }}
        secondaryActions={[
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchInvoices,
          },
        ]}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Search invoice #, tenant, unit..."
        filters={
          <>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="">All statuses</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partial</option>
              <option value="PAID">Paid</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={buildingFilter}
              onChange={(e) => {
                setBuildingFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="">All buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatEntityId('building', b.id)} · {b.name}
                </option>
              ))}
            </select>
          </>
        }
        columns={columns}
        isEmpty={!loading && invoices.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No invoices found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              Click &quot;Post monthly rent run&quot; or &quot;Generate bill&quot; to generate monthly bills.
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
            <td colSpan={8} className="px-5 py-8 text-center text-[#475569]">
              Loading invoices...
            </td>
          </tr>
        ) : (
          invoices.map((inv) => {
            const dueAmount = Number(inv.due_amount || 0);
            return (
              <tr
                key={inv.id}
                onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                className="hover:bg-[#F8FAFB] transition-colors cursor-pointer"
              >
                <td
                  className="px-5 py-3.5 whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    to={`/billing/invoices/${inv.id}`}
                    className="font-semibold text-[#0F766E] hover:underline tabular-nums"
                  >
                    {inv.invoice_no}
                  </Link>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">
                    {inv.building_name} #{inv.unit_no} · {inv.tenant_name}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    {inv.is_overdue ? (
                      <span className="text-[#D63333] font-medium">
                        {inv.overdue_days} days overdue
                      </span>
                    ) : (
                      <span>{inv.tenant_phone || 'Active lease'}</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                  {inv.billing_month?.slice(0, 7)}
                </td>
                <td className="px-5 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                  {formatMoney(inv.total)}
                </td>
                <td className="px-5 py-3.5 text-right font-semibold text-[#059669] tabular-nums whitespace-nowrap">
                  {formatMoney(inv.paid_amount)}
                </td>
                <td className="px-5 py-3.5 text-right font-bold tabular-nums whitespace-nowrap">
                  {dueAmount > 0 ? (
                    <span className="text-[#D63333]">{formatMoney(dueAmount)}</span>
                  ) : (
                    <span className="text-[#475569]">৳0</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={inv.status} />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                    title="View invoice"
                    className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F0F9FF] hover:border-[#BAE6FD] inline-flex items-center justify-center text-[#0284C7] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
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
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Generate monthly invoices
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Compute itemized rent, utilities, meter readings, and auto-adjust advance balances.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleGenerateSubmit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              BILLING RUN PARAMETERS
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Billing Month *
                </Label>
                <Input
                  type="month"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={genForm.billing_month}
                  onChange={(e) => setGenForm({ ...genForm, billing_month: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Target Building
                </Label>
                <select
                  className="w-full flex h-9 rounded-md border border-[#D4DCDF] bg-white px-3 py-1 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                  value={genForm.building_id}
                  onChange={(e) => setGenForm({ ...genForm, building_id: e.target.value })}
                >
                  <option value="">All Buildings in Workspace</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between p-3.5 border border-[#E5EAEB] rounded-[10px] bg-[#F8FAFB]">
              <div className="space-y-0.5 pr-4">
                <Label className="text-[12px] font-semibold text-[#0F172A]">
                  Auto-Adjust Advance Rent
                </Label>
                <p className="text-[11px] text-[#475569]">
                  Automatically apply available tenant advance rent balance to cover this invoice.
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
              <div className="p-3 rounded-[10px] bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11.5px] space-y-1.5">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
                  <span>
                    {precheck.missing_count} missing meter reading(s) for {genForm.billing_month}
                  </span>
                </div>
                <p className="text-[11px] text-[#92400E]/90 pl-6">
                  Affected:{' '}
                  {precheck.units
                    .slice(0, 5)
                    .map((u) => `${u.building_name} #${u.unit_no} (${u.bill_type_name})`)
                    .join(', ')}
                  {precheck.units.length > 5 ? ` +${precheck.units.length - 5} more` : ''}.
                </p>
                <div className="pl-6">
                  <Link
                    to="/billing/meter-readings"
                    onClick={() => setGenerateModalOpen(false)}
                    className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline"
                  >
                    Go to Meter Readings →
                  </Link>
                </div>
              </div>
            )}

            <InfoCallout
              title="Safe to re-run — already-billed flats are skipped automatically"
              description="Running invoice generation skips any agreement already billed for this month. No duplicate invoices will be created."
            />

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateModalOpen(false)}
                disabled={generating}
                className="border-[#E5EAEB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={generating}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {generating && <Loader2 className="h-4 w-4 animate-spin" />}
                Generate Monthly Bills
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
