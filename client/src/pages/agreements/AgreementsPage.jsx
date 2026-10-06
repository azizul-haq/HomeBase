import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '@/api/axios';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatMoney } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import {
  FileText,
  UserCheck,
  Search,
  ExternalLink,
  MoreVertical,
  Building2,
  Calendar,
  Clock,
  Shield,
  Trash2,
} from 'lucide-react';

export default function AgreementsPage() {
  const { user, hasPermission } = useAuth();
  const canDeleteAgreement = user?.role === 'OWNER' || hasPermission('agreement.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [agreements, setAgreements] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingAgreement, setDeletingAgreement] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || 'ACTIVE';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchAgreements = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      };

      const res = await api.get('/agreements', { params });
      setAgreements(res.data || []);
      setMeta(res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      console.error('Failed to load agreements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgreements();
  }, [search, statusFilter, page]);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val === undefined || val === null || val === '' || val === 'ALL') {
      next.delete(key);
    } else {
      next.set(key, val);
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const handleDeleteAgreement = async () => {
    if (!deletingAgreement) return;
    setDeleting(true);
    try {
      await api.delete(`/agreements/${deletingAgreement.id}`);
      setDeleteAlertOpen(false);
      setDeletingAgreement(null);
      fetchAgreements();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete agreement');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="h-7 w-7 text-primary" />
            Lease Agreements
          </h2>
          <p className="text-muted-foreground text-sm">
            Manage residential rental contracts, move-ins, renewal timelines, and terminations.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/move-in">
            <UserCheck className="h-4 w-4" /> Move-In Wizard
          </Link>
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tenant, unit #, building..."
                className="pl-9 h-9"
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
              />
            </div>

            <div className="w-44">
              <Select
                value={statusFilter}
                onValueChange={(val) => updateParam('status', val)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Contract Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Active Leases</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="TERMINATED">Terminated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agreements Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : agreements.length === 0 ? (
            <div className="text-center py-16">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="font-semibold text-sm">No lease agreements found</p>
              <p className="text-xs text-muted-foreground mb-4">
                No active or historical contracts match your filter criteria.
              </p>
              <Button asChild size="sm">
                <Link to="/move-in">Execute First Move-In</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Unit & Building</TableHead>
                  <TableHead>Monthly Rent</TableHead>
                  <TableHead>Lease Term</TableHead>
                  <TableHead>Due Day</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agreements.map((a) => {
                  const daysLeft = Number(a.days_until_expiry);
                  const isExpiringSoon = a.status === 'ACTIVE' && daysLeft <= 30 && daysLeft >= 0;

                  return (
                    <TableRow key={a.id}>
                      <TableCell>
                        <Link
                          to={`/agreements/${a.id}`}
                          className="font-bold text-foreground hover:underline block"
                        >
                          {a.tenant_name}
                        </Link>
                        <span className="text-xs text-muted-foreground font-mono">
                          {a.tenant_phone}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="font-medium text-xs">
                          Unit {a.unit_no} &bull; Floor {a.floor_no}
                        </div>
                        <div className="text-[11px] text-muted-foreground">{a.building_name}</div>
                      </TableCell>

                      <TableCell>
                        <div className="font-semibold text-sm">{formatMoney(a.monthly_rent)}</div>
                        {Number(a.service_charge) > 0 && (
                          <div className="text-[11px] text-muted-foreground">
                            + {formatMoney(a.service_charge)} svc
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="text-xs">
                        <div>
                          {formatDate(a.start_date)} &rarr; {formatDate(a.end_date)}
                        </div>
                        {isExpiringSoon && (
                          <span className="text-[11px] text-amber-600 font-medium flex items-center gap-1 mt-0.5">
                            <Clock className="h-3 w-3" /> Expires in {daysLeft} days
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-xs font-mono text-muted-foreground">
                        Day {a.due_day} of month
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant={
                            a.status === 'ACTIVE'
                              ? 'success'
                              : a.status === 'EXPIRED'
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {a.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link to={`/agreements/${a.id}`} className="gap-2 cursor-pointer">
                                <ExternalLink className="h-4 w-4" /> View Agreement
                              </Link>
                            </DropdownMenuItem>
                            {canDeleteAgreement && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setDeletingAgreement(a);
                                  setDeleteAlertOpen(true);
                                }}
                                className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium"
                              >
                                <Trash2 className="h-4 w-4" /> Delete Agreement
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t text-xs text-muted-foreground">
              <span>
                Showing {((meta.page - 1) * meta.limit) + 1} to {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} agreements
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!meta.hasPrev}
                  onClick={() => updateParam('page', String(meta.page - 1))}
                  className="h-8"
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!meta.hasNext}
                  onClick={() => updateParam('page', String(meta.page + 1))}
                  className="h-8"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lease Agreement?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this lease agreement for Unit <span className="font-semibold text-foreground">{deletingAgreement?.unit_no}</span> ({deletingAgreement?.tenant_name})?
              Agreements with generated invoices cannot be deleted (they must be terminated or moved-out). If deleted, the unit status will automatically revert to VACANT.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAgreement}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Agreement'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
