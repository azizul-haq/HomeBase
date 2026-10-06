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
import { Skeleton } from '@/components/ui/skeleton';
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
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import TenantInviteModal from '@/components/tenants/TenantInviteModal';
import TenantVerificationModal from '@/components/tenants/TenantVerificationModal';
import {
  Users,
  UserPlus,
  Search,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  ExternalLink,
  ShieldCheck,
  Building2,
  Phone,
  Mail,
  Clock,
  XCircle,
  Trash2,
} from 'lucide-react';

export default function TenantsPage() {
  const { user, hasPermission } = useAuth();
  const canDeleteTenant = user?.role === 'OWNER' || hasPermission('tenant.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [tenants, setTenants] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [selectedForVerification, setSelectedForVerification] = useState(null);

  // Tenant Deletion State
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingTenant, setDeletingTenant] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteTenant = async () => {
    if (!deletingTenant) return;
    setDeleting(true);
    try {
      await api.delete(`/tenants/${deletingTenant.id}`);
      setDeleteAlertOpen(false);
      setDeletingTenant(null);
      fetchTenants();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete tenant');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenInvite = (tenant) => {
    setSelectedTenant(tenant);
    setInviteModalOpen(true);
  };

  const handleOpenVerification = (tenant) => {
    setSelectedForVerification(tenant);
    setVerifyModalOpen(true);
  };

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || 'ALL';
  const verifiedFilter = searchParams.get('nid_verified') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        nid_verified: verifiedFilter !== 'ALL' ? verifiedFilter : undefined,
      };

      const res = await api.get('/tenants', { params });
      setTenants(res.data || []);
      setMeta(res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      console.error('Failed to load tenants:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, [search, statusFilter, verifiedFilter, page]);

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

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-7 w-7 text-primary" />
            Tenant Directory
          </h2>
          <p className="text-muted-foreground text-sm">
            Maintain verified tenant profiles, emergency family members, and lease records.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/tenants/new">
            <UserPlus className="h-4 w-4" /> Register Tenant
          </Link>
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          {/* Quick Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b">
            <Button
              type="button"
              variant={statusFilter === 'ALL' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('status', 'ALL')}
              className="h-7 text-xs"
            >
              All Directory
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'PENDING' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('status', 'PENDING')}
              className={`h-7 text-xs gap-1.5 ${
                statusFilter === 'PENDING' ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'border-amber-500/30 text-amber-600 hover:bg-amber-500/10'
              }`}
            >
              <Clock className="h-3.5 w-3.5" /> Pending Verification
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'ACTIVE' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('status', 'ACTIVE')}
              className={`h-7 text-xs gap-1.5 ${
                statusFilter === 'ACTIVE' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Active Residents
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'REJECTED' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('status', 'REJECTED')}
              className={`h-7 text-xs gap-1.5 ${
                statusFilter === 'REJECTED' ? 'bg-destructive text-destructive-foreground' : 'text-muted-foreground'
              }`}
            >
              <XCircle className="h-3.5 w-3.5" /> Rejected
            </Button>
            <Button
              type="button"
              variant={statusFilter === 'FORMER' ? 'default' : 'outline'}
              size="sm"
              onClick={() => updateParam('status', 'FORMER')}
              className="h-7 text-xs text-muted-foreground"
            >
              Former
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tenant name, phone, NID..."
                className="pl-9 h-9"
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="w-40">
                <Select
                  value={verifiedFilter}
                  onValueChange={(val) => updateParam('nid_verified', val)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="NID Verification" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Verification</SelectItem>
                    <SelectItem value="true">Verified NID</SelectItem>
                    <SelectItem value="false">Pending Verification</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-44">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => updateParam('status', val)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Lease Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Status</SelectItem>
                    <SelectItem value="PENDING">Pending Verification</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="REJECTED">Rejected</SelectItem>
                    <SelectItem value="FORMER">Former</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tenants Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : tenants.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="font-semibold text-sm">No tenants found</p>
              <p className="text-xs text-muted-foreground mb-4">
                No tenant profiles matched your search or filters.
              </p>
              <Button asChild size="sm" variant="outline">
                <Link to="/tenants/new">Onboard First Tenant</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant Name</TableHead>
                  <TableHead>Contact Phone</TableHead>
                  <TableHead>National ID (NID)</TableHead>
                  <TableHead>NID Status</TableHead>
                  <TableHead>Portal Access</TableHead>
                  <TableHead>Current Unit</TableHead>
                  <TableHead>Family</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {t.photo_url ? (
                          <img
                            src={t.photo_url}
                            alt={t.full_name}
                            className="w-8 h-8 rounded-full object-cover border"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                            {t.full_name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <Link
                            to={`/tenants/${t.id}`}
                            className="font-medium text-foreground hover:underline"
                          >
                            {t.full_name}
                          </Link>
                          <div className="text-xs text-muted-foreground">{t.email || t.occupation || '—'}</div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-sm font-mono">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        <span>{t.phone}</span>
                      </div>
                    </TableCell>

                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {t.nid_number || 'Not provided'}
                    </TableCell>

                    <TableCell>
                      {t.status === 'PENDING' ? (
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-600 bg-amber-500/10 text-[11px]">
                            <Clock className="h-3 w-3" /> Pending Review
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[11px] gap-1 border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15"
                            onClick={() => handleOpenVerification(t)}
                          >
                            <ShieldCheck className="h-3 w-3 text-amber-600" /> Validate
                          </Button>
                        </div>
                      ) : t.status === 'REJECTED' ? (
                        <Badge variant="destructive" className="gap-1 text-[11px]">
                          <XCircle className="h-3 w-3" /> Rejected
                        </Badge>
                      ) : t.nid_verified ? (
                        <Badge variant="success" className="gap-1 text-[11px]">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="gap-1 text-[11px]">
                          <AlertCircle className="h-3 w-3" /> Unverified
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      {t.user_id ? (
                        <Badge variant="outline" className="gap-1 border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                          <CheckCircle2 className="h-3 w-3" /> Active Portal
                        </Badge>
                      ) : t.invite_status === 'PENDING' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenInvite(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border border-primary/30 text-primary bg-primary/10 hover:bg-primary/20 transition-colors cursor-pointer"
                          title="Click to view or share invite link"
                        >
                          <Mail className="h-3 w-3" /> Invited
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenInvite(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border border-border bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="Click to generate invitation link"
                        >
                          <UserPlus className="h-3 w-3" /> Invite
                        </button>
                      )}
                    </TableCell>

                    <TableCell>
                      {t.unit_no ? (
                        <div className="text-xs">
                          <span className="font-bold text-foreground">Unit {t.unit_no}</span>
                          <span className="text-muted-foreground block text-[11px]">
                            {t.building_name}
                          </span>
                        </div>
                      ) : t.building_name ? (
                        <div className="text-xs">
                          <span className="text-amber-600 font-medium block">Applied:</span>
                          <span className="text-muted-foreground text-[11px]">{t.building_name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">No unit assigned</span>
                      )}
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      {t.family_count > 0 ? `${t.family_count} members` : 'None'}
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
                            <Link to={`/tenants/${t.id}`} className="gap-2 cursor-pointer">
                              <ExternalLink className="h-4 w-4" /> View Full Profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleOpenVerification(t)}
                            className="gap-2 cursor-pointer text-emerald-600 focus:text-emerald-700 font-medium"
                          >
                            <ShieldCheck className="h-4 w-4" /> Validate & Verify
                          </DropdownMenuItem>
                          {!t.user_id && (
                            <DropdownMenuItem
                              onClick={() => handleOpenInvite(t)}
                              className="gap-2 cursor-pointer text-primary focus:text-primary font-medium"
                            >
                              <Mail className="h-4 w-4" /> {t.invite_token ? 'Resend Portal Link' : 'Invite to Portal'}
                            </DropdownMenuItem>
                          )}
                          {canDeleteTenant && (
                            <DropdownMenuItem
                              onClick={() => {
                                setDeletingTenant(t);
                                setDeleteAlertOpen(true);
                              }}
                              className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium"
                            >
                              <Trash2 className="h-4 w-4" /> Delete Tenant
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t text-xs text-muted-foreground">
              <span>
                Showing {((meta.page - 1) * meta.limit) + 1} to {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} tenants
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

      <TenantInviteModal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        tenant={selectedTenant}
        onInviteSuccess={fetchTenants}
      />

      <TenantVerificationModal
        open={verifyModalOpen}
        onOpenChange={setVerifyModalOpen}
        tenant={selectedForVerification}
        onSuccess={fetchTenants}
      />

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tenant Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">{deletingTenant?.name}</span>?
              If this tenant has existing tenancy or invoice records, their profile will be archived safely. If no history exists, the record will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTenant}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Tenant'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
