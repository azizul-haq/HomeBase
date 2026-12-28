import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, CheckCheck, Clock, ExternalLink } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export function NotificationsDropdown() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications?limit=10');
      const notifList = Array.isArray(res.data) ? res.data : [];
      const unread = res.unread_count ?? res.data?.unread_count ?? 0;
      setNotifications(notifList);
      setUnreadCount(unread);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // 1-minute poll
    return () => clearInterval(interval);
  }, []);

  const handleMarkAsRead = async (id, link) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      if (link) {
        navigate(link);
      }
    } catch (err) {
      console.error('Failed to mark notification read:', err);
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
        <Button variant="ghost" size="icon" className="relative" title="Notifications">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0 shadow-lg border border-[#E5EAEB] rounded-[12px] overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-[#E5EAEB] bg-[#F8FAFB]">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold text-[#0F172A]">Notifications</span>
            {unreadCount > 0 && (
              <Badge className="h-5 px-1.5 text-[10px] bg-[#147A6E] hover:bg-[#147A6E] text-white">
                {unreadCount} new
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllRead}
              className="h-7 text-xs text-[#0F766E] hover:bg-[#E6F4F2] gap-1 px-2"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#E5EAEB]">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              No notifications at this time
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleMarkAsRead(n.id, n.link)}
                className={`p-3 text-left transition-colors cursor-pointer hover:bg-[#F8FAFB] ${
                  !n.is_read ? 'bg-[#E6F4F2]/40 font-medium' : 'opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-xs font-semibold text-[#0F172A] line-clamp-1">
                    {n.title}
                  </h5>
                  {!n.is_read && (
                    <span className="h-2 w-2 rounded-full bg-[#147A6E] flex-shrink-0 mt-1" />
                  )}
                </div>
                <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">
                  {n.message}
                </p>
                <div className="flex items-center justify-between mt-1.5 text-[10px] text-[#64748B]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDate(n.created_at)}
                  </span>
                  {n.link && (
                    <span className="flex items-center gap-0.5 text-[#0F766E] font-medium hover:underline">
                      View <ExternalLink className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
