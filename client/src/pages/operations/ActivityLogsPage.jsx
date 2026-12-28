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
import { formatDate } from '@/lib/utils';
import { Eye, RefreshCw } from 'lucide-react';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = { limit: 100 };
      if (search) params.search = search;
      const res = await api.get('/activity-logs', { params });
      setLogs(res.data?.data || res.data || []);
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
  }, [search]);

  const entities = useMemo(() => {
    const set = new Set(logs.map((l) => l.entity).filter(Boolean));
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    if (entityFilter === 'ALL') return logs;
    return logs.filter((l) => l.entity === entityFilter);
  }, [logs, entityFilter]);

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
        onSearchChange={setSearch}
        searchPlaceholder="Search action, entity, or actor..."
        filters={
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
          >
            <option value="ALL">All entities</option>
            {entities.map((ent) => (
              <option key={ent} value={ent}>
                {ent}
              </option>
            ))}
          </select>
        }
        columns={columns}
        isEmpty={!loading && filteredLogs.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No activity records found</p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Workspace audit events will appear here as actions occur.
            </p>
          </div>
        }
        pagination={{
          from: filteredLogs.length === 0 ? 0 : 1,
          to: filteredLogs.length,
          total: filteredLogs.length,
          page: 1,
          totalPages: 1,
          onPageChange: () => {},
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={5} className="px-5 py-8 text-center text-[#64748B]">
              Loading audit trail...
            </td>
          </tr>
        ) : (
          filteredLogs.map((log) => (
            <tr key={log.id} className="hover:bg-[#F8FAFB] transition-colors">
              <td className="px-5 py-3.5 text-[#475569] tabular-nums whitespace-nowrap">
                {formatDate(log.created_at)}
              </td>
              <td className="px-5 py-3.5">
                <div className="font-semibold text-[#0F172A]">{log.user_name || 'System'}</div>
                <div className="text-[11px] text-[#64748B]">{log.user_role || 'ADMIN'}</div>
              </td>
              <td className="px-5 py-3.5">
                <StatusBadge status={getActionStatus(log.action)} label={log.action} />
              </td>
              <td className="px-5 py-3.5 font-medium text-[#334155] tabular-nums">
                {log.entity} {log.entity_id ? `#${log.entity_id}` : ''}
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
                  <Eye className="h-3.5 w-3.5 text-[#64748B]" />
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
              Audit record #{selectedLog?.id}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              {selectedLog?.action} on {selectedLog?.entity}{' '}
              {selectedLog?.entity_id ? `#${selectedLog.entity_id}` : ''}
            </DialogDescription>
          </DialogHeader>

          <div className="px-6 py-4">
            <div className="p-3.5 bg-[#F8FAFB] border border-[#E5EAEB] rounded-[10px] text-xs font-mono max-h-80 overflow-y-auto text-[#0F172A]">
              <pre className="whitespace-pre-wrap">
                {JSON.stringify(selectedLog?.details || {}, null, 2)}
              </pre>
            </div>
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
