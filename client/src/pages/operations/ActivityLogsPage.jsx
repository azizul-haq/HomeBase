import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  formatDate,
  formatDateTimeDhaka,
  formatActivityEntityId,
  formatEntityId,
  formatHumanLabel,
  formatMoney,
} from '@/lib/utils';
import {
  Eye,
  RefreshCw,
  History,
  Trash2,
  ShieldAlert,
  Ban,
  CalendarClock,
  UserCheck,
} from 'lucide-react';

const ACTION_LABELS = {
  PAYMENT_COLLECTED: 'Payment Collected',
  PAYMENT_VOIDED: 'Payment Voided',
  ONLINE_PAYMENT_PROCESSED: 'Online Payment Processed',
  MOVE_IN_EXECUTED: 'Move-In Completed',
  MOVE_OUT_SETTLEMENT: 'Move-Out Settlement',
  METER_READINGS_BATCH_SAVE: 'Meter Readings Saved',
  NOTICE_PUBLISHED: 'Notice Published',
  MAINTENANCE_STATUS_UPDATED: 'Repair Status Updated',
  MAINTENANCE_CREATED: 'Repair Ticket Created',
  INVOICE_GENERATED: 'Invoice Generated',
  INVOICE_CANCELLED: 'Invoice Cancelled',
  LATE_FEE_WAIVED: 'Late Fee Waived',
  AGREEMENT_RENEWED: 'Lease Renewed',
};

const DELETION_ENTITY_OPTIONS = [
  { value: 'ALL', label: 'All entity types' },
  { value: 'building', label: 'Buildings' },
  { value: 'floor', label: 'Floors' },
  { value: 'unit', label: 'Units' },
  { value: 'tenant', label: 'Tenants' },
  { value: 'tenant_family_member', label: 'Family Members' },
  { value: 'agreement', label: 'Agreements' },
  { value: 'bill_type', label: 'Bill Types' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'payment', label: 'Payments' },
  { value: 'expense', label: 'Expenses' },
  { value: 'expense_category', label: 'Expense Categories' },
  { value: 'mechanic', label: 'Mechanics' },
  { value: 'notice', label: 'Notices' },
  { value: 'staff', label: 'Staff Accounts' },
];

const ROLE_BADGE_CLASSES = {
  OWNER: 'bg-teal-50 text-teal-800 border-teal-200',
  MANAGER: 'bg-sky-50 text-sky-800 border-sky-200',
  MAINTENANCE_STAFF: 'bg-amber-50 text-amber-800 border-amber-200',
  TENANT: 'bg-slate-100 text-slate-800 border-slate-200',
};

function formatActionLabel(action = '') {
  const key = String(action).trim().toUpperCase();
  return ACTION_LABELS[key] || formatHumanLabel(action);
}

function getRoleBadgeMeta(role = '') {
  const key = String(role).trim().toUpperCase();
  if (key === 'OWNER') return { label: 'Owner', cls: ROLE_BADGE_CLASSES.OWNER };
  if (key === 'MANAGER') return { label: 'Manager', cls: ROLE_BADGE_CLASSES.MANAGER };
  if (key.includes('MAINT')) return { label: 'Maintenance', cls: ROLE_BADGE_CLASSES.MAINTENANCE_STAFF };
  return { label: formatHumanLabel(role || 'Staff'), cls: ROLE_BADGE_CLASSES.TENANT };
}

function formatDetailValue(key, value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const lk = String(key || '').toLowerCase();
  if (typeof value === 'number') {
    if (
      lk.includes('amount') ||
      lk.includes('cost') ||
      lk.includes('paid') ||
      lk.includes('fee') ||
      lk.includes('rent') ||
      lk.includes('total') ||
      lk.includes('subtotal') ||
      lk.includes('deposit') ||
      lk.includes('balance') ||
      lk.includes('discount')
    ) {
      return formatMoney(value);
    }
    return String(value);
  }
  if (typeof value === 'string') {
    if (
      (lk.includes('date') || lk.endsWith('_at') || lk.endsWith('_on')) &&
      /^\d{4}-\d{2}-\d{2}/.test(value)
    ) {
      return value.includes('T') ? formatDateTimeDhaka(value) : formatDate(value);
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'None';
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          return Object.entries(item)
            .filter(([, v]) => v !== null && v !== undefined && v !== '')
            .map(([ik, iv]) => `${ik.replace(/_/g, ' ')}: ${formatDetailValue(ik, iv)}`)
            .join(', ');
        }
        return String(item);
      })
      .join(' · ');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== null && v !== undefined && v !== '');
    if (entries.length === 0) return '—';
    return entries
      .map(([ik, iv]) => `${ik.replace(/_/g, ' ')}: ${formatDetailValue(ik, iv)}`)
      .join(' · ');
  }
  return String(value);
}

