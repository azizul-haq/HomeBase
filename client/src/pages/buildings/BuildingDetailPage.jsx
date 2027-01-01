import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { KpiCard } from '@/components/ui/KpiCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import {
  ArrowLeft,
  Plus,
  Layers,
  Home,
  CheckCircle2,
  DoorOpen,
  Loader2,
  MapPin,
  Pencil,
  Trash2,
  Wrench,
  LayoutGrid,
  List,
  User,
  UserPlus,
} from 'lucide-react';

const DETAIL_IMAGES = [
  BD_APARTMENT_IMAGES.towerOne,
  BD_APARTMENT_IMAGES.towerTwo,
  BD_APARTMENT_IMAGES.towerThree,
];

function getUnitTileTheme(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'OCCUPIED') {
    return {
      card: 'border-emerald-200/90 border-l-[3px] border-l-emerald-500 bg-emerald-50/35 hover:bg-emerald-50/60',
      badge: 'bg-emerald-100/90 text-emerald-800',
      labelEn: 'Occupied',
      labelBn: 'ভাড়া আছে',
    };
  }
  if (s === 'MAINTENANCE') {
    return {
      card: 'border-amber-200/90 border-l-[3px] border-l-amber-500 bg-amber-50/40 hover:bg-amber-50/70',
      badge: 'bg-amber-100/90 text-amber-800',
      labelEn: 'Repair',
      labelBn: 'মেরামত',
    };
  }
  return {
    card: 'border-blue-200/90 border-l-[3px] border-l-blue-500 bg-blue-50/40 hover:bg-blue-50/70',
    badge: 'bg-blue-100/90 text-blue-800',
    labelEn: 'Vacant',
    labelBn: 'খালি',
  };
}

