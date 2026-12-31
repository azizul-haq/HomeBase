import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Clock,
  RefreshCw,
  Zap,
  Eye,
  CheckCircle2,
  ShieldAlert,
  Loader2,
} from 'lucide-react';

export default function DuesPage() {
  const navigate = useNavigate();
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
  const [duesData, setDuesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(
    scopeBuildingId !== 'ALL' ? scopeBuildingId : ''
  );

  useEffect(() => {
    setSelectedBuilding(scopeBuildingId !== 'ALL' ? scopeBuildingId : '');
    setPage(1);
  }, [scopeBuildingId]);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [runningJob, setRunningJob] = useState(false);

  const [waiveModalOpen, setWaiveModalOpen] = useState(false);
  const [waivingInvoice, setWaivingInvoice] = useState(null);
  const [waiveReason, setWaiveReason] = useState('');
  const [waiving, setWaiving] = useState(false);

  const fetchBuildings = async () => {
    try {
      const res = await api.get('/buildings');
      setBuildings(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    }
  };

  const fetchDues = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedBuilding) params.building_id = selectedBuilding;

      const res = await api.get('/invoices/dues', { params });
      setDuesData(res.data?.data || res.data || null);
    } catch (err) {
      console.error('Failed to load dues report:', err);
      toast.error('Failed to load aging dues report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, []);

  useEffect(() => {
    fetchDues();
  }, [selectedBuilding]);

  const handleRunLateFeeJob = async () => {
    try {
      setRunningJob(true);
      const res = await api.post('/invoices/late-fees/run');
      toast.success(res.data?.message || 'Late fee assessment job executed');
      fetchDues();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to run late fee job';
      toast.error(msg);
    } finally {
      setRunningJob(false);
    }
  };

  const handleWaiveSubmit = async (e) => {
    e.preventDefault();
    if (!waivingInvoice) return;

    try {
      setWaiving(true);
      await api.post(`/invoices/${waivingInvoice.id}/waive-late-fee`, {
        reason: waiveReason.trim() || 'Friendly customer accommodation',
      });
      toast.success(`Waived late fee on invoice ${waivingInvoice.invoice_no}`);
      setWaiveModalOpen(false);
      setWaivingInvoice(null);
      setWaiveReason('');
      fetchDues();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to waive late fee';
      toast.error(msg);
    } finally {
      setWaiving(false);
    }
  };

  if (loading && !duesData) {
    return (
      <div className="space-y-4">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} className="h-24 w-full rounded-[10px]" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-[10px]" />
      </div>
    );
  }

  const summary = duesData?.summary || {
    total_outstanding: 0,
    current: 0,
    bucket_1_30: 0,
    bucket_31_60: 0,
    bucket_61_90: 0,
    bucket_90_plus: 0,
  };

  const allInvoices = duesData?.invoices || [];
  const invoices = searchTerm
    ? allInvoices.filter(
        (inv) =>
          String(inv.invoice_no || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          String(inv.tenant_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          String(inv.unit_no || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          String(inv.building_name || '').toLowerCase().includes(searchTerm.toLowerCase())
      )
    : allInvoices;

  const totalPages = Math.max(1, Math.ceil(invoices.length / pageSize));
  const pagedInvoices = invoices.slice((page - 1) * pageSize, page * pageSize);

  const columns = [
    { key: 'invoice_no', label: 'INVOICE NO' },
    { key: 'unit_resident', label: 'UNIT & RESIDENT' },
    { key: 'due_date', label: 'DUE DATE' },
    { key: 'aging', label: 'AGING BRACKET' },
    { key: 'late_fee', label: 'LATE FEE', align: 'right' },
    { key: 'due_amount', label: 'OUTSTANDING DUE', align: 'right' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* 5-Column Aging Buckets KPI Strip */}
      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="CURRENT (NOT DUE)"
          value={formatMoney(summary.current)}
          subtitle="Within due date"
          icon={CheckCircle2}
          accent="teal"
        />
        <KpiCard
          label="1–30 DAYS OVERDUE"
          value={formatMoney(summary.bucket_1_30)}
          subtitle="Grace period expired"
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          label="31–60 DAYS OVERDUE"
          value={formatMoney(summary.bucket_31_60)}
          subtitle="Notice level 1"
          icon={AlertTriangle}
          accent="orange"
        />
        <KpiCard
          label="61–90 DAYS OVERDUE"
          value={formatMoney(summary.bucket_61_90)}
          subtitle="Notice level 2"
          icon={AlertTriangle}
          accent="red"
        />
        <KpiCard
          label="90+ DAYS DELINQUENT"
          value={formatMoney(summary.bucket_90_plus)}
          subtitle="Escalation required"
          icon={ShieldAlert}
          accent="red"
        />
      </div>

      {/* Aging Dues Table */}
      <DataTableShell
        primaryAction={{
          label: runningJob ? 'Assessing...' : 'Assess late fees',
          icon: Zap,
          disabled: runningJob,
          onClick: handleRunLateFeeJob,
        }}
        secondaryActions={[
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchDues,
          },
        ]}
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Search invoice #, tenant, unit..."
        filters={
          <select
            value={selectedBuilding}
            onChange={(e) => {
              setSelectedBuilding(e.target.value);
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
        }
        columns={columns}
        isEmpty={!loading && invoices.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No outstanding dues</p>
            <p className="text-[11px] text-[#475569] mt-1">
              All active leases are current with zero overdue balances.
            </p>
          </div>
        }
        pagination={{
          from: invoices.length === 0 ? 0 : (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, invoices.length),
          total: invoices.length,
          page,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {pagedInvoices.map((inv) => {
          const days = Number(inv.overdue_days || 0);
          const isCurrent = days === 0;
          const isSevere = days > 60;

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
                <div className="text-[11px] text-[#475569] tabular-nums mt-0.5">
                  {inv.tenant_phone}
                </div>
              </td>
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {formatDate(inv.due_date)}
              </td>
              <td className="px-5 py-3.5">
                {isCurrent ? (
                  <StatusBadge status="ACTIVE" label="Current" />
                ) : (
                  <StatusBadge
                    status={isSevere ? 'OVERDUE' : 'PENDING'}
                    label={`${days} Days Overdue`}
                  />
                )}
              </td>
              <td className="px-5 py-3.5 text-right tabular-nums whitespace-nowrap">
                {Number(inv.late_fee) > 0 ? (
                  <span className="text-[#D63333] font-semibold">
                    +{formatMoney(inv.late_fee)}
                  </span>
                ) : (
                  <span className="text-[#475569]">৳0</span>
                )}
              </td>
              <td className="px-5 py-3.5 text-right font-bold text-[#D63333] tabular-nums whitespace-nowrap">
                {formatMoney(inv.due_amount)}
              </td>
              <td
                className="px-5 py-3.5 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  {Number(inv.late_fee) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setWaivingInvoice(inv);
                        setWaiveReason('');
                        setWaiveModalOpen(true);
                      }}
                      className="px-2.5 py-1 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[11px] font-medium text-[#334155]"
                    >
                      Waive
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/billing/invoices/${inv.id}`)}
                    title="View invoice"
                    className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] inline-flex items-center justify-center text-[#475569] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </DataTableShell>

      {/* Modal: Waive Late Fee */}
      <Dialog open={waiveModalOpen} onOpenChange={setWaiveModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Waive late payment fee
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Waiving late fee of {formatMoney(waivingInvoice?.late_fee || 0)} on{' '}
              <strong>{waivingInvoice?.invoice_no}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleWaiveSubmit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              WAIVER DETAILS
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] font-semibold text-[#0F172A]">
                Waiver Reason
              </Label>
              <Input
                placeholder="e.g. Bank technical delay, first-time courtesy"
                className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                value={waiveReason}
                onChange={(e) => setWaiveReason(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setWaiveModalOpen(false)}
                disabled={waiving}
                className="border-[#E5EAEB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={waiving}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {waiving && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Fee Waiver
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
