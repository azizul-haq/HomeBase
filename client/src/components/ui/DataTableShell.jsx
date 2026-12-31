import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Standard ColorHunt Forest & Sage data table card shell with header, action buttons,
 * search/filter toolbar, uppercase #F2F7F5 table header, subtle zebra rows, and pagination footer.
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
        'bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] overflow-hidden',
        className
      )}
    >
      {/* Card Header (only when title/subtitle exist) */}
      {hasTitleBlock && (
        <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E4EEEA]">
          <div>
            {title && (
              <h2 className="text-[15px] font-bold font-display text-[#0C2522] leading-snug tracking-[-0.01em]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[12.5px] text-[#55706C] mt-0.5">{subtitle}</p>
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
                        'inline-flex items-center gap-1.5 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#F2F7F5] hover:border-[#A9CDB8] text-[#123B36] text-[12.5px] font-medium px-3.5 py-2 shadow-[0_1px_2px_rgba(18,59,54,0.03)] transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                        action.className
                      )}
                    >
                      {action.icon && (
                        <action.icon
                          className={cn('h-3.5 w-3.5', action.iconClassName || 'text-[#3E8E7E]')}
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
                    'inline-flex items-center gap-1.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold px-4 py-2 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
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
            'px-5 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-[#F7FAF8]',
            !hasTitleBlock && 'pt-4'
          )}
        >
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSearchChange && (
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-[#55706C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#C7D9D1] bg-white text-[12.5px] text-[#0C2522] placeholder:text-[#55706C]/70 shadow-[0_1px_2px_rgba(18,59,54,0.02)] focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E] transition-all"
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
                          'inline-flex items-center gap-1.5 rounded-xl border border-[#D8E5DF] bg-white hover:bg-[#F2F7F5] hover:border-[#A9CDB8] text-[#123B36] text-[12.5px] font-medium px-3.5 py-2 shadow-[0_1px_2px_rgba(18,59,54,0.03)] transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
                          action.className
                        )}
                      >
                        {action.icon && (
                          <action.icon
                            className={cn('h-3.5 w-3.5', action.iconClassName || 'text-[#3E8E7E]')}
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
                    'inline-flex items-center gap-1.5 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold px-4 py-2 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none',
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
              <tr className="bg-[#F2F7F5] border-y border-[#D8E5DF]">
                {columns.map((col, idx) => (
                  <th
                    key={col.key || idx}
                    className={cn(
                      'px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#425B57] whitespace-nowrap first:pl-5 last:pr-5',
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
          <tbody className="divide-y divide-[#E4EEEA] text-[13px] text-[#0C2522] bg-white [&>tr:nth-child(even)]:bg-[#F7FAF8]/60 [&>tr:hover]:bg-[#E4EEEA]/45 [&>tr]:transition-colors">
            {isEmpty ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="px-5 py-12 text-center text-[13px] text-[#55706C] bg-white"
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
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#D8E5DF] bg-[#F7FAF8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12px] text-[#55706C]">
          <div>
            Showing{' '}
            <span className="font-semibold text-[#0C2522] tabular-nums">
              {pagination.from ?? 0}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-[#0C2522] tabular-nums">
              {pagination.to ?? 0}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-[#0C2522] tabular-nums">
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
                className="px-3 py-1.5 rounded-lg border border-[#D8E5DF] bg-white hover:bg-[#E4EEEA]/60 text-[#123B36] font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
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
                        ? 'bg-[#123B36] text-white shadow-sm'
                        : 'border border-[#D8E5DF] bg-white hover:bg-[#E4EEEA]/60 text-[#123B36]'
                    )}
                  >
                    {p}
                  </button>
                ))}
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                className="px-3 py-1.5 rounded-lg border border-[#D8E5DF] bg-white hover:bg-[#E4EEEA]/60 text-[#123B36] font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none"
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