export default function BuildingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { isBn } = useWorkspaceLang();
  const canManageBuilding = user?.role === 'OWNER' || hasPermission('building.manage');
  const canMoveIn = user?.role === 'OWNER' || hasPermission('agreement.manage');

  const [building, setBuilding] = useState(null);
  const [floors, setFloors] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('map');

  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [floorToDelete, setFloorToDelete] = useState(null);
  const [deletingFloor, setDeletingFloor] = useState(false);

  const [floorModalOpen, setFloorModalOpen] = useState(false);
  const [floorNo, setFloorNo] = useState('');
  const [floorLabel, setFloorLabel] = useState('');
  const [savingFloor, setSavingFloor] = useState(false);
  const [floorError, setFloorError] = useState('');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingBuilding, setSavingBuilding] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    name: '',
    address: '',
    division: '',
    district: '',
    upazila: '',
    total_floors: 1,
    is_active: true,
  });

  const handleOpenEditBuilding = () => {
    if (!building) return;
    setEditError('');
    setEditForm({
      name: building.name || '',
      address: building.address || '',
      division: building.division || '',
      district: building.district || '',
      upazila: building.upazila || '',
      total_floors: Number(building.total_floors) || 1,
      is_active: building.is_active !== false,
    });
    setEditModalOpen(true);
  };

  const handleUpdateBuilding = async (e) => {
    e.preventDefault();
    setEditError('');
    setSavingBuilding(true);
    try {
      await api.put(`/buildings/${id}`, {
        name: editForm.name.trim(),
        address: editForm.address.trim(),
        division: editForm.division.trim(),
        district: editForm.district.trim(),
        upazila: editForm.upazila.trim(),
        total_floors: Number(editForm.total_floors) || 1,
        is_active: Boolean(editForm.is_active),
      });
      toast.success(isBn ? 'ভবনের তথ্য আপডেট হয়েছে' : 'Building details updated');
      setEditModalOpen(false);
      fetchData();
    } catch (err) {
      setEditError(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'ভবন আপডেট করা যায়নি' : 'Failed to update building')
      );
    } finally {
      setSavingBuilding(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bRes, fRes, uRes] = await Promise.all([
        api.get(`/buildings/${id}`),
        api.get(`/buildings/${id}/floors`),
        api.get(`/units?building_id=${id}&limit=100`),
      ]);
      setBuilding(bRes.data);
      setFloors(Array.isArray(fRes.data) ? fRes.data : []);
      setUnits(Array.isArray(uRes.data) ? uRes.data : []);
    } catch (err) {
      console.error('Failed to load building details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleDeleteBuilding = async () => {
    setDeleting(true);
    try {
      await api.delete(`/buildings/${id}`);
      toast.success(isBn ? 'ভবন ডিলিট করা হয়েছে' : 'Building deleted');
      navigate('/buildings');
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

  const handleCreateFloor = async (e) => {
    e.preventDefault();
    setFloorError('');
    setSavingFloor(true);
    try {
      await api.post(`/buildings/${id}/floors`, {
        floor_no: Number(floorNo),
        label: floorLabel || `Floor ${floorNo}`,
      });
      toast.success(isBn ? 'নতুন তলা যোগ করা হয়েছে' : 'Floor added');
      setFloorModalOpen(false);
      setFloorNo('');
      setFloorLabel('');
      fetchData();
    } catch (err) {
      setFloorError(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'তলা যোগ করা যায়নি' : 'Failed to add floor')
      );
    } finally {
      setSavingFloor(false);
    }
  };

  const confirmDeleteFloor = async () => {
    if (!floorToDelete) return;
    setDeletingFloor(true);
    try {
      await api.delete(`/floors/${floorToDelete.id}`);
      toast.success(
        isBn
          ? `${floorToDelete.label || 'তলা ' + floorToDelete.floor_no} ডিলিট হয়েছে`
          : `Deleted ${floorToDelete.label || 'Floor ' + floorToDelete.floor_no}`
      );
      setFloorToDelete(null);
      fetchData();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          (isBn ? 'তলা ডিলিট করা যায়নি' : 'Failed to delete floor')
      );
    } finally {
      setDeletingFloor(false);
    }
  };

  const sortedFloors = useMemo(() => {
    return [...floors].sort((a, b) => Number(b.floor_no) - Number(a.floor_no));
  }, [floors]);

  const floorMap = useMemo(() => {
    const map = new Map();
    floors.forEach((f) => map.set(f.id, f));
    return map;
  }, [floors]);

  const filteredUnits = useMemo(() => {
    if (statusFilter === 'ALL') return units;
    return units.filter((u) => String(u.status || '').toUpperCase() === statusFilter);
  }, [units, statusFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (!building) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] text-center py-12">
        <h3 className="text-[15px] font-bold text-[#0F172A]">
          {isBn ? 'ভবন পাওয়া যায়নি' : 'Building not found'}
        </h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/buildings">
            <ArrowLeft className="h-4 w-4" /> {isBn ? 'ভবন তালিকায় ফিরুন' : 'Back to Buildings'}
          </Link>
        </Button>
      </div>
    );
  }

  const occupiedCount = units.filter((u) => u.status === 'OCCUPIED').length;
  const vacantCount = units.filter((u) => u.status === 'VACANT').length;
  const maintenanceCount = units.filter((u) => u.status === 'MAINTENANCE').length;
  const heroPhoto = DETAIL_IMAGES[Number(building.id || 0) % DETAIL_IMAGES.length];

  const filterPills = [
    {
      key: 'ALL',
      label: isBn ? 'সব' : 'All',
      count: units.length,
      dot: 'bg-slate-400',
      activeCls: 'bg-[#0F172A] text-white border-[#0F172A]',
    },
    {
      key: 'OCCUPIED',
      label: isBn ? 'ভাড়া আছে' : 'Occupied',
      count: occupiedCount,
      dot: 'bg-emerald-500',
      activeCls: 'bg-emerald-600 text-white border-emerald-600',
    },
    {
      key: 'VACANT',
      label: isBn ? 'খালি' : 'Vacant',
      count: vacantCount,
      dot: 'bg-blue-500',
      activeCls: 'bg-blue-600 text-white border-blue-600',
    },
    {
      key: 'MAINTENANCE',
      label: isBn ? 'মেরামত' : 'Repair',
      count: maintenanceCount,
      dot: 'bg-amber-500',
      activeCls: 'bg-amber-500 text-white border-amber-500',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Crisp White Property Header Card */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Button
              asChild
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-xl border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] shrink-0"
            >
              <Link to="/buildings" aria-label={isBn ? 'ভবন তালিকায় ফিরুন' : 'Back to buildings'}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <img
              src={heroPhoto.src}
              alt={heroPhoto.alt}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="h-14 w-20 sm:h-16 sm:w-24 rounded-xl object-cover border border-[#E2E8F0] shrink-0 bg-[#F1F5F9]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#0F766E]">
                  {formatEntityId('building', building.id)}
                </span>
                <h2 className="text-[19px] sm:text-[21px] font-bold font-display text-[#0F172A] truncate">
                  {building.name}
                </h2>
                <StatusBadge
                  status={building.is_active ? 'ACTIVE' : 'INACTIVE'}
                  label={
                    building.is_active
                      ? isBn
                        ? 'সচল'
                        : 'Active'
                      : isBn
                        ? 'নিষ্ক্রিয়'
                        : 'Inactive'
                  }
                />
              </div>
              <p className="text-[13px] text-[#64748B] flex items-center gap-1.5 mt-1">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                <span className="truncate">
                  {building.address &&
                  building.district &&
                  building.address.toLowerCase().includes(building.district.toLowerCase())
                    ? building.address
                    : [
                        building.address || (isBn ? 'ঠিকানা দেওয়া হয়নি' : 'Address not set'),
                        building.district,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                </span>
              </p>
            </div>
          </div>

          {canManageBuilding && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenEditBuilding}
                className="h-9 rounded-xl gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" /> {isBn ? 'এডিট' : 'Edit'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteAlertOpen(true)}
                className="h-9 rounded-xl gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> {isBn ? 'ডিলিট' : 'Delete'}
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Building Overview KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'মোট ফ্ল্যাট' : 'Total Flats'}
          value={units.length}
          subtitle={
            isBn
              ? `${building.total_floors} তলার মধ্যে ${floors.length}টি যোগ করা`
              : `${floors.length} of ${building.total_floors} floors added`
          }
          icon={Home}
          highlight
        />
        <KpiCard
          label={isBn ? 'ভাড়া আছে' : 'Occupied Flats'}
          value={occupiedCount}
          subtitle={isBn ? 'সচল ভাড়া চুক্তি' : 'Active leases'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'খালি ফ্ল্যাট' : 'Vacant Flats'}
          value={vacantCount}
          subtitle={isBn ? 'নতুন ভাড়াটিয়ার জন্য প্রস্তুত' : 'Ready for move-in'}
          icon={DoorOpen}
          accent="blue"
        />
        <KpiCard
          label={isBn ? 'মেরামত চলছে' : 'Under Repair'}
          value={maintenanceCount}
          subtitle={isBn ? 'রক্ষণাবেক্ষণের জন্য বন্ধ' : 'Paused for maintenance'}
          icon={Wrench}
          accent="amber"
        />
      </div>

      {/* Visual Color-Coded Floor-by-Floor Flat Map */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Map Header + Clickable Legend Filters + View Toggle */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-[16px] font-bold font-display text-[#0F172A]">
              {isBn ? 'ফ্লোর ও ফ্ল্যাট ম্যাপ' : 'Floor-by-Floor Flat Map'}
            </h3>

            {/* Clickable Color Legend Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {filterPills.map((pill) => {
                const active = statusFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setStatusFilter(pill.key)}
                    className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] font-semibold border transition-colors ${
                      active
                        ? pill.activeCls
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${active ? 'bg-white' : pill.dot}`}
                    />
                    <span>{pill.label}</span>
                    <span className="tabular-nums opacity-85">({pill.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors ${
                  viewMode === 'map'
                    ? 'bg-white text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> {isBn ? 'ম্যাপ' : 'Map'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#0F172A] shadow-sm ring-1 ring-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <List className="h-3.5 w-3.5" /> {isBn ? 'তালিকা' : 'List'}
              </button>
            </div>

            {canManageBuilding && (
              <Button
                type="button"
                size="sm"
                onClick={() => setFloorModalOpen(true)}
                className="h-8 rounded-lg gap-1.5 text-[12.5px]"
              >
                <Plus className="h-3.5 w-3.5" /> {isBn ? 'তলা যোগ করুন' : 'Add Floor'}
              </Button>
            )}
          </div>
        </div>

        {/* Body: Floor Map OR Compact List */}
        {floors.length === 0 ? (
          <div className="p-6">
            <div className="text-center py-10 border border-dashed border-[#CBD5E1] bg-[#F8FAFC] rounded-xl">
              <Layers className="h-8 w-8 text-[#0F766E] mx-auto mb-2" />
              <p className="text-[14px] font-semibold text-[#0F172A]">
                {isBn ? 'এখনো কোনো তলা যোগ করা হয়নি' : 'No floors added yet'}
              </p>
              <p className="text-[12.5px] text-[#64748B] mb-4 mt-1">
                {isBn
                  ? 'একটি করে তলা যোগ করুন অথবা ফ্ল্যাট পেজ থেকে একসাথে সব ফ্ল্যাট তৈরি করুন।'
                  : 'Add floors here or bulk-create flats from the Flats page.'}
              </p>
              {canManageBuilding && (
                <Button onClick={() => setFloorModalOpen(true)} variant="outline" size="sm">
                  {isBn ? '১ম তলা যোগ করুন' : 'Add Floor 1'}
                </Button>
              )}
            </div>
          </div>
        ) : viewMode === 'map' ? (
          <div className="divide-y divide-[#E2E8F0]">
            {sortedFloors.map((floor) => {
              const allFloorUnits = units.filter((u) => u.floor_id === floor.id);
              const visibleFloorUnits =
                statusFilter === 'ALL'
                  ? allFloorUnits
                  : allFloorUnits.filter(
                      (u) => String(u.status || '').toUpperCase() === statusFilter
                    );
              const floorOcc = allFloorUnits.filter((u) => u.status === 'OCCUPIED').length;

              if (statusFilter !== 'ALL' && visibleFloorUnits.length === 0) {
                return null;
              }

              return (
                <div
                  key={floor.id}
                  className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 hover:bg-[#F8FAFC]/50 transition-colors"
                >
                  {/* Left Floor Pillar */}
                  <div className="md:w-40 shrink-0 flex md:flex-col justify-between md:justify-start gap-2 md:border-r md:border-[#F1F5F9] md:pr-4">
                    <div className="flex items-center gap-2.5">
                      <span className="h-9 w-9 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] font-display font-bold text-[13px] flex items-center justify-center shrink-0 tabular-nums">
                        {floor.floor_no === 0 ? 'G' : `F${floor.floor_no}`}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-[#0F172A] truncate">
                          {floor.label || (isBn ? `${floor.floor_no} তলা` : `Floor ${floor.floor_no}`)}
                        </div>
                        <div className="text-[12px] text-[#64748B] tabular-nums">
                          {floorOcc}/{allFloorUnits.length} {isBn ? 'ভাড়া আছে' : 'occupied'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 md:mt-2">
                      <Link
                        to={`/units?building_id=${building.id}&floor_id=${floor.id}`}
                        className="text-[12px] font-semibold text-[#0F766E] hover:underline"
                      >
                        + {isBn ? 'ফ্ল্যাট' : 'Flats'}
                      </Link>
                      {canManageBuilding && allFloorUnits.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setFloorToDelete(floor)}
                          className="text-[12px] font-medium text-rose-600 hover:underline inline-flex items-center gap-0.5"
                        >
                          <Trash2 className="h-3 w-3" /> {isBn ? 'ডিলিট' : 'Delete'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right Color-Coded Flat Tiles */}
                  <div className="flex-1 min-w-0">
                    {visibleFloorUnits.length === 0 ? (
                      <div className="h-full min-h-[72px] rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#64748B]">
                        <span>
                          {isBn ? 'এই তলায় এখনো কোনো ফ্ল্যাট নেই।' : 'No flats on this floor yet.'}
                        </span>
                        <Button asChild size="sm" variant="outline" className="h-8 text-[12px]">
                          <Link to={`/units?building_id=${building.id}&floor_id=${floor.id}`}>
                            <Plus className="h-3.5 w-3.5 mr-1" /> {isBn ? 'ফ্ল্যাট যোগ করুন' : 'Add Flats'}
                          </Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {visibleFloorUnits.map((unit) => {
                          const tile = getUnitTileTheme(unit.status);
                          const isVacant = String(unit.status || '').toUpperCase() === 'VACANT';
                          return (
                            <div
                              key={unit.id}
                              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${tile.card}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-[14.5px] font-bold font-display text-[#0F172A] truncate">
                                    {isBn ? `ফ্ল্যাট ${unit.unit_no}` : `Flat ${unit.unit_no}`}
                                  </div>
                                  <div className="text-[12px] text-[#64748B] mt-0.5">
                                    {unit.bedrooms || 2} {isBn ? 'বেড' : 'Bed'} ·{' '}
                                    {unit.bathrooms || 2} {isBn ? 'বাথ' : 'Bath'}
                                    {unit.area_sqft ? ` · ${unit.area_sqft} sqft` : ''}
                                  </div>
                                </div>
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${tile.badge}`}
                                >
                                  {isBn ? tile.labelBn : tile.labelEn}
                                </span>
                              </div>

                              <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-[13.5px] font-bold text-[#0F172A] tabular-nums">
                                    {formatMoney(unit.base_rent)}
                                    <span className="text-[11px] font-medium text-[#64748B]">
                                      /{isBn ? 'মাস' : 'mo'}
                                    </span>
                                  </div>
                                  {unit.tenant_name && (
                                    <div className="text-[12px] font-medium text-emerald-800 flex items-center gap-1 truncate mt-0.5">
                                      <User className="h-3 w-3 shrink-0" />
                                      <span className="truncate">{unit.tenant_name}</span>
                                    </div>
                                  )}
                                </div>

                                {isVacant && canMoveIn && (
                                  <Link
                                    to={`/move-in?building_id=${building.id}&unit_id=${unit.id}`}
                                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[11.5px] font-semibold shrink-0 transition-colors"
                                  >
                                    <UserPlus className="h-3 w-3" />
                                    {isBn ? 'মুভ-ইন' : 'Move-In'}
                                  </Link>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Compact List View */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-bold uppercase tracking-[0.04em] text-[#64748B]">
                  <th className="px-5 py-3">{isBn ? 'ফ্ল্যাট' : 'Flat'}</th>
                  <th className="px-4 py-3">{isBn ? 'তলা' : 'Floor'}</th>
                  <th className="px-4 py-3">{isBn ? 'বিবরণ' : 'Size'}</th>
                  <th className="px-4 py-3">{isBn ? 'ভাড়াটিয়া' : 'Tenant'}</th>
                  <th className="px-4 py-3 text-right">{isBn ? 'মাসিক ভাড়া' : 'Monthly Rent'}</th>
                  <th className="px-4 py-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="px-5 py-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredUnits.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-[13.5px] text-[#64748B]">
                      {isBn ? 'এই ফিল্টারে কোনো ফ্ল্যাট নেই।' : 'No flats match this filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredUnits.map((unit) => {
                    const fl = floorMap.get(unit.floor_id);
                    const tile = getUnitTileTheme(unit.status);
                    const isVacant = String(unit.status || '').toUpperCase() === 'VACANT';
                    return (
                      <tr key={unit.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="px-5 py-3.5 font-bold text-[#0F172A] whitespace-nowrap">
                          {isBn ? `ফ্ল্যাট ${unit.unit_no}` : `Flat ${unit.unit_no}`}
                        </td>
                        <td className="px-4 py-3.5 text-[#475569] whitespace-nowrap">
                          {fl?.label || (fl ? `Floor ${fl.floor_no}` : '—')}
                        </td>
                        <td className="px-4 py-3.5 text-[#64748B] whitespace-nowrap">
                          {unit.bedrooms || 2} {isBn ? 'বেড' : 'Bed'} · {unit.bathrooms || 2}{' '}
                          {isBn ? 'বাথ' : 'Bath'}
                          {unit.area_sqft ? ` · ${unit.area_sqft} sqft` : ''}
                        </td>
                        <td className="px-4 py-3.5 text-[#334155] whitespace-nowrap">
                          {unit.tenant_name || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                          {formatMoney(unit.base_rent)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold ${tile.badge}`}
                          >
                            {isBn ? tile.labelBn : tile.labelEn}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {isVacant && canMoveIn ? (
                            <Link
                              to={`/move-in?building_id=${building.id}&unit_id=${unit.id}`}
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#123B36] hover:bg-[#194E47] text-white text-[12px] font-semibold transition-colors"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              {isBn ? 'মুভ-ইন' : 'Move-In'}
                            </Link>
                          ) : (
                            <Link
                              to={`/units?building_id=${building.id}`}
                              className="text-[12.5px] font-semibold text-[#0F766E] hover:underline"
                            >
                              {isBn ? 'ম্যানেজ' : 'Manage'}
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Floor Modal */}
      <Dialog open={floorModalOpen} onOpenChange={setFloorModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? `${building.name}-এ নতুন তলা যোগ করুন` : `Add floor to ${building.name}`}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? 'তলার নম্বর এবং নাম লিখুন (যেমন: ১ম তলা বা নিচতলা)।'
                : 'Enter the floor number and an optional label.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFloor} className="px-6 py-4 space-y-4">
            {floorError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                {floorError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="floor_no" className="text-[12.5px] font-semibold text-[#0F172A]">
                {isBn ? 'তলার নম্বর *' : 'Floor Number *'}
              </Label>
              <Input
                id="floor_no"
                type="number"
                min="0"
                max="200"
                placeholder={isBn ? 'যেমন: 1 (নিচতলা 0)' : 'e.g. 1 (Ground is 0)'}
                className="tabular-nums"
                value={floorNo}
                onChange={(e) => setFloorNo(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="floor_label" className="text-[12.5px] font-semibold text-[#0F172A]">
                {isBn ? 'তলার নাম (ঐচ্ছিক)' : 'Display Label (Optional)'}
              </Label>
              <Input
                id="floor_label"
                placeholder={isBn ? 'যেমন: ১ম তলা' : 'e.g. 1st Floor'}
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFloorModalOpen(false)}
                disabled={savingFloor}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={savingFloor} className="gap-2">
                {savingFloor && <Loader2 className="h-4 w-4 animate-spin" />}
                {isBn ? 'সেভ করুন' : 'Save Floor'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Building Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              {isBn ? 'ভবনের তথ্য এডিট করুন' : 'Edit building details'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-[#64748B]">
              {isBn
                ? 'ভবনের নাম, ঠিকানা, তলার সংখ্যা বা স্ট্যাটাস পরিবর্তন করুন।'
                : 'Update the building name, address, floor count, or active status.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateBuilding} className="px-6 py-4 space-y-4">
            {editError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                {editError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit_b_name" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'ভবনের নাম *' : 'Building Name *'}
                </Label>
                <Input
                  id="edit_b_name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit_b_addr" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'ঠিকানা' : 'Street Address'}
                </Label>
                <Input
                  id="edit_b_addr"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_div" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'বিভাগ' : 'Division'}
                </Label>
                <Input
                  id="edit_b_div"
                  value={editForm.division}
                  onChange={(e) => setEditForm({ ...editForm, division: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_dist" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'জেলা' : 'District'}
                </Label>
                <Input
                  id="edit_b_dist"
                  value={editForm.district}
                  onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_upz" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'উপজেলা / এলাকা' : 'Upazila / Area'}
                </Label>
                <Input
                  id="edit_b_upz"
                  value={editForm.upazila}
                  onChange={(e) => setEditForm({ ...editForm, upazila: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_floors" className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'মোট তলা *' : 'Total Floors *'}
                </Label>
                <Input
                  id="edit_b_floors"
                  type="number"
                  min={1}
                  max={200}
                  required
                  className="tabular-nums"
                  value={editForm.total_floors}
                  onChange={(e) => setEditForm({ ...editForm, total_floors: e.target.value })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border border-[#E2E8F0] bg-[#F8FAFC] rounded-xl">
              <div>
                <p className="text-[12.5px] font-semibold text-[#0F172A]">
                  {isBn ? 'সচল ভবন' : 'Active Building'}
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  {isBn
                    ? 'বিলিং ও ফ্ল্যাট তালিকায় এই ভবন দেখাবে'
                    : 'Include this building in active billing and flat lists'}
                </p>
              </div>
              <Switch
                checked={editForm.is_active}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_active: checked })}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#E2E8F0] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={savingBuilding}
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={savingBuilding} className="gap-2">
                {savingBuilding && <Loader2 className="h-4 w-4 animate-spin" />}
                {isBn ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Building Dialog */}
      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isBn ? 'ভবন ডিলিট করবেন?' : 'Delete building?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত <span className="font-semibold text-foreground">{building.name}</span> ডিলিট করতে চান? ফ্ল্যাট থাকা অবস্থায় ভবন ডিলিট করা যাবে না।
                </>
              ) : (
                <>
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-foreground">{building.name}</span>?
                  Buildings that still have flats cannot be deleted until those flats are removed.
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

      {/* Delete Floor Dialog */}
      <AlertDialog
        open={!!floorToDelete}
        onOpenChange={(open) => !open && setFloorToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isBn ? 'তলা ডিলিট করবেন?' : 'Delete floor?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBn ? (
                <>
                  আপনি কি নিশ্চিত{' '}
                  <span className="font-semibold text-foreground">
                    {floorToDelete?.label || `${floorToDelete?.floor_no} তলা`}
                  </span>{' '}
                  ডিলিট করতে চান?
                </>
              ) : (
                <>
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-foreground">
                    {floorToDelete?.label || `Floor ${floorToDelete?.floor_no}`}
                  </span>
                  ? Floors that still have flats cannot be deleted until those flats are removed.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFloor}>
              {isBn ? 'বাতিল' : 'Cancel'}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteFloor}
              disabled={deletingFloor}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingFloor
                ? isBn
                  ? 'ডিলিট হচ্ছে...'
                  : 'Deleting...'
                : isBn
                  ? 'তলা ডিলিট করুন'
                  : 'Delete Floor'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
