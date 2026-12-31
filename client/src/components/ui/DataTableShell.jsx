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
        'bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden',
        className
      )}
    >
      {/* Card Header (only when title/subtitle exist) */}
      {hasTitleBlock && (
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            {title && (
              <h2 className="text-[14px] font-bold text-[#0F172A] leading-snug">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[12px] text-[#475569] mt-0.5">{subtitle}</p>
            )}
          </div>

          {(primaryAction || secondaryActions) && (
            <div className="flex flex-wrap items-center gap-2">
              {primaryAction && (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  disabled={primaryAction.disabled}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E64] hover:bg-[#0B574F] text-white text-[12px] font-semibold px-3.5 py-2 transition-colors disabled:opacity-50 disabled:pointer-events-none',
                    primaryAction.className
                  )}
                >
                  {primaryAction.icon && <primaryAction.icon className="h-3.5 w-3.5" />}
                  <span>{primaryAction.label}</span>
                </button>
              )}

              {Array.isArray(secondaryActions)
                ? secondaryActions.map((action, idx) => (
                    <button
                      key={action.key || idx}
                      type="button"
                      onClick={action.onClick}
                      disabled={action.disabled}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#334155] text-[12px] font-medium px-3 py-2 transition-colors disabled:opacity-50 disabled:pointer-events-none',
                        action.className
                      )}
                    >
                      {action.icon && (
                        <action.icon
                          className={cn('h-3.5 w-3.5', action.iconClassName || 'text-[#475569]')}
                        />
                      )}
                      <span>{action.label}</span>
                    </button>
                  ))
                : secondaryActions}
            </div>
          )}
        </div>
      )}

      {/* Unified Search, Filter & Actions Toolbar */}
      {(onSearchChange || filters || toolbarRight || (!hasTitleBlock && (primaryAction || secondaryActions))) && (
        <div
          className={cn(
            'px-5 pb-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5',
            !hasTitleBlock && 'pt-4'
          )}
        >
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSearchChange && (
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#D4DCDF] bg-white text-[12px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E] transition-colors"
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
                          'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#334155] text-[12px] font-medium px-3 py-2 transition-colors disabled:opacity-50 disabled:pointer-events-none',
                          action.className
                        )}
                      >
                        {action.icon && (
                          <action.icon
                            className={cn('h-3.5 w-3.5', action.iconClassName || 'text-[#475569]')}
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
                    'inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E64] hover:bg-[#0B574F] text-white text-[12px] font-semibold px-3.5 py-2 transition-colors disabled:opacity-50 disabled:pointer-events-none',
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
              <tr className="bg-[#F1F5F9] border-y border-slate-200">
                {columns.map((col, idx) => (
                  <th
                    key={col.key || idx}
                    className={cn(
                      'px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap',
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
          <tbody className="divide-y divide-slate-200/70 text-[12.5px] text-[#0F172A] [&>tr:nth-child(odd)]:bg-white [&>tr:nth-child(even)]:bg-[#F8FAFC] [&>tr:hover]:bg-slate-100/70 [&>tr]:transition-colors">
            {isEmpty ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="px-5 py-10 text-center text-[12.5px] text-[#475569]"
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
        <div className="px-5 py-3.5 border-t border-[#E5EAEB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12px] text-[#475569]">
          <div>
            Showing{' '}
            <span className="font-medium text-[#0F172A] tabular-nums">
              {pagination.from ?? 0}
            </span>{' '}
            to{' '}
            <span className="font-medium text-[#0F172A] tabular-nums">
              {pagination.to ?? 0}
            </span>{' '}
            of{' '}
            <span className="font-medium text-[#0F172A] tabular-nums">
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
                className="px-2.5 py-1 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#334155] font-medium disabled:opacity-40 disabled:pointer-events-none"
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
                      'min-w-[28px] h-7 px-2 rounded-md text-[11px] font-semibold tabular-nums transition-colors',
                      p === pagination.page
                        ? 'bg-[#147A6E] text-white'
                        : 'border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#334155]'
                    )}
                  >
                    {p}
                  </button>
                ))}
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => pagination.onPageChange(pagination.page + 1)}
                className="px-2.5 py-1 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] text-[#334155] font-medium disabled:opacity-40 disabled:pointer-events-none"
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
