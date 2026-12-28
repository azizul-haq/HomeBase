import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { Button } from '@/components/ui/button';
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
import { toast } from 'sonner';
import { formatMoney, formatEntityId } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from 'lucide-react';

const REPORT_CARDS = [
  {
    id: 'monthly-collection',
    category: 'RENT AND COLLECTIONS',
    title: 'Monthly collection',
    description:
      'Every cleared payment receipt with resident, unit, payment method, and reference.',
    endpoint: '/reports/monthly-collection',
    csvEndpoint: '/reports/monthly-collection?format=csv',
    supportsDateRange: true,
  },
  {
    id: 'due-report',
    category: 'RENT AND COLLECTIONS',
    title: 'Delinquency & due report',
    description:
      'Current and former residents who owe, with invoice totals, paid amounts, and balances.',
    endpoint: '/reports/due-report',
    csvEndpoint: '/reports/due-report?format=csv',
    supportsDateRange: false,
  },
  {
    id: 'profit-loss',
    category: 'FINANCIALS',
    title: 'Profit & loss (NOI)',
    description:
      'Total collected revenue vs operating & repair expenses and net operating income.',
    endpoint: '/reports/profit-loss',
    csvEndpoint: null,
    supportsDateRange: true,
    supportsBuilding: true,
  },
  {
    id: 'aging-dues',
    category: 'RENT AND COLLECTIONS',
    title: 'Delinquency aging buckets',
    description:
      'Outstanding receivables split across Current, 1-30, 31-60, 61-90, and 90+ days past due.',
    endpoint: '/invoices/dues',
    csvEndpoint: '/reports/due-report?format=csv',
    supportsBuilding: true,
  },
  {
    id: 'expenses-summary',
    category: 'FINANCIALS',
    title: 'Expenses by category',
    description:
      'Operating and repair expenses per category with building totals and NOI impact.',
    endpoint: '/expenses/summary',
    csvEndpoint: null,
    supportsDateRange: true,
    supportsBuilding: true,
  },
  {
    id: 'lease-expirations',
    category: 'LEASING & OPERATIONS',
    title: 'Lease expiration schedule',
    description:
      'Active lease agreements ending within 60 days for renewal and increment planning.',
    endpoint: '/agreements?expiring_within=60&limit=100',
    csvEndpoint: null,
  },
  {
    id: 'vacant-units',
    category: 'PORTFOLIO',
    title: 'Vacancy & rent loss',
    description:
      'Unoccupied rentable units, average days vacant, and potential monthly rent loss.',
    endpoint: '/units/vacant',
    csvEndpoint: null,
  },
  {
    id: 'activity-audit',
    category: 'ADMINISTRATION',
    title: 'Activity & audit log',
    description:
      'Timestamped log of Move-In, Move-Out, payment voids, and late fee waivers.',
    endpoint: '/activity-logs?limit=50',
    csvEndpoint: null,
  },
  {
    id: 'portfolio-summary',
    category: 'OVERVIEW',
    title: 'Executive portfolio summary',
    description:
      'Portfolio occupancy rate, scheduled rent roll, collections, and NOI snapshot.',
    endpoint: '/dashboard/summary',
    csvEndpoint: null,
  },
];

