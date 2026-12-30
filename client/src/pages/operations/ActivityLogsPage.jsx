import React, { useState, useEffect, useMemo } from 'react';
import api from '@/api/axios';
import { DataTableShell } from '@/components/ui/DataTableShell';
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
  formatActivityEntityId,
  formatEntityId,
  formatHumanLabel,
  formatMoney,
} from '@/lib/utils';
import { Eye, RefreshCw } from 'lucide-react';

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

function formatActionLabel(action = '') {
  const key = String(action).trim().toUpperCase();
  return ACTION_LABELS[key] || formatHumanLabel(action);
}

function formatDetailValue(key, value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    const lk = key.toLowerCase();
    if (lk.includes('amount') || lk.includes('cost') || lk.includes('paid') || lk.includes('fee')) {
      return formatMoney(value);
    }
    return String(value);
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [knownEntities, setKnownEntities] = useState([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const fetchLogs = async () => {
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
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, entityFilter, page]);

  const handleSearchChange = (val) => {
    setSearch(val);
    setPage(1);
  };

  const handleEntityFilterChange = (val) => {
    setEntityFilter(val);
    setPage(1);
  };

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

  const columns = [
    { key: 'id', label: 'LOG ID' },
    { key: 'timestamp', label: 'TIMESTAMP' },
    { key: 'actor', label: 'ACTOR' },
    { key: 'action', label: 'ACTION' },
    { key: 'entity', label: 'TARGET ENTITY' },
    { key: 'details', label: 'DETAILS', align: 'right' },
  ];

  return (
    <div className="space-y-4">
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
        onSearchChange={handleSearchChange}
        searchPlaceholder="Search action, entity, or actor..."
        filters={
          <select
            value={entityFilter}
            onChange={(e) => handleEntityFilterChange(e.target.value)}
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
        columns={columns}
        isEmpty={!loading && logs.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No activity records found</p>
            <p className="text-[11px] text-[#475569] mt-1">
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
                {formatDate(log.created_at)}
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
                  title="Inspect JSON payload"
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

          <div className="px-6 py-4">
            {selectedLog?.details && Object.keys(selectedLog.details).length > 0 ? (
              <div className="border border-[#E5EAEB] rounded-[10px] divide-y divide-[#E5EAEB] overflow-hidden">
                {Object.entries(selectedLog.details).map(([k, v]) => (
                  <div
                    key={k}
                    className="px-4 py-2.5 flex items-start justify-between gap-4 text-[12px] bg-white even:bg-[#F8FAFB]"
                  >
                    <span className="font-semibold text-[#475569] capitalize">
                      {k.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[#0F172A] text-right font-medium break-all">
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
    </div>
  );
}
