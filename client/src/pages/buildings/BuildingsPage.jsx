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
import { useBuildingScope, getBuildingBadgeStyle } from '@/context/BuildingScopeContext';
import { formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import {
  Building2,
  Plus,
  RefreshCw,
  Loader2,
  LayoutGrid,
  List,
  AlertCircle,
  MapPin,
} from 'lucide-react';

const BUILDING_CARD_IMAGES = [
  BD_APARTMENT_IMAGES.towerOne,
  BD_APARTMENT_IMAGES.towerTwo,
  BD_APARTMENT_IMAGES.towerThree,
  BD_APARTMENT_IMAGES.dhakaComplex,
  BD_APARTMENT_IMAGES.modernLobby,
];

export default function BuildingsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { selectedBuildingId, setSelectedBuildingId } = useBuildingScope();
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
      {/* Architectural Dhaka Portfolio Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#123B36] via-[#15453F] to-[#1B554D] text-white py-5 px-6 border border-[#25635A] shadow-[0_14px_36px_-12px_rgba(18,59,54,0.38)]">
        <img
          src={BD_APARTMENT_IMAGES.dhakaComplex.src}
          alt={BD_APARTMENT_IMAGES.dhakaComplex.alt}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#123B36]/92 via-[#123B36]/82 to-[#194E47]/58"
        />
        <div className="relative">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="rounded-xl bg-white/[0.08] border border-[#A9CDB8]/25 px-4 py-3 backdrop-blur-sm">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
                Buildings
              </div>
              <div className="mt-1 text-[22px] font-bold font-display text-white tabular-nums leading-tight">
                {stats.totalBuildings}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.08] border border-[#A9CDB8]/25 px-4 py-3 backdrop-blur-sm">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
                Total Units
              </div>
              <div className="mt-1 text-[22px] font-bold font-display text-white tabular-nums leading-tight">
                {stats.totalUnits}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.08] border border-[#A9CDB8]/25 px-4 py-3 backdrop-blur-sm">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
                Occupied Flats
              </div>
              <div className="mt-1 text-[22px] font-bold font-display text-[#E4EEEA] tabular-nums leading-tight">
                {stats.occupiedUnits}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.08] border border-[#A9CDB8]/25 px-4 py-3 backdrop-blur-sm">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A9CDB8]">
                Monthly Rent Roll
              </div>
              <div className="mt-1 text-[22px] font-bold font-display text-[#E4EEEA] tabular-nums leading-tight">
                {formatMoney(stats.rentRoll)}
              </div>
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
          primaryAction={{
            label: 'New Building',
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
              className="h-9 rounded-xl border border-[#C7D9D1] bg-white px-3 text-[12px] text-[#0C2522] focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E]"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          }
          toolbarRight={
            <div className="inline-flex rounded-xl border border-[#D8E5DF] bg-[#E4EEEA]/75 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-white text-[#123B36] shadow-sm ring-1 ring-[#A9CDB8]/60"
              >
                <List className="h-3.5 w-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#55706C] hover:text-[#123B36]"
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
            </div>
          }
          columns={columns}
          isEmpty={!loading && pagedBuildings.length === 0}
          emptyState={
            <div className="py-6">
              <p className="font-semibold text-[#0C2522]">No buildings found</p>
              <p className="text-[11px] text-[#55706C] mt-1">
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
              <td colSpan={8} className="px-5 py-8 text-center text-[#55706C]">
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
              const bStyle = getBuildingBadgeStyle(b);
              const isSelected = String(selectedBuildingId) === String(b.id);

              return (
                <tr
                  key={b.id}
                  onClick={() => navigate(`/buildings/${b.id}`)}
                  className={`transition-colors cursor-pointer ${
                    isSelected ? '!bg-[#E4EEEA]/65' : ''
                  }`}
                >
                  <td className="px-5 py-3.5 font-mono text-[11.5px] font-semibold text-[#3E8E7E] tabular-nums whitespace-nowrap">
                    {code}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-8 w-8 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${bStyle.avatar}`}
                      >
                        {bStyle.monogram}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0C2522] flex items-center gap-1.5">
                          <span>{b.name}</span>
                          {isSelected && (
                            <span className="rounded-full bg-[#123B36] text-white text-[9.5px] font-bold px-1.5 py-0.5">
                              Selected
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#55706C] mt-0.5">
                          {b.address || 'Address not specified'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#425B57]">
                    {b.upazila || b.district || 'Dhaka'}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#0C2522] tabular-nums">
                      {b.total_floors} Floors
                    </div>
                    <div className="text-[11px] text-[#55706C] tabular-nums">
                      {total} units
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5 min-w-[120px]">
                      <div className="w-20 h-2 rounded-full bg-[#E4EEEA] overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full bg-[#3E8E7E]"
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-[#123B36] tabular-nums">
                        {occupancyPct}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-[#0C2522] tabular-nums whitespace-nowrap">
                    {formatMoney(rentRoll)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge
                      status={b.is_active ? 'ACTIVE' : 'INACTIVE'}
                      label={b.is_active ? 'Active' : 'Inactive'}
                    />
                  </td>
                  <td
                    className="px-5 py-3.5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedBuildingId(String(b.id));
                          navigate('/units');
                        }}
                        className="h-7 px-2.5 text-[11px] border-[#D8E5DF] text-[#3E8E7E] hover:bg-[#E4EEEA]/60 hover:text-[#123B36] hover:border-[#A9CDB8]"
                      >
                        View Units
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/buildings/${b.id}`)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        Details
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/buildings/${b.id}`)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        Edit
                      </Button>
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
          <div className="bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, ID or address..."
                className="w-full sm:w-64 h-9 rounded-xl"
              />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-xl border border-[#C7D9D1] bg-white px-3 text-[12px] text-[#0C2522] focus:outline-none focus:ring-2 focus:ring-[#3E8E7E]/25 focus:border-[#3E8E7E]"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#D8E5DF] bg-[#E4EEEA]/75 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-[#55706C] hover:text-[#123B36]"
                >
                  <List className="h-3.5 w-3.5" /> Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-white text-[#123B36] shadow-sm ring-1 ring-[#A9CDB8]/60"
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Cards
                </button>
              </div>
              <Button
                size="sm"
                onClick={() => setModalOpen(true)}
                className="h-9 rounded-xl gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> New Building
              </Button>
            </div>
          </div>

          {/* 3-Column Building Cards Grid */}
          {pagedBuildings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#D8E5DF] p-10 text-center text-sm text-[#55706C]">
              No buildings found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {pagedBuildings.map((b, idx) => {
                const total = Number(b.total_units) || 0;
                const occupied = Number(b.occupied_units) || 0;
                const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
                const rentRoll = Number(b.monthly_rent_roll ?? b.rent_roll ?? 0) || 0;
                const code = `BLD-${String(b.id).padStart(3, '0')}`;
                const bStyle = getBuildingBadgeStyle(b);
                const isSelected = String(selectedBuildingId) === String(b.id);
                const cardPhoto = BUILDING_CARD_IMAGES[idx % BUILDING_CARD_IMAGES.length];
                return (
                  <div
                    key={b.id}
                    className={`group bg-white rounded-2xl border overflow-hidden shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] hover:shadow-[0_12px_28px_-6px_rgba(18,59,54,0.14)] flex flex-col justify-between transition-all ${
                      isSelected ? 'border-[#3E8E7E] ring-1 ring-[#3E8E7E]/35' : 'border-[#D8E5DF]'
                    }`}
                  >
                    {/* Bangladeshi Apartment Photo Cover */}
                    <div className="relative h-32 w-full overflow-hidden bg-[#123B36]">
                      <img
                        src={cardPhoto.src}
                        alt={cardPhoto.alt}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#123B36]/80 via-[#123B36]/25 to-transparent"
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-bold bg-white/95 text-[#123B36] border border-[#A9CDB8]/60 px-2 py-0.5 rounded-md shadow-sm">
                          {code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full backdrop-blur-sm border ${
                            b.is_active
                              ? 'bg-[#E4EEEA]/95 text-[#123B36] border-[#A9CDB8]'
                              : 'bg-white/90 text-[#55706C] border-[#D8E5DF]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              b.is_active ? 'bg-[#3E8E7E]' : 'bg-[#8BB5A7]'
                            }`}
                          />
                          {b.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`h-10 w-10 rounded-xl text-[12px] font-bold flex items-center justify-center shrink-0 ${bStyle.avatar}`}>
                            {bStyle.monogram}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-[15.5px] font-bold font-display text-[#0C2522] truncate">
                              {b.name}
                            </h3>
                            <p className="text-[12px] text-[#55706C] flex items-center gap-1 truncate mt-0.5">
                              <MapPin className="h-3 w-3 text-[#3E8E7E] shrink-0" />
                              <span className="truncate">{b.address || b.district || 'Dhaka'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-[#55706C]">
                              {b.total_floors} Floors · {occupied}/{total} Occupied
                            </span>
                            <span className="font-bold text-[#3E8E7E] tabular-nums">
                              {occupancyPct}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#E4EEEA] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#123B36]"
                              style={{ width: `${occupancyPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E4EEEA] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#55706C]">
                            Rent Roll
                          </div>
                          <div className="text-[15px] font-bold text-[#0C2522] tabular-nums">
                            {formatMoney(rentRoll)}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => navigate(`/buildings/${b.id}`)}
                          className="h-8 rounded-xl text-xs"
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Building Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#D8E5DF] bg-[#F7FAF8]">
            <DialogTitle className="text-[16px] font-bold text-[#0C2522]">
              Add new building
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#55706C]">
              Enter the building name, address, and floor count to get started.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBuilding} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#425B57]">
              BUILDING DETAILS
            </div>

            {formError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="building_name" className="text-[12px] font-semibold text-[#0C2522]">
                  Building Name *
                </Label>
                <Input
                  id="building_name"
                  placeholder="e.g. Greenwood Tower"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address" className="text-[12px] font-semibold text-[#0C2522]">
                  Street Address
                </Label>
                <Input
                  id="address"
                  placeholder="e.g. House 14, Road 7, Gulshan-1"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-[12px] font-semibold text-[#0C2522]">
                  District / City
                </Label>
                <Input
                  id="district"
                  placeholder="Dhaka"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12px] font-semibold text-[#0C2522]">
                  Total Floors *
                </Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="100"
                  className="tabular-nums"
                  value={formData.total_floors}
                  onChange={(e) => setFormData({ ...formData, total_floors: e.target.value })}
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#D8E5DF] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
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
