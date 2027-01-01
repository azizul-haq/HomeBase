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
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
  UserPlus,
} from 'lucide-react';

export default function UnitsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const {
    buildings: scopeBuildings,
    selectedBuildingId,
    setSelectedBuildingId,
  } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const canDeleteUnit = user?.role === 'OWNER' || hasPermission('unit.manage');
  const canMoveIn = user?.role === 'OWNER' || hasPermission('agreement.manage');
  const [searchParams, setSearchParams] = useSearchParams();

  const [units, setUnits] = useState([]);
  const [scopedUnitsForKpi, setScopedUnitsForKpi] = useState(null);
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

      const [unitRes, vacantRes, sumRes, scopeKpiRes] = await Promise.allSettled([
        api.get('/units', { params }),
        api.get('/units/vacant'),
        api.get('/dashboard/summary'),
        buildingFilter !== 'ALL'
          ? api.get('/units', { params: { building_id: buildingFilter, limit: 500 } })
          : Promise.resolve(null),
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
      if (scopeKpiRes.status === 'fulfilled' && scopeKpiRes.value) {
        setScopedUnitsForKpi(scopeKpiRes.value.data || []);
      } else {
        setScopedUnitsForKpi(null);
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
    if (key !== 'page') {
      next.set('page', '1');
    }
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
    if (buildingFilter !== 'ALL' && Array.isArray(scopedUnitsForKpi)) {
      const total = scopedUnitsForKpi.length;
      const occupied = scopedUnitsForKpi.filter((u) => u.status === 'OCCUPIED').length;
      const vacantList = scopedUnitsForKpi.filter((u) => u.status === 'VACANT');
      const vacant = vacantList.length;
      const maintenanceCount = scopedUnitsForKpi.filter((u) => u.status === 'MAINTENANCE').length;
      const occRate = total > 0 ? Math.round((occupied / total) * 100) : 0;
      const vacantLoss = vacantList.reduce((s, u) => s + (Number(u.base_rent) || 0), 0);
      return { total, occupied, vacant, occRate, maintenanceCount, vacantLoss };
    }
    const total = Number(summaryStats?.total_units ?? meta.total ?? 0);
    const occupied = Number(summaryStats?.occupied_units ?? 0);
    const vacant = Number(vacantSummary?.vacant_count ?? summaryStats?.vacant_units ?? 0);
    const occRate = Number(summaryStats?.occupancy_rate ?? (total > 0 ? Math.round((occupied / total) * 100) : 0));
    const maintenanceCount = Math.max(0, total - occupied - vacant);
    const vacantLoss = Number(vacantSummary?.potential_lost_rent ?? summaryStats?.monthly_vacant_loss ?? 0);
    return { total, occupied, vacant, occRate, maintenanceCount, vacantLoss };
  }, [buildingFilter, scopedUnitsForKpi, summaryStats, vacantSummary, meta.total]);

  const columns = [
    { key: 'id', label: isBn ? 'আইডি' : 'ID' },
    { key: 'unit', label: isBn ? 'ফ্ল্যাট ও বিবরণ' : 'Flat & Size' },
    { key: 'resident', label: isBn ? 'বর্তমান ভাড়াটিয়া' : 'Current Tenant' },
    { key: 'base_rent', label: isBn ? 'মাসিক ভাড়া' : 'Monthly Rent' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'vacancy', label: isBn ? 'তলা' : 'Floor' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  const statusTabs = [
    {
      key: 'ALL',
      label: isBn ? 'সব ফ্ল্যাট' : 'All',
      count: kpis.total,
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'OCCUPIED',
      label: isBn ? 'ভাড়া আছে' : 'Occupied',
      count: kpis.occupied,
      dot: 'bg-emerald-500',
      activeCls: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      key: 'VACANT',
      label: isBn ? 'খালি' : 'Vacant',
      count: kpis.vacant,
      dot: 'bg-blue-500',
      activeCls: 'bg-blue-600 text-white border-blue-600',
    },
    {
      key: 'MAINTENANCE',
      label: isBn ? 'মেরামত' : 'Under Repair',
      count: kpis.maintenanceCount,
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
  ];

  const renderStatusTabs = () => (
    <div className="flex flex-wrap items-center gap-1.5">
      {statusTabs.map((tab) => {
        const active = statusFilter === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => updateParam('status', tab.key)}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12.5px] font-semibold border transition-colors ${
              active
                ? tab.activeCls
                : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
            <span>{tab.label}</span>
            <span className="tabular-nums opacity-85">({tab.count})</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'ভাড়ার হার' : 'Occupancy Rate'}
          value={`${kpis.occRate}%`}
          subtitle={
            isBn
              ? `${kpis.total}টির মধ্যে ${kpis.occupied}টি ভাড়া আছে`
              : `${kpis.occupied} of ${kpis.total} flats occupied`
          }
          icon={Home}
          accent="teal"
          highlight
        />
        <KpiCard
          label={isBn ? 'খালি ফ্ল্যাট' : 'Vacant Flats'}
          value={kpis.vacant}
          subtitle={
            isBn
              ? `সম্ভাব্য ক্ষতি ${formatMoney(kpis.vacantLoss)}/মাস`
              : `Potential loss ${formatMoney(kpis.vacantLoss)}/mo`
          }
          icon={DoorOpen}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'ভাড়া আছে' : 'Occupied Flats'}
          value={kpis.occupied}
          subtitle={isBn ? 'সচল ভাড়া চুক্তি' : 'Active leases'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'মেরামত চলছে' : 'Under Repair'}
          value={kpis.maintenanceCount}
          subtitle={isBn ? 'রক্ষণাবেক্ষণের জন্য বন্ধ' : 'Paused for maintenance'}
          icon={Wrench}
          accent="amber"
        />
      </div>

      {/* Units View: Table / Cards Toggle */}
      {viewMode === 'table' ? (
        <DataTableShell
          primaryAction={{
            label: isBn ? 'নতুন ফ্ল্যাট' : 'Add Flat',
            icon: Plus,
            onClick: () => {
              setModalError('');
              setSingleModalOpen(true);
            },
          }}
          secondaryActions={[
            {
              label: isBn ? 'একসাথে অনেক ফ্ল্যাট' : 'Add Multiple Flats',
              icon: Wand2,
              onClick: () => {
                setModalError('');
                setBulkModalOpen(true);
              },
            },
            {
              label: isBn ? 'রিফ্রেশ' : 'Refresh',
              icon: RefreshCw,
              onClick: fetchUnits,
            },
          ]}
          searchValue={search}
          onSearchChange={(val) => updateParam('search', val)}
          searchPlaceholder={
            isBn ? 'ফ্ল্যাট নম্বর, ভাড়াটিয়া বা ভবন খুঁজুন...' : 'Search flat #, tenant, building...'
          }
          filters={renderStatusTabs()}
          toolbarRight={
            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-semibold bg-white text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]"
              >
                <List className="h-3.5 w-3.5" /> {isBn ? 'টেবিল' : 'Table'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A]"
              >
                <LayoutGrid className="h-3.5 w-3.5" /> {isBn ? 'কার্ড' : 'Cards'}
              </button>
            </div>
          }
          columns={columns}
          isEmpty={!loading && units.length === 0}
          emptyState={
            <div className="py-8">
              <p className="font-semibold text-[14px] text-[#0F172A]">
                {isBn ? 'কোনো ফ্ল্যাট পাওয়া যায়নি' : 'No flats found'}
              </p>
              <p className="text-[13px] text-[#64748B] mt-1">
                {isBn
                  ? 'আপনার সার্চ বা স্ট্যাটাস ফিল্টারের সাথে কোনো ফ্ল্যাট মিলেনি।'
                  : 'No flats match your search or status filter.'}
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
              <td colSpan={7} className="px-5 py-8 text-center text-[13.5px] text-[#64748B]">
                {isBn ? 'ফ্ল্যাট লোড হচ্ছে...' : 'Loading flats...'}
              </td>
            </tr>
          ) : (
            units.map((unit) => {
              const unitCode = `UNT-${String(unit.id).padStart(4, '0')}`;
              const isVacant = unit.status === 'VACANT';
              return (
                <tr key={unit.id} className="transition-colors text-[13.5px]">
                  <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                    {unitCode}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#0F172A]">
                      {isBn ? `ফ্ল্যাট ${unit.unit_no}` : `Flat ${unit.unit_no}`}
                    </div>
                    <div className="text-[12px] text-[#64748B] mt-0.5 tabular-nums">
                      {buildingFilter === 'ALL' && unit.building_name ? `${unit.building_name} · ` : ''}
                      {unit.bedrooms || 2} {isBn ? 'বেড' : 'bed'} · {unit.bathrooms || 2}{' '}
                      {isBn ? 'বাথ' : 'bath'}
                      {unit.area_sqft ? ` · ${unit.area_sqft.toLocaleString()} sqft` : ''}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    {unit.status === 'OCCUPIED' ? (
                      <div className="font-medium text-[#0F172A]">
                        {unit.tenant_name || (isBn ? 'সচল ভাড়াটিয়া' : 'Active Resident')}
                      </div>
                    ) : unit.status === 'MAINTENANCE' ? (
                      <span className="text-[12.5px] font-medium text-amber-700">
                        {isBn ? 'মেরামতের কাজ চলছে' : 'Under repair'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70 text-[12px] font-medium tabular-nums">
                        {unit.vacant_days > 0
                          ? isBn
                            ? `${unit.vacant_days} দিন ধরে খালি`
                            : `Vacant ${unit.vacant_days}d`
                          : isBn
                            ? 'ভাড়ার জন্য প্রস্তুত'
                            : 'Ready for move-in'}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {formatMoney(unit.base_rent)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge
                      status={unit.status}
                      label={
                        unit.status === 'OCCUPIED'
                          ? isBn
                            ? 'ভাড়া আছে'
                            : 'Occupied'
                          : unit.status === 'MAINTENANCE'
                            ? isBn
                              ? 'মেরামত'
                              : 'Under Repair'
                            : isBn
                              ? 'খালি'
                              : 'Vacant'
                      }
                    />
                  </td>
                  <td className="px-5 py-3.5 text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                    {isBn ? `${unit.floor_no} তলা` : `Floor ${unit.floor_no}`}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {isVacant && canMoveIn ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/move-in?unit_id=${unit.id}`)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12.5px] font-semibold transition-colors"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          {isBn ? 'মুভ-ইন' : 'Move-In'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditModal(unit)}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1] text-[12.5px] font-semibold text-[#334155] transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#64748B]" />
                          {isBn ? 'এডিট' : 'Edit'}
                        </button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            title={isBn ? 'আরও অপশন' : 'More actions'}
                            className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 rounded-xl border-[#E2E8F0] shadow-lg">
                          {isVacant && canMoveIn && (
                            <DropdownMenuItem
                              onClick={() => navigate(`/move-in?unit_id=${unit.id}`)}
                              className="gap-2 cursor-pointer text-[13px] font-medium text-[#0F766E] rounded-lg"
                            >
                              <UserPlus className="h-4 w-4" /> {isBn ? 'মুভ-ইন শুরু' : 'Start Move-In'}
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => openEditModal(unit)}
                            className="gap-2 cursor-pointer text-[13px] rounded-lg"
                          >
                            <Pencil className="h-4 w-4 text-[#64748B]" /> {isBn ? 'তথ্য এডিট' : 'Edit Details'}
                          </DropdownMenuItem>
                          {canDeleteUnit && (
                            <DropdownMenuItem
                              onClick={() => {
                                setDeletingUnit(unit);
                                setDeleteAlertOpen(true);
                              }}
                              className="gap-2 cursor-pointer text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-700 rounded-lg"
                            >
                              <Trash2 className="h-4 w-4" /> {isBn ? 'ফ্ল্যাট ডিলিট' : 'Delete Flat'}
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
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <Input
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
                placeholder={
                  isBn ? 'ফ্ল্যাট নম্বর, ভাড়াটিয়া বা ভবন খুঁজুন...' : 'Search flat #, tenant, building...'
                }
                className="w-full sm:w-60 h-9 rounded-lg"
              />
              {renderStatusTabs()}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-semibold text-[#64748B] hover:text-[#0F172A]"
                >
                  <List className="h-3.5 w-3.5" /> {isBn ? 'টেবিল' : 'Table'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] font-semibold bg-white text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]"
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> {isBn ? 'কার্ড' : 'Cards'}
                </button>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setModalError('');
                  setSingleModalOpen(true);
                }}
                className="h-9 rounded-lg gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> {isBn ? 'নতুন ফ্ল্যাট' : 'Add Flat'}
              </Button>
            </div>
          </div>

          {/* 3-Column Unit Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-44 rounded-xl" />
              ))}
            </div>
          ) : units.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center text-[13.5px] text-[#64748B]">
              {isBn
                ? 'আপনার সার্চ বা স্ট্যাটাস ফিল্টারের সাথে কোনো ফ্ল্যাট মিলেনি।'
                : 'No flats match your search or status filter.'}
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
                        <h3 className="text-[14px] font-bold font-display text-[#0F172A]">
                          {group.building_name}
                        </h3>
                        <span className="text-[12.5px] text-[#64748B]">
                          · {group.items.length} {isBn ? 'টি ফ্ল্যাট' : 'flats'}
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {group.items.map((unit) => {
                        const unitCode = `UNT-${String(unit.id).padStart(4, '0')}`;
                        const dotClass =
                          unit.status === 'OCCUPIED'
                            ? 'bg-emerald-500'
                            : unit.status === 'MAINTENANCE'
                              ? 'bg-[#F59E0B]'
                              : 'bg-blue-500';
                        return (
                          <div
                            key={unit.id}
                            className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-[#CBD5E1] hover:shadow-md p-5 flex flex-col justify-between gap-4 transition-all"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                                    <span className="font-mono text-[11px] font-semibold text-[#0F766E]">
                                      {unitCode}
                                    </span>
                                    {buildingFilter === 'ALL' && unit.building_name && (
                                      <span className="text-[11.5px] font-medium text-[#64748B]">
                                        · {unit.building_name}
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="text-[16px] font-bold font-display text-[#0F172A] mt-1 truncate">
                                    {isBn ? `ফ্ল্যাট ${unit.unit_no}` : `Flat ${unit.unit_no}`}
                                  </h3>
                                </div>
                                <StatusBadge
                                  status={unit.status}
                                  label={
                                    unit.status === 'OCCUPIED'
                                      ? isBn
                                        ? 'ভাড়া আছে'
                                        : 'Occupied'
                                      : unit.status === 'MAINTENANCE'
                                        ? isBn
                                          ? 'মেরামত'
                                          : 'Under Repair'
                                        : isBn
                                          ? 'খালি'
                                          : 'Vacant'
                                  }
                                />
                              </div>

                              <div className="text-[12.5px] text-[#64748B]">
                                {isBn ? `${unit.floor_no} তলা` : `Floor ${unit.floor_no}`} ·{' '}
                                {unit.bedrooms || 2} {isBn ? 'বেড' : 'bed'} · {unit.bathrooms || 2}{' '}
                                {isBn ? 'বাথ' : 'bath'}
                                {unit.area_sqft ? ` · ${unit.area_sqft.toLocaleString()} sqft` : ''}
                              </div>

                              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-[12.5px]">
                                {unit.status === 'OCCUPIED' ? (
                                  <span className="text-[#0F172A] font-medium">
                                    {isBn ? 'ভাড়াটিয়া' : 'Tenant'}:{' '}
                                    {unit.tenant_name || (isBn ? 'সচল ভাড়াটিয়া' : 'Active Resident')}
                                  </span>
                                ) : unit.status === 'MAINTENANCE' ? (
                                  <span className="text-amber-700 font-medium">
                                    {isBn ? 'মেরামতের কাজ চলছে' : 'Under repair'}
                                  </span>
                                ) : (
                                  <span className="text-blue-700 font-medium">
                                    {unit.vacant_days > 0
                                      ? isBn
                                        ? `${unit.vacant_days} দিন ধরে খালি`
                                        : `Vacant ${unit.vacant_days} day(s)`
                                      : isBn
                                        ? 'ভাড়ার জন্য প্রস্তুত'
                                        : 'Ready for move-in'}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                              <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                                  {isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}
                                </div>
                                <div className="text-[16px] font-bold text-[#0F172A] tabular-nums">
                                  {formatMoney(unit.base_rent)}
                                </div>
                              </div>
                              {unit.status === 'VACANT' && canMoveIn ? (
                                <Button
                                  size="sm"
                                  onClick={() => navigate(`/move-in?unit_id=${unit.id}`)}
                                  className="h-9 rounded-lg text-[12.5px] gap-1.5"
                                >
                                  <UserPlus className="h-3.5 w-3.5" />
                                  {isBn ? 'মুভ-ইন' : 'Move-In'}
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEditModal(unit)}
                                  className="h-9 rounded-lg text-[12.5px]"
                                >
                                  {isBn ? 'এডিট' : 'Edit'}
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
            <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} flats)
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
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add single flat
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Add a new flat to an existing building and floor.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSingle} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Flat Location &amp; Details
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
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
                  <SelectTrigger id="single_b">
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
                  <SelectTrigger id="single_f">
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
                  Flat / Unit Number *
                </Label>
                <Input
                  id="unit_no"
                  placeholder="e.g. 3A or 302"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
                  value={singleForm.area_sqft}
                  onChange={(e) => setSingleForm({ ...singleForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSingleModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Flat
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Bulk Unit Generator Modal */}
      <Dialog open={bulkModalOpen} onOpenChange={setBulkModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add multiple flats
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Create multiple floors and flat numbers together (for example 1A, 1B or 101, 102).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBulkGenerate} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Floor &amp; Flat Settings
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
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
                <SelectTrigger id="bulk_b">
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
                  className="tabular-nums"
                  value={bulkForm.start_floor}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, start_floor: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12px] font-semibold text-[#0F172A]">
                  Floors to Create
                </Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="50"
                  className="tabular-nums"
                  value={bulkForm.total_floors}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, total_floors: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="units_per_f" className="text-[12px] font-semibold text-[#0F172A]">
                  Flats per Floor
                </Label>
                <Input
                  id="units_per_f"
                  type="number"
                  min="1"
                  max="12"
                  className="tabular-nums"
                  value={bulkForm.units_per_floor}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, units_per_floor: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="naming_p" className="text-[12px] font-semibold text-[#0F172A]">
                  Flat Numbering Style
                </Label>
                <Select
                  value={bulkForm.naming_pattern}
                  onValueChange={(val) => setBulkForm({ ...bulkForm, naming_pattern: val })}
                >
                  <SelectTrigger id="naming_p">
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
                  className="tabular-nums"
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
                  className="tabular-nums"
                  value={bulkForm.area_sqft}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, area_sqft: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <InfoCallout
              title={`Preview: ${bulkForm.total_floors * bulkForm.units_per_floor} total flats`}
              description={`Creates ${bulkForm.total_floors} floors × ${bulkForm.units_per_floor} flats (${
                bulkForm.naming_pattern === 'letter'
                  ? '1A, 1B, 2A, 2B...'
                  : '101, 102, 201, 202...'
              }).`}
            />

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || !bulkForm.building_id}
                className="gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Flats
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Edit Unit Specs Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Edit flat {selectedUnit?.unit_no}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Update flat size, rooms, status, and monthly rent.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateUnit} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Flat Details
            </div>

            {modalError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="edit_u" className="text-[12px] font-semibold text-[#0F172A]">
                  Flat Number *
                </Label>
                <Input
                  id="edit_u"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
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
                  className="tabular-nums"
                  value={editForm.area_sqft}
                  onChange={(e) => setEditForm({ ...editForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            {selectedUnit?.status !== 'OCCUPIED' && (
              <div className="space-y-1.5">
                <Label htmlFor="edit_status" className="text-[12px] font-semibold text-[#0F172A]">
                  Flat Status
                </Label>
                <Select
                  value={editForm.status}
                  onValueChange={(val) => setEditForm({ ...editForm, status: val })}
                >
                  <SelectTrigger id="edit_status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VACANT">Vacant (Available for Lease)</SelectItem>
                    <SelectItem value="MAINTENANCE">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="gap-2"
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
            <AlertDialogTitle>Delete flat?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete Flat{' '}
              <span className="font-semibold text-foreground">{deletingUnit?.unit_no}</span> (
              {deletingUnit?.building_name})? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUnit}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? 'Deleting...' : 'Delete Flat'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
