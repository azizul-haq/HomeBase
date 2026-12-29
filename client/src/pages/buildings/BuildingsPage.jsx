import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Building2,
  Plus,
  Home,
  Receipt,
  Percent,
  RefreshCw,
  Pencil,
  MoreHorizontal,
  Trash2,
  Loader2,
  ExternalLink,
  LayoutGrid,
  List,
  ArrowRight,
  DoorOpen,
  UserPlus,
  Wallet,
  AlertCircle,
} from 'lucide-react';

const PORTFOLIO_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1600&q=80';

export default function BuildingsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('table');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingBuilding, setDeletingBuilding] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    division: 'Dhaka',
    district: 'Dhaka',
    upazila: '',
    total_floors: 6,
  });

  const fetchBuildings = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await api.get('/buildings', {
        params: { search: search || undefined },
      });
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
          ? res.data.data
          : [];
      setBuildings(list);
    } catch (err) {
      console.error('Failed to load buildings:', err);
      setLoadError(err.message || 'Failed to load buildings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, [search]);

  const filteredBuildings = useMemo(() => {
    return buildings.filter((b) => {
      if (statusFilter === 'ACTIVE') return Boolean(b.is_active);
      if (statusFilter === 'INACTIVE') return !b.is_active;
      return true;
    });
  }, [buildings, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBuildings.length / pageSize));
  const pagedBuildings = filteredBuildings.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const stats = useMemo(() => {
    const totalBuildings = buildings.length;
    const totalUnits = buildings.reduce((s, b) => s + (Number(b.total_units) || 0), 0);
    const occupiedUnits = buildings.reduce((s, b) => s + (Number(b.occupied_units) || 0), 0);
    const vacantUnits = buildings.reduce((s, b) => s + (Number(b.vacant_units) || 0), 0);
    const rentRoll = buildings.reduce(
      (s, b) => s + (Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0),
      0
    );
    const avgOcc = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 1000) / 10 : 0;
    return { totalBuildings, totalUnits, occupiedUnits, vacantUnits, rentRoll, avgOcc };
  }, [buildings]);

  const handleCreateBuilding = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.post('/buildings', {
        ...formData,
        total_floors: Number(formData.total_floors),
      });
      setModalOpen(false);
      setFormData({
        name: '',
        address: '',
        division: 'Dhaka',
        district: 'Dhaka',
        upazila: '',
        total_floors: 6,
      });
      fetchBuildings();
    } catch (err) {
      setFormError(err.message || 'Failed to create building');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBuilding = async () => {
    if (!deletingBuilding) return;
    setDeleting(true);
    try {
      await api.delete(`/buildings/${deletingBuilding.id}`);
      setDeleteAlertOpen(false);
      setDeletingBuilding(null);
      fetchBuildings();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete building');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'building', label: 'BUILDING & ADDRESS' },
    { key: 'area', label: 'AREA' },
    { key: 'floors_units', label: 'FLOORS / UNITS' },
    { key: 'occupancy', label: 'OCCUPANCY' },
    { key: 'rent_roll', label: 'RENT ROLL' },
    { key: 'status', label: 'STATUS' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* Architectural Portfolio Hero Banner (Compact) */}
      <section className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0E2424] via-[#122D2D] to-[#17403C] text-white py-5 px-6 shadow-[0_4px_20px_-2px_rgba(18,45,45,0.2)]">
        <img
          src={PORTFOLIO_BANNER_IMAGE}
          alt="Residential apartment portfolio"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0E2424]/92 via-[#122D2D]/84 to-[#122D2D]/55"
        />
        <div className="relative space-y-3.5 max-w-3xl">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-white">
              Buildings Portfolio
            </h1>
            <p className="text-[13px] text-[#C2D8D8] mt-0.5">
              Manage residential towers, floor inventories, flat occupancy, and scheduled monthly rent roll.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-0.5">
            <div>
              <div className="text-[20px] sm:text-[22px] font-bold text-[#17CF97] tabular-nums leading-tight">
                {stats.totalBuildings}
              </div>
              <div className="text-[11.5px] text-[#C2D8D8] mt-0.5">Buildings</div>
            </div>
            <div>
              <div className="text-[20px] sm:text-[22px] font-bold text-[#17CF97] tabular-nums leading-tight">
                {stats.totalUnits}
              </div>
              <div className="text-[11.5px] text-[#C2D8D8] mt-0.5">Total Units</div>
            </div>
            <div>
              <div className="text-[20px] sm:text-[22px] font-bold text-[#17CF97] tabular-nums leading-tight">
                {stats.occupiedUnits}
              </div>
              <div className="text-[11.5px] text-[#C2D8D8] mt-0.5">Occupied Flats</div>
            </div>
            <div>
              <div className="text-[20px] sm:text-[22px] font-bold text-[#17CF97] tabular-nums leading-tight">
                {formatMoney(stats.rentRoll)}
              </div>
              <div className="text-[11.5px] text-[#C2D8D8] mt-0.5">Monthly Rent Roll</div>
            </div>
          </div>
        </div>
      </section>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B91C1C]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchBuildings}
            className="h-8 border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* Buildings Data View: Table / Cards Toggle */}
      {viewMode === 'table' ? (
      <DataTableShell
        title="Buildings"
        subtitle="Click a building to manage floors, units and expenses"
        primaryAction={{
          label: 'New building',
          icon: Plus,
          onClick: () => setModalOpen(true),
        }}
        secondaryActions={[
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchBuildings,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by name, ID or address..."
        filters={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        }
        toolbarRight={
          <div className="inline-flex rounded-xl border border-[#EEF2F6] bg-[#F4F7FA] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-white text-[#0F172A] shadow-sm"
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
          </div>
        }
        columns={columns}
        isEmpty={!loading && pagedBuildings.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No buildings found</p>
            <p className="text-[11px] text-[#64748B] mt-1">
              Add your first residential or commercial building to map floors and units.
            </p>
          </div>
        }
        pagination={{
          from: filteredBuildings.length === 0 ? 0 : (page - 1) * pageSize + 1,
          to: Math.min(page * pageSize, filteredBuildings.length),
          total: filteredBuildings.length,
          page,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {loading && buildings.length === 0 ? (
          <tr>
            <td colSpan={8} className="px-5 py-8 text-center text-[#64748B]">
              Loading buildings...
            </td>
          </tr>
        ) : (
          pagedBuildings.map((b) => {
            const total = Number(b.total_units) || 0;
            const occupied = Number(b.occupied_units) || 0;
            const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
            const rentRoll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
            const code = `BLD-${String(b.id).padStart(3, '0')}`;

            return (
              <tr
                key={b.id}
                onClick={() => navigate(`/buildings/${b.id}`)}
                className="hover:bg-[#F8FAFB] transition-colors cursor-pointer"
              >
                <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {code}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{b.name}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {b.address || 'Address not specified'}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#334155]">
                  {b.upazila || b.district || 'Dhaka'}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#0F172A] tabular-nums">
                    {b.total_floors} Floors
                  </div>
                  <div className="text-[11px] text-[#64748B] tabular-nums">
                    {total} units
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5 min-w-[120px]">
                    <div className="w-20 h-2 rounded-full bg-[#E5EAEB] overflow-hidden shrink-0">
                      <div
                        className="h-full rounded-full bg-[#0F766E]"
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#475569] tabular-nums">
                      {occupancyPct}%
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                  {formatMoney(rentRoll)}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge
                    status={b.is_active ? 'ACTIVE' : 'INACTIVE'}
                    label={b.is_active ? 'Active' : 'Inactive'}
                  />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/buildings/${b.id}`)}
                      title="Manage Building"
                      className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F0F9FF] hover:border-[#BAE6FD] flex items-center justify-center text-[#0284C7] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          title="More actions"
                          className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] flex items-center justify-center text-[#475569] transition-colors"
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => navigate(`/buildings/${b.id}`)}
                          className="gap-2 cursor-pointer text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Manage Floors & Units
                        </DropdownMenuItem>
                        {canDeleteBuilding && (
                          <DropdownMenuItem
                            onClick={() => {
                              setDeletingBuilding(b);
                              setDeleteAlertOpen(true);
                            }}
                            className="gap-2 cursor-pointer text-xs text-[#D63333]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Building
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </DataTableShell>
      ) : (
        <div className="space-y-4">
          {/* Card View Toolbar */}
          <div className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, ID or address..."
                className="w-full sm:w-64 h-9 rounded-xl border-[#D4DCDF]"
              />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-xl border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155]"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#EEF2F6] bg-[#F4F7FA] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#64748B] hover:text-[#0F172A]"
                >
                  <List className="h-3.5 w-3.5" /> Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-white text-[#0F172A] shadow-sm"
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Cards
                </button>
              </div>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="h-9 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> New building
              </Button>
            </div>
          </div>

          {/* 3-Column Building Cards Grid */}
          {pagedBuildings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EEF2F6] p-10 text-center text-sm text-[#64748B]">
              No buildings found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {pagedBuildings.map((b) => {
                const total = Number(b.total_units) || 0;
                const occupied = Number(b.occupied_units) || 0;
                const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                const rentRoll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
                const code = `BLD-${String(b.id).padStart(3, '0')}`;
                return (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:shadow-[0_12px_28px_-6px_rgba(18,45,45,0.12)] p-5 flex flex-col justify-between gap-4 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-11 w-11 rounded-xl bg-[#E6F4F2] text-[#147A6E] flex items-center justify-center shrink-0">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-mono text-[10.5px] font-bold text-[#0F766E]">
                              {code}
                            </span>
                            <h3 className="text-[15.5px] font-bold text-[#0F172A] truncate">
                              {b.name}
                            </h3>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            b.is_active
                              ? 'bg-[#ECFDF5] text-[#059669]'
                              : 'bg-[#F1F5F9] text-[#64748B]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              b.is_active ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                            }`}
                          />
                          {b.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <p className="text-[12px] text-[#64748B] truncate">
                        {b.address || b.district || 'Dhaka'}
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="text-[#64748B]">
                            {b.total_floors} Floors · {occupied}/{total} Occupied
                          </span>
                          <span className="font-bold text-[#0F766E] tabular-nums">
                            {occupancyPct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#EEF2F6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#147A6E]"
                            style={{ width: `${occupancyPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#EEF2F6] flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Rent Roll
                        </div>
                        <div className="text-[15px] font-bold text-[#0F172A] tabular-nums">
                          {formatMoney(rentRoll)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => navigate(`/buildings/${b.id}`)}
                        className="h-8 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3-Card Bottom Quick-Link Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/units"
          className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:border-[#147A6E]/35 p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <DoorOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#0F172A]">Units &amp; Occupancy</div>
              <div className="text-[11.5px] text-[#64748B]">
                {stats.totalUnits} total · {stats.vacantUnits} vacant
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
        </Link>
        <Link
          to="/move-in"
          className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:border-[#147A6E]/35 p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#0F172A]">Move-In Wizard</div>
              <div className="text-[11.5px] text-[#64748B]">Assign vacant flats &amp; deposits</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
        </Link>
        <Link
          to="/expenses"
          className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:border-[#147A6E]/35 p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-[#0F172A]">Property Expenses</div>
              <div className="text-[11.5px] text-[#64748B]">Track repairs &amp; operating spend</div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
        </Link>
      </div>

      {/* Add Building Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Register new building
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Enter property details to establish a new building record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBuilding} className="px-6 py-4 space-y-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.7px] text-[#64748B]">
              BUILDING DETAILS
            </div>

            {formError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="building_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Building Name *
                </Label>
                <Input
                  id="building_name"
                  placeholder="e.g. Greenwood Tower"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address" className="text-[12px] font-semibold text-[#0F172A]">
                  Street Address
                </Label>
                <Input
                  id="address"
                  placeholder="e.g. House 14, Road 7, Gulshan-1"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-[12px] font-semibold text-[#0F172A]">
                  District / City
                </Label>
                <Input
                  id="district"
                  placeholder="Dhaka"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12px] font-semibold text-[#0F172A]">
                  Total Floors *
                </Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="100"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={formData.total_floors}
                  onChange={(e) => setFormData({ ...formData, total_floors: e.target.value })}
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="border-[#E5EAEB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Building
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Property / Building?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-foreground">{deletingBuilding?.name}</span>?
              This action cannot be undone. Properties containing units cannot be deleted until all units are removed or reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBuilding}
              disabled={deleting}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deleting ? 'Deleting...' : 'Delete Building'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
