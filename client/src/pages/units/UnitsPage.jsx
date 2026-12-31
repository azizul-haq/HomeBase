import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { DataTableShell } from '@/components/ui/DataTableShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { InfoCallout } from '@/components/ui/InfoCallout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope, getBuildingBadgeStyle } from '@/context/BuildingScopeContext';
import {
  Home,
  Plus,
  Wand2,
  RefreshCw,
  MoreHorizontal,
  DoorOpen,
  Wrench,
  CheckCircle2,
  Loader2,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
  Building2,
  Gauge,
  FileText,
  ArrowRight,
} from 'lucide-react';

export default function UnitsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const {
    buildings: scopeBuildings,
    selectedBuildingId,
    setSelectedBuildingId,
  } = useBuildingScope();
  const canDeleteUnit = user?.role === 'OWNER' || hasPermission('unit.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [units, setUnits] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deletingUnit, setDeletingUnit] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [buildings, setBuildings] = useState([]);
  const [floors, setFloors] = useState([]);
  const [vacantSummary, setVacantSummary] = useState(null);
  const [summaryStats, setSummaryStats] = useState(null);

  const search = searchParams.get('search') || '';
  const urlBuildingId = searchParams.get('building_id');
  const buildingFilter = urlBuildingId || selectedBuildingId || 'ALL';
  const statusFilter = searchParams.get('status') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const [singleModalOpen, setSingleModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [viewMode, setViewMode] = useState('table');

  const [singleForm, setSingleForm] = useState({
    building_id: '',
    floor_id: '',
    unit_no: '',
    base_rent: 25000,
    area_sqft: 1200,
    bedrooms: 3,
    bathrooms: 2,
    status: 'VACANT',
  });

  const [bulkForm, setBulkForm] = useState({
    building_id: '',
    start_floor: 1,
    total_floors: 5,
    units_per_floor: 2,
    naming_pattern: 'letter',
    base_rent: 30000,
    area_sqft: 1350,
    bedrooms: 3,
    bathrooms: 2,
  });

  const [editForm, setEditForm] = useState({
    unit_no: '',
    base_rent: '',
    area_sqft: '',
    bedrooms: '',
    bathrooms: '',
    status: 'VACANT',
  });

  useEffect(() => {
    async function loadBuildings() {
      try {
        const res = await api.get('/buildings?limit=100');
        setBuildings(res.data || []);
      } catch (e) {
        console.error('Failed to load buildings list:', e);
      }
    }
    loadBuildings();
  }, []);

  useEffect(() => {
    async function loadFloors() {
      if (!singleForm.building_id) return;
      try {
        const res = await api.get(`/buildings/${singleForm.building_id}/floors`);
        setFloors(res.data || []);
      } catch (e) {
        console.error('Failed to load floors:', e);
      }
    }
    loadFloors();
  }, [singleForm.building_id]);

  const fetchUnits = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        building_id: buildingFilter !== 'ALL' ? buildingFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      };

      const [unitRes, vacantRes, sumRes] = await Promise.allSettled([
        api.get('/units', { params }),
        api.get('/units/vacant'),
        api.get('/dashboard/summary'),
      ]);

      if (unitRes.status === 'fulfilled') {
        setUnits(unitRes.value.data || []);
        setMeta(unitRes.value.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      }
      if (vacantRes.status === 'fulfilled') {
        setVacantSummary(vacantRes.value.data);
      }
      if (sumRes.status === 'fulfilled') {
        setSummaryStats(sumRes.value.data?.portfolio || null);
      }
    } catch (err) {
      console.error('Failed to load units data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
  }, [search, buildingFilter, statusFilter, page]);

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

  const handleCreateSingle = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      await api.post('/units', singleForm);
      setSingleModalOpen(false);
      setSingleForm({
        building_id: '',
        floor_id: '',
        unit_no: '',
        base_rent: 25000,
        area_sqft: 1200,
        bedrooms: 3,
        bathrooms: 2,
        status: 'VACANT',
      });
      fetchUnits();
    } catch (err) {
      setModalError(err.message || 'Failed to create unit');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkGenerate = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      await api.post('/units/bulk', bulkForm);
      setBulkModalOpen(false);
      fetchUnits();
    } catch (err) {
      setModalError(err.message || 'Bulk generation failed');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (unit) => {
    setSelectedUnit(unit);
    setModalError('');
    setEditForm({
      unit_no: unit.unit_no,
      base_rent: unit.base_rent,
      area_sqft: unit.area_sqft || '',
      bedrooms: unit.bedrooms || '',
      bathrooms: unit.bathrooms || '',
      status: unit.status === 'OCCUPIED' ? 'VACANT' : unit.status,
    });
    setEditModalOpen(true);
  };

  const handleUpdateUnit = async (e) => {
    e.preventDefault();
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        unit_no: editForm.unit_no,
        base_rent: Number(editForm.base_rent),
        area_sqft: editForm.area_sqft ? Number(editForm.area_sqft) : undefined,
        bedrooms: editForm.bedrooms ? Number(editForm.bedrooms) : undefined,
        bathrooms: editForm.bathrooms ? Number(editForm.bathrooms) : undefined,
      };
      if (selectedUnit.status !== 'OCCUPIED') {
        payload.status = editForm.status;
      }

      await api.put(`/units/${selectedUnit.id}`, payload);
      setEditModalOpen(false);
      fetchUnits();
    } catch (err) {
      setModalError(err.message || 'Failed to update unit');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUnit = async () => {
    if (!deletingUnit) return;
    setDeleting(true);
    try {
      await api.delete(`/units/${deletingUnit.id}`);
      setDeleteAlertOpen(false);
      setDeletingUnit(null);
      fetchUnits();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete unit');
    } finally {
      setDeleting(false);
    }
  };

  const kpis = useMemo(() => {
    const total = Number(summaryStats?.total_units ?? meta.total ?? 0);
    const occupied = Number(summaryStats?.occupied_units ?? 0);
    const vacant = Number(vacantSummary?.vacant_count ?? summaryStats?.vacant_units ?? 0);
    const occRate = Number(summaryStats?.occupancy_rate ?? (total > 0 ? Math.round((occupied / total) * 100) : 0));
    const maintenanceCount = Math.max(0, total - occupied - vacant);
    const vacantLoss = Number(vacantSummary?.potential_lost_rent ?? summaryStats?.monthly_vacant_loss ?? 0);
    return { total, occupied, vacant, occRate, maintenanceCount, vacantLoss };
  }, [summaryStats, vacantSummary, meta.total]);

  const columns = [
    { key: 'id', label: 'UNIT ID' },
    { key: 'unit', label: 'UNIT & SPECS' },
    { key: 'resident', label: 'CURRENT RESIDENT' },
    { key: 'base_rent', label: 'BASE RENT' },
    { key: 'status', label: 'STATUS' },
    { key: 'vacancy', label: 'VACANT / FLOOR' },
    { key: 'actions', label: 'ACTIONS', align: 'right' },
  ];

  const displayBuildings = scopeBuildings.length > 0 ? scopeBuildings : buildings;
  const totalPortfolioUnits = displayBuildings.reduce(
    (sum, b) => sum + (Number(b.total_units ?? b.unit_count) || 0),
    0
  );

  const handleSelectBuildingTab = (nextId) => {
    setSelectedBuildingId(nextId);
    const next = new URLSearchParams(searchParams);
    if (nextId === 'ALL') {
      next.delete('building_id');
    } else {
      next.set('building_id', String(nextId));
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-4">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="OCCUPANCY"
          value={`${kpis.occRate}%`}
          subtitle={`${kpis.occupied} of ${kpis.total} units occupied`}
          icon={Home}
          accent="emerald"
        />
        <KpiCard
          label="VACANT UNITS"
          value={kpis.vacant}
          subtitle={`Potential loss ${formatMoney(kpis.vacantLoss)} / mo`}
          icon={DoorOpen}
          accent="blue"
        />
        <KpiCard
          label="OCCUPIED UNITS"
          value={kpis.occupied}
          subtitle="Active lease contracts"
          icon={CheckCircle2}
          accent="amber"
        />
        <KpiCard
          label="MAINTENANCE"
          value={kpis.maintenanceCount}
          subtitle="Temporarily off-market for repair"
          icon={Wrench}
          accent="purple"
        />
      </div>

      {/* Building Filter Tabs */}
      {displayBuildings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectBuildingTab('ALL')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12px] font-semibold transition-colors ${
              buildingFilter === 'ALL'
                ? 'bg-[#147A6E] text-white border-[#147A6E] shadow-sm'
                : 'bg-white text-[#334155] border-[#E5EAEB] hover:border-[#147A6E]/40'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            All Buildings ({totalPortfolioUnits || meta.total})
          </button>
          {displayBuildings.map((b) => {
            const isActive = String(buildingFilter) === String(b.id);
            const bStyle = getBuildingBadgeStyle(b);
            const bCount = Number(b.total_units ?? b.unit_count) || 0;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectBuildingTab(String(b.id))}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#147A6E] text-white border-[#147A6E] shadow-sm'
                    : 'bg-white text-[#334155] border-[#E5EAEB] hover:border-[#147A6E]/40'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-white/20 text-white' : bStyle.avatar
                  }`}
                >
                  {bStyle.monogram}
                </span>
                <span>
                  {b.name} ({bCount})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Units View: Table / Cards Toggle */}
      {viewMode === 'table' ? (
      <DataTableShell
        primaryAction={{
          label: 'New unit',
          icon: Plus,
          onClick: () => {
            setModalError('');
            setSingleModalOpen(true);
          },
        }}
        secondaryActions={[
          {
            label: 'Bulk generator',
            icon: Wand2,
            onClick: () => {
              setModalError('');
              setBulkModalOpen(true);
            },
          },
          {
            label: 'Refresh',
            icon: RefreshCw,
            onClick: fetchUnits,
          },
        ]}
        searchValue={search}
        onSearchChange={(val) => updateParam('search', val)}
        searchPlaceholder="Search unit #, tenant, building..."
        filters={
          <>
            <select
              value={statusFilter}
              onChange={(e) => updateParam('status', e.target.value)}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="ALL">All statuses</option>
              <option value="VACANT">Vacant</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>

            <select
              value={buildingFilter}
              onChange={(e) => handleSelectBuildingTab(e.target.value)}
              className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
            >
              <option value="ALL">All buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {formatEntityId('building', b.id)} · {b.name}
                </option>
              ))}
            </select>
          </>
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#475569] hover:text-[#0F172A]"
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
          </div>
        }
        columns={columns}
        isEmpty={!loading && units.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No units found</p>
            <p className="text-[11px] text-[#475569] mt-1">
              No apartment units match your current filter criteria.
            </p>
          </div>
        }
        pagination={{
          from: meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1,
          to: Math.min(meta.page * meta.limit, meta.total),
          total: meta.total,
          page: meta.page,
          totalPages: meta.totalPages || 1,
          onPageChange: (p) => updateParam('page', String(p)),
        }}
      >
        {loading ? (
          <tr>
            <td colSpan={7} className="px-5 py-8 text-center text-[#475569]">
              Loading units...
            </td>
          </tr>
        ) : (
          units.map((unit) => {
            const unitCode = `UNT-${String(unit.id).padStart(4, '0')}`;
            return (
              <tr key={unit.id} className="hover:bg-[#F8FAFB] transition-colors">
                <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {unitCode}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[#0F172A]">
                      #{unit.unit_no}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold ${
                        getBuildingBadgeStyle(unit.building_id, unit.building_name).pill
                      }`}
                    >
                      <span className="font-bold">
                        {getBuildingBadgeStyle(unit.building_id, unit.building_name).monogram}
                      </span>
                      <span>{unit.building_name}</span>
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5 tabular-nums">
                    {unit.bedrooms || 2} bed · {unit.bathrooms || 2} bath
                    {unit.area_sqft ? ` · ${unit.area_sqft.toLocaleString()} sqft` : ''}
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  {unit.status === 'OCCUPIED' ? (
                    <div className="font-medium text-[#0F172A]">
                      {unit.tenant_name || 'Active Resident'}
                    </div>
                  ) : (
                    <div>
                      <div className="text-[#475569]">—</div>
                      <div className="text-[11.5px] text-[#475569]">
                        {unit.status === 'MAINTENANCE'
                          ? 'Under maintenance'
                          : `Vacant ${unit.vacant_days ?? 0} days`}
                      </div>
                    </div>
                  )}
                </td>
                <td className="px-5 py-3.5 font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                  {formatMoney(unit.base_rent)}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={unit.status} />
                </td>
                <td className="px-5 py-3.5 text-[11.5px] text-[#475569] tabular-nums">
                  Floor {unit.floor_no}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(unit)}
                      title="Edit unit specs"
                      className="h-7 w-7 rounded-md border border-[#E5EAEB] bg-white hover:bg-[#F8FAFB] flex items-center justify-center text-[#475569] transition-colors"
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
                        {unit.status === 'VACANT' && (
                          <DropdownMenuItem
                            onClick={() => navigate(`/move-in?unit_id=${unit.id}`)}
                            className="gap-2 cursor-pointer text-xs font-medium text-[#059669]"
                          >
                            <Home className="h-3.5 w-3.5" /> Move-In Tenant
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => openEditModal(unit)}
                          className="gap-2 cursor-pointer text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit Specs
                        </DropdownMenuItem>
                        {canDeleteUnit && (
                          <DropdownMenuItem
                            onClick={() => {
                              setDeletingUnit(unit);
                              setDeleteAlertOpen(true);
                            }}
                            className="gap-2 cursor-pointer text-xs text-[#D63333]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Unit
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
                onChange={(e) => updateParam('search', e.target.value)}
                placeholder="Search unit #, tenant, building..."
                className="w-full sm:w-60 h-9 rounded-xl border-[#D4DCDF]"
              />
              <select
                value={statusFilter}
                onChange={(e) => updateParam('status', e.target.value)}
                className="h-9 rounded-xl border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155]"
              >
                <option value="ALL">All statuses</option>
                <option value="VACANT">Vacant</option>
                <option value="OCCUPIED">Occupied</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
              <select
                value={buildingFilter}
                onChange={(e) => updateParam('building_id', e.target.value)}
                className="h-9 rounded-xl border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155]"
              >
                <option value="ALL">All buildings</option>
                {buildings.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {formatEntityId('building', b.id)} · {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#EEF2F6] bg-[#F4F7FA] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#475569] hover:text-[#0F172A]"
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
                onClick={() => {
                  setModalError('');
                  setSingleModalOpen(true);
                }}
                className="h-9 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> New unit
              </Button>
            </div>
          </div>

          {/* 3-Column Unit Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-2xl" />
              ))}
            </div>
          ) : units.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EEF2F6] p-10 text-center text-sm text-[#475569]">
              No units match your current filter criteria.
            </div>
          ) : (
            <div className="space-y-6">
              {(buildingFilter === 'ALL'
                ? Object.values(
                    units.reduce((acc, u) => {
                      const key = String(u.building_id || u.building_name || 'other');
                      if (!acc[key]) {
                        acc[key] = {
                          building_id: u.building_id,
                          building_name: u.building_name || 'Building',
                          items: [],
                        };
                      }
                      acc[key].items.push(u);
                      return acc;
                    }, {})
                  )
                : [{ building_id: buildingFilter, building_name: units[0]?.building_name || '', items: units }]
              ).map((group) => {
                const gStyle = getBuildingBadgeStyle(group.building_id, group.building_name);
                return (
                  <div key={String(group.building_id)} className="space-y-3">
                    {buildingFilter === 'ALL' && (
                      <div className="flex items-center gap-2.5 px-1">
                        <span
                          className={`h-6 w-6 rounded-md text-[10px] font-bold flex items-center justify-center ${gStyle.avatar}`}
                        >
                          {gStyle.monogram}
                        </span>
                        <h3 className="text-[13.5px] font-bold text-[#0F172A]">
                          {group.building_name}
                        </h3>
                        <span className="text-[12px] text-[#475569]">
                          — {group.items.length} units on page
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {group.items.map((unit) => {
                        const unitCode = `UNT-${String(unit.id).padStart(4, '0')}`;
                        const uStyle = getBuildingBadgeStyle(unit.building_id, unit.building_name);
                        const dotClass =
                          unit.status === 'OCCUPIED'
                            ? 'bg-[#10B981]'
                            : unit.status === 'MAINTENANCE'
                              ? 'bg-[#F59E0B]'
                              : 'bg-[#0284C7]';
                        return (
                          <div
                            key={unit.id}
                            className="bg-white rounded-2xl border border-[#EEF2F6] shadow-[0_4px_20px_-2px_rgba(16,24,40,0.06)] hover:shadow-[0_12px_28px_-6px_rgba(18,45,45,0.12)] p-5 flex flex-col justify-between gap-4 transition-all"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                                    <span className="font-mono text-[10.5px] font-bold text-[#0F766E]">
                                      {unitCode}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${uStyle.pill}`}
                                    >
                                      {uStyle.monogram} · {unit.building_name}
                                    </span>
                                  </div>
                                  <h3 className="text-[15.5px] font-bold text-[#0F172A] mt-1 truncate">
                                    Flat #{unit.unit_no}
                                  </h3>
                                </div>
                                <StatusBadge status={unit.status} />
                              </div>

                              <div className="text-[12px] text-[#475569]">
                                Floor {unit.floor_no} · {unit.bedrooms || 2} bed · {unit.bathrooms || 2} bath
                                {unit.area_sqft ? ` · ${unit.area_sqft.toLocaleString()} sqft` : ''}
                              </div>

                              <div className="rounded-xl bg-[#F4F7FA] px-3 py-2 text-[12px]">
                                {unit.status === 'OCCUPIED' ? (
                                  <span className="text-[#0F172A] font-medium">
                                    Resident: {unit.tenant_name || 'Active Resident'}
                                  </span>
                                ) : unit.status === 'MAINTENANCE' ? (
                                  <span className="text-[#B45309] font-medium">
                                    Under maintenance turnaround
                                  </span>
                                ) : (
                                  <span className="text-[#0284C7] font-medium">
                                    Vacant {unit.vacant_days ?? 0} day(s)
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[#EEF2F6] flex items-center justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#334155]">
                                  Base Rent
                                </div>
                                <div className="text-[15px] font-bold text-[#0F172A] tabular-nums">
                                  {formatMoney(unit.base_rent)}
                                </div>
                              </div>
                              {unit.status === 'VACANT' ? (
                                <Button
                                  size="sm"
                                  onClick={() => navigate(`/move-in?unit_id=${unit.id}`)}
                                  className="h-8 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-xs"
                                >
                                  Start Move-In
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEditModal(unit)}
                                  className="h-8 rounded-xl border-[#D4DCDF] text-[#334155] text-xs"
                                >
                                  Edit Specs
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#475569] px-1">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} units)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={meta.page <= 1}
                  onClick={() => updateParam('page', String(meta.page - 1))}
                  className="h-8 rounded-lg"
                >
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => updateParam('page', String(meta.page + 1))}
                  className="h-8 rounded-lg"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1. Add Single Unit Modal */}
      <Dialog open={singleModalOpen} onOpenChange={setSingleModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add single unit
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Assign a new unit to an existing building and floor level.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSingle} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              UNIT LOCATION & SPECS
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="single_b" className="text-[12px] font-semibold text-[#0F172A]">
                  Building *
                </Label>
                <Select
                  value={singleForm.building_id}
                  onValueChange={(val) =>
                    setSingleForm({ ...singleForm, building_id: val, floor_id: '' })
                  }
                  required
                >
                  <SelectTrigger id="single_b" className="border-[#D4DCDF]">
                    <SelectValue placeholder="Choose building" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="single_f" className="text-[12px] font-semibold text-[#0F172A]">
                  Floor *
                </Label>
                <Select
                  value={singleForm.floor_id}
                  onValueChange={(val) => setSingleForm({ ...singleForm, floor_id: val })}
                  disabled={!singleForm.building_id || floors.length === 0}
                  required
                >
                  <SelectTrigger id="single_f" className="border-[#D4DCDF]">
                    <SelectValue
                      placeholder={floors.length === 0 ? 'No floors available' : 'Choose floor'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {floors.map((f) => (
                      <SelectItem key={f.id} value={String(f.id)}>
                        {f.label || `Floor ${f.floor_no}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit_no" className="text-[12px] font-semibold text-[#0F172A]">
                  Unit Number *
                </Label>
                <Input
                  id="unit_no"
                  placeholder="e.g. 3A or 302"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={singleForm.unit_no}
                  onChange={(e) => setSingleForm({ ...singleForm, unit_no: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="base_rent" className="text-[12px] font-semibold text-[#0F172A]">
                  Monthly Base Rent (BDT ৳) *
                </Label>
                <Input
                  id="base_rent"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={singleForm.base_rent}
                  onChange={(e) => setSingleForm({ ...singleForm, base_rent: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bedrooms" className="text-[12px] font-semibold text-[#0F172A]">
                  Bedrooms
                </Label>
                <Input
                  id="bedrooms"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={singleForm.bedrooms}
                  onChange={(e) => setSingleForm({ ...singleForm, bedrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bathrooms" className="text-[12px] font-semibold text-[#0F172A]">
                  Bathrooms
                </Label>
                <Input
                  id="bathrooms"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={singleForm.bathrooms}
                  onChange={(e) => setSingleForm({ ...singleForm, bathrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sqft" className="text-[12px] font-semibold text-[#0F172A]">
                  Area (sqft)
                </Label>
                <Input
                  id="sqft"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={singleForm.area_sqft}
                  onChange={(e) => setSingleForm({ ...singleForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSingleModalOpen(false)}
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
                Save Unit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Bulk Unit Generator Modal */}
      <Dialog open={bulkModalOpen} onOpenChange={setBulkModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Bulk unit generator
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Automatically create floors and generate apartment units in one transaction.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBulkGenerate} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              GENERATION PARAMETERS
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {modalError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="bulk_b" className="text-[12px] font-semibold text-[#0F172A]">
                Target Building *
              </Label>
              <Select
                value={bulkForm.building_id}
                onValueChange={(val) => setBulkForm({ ...bulkForm, building_id: val })}
                required
              >
                <SelectTrigger id="bulk_b" className="border-[#D4DCDF]">
                  <SelectValue placeholder="Choose building" />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="start_floor" className="text-[12px] font-semibold text-[#0F172A]">
                  Starting Floor
                </Label>
                <Input
                  id="start_floor"
                  type="number"
                  min="1"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={bulkForm.start_floor}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, start_floor: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12px] font-semibold text-[#0F172A]">
                  Floors to Generate
                </Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="50"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={bulkForm.total_floors}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, total_floors: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="units_per_f" className="text-[12px] font-semibold text-[#0F172A]">
                  Units per Floor
                </Label>
                <Input
                  id="units_per_f"
                  type="number"
                  min="1"
                  max="12"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={bulkForm.units_per_floor}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, units_per_floor: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="naming_p" className="text-[12px] font-semibold text-[#0F172A]">
                  Naming Convention
                </Label>
                <Select
                  value={bulkForm.naming_pattern}
                  onValueChange={(val) => setBulkForm({ ...bulkForm, naming_pattern: val })}
                >
                  <SelectTrigger id="naming_p" className="border-[#D4DCDF]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="letter">Alphabet (1A, 1B, 2A, 2B)</SelectItem>
                    <SelectItem value="numeric">Numeric (101, 102, 201, 202)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bulk_rent" className="text-[12px] font-semibold text-[#0F172A]">
                  Default Rent (BDT ৳)
                </Label>
                <Input
                  id="bulk_rent"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={bulkForm.base_rent}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, base_rent: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bulk_sqft" className="text-[12px] font-semibold text-[#0F172A]">
                  Area (sqft)
                </Label>
                <Input
                  id="bulk_sqft"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={bulkForm.area_sqft}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, area_sqft: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <InfoCallout
              title={`Preview: ${bulkForm.total_floors * bulkForm.units_per_floor} total units`}
              description={`Creates ${bulkForm.total_floors} floors × ${bulkForm.units_per_floor} units (${
                bulkForm.naming_pattern === 'letter'
                  ? '1A, 1B, 2A, 2B...'
                  : '101, 102, 201, 202...'
              }).`}
            />

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkModalOpen(false)}
                disabled={saving}
                className="border-[#E5EAEB] text-[#334155]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || !bulkForm.building_id}
                className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Generate Units
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Edit Unit Specs Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Edit unit {selectedUnit?.unit_no}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              Update unit dimensions, room specs, and base rent.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateUnit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#334155]">
              UNIT SPECIFICATIONS
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="edit_u" className="text-[12px] font-semibold text-[#0F172A]">
                  Unit Number *
                </Label>
                <Input
                  id="edit_u"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={editForm.unit_no}
                  onChange={(e) => setEditForm({ ...editForm, unit_no: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_r" className="text-[12px] font-semibold text-[#0F172A]">
                  Monthly Base Rent (BDT ৳) *
                </Label>
                <Input
                  id="edit_r"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={editForm.base_rent}
                  onChange={(e) => setEditForm({ ...editForm, base_rent: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit_bed" className="text-[12px] font-semibold text-[#0F172A]">
                  Bedrooms
                </Label>
                <Input
                  id="edit_bed"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={editForm.bedrooms}
                  onChange={(e) => setEditForm({ ...editForm, bedrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit_bath" className="text-[12px] font-semibold text-[#0F172A]">
                  Bathrooms
                </Label>
                <Input
                  id="edit_bath"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={editForm.bathrooms}
                  onChange={(e) => setEditForm({ ...editForm, bathrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit_sqft" className="text-[12px] font-semibold text-[#0F172A]">
                  Area (sqft)
                </Label>
                <Input
                  id="edit_sqft"
                  type="number"
                  min="0"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={editForm.area_sqft}
                  onChange={(e) => setEditForm({ ...editForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            {selectedUnit?.status !== 'OCCUPIED' && (
              <div className="space-y-1.5">
                <Label htmlFor="edit_status" className="text-[12px] font-semibold text-[#0F172A]">
                  Operational Status
                </Label>
                <Select
                  value={editForm.status}
                  onValueChange={(val) => setEditForm({ ...editForm, status: val })}
                >
                  <SelectTrigger id="edit_status" className="border-[#D4DCDF]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VACANT">Vacant (Available for Lease)</SelectItem>
                    <SelectItem value="MAINTENANCE">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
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
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Unit Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete Unit{' '}
              <span className="font-semibold text-foreground">{deletingUnit?.unit_no}</span> (
              {deletingUnit?.building_name})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUnit}
              disabled={deleting}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deleting ? 'Deleting...' : 'Delete Unit'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
