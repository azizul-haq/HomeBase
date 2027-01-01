import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { Receipt, Clock, Gauge, Sliders } from 'lucide-react';

export function BillingSubNav({ rightSlot = null }) {
  const location = useLocation();
  const { user, hasPermission } = useAuth();
  const { isBn } = useWorkspaceLang();
  const isOwner = user?.role === 'OWNER';

  const tabs = [
    {
      path: '/billing/invoices',
      label: isBn ? 'মাসিক বিল' : 'Monthly Bills',
      icon: Receipt,
      visible: isOwner || hasPermission('invoice.manage'),
    },
    {
      path: '/billing/dues',
      label: isBn ? 'বকেয়া তালিকা' : 'Due List',
      icon: Clock,
      visible: isOwner || hasPermission('invoice.manage') || hasPermission('report.view'),
    },
    {
      path: '/billing/meter-readings',
      label: isBn ? 'মিটার রিডিং' : 'Meter Readings',
      icon: Gauge,
      visible: isOwner || hasPermission('meter.enter'),
    },
    {
      path: '/billing/bill-types',
      label: isBn ? 'বিলের ধরন ও রেট' : 'Bill Types',
      icon: Sliders,
      visible: isOwner || hasPermission('invoice.manage'),
    },
  ].filter((t) => t.visible);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 hb-no-print">
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white border border-[#E2E8F0] p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname.startsWith(tab.path);
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-semibold transition-colors ${
                isActive
                  ? 'bg-[#123B36] text-white shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
    </div>
  );
}

export default BillingSubNav;