export default function ActivityLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'deletions' ? 'deletions' : 'all';

  // All Activity state
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [knownEntities, setKnownEntities] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Deletions & Voids state
  const [deletions, setDeletions] = useState([]);
  const [deletionsLoading, setDeletionsLoading] = useState(false);
  const [deletionsError, setDeletionsError] = useState('');
  const [deletionsSearch, setDeletionsSearch] = useState('');
  const [deletionsEntityFilter, setDeletionsEntityFilter] = useState('ALL');
  const [deletionsActionFilter, setDeletionsActionFilter] = useState('ALL');
  const [staffOnly, setStaffOnly] = useState(false);
  const [deletionsPage, setDeletionsPage] = useState(1);
  const [deletionsMeta, setDeletionsMeta] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [deletionsSummary, setDeletionsSummary] = useState({
    total_deletions: 0,
    staff_deletions: 0,
    voids_count: 0,
    last_7_days: 0,
  });
  const [selectedDeletion, setSelectedDeletion] = useState(null);
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);

  const handleTabChange = (nextTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === 'deletions') {
      next.set('tab', 'deletions');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 15,
        search: search || undefined,
        entity: entityFilter !== 'ALL' ? entityFilter : undefined,
      };
      const res = await api.get('/activity-logs', { params });
      const rows = res.data || [];
      setLogs(rows);
      setMeta(
        res.meta || {
          page,
          limit: 15,
          total: rows.length,
          totalPages: 1,
        }
      );
      setKnownEntities((prev) => {
        const nextSet = new Set(prev);
        rows.forEach((l) => {
          if (l.entity) nextSet.add(l.entity);
        });
        return Array.from(nextSet).sort();
      });
    } catch (err) {
      console.error('Failed to load activity logs:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search, entityFilter]);

  const fetchDeletions = useCallback(async () => {
    try {
      setDeletionsLoading(true);
      setDeletionsError('');
      const params = {
        page: deletionsPage,
        limit: 15,
        search: deletionsSearch || undefined,
        entity_type: deletionsEntityFilter !== 'ALL' ? deletionsEntityFilter : undefined,
        action_type: deletionsActionFilter !== 'ALL' ? deletionsActionFilter : undefined,
        staff_only: staffOnly ? 'true' : undefined,
      };
      const res = await api.get('/activity-logs/deletions', { params });
      const rows = res.data || [];
      setDeletions(rows);
      setDeletionsMeta(
        res.meta || {
          page: deletionsPage,
          limit: 15,
          total: rows.length,
          totalPages: 1,
        }
      );
      if (res.summary) {
        setDeletionsSummary({
          total_deletions: Number(res.summary.total_deletions || 0),
          staff_deletions: Number(res.summary.staff_deletions || 0),
          voids_count: Number(res.summary.voids_count || 0),
          last_7_days: Number(res.summary.last_7_days || 0),
        });
      }
    } catch (err) {
      setDeletionsError(err.message || 'Failed to load deletions & voids audit trail.');
    } finally {
      setDeletionsLoading(false);
    }
  }, [deletionsPage, deletionsSearch, deletionsEntityFilter, deletionsActionFilter, staffOnly]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  // Always fetch deletions summary on mount so the rose badge is accurate on both tabs
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDeletions();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDeletions]);

  const getActionStatus = (action = '') => {
    const a = String(action).toUpperCase();
    if (a.includes('DELETE') || a.includes('VOID') || a.includes('REJECT') || a.includes('CANCEL')) {
      return 'VOID';
    }
    if (a.includes('CREATE') || a.includes('APPROVE') || a.includes('RESOLVE') || a.includes('PAID')) {
      return 'ACTIVE';
    }
    if (a.includes('UPDATE') || a.includes('ASSIGN') || a.includes('WAIVE')) {
      return 'ASSIGNED';
    }
    return 'PENDING';
  };

  const allColumns = [
    { key: 'id', label: 'LOG ID' },
    { key: 'timestamp', label: 'TIMESTAMP' },
    { key: 'actor', label: 'ACTOR' },
    { key: 'action', label: 'ACTION' },
    { key: 'entity', label: 'TARGET ENTITY' },
    { key: 'details', label: 'DETAILS', align: 'right' },
  ];

  const deletionColumns = [
    { key: 'timestamp', label: 'DATE & TIME' },
    { key: 'actor', label: 'DELETED BY' },
    { key: 'action', label: 'ACTION' },
    { key: 'record', label: 'RECORD' },
    { key: 'snapshot', label: 'SNAPSHOT', align: 'right' },
  ];

  return (
    <div className="space-y-4">
      {/* Executive Teal Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl border border-[#E5EAEB] bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => handleTabChange('all')}
            className={`h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold transition-colors ${
              activeTab === 'all'
                ? 'bg-[#147A6E] text-white shadow-sm'
                : 'text-[#334155] hover:bg-[#F4F7FA]'
            }`}
          >
            <History className="h-4 w-4" />
            All Activity
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('deletions')}
            className={`h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold transition-colors ${
              activeTab === 'deletions'
                ? 'bg-[#147A6E] text-white shadow-sm'
                : 'text-[#334155] hover:bg-[#F4F7FA]'
            }`}
          >
            <Trash2 className="h-4 w-4" />
            Deletions &amp; Voids
            {deletionsSummary.staff_deletions > 0 && (
              <span
                className={`ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                  activeTab === 'deletions'
                    ? 'bg-rose-500 text-white'
                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                }`}
              >
                {deletionsSummary.staff_deletions}
              </span>
            )}
          </button>
        </div>
        <span className="text-[12px] font-medium text-[#475569]">
          Owner-only immutable audit trail
        </span>
      </div>

      {activeTab === 'all' ? (
        <DataTableShell
          title="System activity log"
          subtitle="Immutable audit record of leasing, billing, voids and workspace modifications"
          secondaryActions={[
            {
              label: 'Refresh',
              icon: RefreshCw,
              onClick: fetchLogs,
            },
          ]}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search action, entity, or actor..."
          filters={
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="ALL">All entities</option>
              {knownEntities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          }
          columns={allColumns}
          isEmpty={!loading && logs.length === 0}
          emptyState={
            <div className="py-6">
              <p className="font-semibold text-[#0F172A]">No activity records found</p>
              <p className="text-[11.5px] text-[#475569] mt-1">
                Workspace audit events will appear here as actions occur.
              </p>
            </div>
          }
          pagination={{
            from: meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1,
            to: Math.min(meta.page * meta.limit, meta.total),
            total: meta.total,
            page: meta.page,
            totalPages: meta.totalPages || 1,
            onPageChange: setPage,
          }}
        >
          {loading ? (
            <tr>
              <td colSpan={6} className="px-5 py-8 text-center text-[#475569]">
                Loading audit trail...
              </td>
            </tr>
          ) : (
            logs.map((log) => (
              <tr key={log.id} className="hover:bg-[#F8FAFB] transition-colors">
                <td className="px-5 py-3.5 font-mono text-[11.5px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {formatEntityId('log', log.id)}
                </td>
                <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                  {formatDateTimeDhaka(log.created_at)}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{log.user_name || 'System'}</div>
                  <div className="text-[11px] text-[#475569]">{log.user_role || 'ADMIN'}</div>
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={getActionStatus(log.action)} label={formatActionLabel(log.action)} />
                </td>
                <td className="px-5 py-3.5 font-medium text-[#334155] tabular-nums">
                  {log.entity}{' '}
                  {log.entity_id ? (
                    <span className="font-mono text-[11.5px] text-[#0F766E]">
                      {formatActivityEntityId(log.entity, log.entity_id)}
                    </span>
                  ) : (
                    ''
                  )}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLog(log);
                      setDetailsModalOpen(true);
                    }}
                    className="h-7 px-2.5 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#334155] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#475569]" />
                    <span>Details</span>
                  </button>
                </td>
              </tr>
            ))
          )}
        </DataTableShell>
      ) : (
        <div className="space-y-4">
          {/* 4 Summary KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="TOTAL DELETIONS & VOIDS"
              value={deletionsSummary.total_deletions}
              subtitle="Permanent append-only audit records"
              icon={Trash2}
              accent="teal"
            />
            <KpiCard
              label="BY STAFF (MANAGER / MAINT.)"
              value={deletionsSummary.staff_deletions}
              subtitle="Actions requiring owner oversight"
              icon={ShieldAlert}
              accent="red"
            />
            <KpiCard
              label="VOIDED FINANCIALS"
              value={deletionsSummary.voids_count}
              subtitle="Cancelled invoices & voided receipts"
              icon={Ban}
              accent="amber"
            />
            <KpiCard
              label="LAST 7 DAYS"
              value={deletionsSummary.last_7_days}
              subtitle="Recent deletions & voids"
              icon={CalendarClock}
              accent="purple"
            />
          </div>

          {deletionsError && (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[12.5px] font-medium text-[#B91C1C]">
              {deletionsError}
            </div>
          )}

          <DataTableShell
            title="Deletions & Voids"
            subtitle="Pre-deletion snapshots captured automatically for every delete, void, and invoice cancellation"
            secondaryActions={[
              {
                label: 'Refresh',
                icon: RefreshCw,
                onClick: fetchDeletions,
              },
            ]}
            searchValue={deletionsSearch}
            onSearchChange={(val) => {
              setDeletionsSearch(val);
              setDeletionsPage(1);
            }}
            searchPlaceholder="Search actor, record code, or summary..."
            filters={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={deletionsEntityFilter}
                  onChange={(e) => {
                    setDeletionsEntityFilter(e.target.value);
                    setDeletionsPage(1);
                  }}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                >
                  {DELETION_ENTITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={deletionsActionFilter}
                  onChange={(e) => {
                    setDeletionsActionFilter(e.target.value);
                    setDeletionsPage(1);
                  }}
                  className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
                >
                  <option value="ALL">All actions</option>
                  <option value="DELETE">Deleted</option>
                  <option value="VOID">Voided</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setStaffOnly((prev) => !prev);
                    setDeletionsPage(1);
                  }}
                  className={`h-9 px-3 rounded-lg border text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    staffOnly
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-white text-[#334155] border-[#D4DCDF] hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Staff Only
                </button>
              </div>
            }
            columns={deletionColumns}
            isEmpty={!deletionsLoading && deletions.length === 0}
            emptyState={
              <div className="py-6">
                <p className="font-semibold text-[#0F172A]">No deletions or voids recorded</p>
                <p className="text-[11.5px] text-[#475569] mt-1">
                  {staffOnly
                    ? 'No staff-initiated deletions or voids match your current filters.'
                    : 'Whenever any record is deleted, voided, or cancelled, its pre-change snapshot will appear here.'}
                </p>
              </div>
            }
            pagination={{
              from: deletionsMeta.total === 0 ? 0 : (deletionsMeta.page - 1) * deletionsMeta.limit + 1,
              to: Math.min(deletionsMeta.page * deletionsMeta.limit, deletionsMeta.total),
              total: deletionsMeta.total,
              page: deletionsMeta.page,
              totalPages: deletionsMeta.totalPages || 1,
              onPageChange: setDeletionsPage,
            }}
          >
            {deletionsLoading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-[#475569]">
                  Loading deletion &amp; void snapshots...
                </td>
              </tr>
            ) : (
              deletions.map((row) => {
                const roleMeta = getRoleBadgeMeta(row.actor_role);
                const isVoid = String(row.action_type).toUpperCase() === 'VOID';
                return (
                  <tr key={row.id} className="hover:bg-[#F8FAFB] transition-colors">
                    <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap text-[12px]">
                      {formatDateTimeDhaka(row.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0F172A] text-[12.5px]">
                        {row.actor_name || 'Unknown'}
                      </div>
                      <span
                        className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${roleMeta.cls}`}
                      >
                        {roleMeta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isVoid
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {isVoid ? 'Voided' : 'Deleted'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 max-w-[360px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-800">
                          {formatHumanLabel(row.entity_type)}
                        </span>
                        {row.entity_code && (
                          <span className="font-mono text-[11.5px] font-semibold text-[#0F766E]">
                            {row.entity_code}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#334155] mt-1 line-clamp-2">
                        {row.summary}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDeletion(row);
                          setSnapshotModalOpen(true);
                        }}
                        className="h-8 px-3 rounded-lg border border-[#D4DCDF] bg-white hover:bg-[#F0FDFA] hover:border-[#147A6E]/40 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#334155] hover:text-[#147A6E] transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Snapshot</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </DataTableShell>
        </div>
      )}

      {/* All Activity Payload Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {selectedLog ? formatEntityId('log', selectedLog.id) : 'Audit record'}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {formatActionLabel(selectedLog?.action)} on {selectedLog?.entity}{' '}
              {selectedLog?.entity_id
                ? formatActivityEntityId(selectedLog.entity, selectedLog.entity_id)
                : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4 max-h-[65vh] overflow-y-auto">
            {selectedLog?.details && Object.keys(selectedLog.details).length > 0 ? (
              <div className="border border-[#E5EAEB] rounded-[10px] divide-y divide-[#E5EAEB] overflow-hidden">
                {Object.entries(selectedLog.details).map(([k, v]) => (
                  <div
                    key={k}
                    className="px-4 py-2.5 flex items-start justify-between gap-4 text-[12px] bg-white even:bg-[#F8FAFB]"
                  >
                    <span className="font-semibold text-[#334155] capitalize shrink-0">
                      {k.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[#0F172A] text-right font-medium break-words">
                      {formatDetailValue(k, v)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#475569] text-center py-4">
                No additional details recorded for this event.
              </p>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[#E5EAEB]">
            <Button
              size="sm"
              onClick={() => setDetailsModalOpen(false)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deleted / Voided Record Snapshot Modal */}
      <Dialog open={snapshotModalOpen} onOpenChange={setSnapshotModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB] bg-[#F8FAFB]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  String(selectedDeletion?.action_type).toUpperCase() === 'VOID'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {String(selectedDeletion?.action_type).toUpperCase() === 'VOID' ? 'Voided' : 'Deleted'}
              </span>
              <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
                {selectedDeletion?.entity_code || formatHumanLabel(selectedDeletion?.entity_type || 'Record')}
              </DialogTitle>
            </div>
            <DialogDescription className="text-[12.5px] text-[#475569] pt-1">
              {selectedDeletion?.summary}
            </DialogDescription>
          </DialogHeader>

          {selectedDeletion && (
            <div className="px-6 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
              {/* Who / When / IP Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#E5EAEB] bg-[#F8FAFB] p-3.5 text-[12px]">
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#475569] block">
                    Action By
                  </span>
                  <div className="font-bold text-[#0F172A] mt-0.5">{selectedDeletion.actor_name}</div>
                  <span
                    className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      getRoleBadgeMeta(selectedDeletion.actor_role).cls
                    }`}
                  >
                    {getRoleBadgeMeta(selectedDeletion.actor_role).label}
                  </span>
                </div>
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#475569] block">
                    Date &amp; Time (BDT)
                  </span>
                  <span className="font-semibold text-[#0F172A] mt-0.5 block tabular-nums">
                    {formatDateTimeDhaka(selectedDeletion.created_at)}
                  </span>
                </div>
                <div>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#475569] block">
                    IP Address
                  </span>
                  <span className="font-mono font-semibold text-[#334155] mt-0.5 block">
                    {selectedDeletion.ip_address || 'Not captured'}
                  </span>
                </div>
              </div>

              {/* Snapshot Key-Value Rows */}
              <div className="space-y-2">
                <h4 className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[#334155]">
                  Saved Pre-Deletion Snapshot
                </h4>
                {selectedDeletion.snapshot && Object.keys(selectedDeletion.snapshot).length > 0 ? (
                  <div className="border border-[#E5EAEB] rounded-xl divide-y divide-[#E5EAEB] overflow-hidden">
                    {Object.entries(selectedDeletion.snapshot).map(([k, v]) => (
                      <div
                        key={k}
                        className="px-4 py-2.5 grid grid-cols-12 gap-3 text-[12px] bg-white even:bg-[#F8FAFB]"
                      >
                        <span className="col-span-5 font-semibold text-[#334155] capitalize">
                          {k.replace(/_/g, ' ')}
                        </span>
                        <span className="col-span-7 text-[#0F172A] text-right font-medium break-words tabular-nums">
                          {formatDetailValue(k, v)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[#475569] text-center py-4 rounded-xl bg-[#F8FAFB] border border-[#E5EAEB]">
                    No field snapshot captured for this entry.
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="px-6 py-4 border-t border-[#E5EAEB]">
            <Button
              size="sm"
              onClick={() => setSnapshotModalOpen(false)}
              className="bg-[#147A6E] hover:bg-[#0F5E55] text-white"
            >
              Close Snapshot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
