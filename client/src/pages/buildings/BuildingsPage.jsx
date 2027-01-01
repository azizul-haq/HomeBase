import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { useBuildingScope, getBuildingBadgeStyle } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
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
  Home,
  CheckCircle2,
  Wallet,
  MoreHorizontal,
  ChevronRight,
  Trash2,
  DoorOpen,
  Crosshair,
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
  const { isBn } = useWorkspaceLang();
  const canManageBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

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
      setLoadError(err.message || (isBn ? 'ভবনের তালিকা লোড করা যায়নি' : 'Failed to load buildings'));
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
      toast.success(isBn ? 'নতুন ভবন যোগ করা হয়েছে' : 'Building added');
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
      setFormError(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'ভবন তৈরি করা যায়নি' : 'Failed to create building')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBuilding = async () => {
    if (!deletingBuilding) return;
    setDeleting(true);
    try {
      await api.delete(`/buildings/${deletingBuilding.id}`);
      toast.success(
        isBn
          ? `${deletingBuilding.name} ডিলিট করা হয়েছে`
          : `Deleted ${deletingBuilding.name}`
      );
      setDeleteAlertOpen(false);
      setDeletingBuilding(null);
      fetchBuildings();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'ভবন ডিলিট করা যায়নি' : 'Failed to delete building')
      );
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'id', label: isBn ? 'আইডি' : 'ID' },
    { key: 'building', label: isBn ? 'ভবন' : 'Building' },
    { key: 'area', label: isBn ? 'এলাকা' : 'Area' },
    { key: 'floors_units', label: isBn ? 'তলা ও ফ্ল্যাট' : 'Floors & Flats' },
    { key: 'occupancy', label: isBn ? 'ভাড়া আছে' : 'Occupancy' },
    { key: 'rent_roll', label: isBn ? 'মাসিক ভাড়া' : 'Monthly Rent' },
    { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
    { key: 'actions', label: isBn ? 'অ্যাকশন' : 'Actions', align: 'right' },
  ];

  return (
    <div className="space-y-5">
      {/* 4-Column Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট ভবন' : 'Buildings'}
          value={stats.totalBuildings}
          subtitle={isBn ? `গড় ভাড়া ${stats.avgOcc}%` : `${stats.avgOcc}% average occupancy`}
          icon={Building2}
          highlight
        />
        <KpiCard
          label={isBn ? 'মোট ফ্ল্যাট' : 'Total Flats'}
          value={stats.totalUnits}
          subtitle={
            isBn ? `${stats.vacantUnits}টি ফ্ল্যাট খালি` : `${stats.vacantUnits} vacant right now`
          }
          icon={Home}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'ভাড়া দেওয়া ফ্ল্যাট' : 'Occupied Flats'}
          value={stats.occupiedUnits}
          subtitle={isBn ? 'সচল ভাড়া চুক্তি' : 'Active leases'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}
          value={formatMoney(stats.rentRoll)}
          subtitle={isBn ? 'ভাড়া দেওয়া ফ্ল্যাট থেকে' : 'From occupied flats'}
          icon={Wallet}
          accent="teal"
        />
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="truncate">{loadError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fetchBuildings}
            className="h-8 border-rose-300 bg-white text-rose-700 hover:bg-rose-100 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'আবার চেষ্টা' : 'Retry'}
          </Button>
        </div>
      )}

      {/* Buildings Data View: Table / Cards Toggle */}
      {viewMode === 'table' ? (
        <DataTableShell
          primaryAction={
            canManageBuilding
              ? {
                  label: isBn ? 'নতুন ভবন' : 'Add Building',
                  icon: Plus,
                  onClick: () => setModalOpen(true),
                }
              : undefined
          }
          secondaryActions={[
            {
              label: isBn ? 'রিফ্রেশ' : 'Refresh',
              icon: RefreshCw,
              onClick: fetchBuildings,
            },
          ]}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder={
            isBn ? 'ভবনের নাম বা ঠিকানা খুঁজুন...' : 'Search by name, ID or address...'
          }
          filters={
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
            >
              <option value="ALL">{isBn ? 'সব স্ট্যাটাস' : 'All statuses'}</option>
              <option value="ACTIVE">{isBn ? 'সচল' : 'Active'}</option>
              <option value="INACTIVE">{isBn ? 'নিষ্ক্রিয়' : 'Inactive'}</option>
            </select>
          }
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
          isEmpty={!loading && pagedBuildings.length === 0}
          emptyState={
            <div className="py-8">
              <p className="font-semibold text-[14px] text-[#0F172A]">
                {isBn ? 'কোনো ভবন পাওয়া যায়নি' : 'No buildings found'}
              </p>
              <p className="text-[13px] text-[#64748B] mt-1">
                {isBn
                  ? 'তলা ও ফ্ল্যাট যোগ করতে প্রথমে একটি ভবন তৈরি করুন।'
                  : 'Add your first building to start listing floors and flats.'}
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
              <td colSpan={8} className="px-5 py-8 text-center text-[13.5px] text-[#64748B]">
                {isBn ? 'ভবনের তথ্য লোড হচ্ছে...' : 'Loading buildings...'}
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
                  className={`transition-colors cursor-pointer text-[13.5px] ${
                    isSelected ? '!bg-[#F0FDFA]/70' : ''
                  }`}
                >
                  <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[#0F766E] tabular-nums whitespace-nowrap">
                    {code}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-9 w-9 rounded-lg text-[11.5px] font-bold flex items-center justify-center shrink-0 ${bStyle.avatar}`}
                      >
                        {bStyle.monogram}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0F172A] flex items-center gap-2">
                          <span>{b.name}</span>
                          {isSelected && (
                            <span className="rounded-full bg-[#123B36] text-white text-[10px] font-semibold px-2 py-0.5">
                              {isBn ? 'নির্বাচিত' : 'Selected'}
                            </span>
                          )}
                        </div>
                        <div className="text-[12px] text-[#64748B] mt-0.5">
                          {b.address || (isBn ? 'ঠিকানা দেওয়া হয়নি' : 'Address not specified')}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#475569] whitespace-nowrap">
                    {b.upazila || b.district || 'Dhaka'}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <div className="font-semibold text-[#0F172A] tabular-nums">
                      {b.total_floors} {isBn ? 'তলা' : 'Floors'}
                    </div>
                    <div className="text-[12px] text-[#64748B] tabular-nums">
                      {occupied}/{total} {isBn ? 'ফ্ল্যাট' : 'flats'}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5 min-w-[120px]">
                      <div className="w-20 h-2 rounded-full bg-[#F1F5F9] overflow-hidden shrink-0">
                        <div
                          className="h-full rounded-full bg-[#0D9488]"
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                      <span className="text-[12.5px] font-bold text-[#0F172A] tabular-nums">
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
                      label={
                        b.is_active ? (isBn ? 'সচল' : 'Active') : isBn ? 'নিষ্ক্রিয়' : 'Inactive'
                      }
                    />
                  </td>
                  <td
                    className="px-5 py-3.5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/buildings/${b.id}`)}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1] text-[12.5px] font-semibold text-[#0F766E] transition-colors"
                      >
                        {isBn ? 'খুলুন' : 'Open'} <ChevronRight className="h-3.5 w-3.5" />
                      </button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={isBn ? 'আরও অপশন' : 'More actions'}
                            className="h-8 w-8 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-xl border-[#E2E8F0] shadow-lg">
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedBuildingId(String(b.id));
                              navigate('/units');
                            }}
                            className="gap-2 cursor-pointer rounded-lg"
                          >
                            <DoorOpen className="h-4 w-4 text-[#0F766E]" />
                            {isBn ? 'ফ্ল্যাট তালিকা দেখুন' : 'View Flats'}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedBuildingId(isSelected ? 'ALL' : String(b.id));
                              toast.success(
                                isSelected
                                  ? isBn
                                    ? 'সব ভবন নির্বাচন করা হয়েছে'
                                    : 'Switched to All Buildings'
                                  : isBn
                                    ? `${b.name} নির্বাচন করা হয়েছে`
                                    : `Focused on ${b.name}`
                              );
                            }}
                            className="gap-2 cursor-pointer rounded-lg"
                          >
                            <Crosshair className="h-4 w-4 text-blue-600" />
                            {isSelected
                              ? isBn
                                ? 'ফিল্টার সরান'
                                : 'Clear Scope'
                              : isBn
                                ? 'এই ভবন ফিল্টার করুন'
                                : 'Focus in Sidebar'}
                          </DropdownMenuItem>
                          {canManageBuilding && (
                            <>
                              <DropdownMenuSeparator className="bg-[#E2E8F0]" />
                              <DropdownMenuItem
                                onClick={() => {
                                  setDeletingBuilding(b);
                                  setDeleteAlertOpen(true);
                                }}
                                className="gap-2 cursor-pointer rounded-lg text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                                {isBn ? 'ভবন ডিলিট করুন' : 'Delete Building'}
                              </DropdownMenuItem>
                            </>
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
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  isBn ? 'ভবনের নাম বা ঠিকানা খুঁজুন...' : 'Search by name, ID or address...'
                }
                className="w-full sm:w-64 h-9 rounded-lg"
              />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E]"
              >
                <option value="ALL">{isBn ? 'সব স্ট্যাটাস' : 'All statuses'}</option>
                <option value="ACTIVE">{isBn ? 'সচল' : 'Active'}</option>
                <option value="INACTIVE">{isBn ? 'নিষ্ক্রিয়' : 'Inactive'}</option>
              </select>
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
              {canManageBuilding && (
                <Button
                  size="sm"
                  onClick={() => setModalOpen(true)}
                  className="h-9 rounded-lg gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" /> {isBn ? 'নতুন ভবন' : 'Add Building'}
                </Button>
              )}
            </div>
          </div>

          {/* 3-Column Building Cards Grid */}
          {pagedBuildings.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center text-[13.5px] text-[#64748B]">
              {isBn ? 'কোনো ভবন পাওয়া যায়নি।' : 'No buildings found.'}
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
                    className={`group bg-white rounded-2xl border overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md flex flex-col justify-between transition-all ${
                      isSelected ? 'border-[#0F766E] ring-1 ring-[#0F766E]/30' : 'border-[#E2E8F0]'
                    }`}
                  >
                    {/* Bangladeshi Apartment Photo Cover */}
                    <div className="relative h-36 w-full overflow-hidden bg-[#1E293B]">
                      <img
                        src={cardPhoto.src}
                        alt={cardPhoto.alt}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent"
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold bg-white/95 text-[#0F172A] border border-[#E2E8F0] px-2 py-0.5 rounded-md shadow-sm">
                          {code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full backdrop-blur-sm border ${
                            b.is_active
                              ? 'bg-white/95 text-emerald-700 border-emerald-200'
                              : 'bg-white/90 text-[#64748B] border-[#E2E8F0]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              b.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {b.is_active
                            ? isBn
                              ? 'সচল'
                              : 'Active'
                            : isBn
                              ? 'নিষ্ক্রিয়'
                              : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-10 w-10 rounded-lg text-[12px] font-bold flex items-center justify-center shrink-0 ${bStyle.avatar}`}
                          >
                            {bStyle.monogram}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-[16px] font-bold font-display text-[#0F172A] truncate">
                              {b.name}
                            </h3>
                            <p className="text-[12.5px] text-[#64748B] flex items-center gap-1 truncate mt-0.5">
                              <MapPin className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                              <span className="truncate">{b.address || b.district || 'Dhaka'}</span>
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12.5px]">
                            <span className="text-[#64748B]">
                              {b.total_floors} {isBn ? 'তলা' : 'Floors'} · {occupied}/{total}{' '}
                              {isBn ? 'ভাড়া আছে' : 'Occupied'}
                            </span>
                            <span className="font-bold text-[#0F766E] tabular-nums">
                              {occupancyPct}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0D9488]"
                              style={{ width: `${occupancyPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                            {isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}
                          </div>
                          <div className="text-[16px] font-bold text-[#0F172A] tabular-nums">
                            {formatMoney(rentRoll)}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => navigate(`/buildings/${b.id}`)}
                          className="h-9 rounded-lg text-[13px] gap-1"
                        >
                          {isBn ? 'ফ্ল্যাট ম্যাপ দেখুন' : 'Open Map'}{' '}
                          <ChevronRight className="h-3.5 w-3.5" />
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
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? 'নতুন ভবন যোগ করুন' : 'Add new building'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? 'ভবনের নাম, ঠিকানা ও তলার সংখ্যা দিন।'
                : 'Enter the building name, address, and floor count.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBuilding} className="px-6 py-4 space-y-4">
            {formError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="building_name" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'ভবনের নাম *' : 'Building Name *'}
                </Label>
                <Input
                  id="building_name"
                  placeholder={isBn ? 'যেমন: সুবাস ভিলা' : 'e.g. Subash Villa'}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'ঠিকানা' : 'Street Address'}
                </Label>
                <Input
                  id="address"
                  placeholder={isBn ? 'যেমন: বাড়ি ১৪, রোড ৭, ধানমন্ডি' : 'e.g. House 14, Road 7, Dhanmondi'}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'জেলা / শহর' : 'District / City'}
                </Label>
                <Input
                  id="district"
                  placeholder="Dhaka"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'মোট তলা *' : 'Total Floors *'}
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

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {isBn ? 'ভবন সেভ করুন' : 'Save Building'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isBn ? 'ভবন ডিলিট করবেন?' : 'Delete building?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত <span className="font-semibold text-foreground">{deletingBuilding?.name}</span> ডিলিট করতে চান? যে ভবনে ফ্ল্যাট রয়েছে তা আগে ফ্ল্যাট না সরানো পর্যন্ত ডিলিট করা যাবে না।
                </>
              ) : (
                <>
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-foreground">{deletingBuilding?.name}</span>?
                  Buildings that still have flats cannot be deleted until all flats are removed.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{isBn ? 'বাতিল' : 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBuilding}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting
                ? isBn
                  ? 'ডিলিট হচ্ছে...'
                  : 'Deleting...'
                : isBn
                  ? 'ডিলিট করুন'
                  : 'Delete Building'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
