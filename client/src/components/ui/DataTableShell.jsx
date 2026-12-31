import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Standard Executive Teal data table card shell with header, action buttons,
 * search/filter toolbar, uppercase #F8FAFB table header, and pagination footer.
 */
export function DataTableShell({
  title,
  subtitle,
  primaryAction,
  secondaryActions,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  toolbarRight,
  columns = [],
  children,
  emptyState,
  isEmpty = false,
  pagination,
  className,
}) {
  const hasTitleBlock = Boolean(title || subtitle);

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_-2px_rgba(15,23,42,0.03)] overflow-hidden',
        className
      )}
    >
      {/* Card Header (only when title/subtitle exist) */}
      {hasTitleBlock && (
        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100">
          <div>
            {title && (
              <h2 className="text-[15px] font-bold text-slate-900 leading-snug tracking-[-0.01em]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[12.5px] text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>

          {(primaryAction || secondaryActions) && (
            <div className="flex flex-wrap items-center gap-2">
              {Array.isArray(secondaryActions)
                ? secondaryActions.map((action, idx) => (
                    <button
                      key={action.key || idx}
                      type="button"
                      onClick={action.onClick}
                      disabled={action.disabled}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-[12.5px] font-medium px-3.5 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                        action.className
                      )}
                    >
                      {action.icon && (
                        <action.icon
                          className={cn('h-3.5 w-3.5', action.iconClassName || 'text-slate-500')}
                        />
                      )}
                      <span>{action.label}</span>
                    </button>
                  ))
                : secondaryActions}

              {primaryAction && (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  disabled={primaryAction.disabled}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white text-[12.5px] font-semibold px-4 py-2 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                    primaryAction.className
                  )}
                >
                  {primaryAction.icon && <primaryAction.icon className="h-3.5 w-3.5" />}
                  <span>{primaryAction.label}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Unified Search, Filter & Actions Toolbar */}
      {(onSearchChange || filters || toolbarRight || (!hasTitleBlock && (primaryAction || secondaryActions))) && (
        <div
          className={cn(
            'px-5 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-slate-50/40',
            !hasTitleBlock && 'pt-4'
          )}
        >
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSearchChange && (
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-[12.5px] text-slate-800 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.02)] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-all"
                />
              </div>
            )}
            {filters}
          </div>
          {(toolbarRight || (!hasTitleBlock && (primaryAction || secondaryActions))) && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {toolbarRight}
              {!hasTitleBlock &&
                (Array.isArray(secondaryActions)
                  ? secondaryActions.map((action, idx) => (
                      <button
                        key={action.key || idx}
                        type="button"
                        onClick={action.onClick}
                        disabled={action.disabled}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-[12.5px] font-medium px-3.5 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                          action.className
                        )}
                      >
                        {action.icon && (
                          <action.icon
                            className={cn('h-3.5 w-3.5', action.iconClassName || 'text-slate-500')}
                          />
                        )}
                        <span>{action.label}</span>
                      </button>
                    ))
                  : secondaryActions)}
              {!hasTitleBlock && primaryAction && (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  disabled={primaryAction.disabled}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white text-[12.5px] font-semibold px-4 py-2 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                    primaryAction.className
                  )}
                >
                  {primaryAction.icon && <primaryAction.icon className="h-3.5 w-3.5" />}
                  <span>{primaryAction.label}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          {columns.length > 0 && (
            <thead>
              <tr className="bg-slate-50/80 border-y border-slate-200/80">
                {columns.map((col, idx) => (
                  <th
                    key={col.key || idx}
                    className={cn(
                      'px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 whitespace-nowrap first:pl-5 last:pr-5',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.className
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-100 text-[13px] text-slate-800 bg-white [&>tr:hover]:bg-slate-50/80 [&>tr]:transition-colors">
            {isEmpty ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="px-5 py-12 text-center text-[13px] text-slate-500"
                >
                  {emptyState || 'No records found.'}
                </td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && (
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12px] text-slate-500">
          <div>
            Showing{' '}
            <span className="font-semibold text-slate-800 tabular-nums">
              {pagination.from ?? 0}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-800 tabular-nums">
              {pagination.to ?? 0}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-800 tabular-nums">
              {pagination.total ?? 0}
            </span>{' '}
            records
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => pagination.onPageChange(pagination.page - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                Prev
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .slice(
                  Math.max(0, pagination.page - 2),
                  Math.min(pagination.totalPages, pagination.page + 1)
                )
                .map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => pagination.onPageChange(p)}
                    className={cn(
                      'min-w-[30px] h-8 px-2.5 rounded-lg text-[11.5px] font-semibold tabular-nums transition-colors',
                      p === pagination.page
                        ? 'bg-[#0B221C] text-white shadow-sm'
                        : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    )}
                  >
                    {p}
                  </button>
                ))}
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DataTableShell;