function flattenRecord(obj, prefix = '', out = {}) {
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}_${k}` : k;
    if (Array.isArray(v)) {
      out[key] = v.length === 0 ? 'None' : `${v.length} record(s)`;
    } else if (v && typeof v === 'object') {
      flattenRecord(v, key, out);
    } else {
      out[key] = v ?? '';
    }
  }
  return out;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const [buildings, setBuildings] = useState([]);
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [buildingId, setBuildingId] = useState('');

  const [runningId, setRunningId] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewReport, setPreviewReport] = useState(null);
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    async function loadBuildings() {
      try {
        const res = await api.get('/buildings?limit=100');
        setBuildings(res.data?.data || res.data || []);
      } catch (err) {
        console.error('Failed to load buildings:', err);
      }
    }
    loadBuildings();
  }, []);

  const buildParams = (report) => {
    const params = {};
    if (report.supportsDateRange) {
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
    }
    if (report.supportsBuilding && buildingId) {
      params.building_id = buildingId;
    }
    return params;
  };

  const handleRun = async (report) => {
    try {
      setRunningId(report.id);
      const res = await api.get(report.endpoint, { params: buildParams(report) });
      setPreviewReport(report);
      setPreviewData(res.data?.data || res.data || res);
      setPreviewOpen(true);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to run ${report.title}`);
    } finally {
      setRunningId(null);
    }
  };

  const handleDownloadCsv = async (report) => {
    try {
      toast.info(`Exporting ${report.title}...`);
      if (report.csvEndpoint) {
        const res = await api.get(report.csvEndpoint, {
          params: buildParams(report),
          responseType: 'blob',
        });
        const blob =
          res instanceof Blob
            ? res
            : new Blob([res], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
          'download',
          `${report.id}-${new Date().toISOString().slice(0, 10)}.csv`
        );
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.success('CSV exported successfully');
        return;
      }

      // Fallback: fetch JSON and export CSV client-side (flattened cleanly)
      const res = await api.get(report.endpoint, { params: buildParams(report) });
      const payload = res.data?.data || res.data || res;
      const rawRows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.invoices)
          ? payload.invoices
          : Array.isArray(payload?.vacant_units)
            ? payload.vacant_units
            : Array.isArray(payload?.by_category)
              ? payload.by_category
              : [payload];
      const rows = rawRows.map((r) => flattenRecord(r));
      if (!rows.length) {
        toast.info('No rows to export');
        return;
      }
      const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
      const csvLines = [
        headers.join(','),
        ...rows.map((row) =>
          headers
            .map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `${report.id}-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV exported successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to export CSV');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Filter Card */}
      <div className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-[14px] font-bold text-[#0F172A]">Report library</h2>
          <span className="text-[11px] text-[#64748B]">
            Pick a report, set a date range or building filter, run preview or export CSV.
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-2xl">
            <div className="space-y-1">
              <Label className="text-[11px] font-medium text-[#64748B]">From</Label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 border-[#D4DCDF] text-[12px] tabular-nums focus:border-[#147A6E]"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] font-medium text-[#64748B]">To</Label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 border-[#D4DCDF] text-[12px] tabular-nums focus:border-[#147A6E]"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] font-medium text-[#64748B]">Building</Label>
              <select
                value={buildingId}
                onChange={(e) => setBuildingId(e.target.value)}
                className="w-full h-9 rounded-md border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#147A6E]"
              >
                <option value="">All buildings</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {formatEntityId('building', b.id)} · {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setFromDate('');
              setToDate('');
              setBuildingId('');
            }}
            className="h-9 px-3.5 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[12px] font-semibold text-[#0F172A] transition-colors self-start md:self-auto"
          >
            Clear filters
          </button>
        </div>
      </div>

      {/* 3-Column Report Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_CARDS.filter(
          (report) => report.id !== 'activity-audit' || user?.role === 'OWNER'
        ).map((report) => (
          <div
            key={report.id}
            className="bg-white rounded-[10px] border border-[#E5EAEB] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-[0.7px] text-[#0F766E]">
                {report.category}
              </div>
              <h3 className="text-[14px] font-bold text-[#0F172A] leading-snug">
                {report.title}
              </h3>
              <p className="text-[12px] text-[#64748B] leading-relaxed">
                {report.description}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleRun(report)}
                disabled={runningId === report.id}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[12px] font-semibold px-4 py-1.5 transition-colors disabled:opacity-50"
              >
                {runningId === report.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Run</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadCsv(report)}
                className="inline-flex items-center justify-center rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#0F172A] text-[12px] font-semibold px-3.5 py-1.5 transition-colors"
              >
                CSV
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Report Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {previewReport?.title}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Live report output from HomeBase API
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            {Array.isArray(previewData) ? (
              previewData.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  No records returned for the selected range.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#E5EAEB] rounded-lg">
                  <table className="w-full text-left border-collapse text-[11.5px]">
                    <thead>
                      <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB]">
                        {Object.keys(previewData[0])
                          .slice(0, 6)
                          .map((k) => (
                            <th
                              key={k}
                              className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.5px] text-[#64748B]"
                            >
                              {k.replace(/_/g, ' ')}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAEB]">
                      {previewData.slice(0, 25).map((row, idx) => (
                        <tr key={idx} className="hover:bg-[#F8FAFB]">
                          {Object.keys(previewData[0])
                            .slice(0, 6)
                            .map((k) => (
                              <td key={k} className="px-3 py-2 text-[#0F172A] tabular-nums">
                                {typeof row[k] === 'number' && k.includes('amount')
                                  ? formatMoney(row[k])
                                  : String(row[k] ?? '—')}
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : previewData && typeof previewData === 'object' ? (
              <div className="space-y-4">
                {(() => {
                  const entries = Object.entries(previewData);
                  const scalars = entries.filter(
                    ([, v]) => v === null || typeof v !== 'object'
                  );
                  const objects = entries.filter(
                    ([, v]) => v && typeof v === 'object' && !Array.isArray(v)
                  );
                  const arrays = entries.filter(([, v]) => Array.isArray(v));

                  const formatVal = (k, v) => {
                    if (v === null || v === undefined || v === '') return '—';
                    if (typeof v === 'number') {
                      const lk = k.toLowerCase();
                      if (lk.includes('rate') || lk.includes('percent')) return `${v}%`;
                      if (
                        lk.includes('amount') ||
                        lk.includes('revenue') ||
                        lk.includes('expense') ||
                        lk.includes('income') ||
                        lk.includes('due') ||
                        lk.includes('billed') ||
                        lk.includes('collected') ||
                        lk.includes('loss') ||
                        lk.includes('rent') ||
                        lk.includes('bucket_') ||
                        lk === 'current' ||
                        lk.includes('outstanding')
                      ) {
                        return formatMoney(v);
                      }
                      return String(v);
                    }
                    return String(v);
                  };

                  return (
                    <>
                      {scalars.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {scalars.map(([k, v]) => (
                            <div
                              key={k}
                              className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3"
                            >
                              <div className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#64748B]">
                                {k.replace(/_/g, ' ')}
                              </div>
                              <div className="text-[14px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                                {formatVal(k, v)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {objects.map(([sectionKey, sectionVal]) => (
                        <div key={sectionKey} className="space-y-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#0F766E]">
                            {sectionKey.replace(/_/g, ' ')}
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {Object.entries(sectionVal).map(([k, v]) => (
                              <div
                                key={k}
                                className="rounded-lg border border-[#E5EAEB] bg-[#F8FAFB] p-3"
                              >
                                <div className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#64748B]">
                                  {k.replace(/_/g, ' ')}
                                </div>
                                <div className="text-[14px] font-bold text-[#0F172A] tabular-nums mt-0.5">
                                  {formatVal(k, v)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      {arrays.map(([arrKey, arr]) => (
                        <div key={arrKey} className="space-y-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#0F766E]">
                            {arrKey.replace(/_/g, ' ')} ({arr.length})
                          </h4>
                          {arr.length === 0 ? (
                            <p className="text-xs text-[#64748B] italic">No records.</p>
                          ) : (
                            <div className="overflow-x-auto border border-[#E5EAEB] rounded-lg">
                              <table className="w-full text-left border-collapse text-[11.5px]">
                                <thead>
                                  <tr className="bg-[#F8FAFB] border-b border-[#E5EAEB]">
                                    {Object.keys(arr[0])
                                      .slice(0, 6)
                                      .map((k) => (
                                        <th
                                          key={k}
                                          className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.5px] text-[#64748B]"
                                        >
                                          {k.replace(/_/g, ' ')}
                                        </th>
                                      ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5EAEB]">
                                  {arr.slice(0, 20).map((row, idx) => (
                                    <tr key={idx} className="hover:bg-[#F8FAFB]">
                                      {Object.keys(arr[0])
                                        .slice(0, 6)
                                        .map((k) => (
                                          <td key={k} className="px-3 py-2 text-[#0F172A] tabular-nums">
                                            {formatVal(k, row[k])}
                                          </td>
                                        ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] text-center py-6">No preview data available.</p>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[#E5EAEB] gap-2">
            {previewReport && (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDownloadCsv(previewReport)}
                className="border-[#E5EAEB]"
              >
                Export CSV
              </Button>
            )}
            <Button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
