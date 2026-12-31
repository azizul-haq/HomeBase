import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, CheckCheck, Clock, ExternalLink } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

const NOTIFICATION_TOKEN_MAP = {
  HIGH: 'High',
  URGENT: 'Emergency',
  EMERGENCY: 'Emergency',
  MEDIUM: 'Normal',
  LOW: 'Low',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  BANK: 'Bank Transfer',
  CASH: 'Cash',
  HALF_YEARLY: 'Half-Yearly',
  YEARLY: 'Yearly',
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Partially Paid',
};

function humanizeNotificationText(text) {
  if (!text) return '';
  return String(text).replace(
    /\b(HIGH|URGENT|EMERGENCY|MEDIUM|LOW|BKASH|NAGAD|BANK|CASH|HALF_YEARLY|YEARLY|UNPAID|PARTIALLY_PAID)\b/g,
    (m) => NOTIFICATION_TOKEN_MAP[m] || m
  );
}

function resolveNotificationLink(rawLink, userRole) {
  if (!rawLink) return null;
  if (userRole === 'TENANT') {
    if (rawLink.startsWith('/operations')) return '/portal/service-desk';
    if (rawLink.startsWith('/billing/invoices')) return '/portal/invoices';
    if (rawLink.startsWith('/agreements')) return '/portal/lease';
  }
  return rawLink;
}

export function NotificationsDropdown({ iconClassName = 'text-muted-foreground', triggerClassName = '' }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications?limit=10');
      const notifList = Array.isArray(res.data) ? res.data : [];
      const unread = res.unread_count ?? res.data?.unread_count ?? 0;
      setNotifications(notifList);
      setUnreadCount(unread);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleClickNotification = async (notification) => {
    const targetLink = resolveNotificationLink(notification.link, user?.role);

    if (!notification.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await api.patch(`/notifications/${notification.id}/read`);
      } catch (err) {
        console.error('Failed to mark notification read:', err);
      }
    }

    if (targetLink) {
      navigate(targetLink);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn('relative', triggerClassName)}
          title="Notifications"
        >
          <Bell className={cn('h-5 w-5', iconClassName)} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 p-0 shadow-lg border border-[#E5E7EB] rounded-[12px] overflow-hidden"
      >
        <div className="flex items-center justify-between p-3 border-b border-[#E5E7EB] bg-[#F3F4F6]/60">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold text-[#0F172A]">Notifications</span>
            {unreadCount > 0 && (
              <Badge className="h-5 px-1.5 text-[10px] bg-[#0F766E] hover:bg-[#0E2620] text-white">
                {unreadCount} new
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllRead}
              className="h-7 text-xs text-[#0F172A] hover:bg-[#F3F4F6] gap-1 px-2"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#E5EAEB]">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#475569]">
              No notifications at this time
            </div>
          ) : (
            notifications.map((n) => {
              const targetLink = resolveNotificationLink(n.link, user?.role);
              return (
                <div
                  key={n.id}
                  onClick={() => handleClickNotification(n)}
                  className={`p-3 text-left transition-colors cursor-pointer hover:bg-[#F3F4F6]/60 ${
                    !n.is_read ? 'bg-[#F3F4F6]/50 font-medium' : 'opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="text-xs font-semibold text-[#0F172A] line-clamp-1">
                      {humanizeNotificationText(n.title)}
                    </h5>
                    {!n.is_read && (
                      <span className="h-2 w-2 rounded-full bg-[#0F766E] flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">
                    {humanizeNotificationText(n.message)}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] text-[#475569]">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(n.created_at)}
                    </span>
                    {targetLink && (
                      <span className="flex items-center gap-0.5 text-[#0F766E] font-medium hover:underline">
                        View <ExternalLink className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
