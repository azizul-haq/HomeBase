import React, { useState, useEffect } from 'react';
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
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney, formatEntityId } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { BD_APARTMENT_IMAGES } from '@/lib/bangladeshImages';
import {
  ArrowLeft,
  Plus,
  Layers,
  Home,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Pencil,
  Trash2,
  Wrench,
} from 'lucide-react';

const DETAIL_IMAGES = [
  BD_APARTMENT_IMAGES.towerOne,
  BD_APARTMENT_IMAGES.towerTwo,
  BD_APARTMENT_IMAGES.towerThree,
];

export default function BuildingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

  const [building, setBuilding] = useState(null);
  const [floors, setFloors] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);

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
      toast.success('Building details updated');
      setEditModalOpen(false);
      fetchData();
    } catch (err) {
      setEditError(err.response?.data?.message || err.message || 'Failed to update building');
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
      setFloors(fRes.data || []);
      setUnits(uRes.data || []);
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
      navigate('/buildings');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete building');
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
      setFloorModalOpen(false);
      setFloorNo('');
      setFloorLabel('');
      fetchData();
    } catch (err) {
      setFloorError(err.message || 'Failed to add floor');
    } finally {
      setSavingFloor(false);
    }
  };

  const handleDeleteFloor = (floor) => {
    setFloorToDelete(floor);
  };

  const confirmDeleteFloor = async () => {
    if (!floorToDelete) return;
    setDeletingFloor(true);
    try {
      await api.delete(`/floors/${floorToDelete.id}`);
      toast.success(`Deleted ${floorToDelete.label || 'Floor ' + floorToDelete.floor_no}`);
      setFloorToDelete(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete floor');
    } finally {
      setDeletingFloor(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!building) {
    return (
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-center py-12">
        <h3 className="text-[14px] font-bold text-[#0F172A]">Building not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/buildings">
            <ArrowLeft className="h-4 w-4" /> Back to Buildings
          </Link>
        </Button>
      </div>
    );
  }

  const occupiedCount = units.filter((u) => u.status === 'OCCUPIED').length;
  const vacantCount = units.filter((u) => u.status === 'VACANT').length;
  const maintenanceCount = units.filter((u) => u.status === 'MAINTENANCE').length;
  const heroPhoto = DETAIL_IMAGES[Number(building.id || 0) % DETAIL_IMAGES.length];

  return (
    <div className="space-y-5">
      {/* Crisp White Figma Property Header Card */}
      <section className="bg-white rounded-xl border border-[#E2E8F0] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Button
              asChild
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-lg border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] shrink-0"
            >
              <Link to="/buildings" aria-label="Back to buildings">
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
              className="h-14 w-20 sm:h-16 sm:w-24 rounded-lg object-cover border border-[#E2E8F0] shrink-0 bg-[#F1F5F9]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F766E]">
                  {formatEntityId('building', building.id)}
                </span>
                <h2 className="text-[18px] sm:text-[20px] font-bold font-display text-[#0F172A] truncate">
                  {building.name}
                </h2>
                <StatusBadge
                  status={building.is_active ? 'ACTIVE' : 'INACTIVE'}
                  label={building.is_active ? 'Active' : 'Inactive'}
                />
              </div>
              <p className="text-[12.5px] text-[#64748B] flex items-center gap-1.5 mt-1">
                <MapPin className="h-3.5 w-3.5 text-[#0F766E] shrink-0" />
                <span className="truncate">
                  {building.address && building.district &&
                  building.address.toLowerCase().includes(building.district.toLowerCase())
                    ? building.address
                    : [building.address || 'Address not set', building.district].filter(Boolean).join(', ')}
                </span>
              </p>
            </div>
          </div>

          {canDeleteBuilding && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenEditBuilding}
                className="gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Building
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteAlertOpen(true)}
                className="gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Building Overview KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="Total Flats"
          value={units.length}
          subtitle={`${floors.length} of ${building.total_floors} floors added`}
          icon={Home}
          highlight
        />
        <KpiCard
          label="Occupied Flats"
          value={occupiedCount}
          subtitle="Active rental agreements"
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label="Vacant Flats"
          value={vacantCount}
          subtitle="Ready for new tenants"
          icon={AlertCircle}
          accent="amber"
        />
        <KpiCard
          label="Under Repair"
          value={maintenanceCount}
          subtitle="Closed for maintenance"
          icon={Wrench}
          accent="purple"
        />
      </div>

      {/* Floor Plan Management */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold font-display text-[#0F172A]">Floors &amp; Flats</h3>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              Open any floor to check flat occupancy, tenant names, and monthly rent.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setFloorModalOpen(true)}
            className="gap-1.5 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" /> Add Floor
          </Button>
        </div>

        <div className="p-5">
          {floors.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-[#CBD5E1] bg-[#F8FAFC] rounded-xl">
              <Layers className="h-8 w-8 text-[#0F766E] mx-auto mb-2" />
              <p className="text-[13px] font-semibold text-[#0F172A]">No floors added yet</p>
              <p className="text-[12px] text-[#64748B] mb-3">
                Add floors one by one, or use Add Multiple Flats on the Flats &amp; Units page.
              </p>
              <Button onClick={() => setFloorModalOpen(true)} variant="outline" size="sm">
                Add Floor 1
              </Button>
            </div>
          ) : (
            <Accordion type="multiple" defaultValue={floors.map((f) => `floor-${f.id}`)}>
              {floors.map((floor) => {
                const floorUnits = units.filter((u) => u.floor_id === floor.id);

                return (
                  <AccordionItem key={floor.id} value={`floor-${floor.id}`} className="border-[#E2E8F0]">
                    <AccordionTrigger className="hover:no-underline py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center font-bold text-xs text-[#0F172A] tabular-nums">
                          {floor.floor_no}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-[13px] text-[#0F172A]">
                            <span className="font-mono text-[11px] font-semibold text-[#0F766E] mr-1.5">
                              {formatEntityId('floor', floor.id)}
                            </span>
                            {floor.label || `Floor ${floor.floor_no}`}
                          </p>
                          <p className="text-[11.5px] text-[#64748B] tabular-nums">
                            {floorUnits.length} Flats ·{' '}
                            {floorUnits.filter((u) => u.status === 'OCCUPIED').length} Occupied
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent>
                      {floorUnits.length === 0 ? (
                        <div className="p-4 text-[12px] text-[#64748B] bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2">
                          <span>No flats added on this floor yet.</span>
                          <div className="flex items-center gap-2">
                            <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                              <Link to={`/units?building_id=${building.id}&floor_id=${floor.id}`}>
                                Add Flats
                              </Link>
                            </Button>
                            {canDeleteBuilding && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() => handleDeleteFloor(floor)}
                              >
                                <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Floor
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2">
                          {floorUnits.map((unit) => (
                            <div
                              key={unit.id}
                              className="p-3.5 border border-[#E2E8F0] rounded-xl bg-white hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition-colors space-y-2"
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <span className="block font-mono text-[10.5px] font-medium text-[#0F766E]">
                                    {formatEntityId('unit', unit.id)}
                                  </span>
                                  <span className="font-bold text-[13.5px] text-[#0F172A]">
                                    Flat {unit.unit_no}
                                  </span>
                                </div>
                                <StatusBadge status={unit.status} />
                              </div>

                              <div className="text-[11.5px] text-[#64748B] space-y-0.5">
                                <p>
                                  {unit.bedrooms || 2} Bed · {unit.bathrooms || 2} Bath ·{' '}
                                  {unit.area_sqft || '—'} sqft
                                </p>
                                <p className="font-bold text-[12.5px] text-[#0F172A] pt-1 tabular-nums">
                                  {formatMoney(unit.base_rent)} / mo
                                </p>
                              </div>

                              {unit.tenant_name && (
                                <p className="text-[11.5px] text-[#0F766E] font-semibold truncate pt-1.5 border-t border-[#F1F5F9]">
                                  Tenant: {unit.tenant_name}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
        </div>
      </div>

      {/* Add Floor Modal */}
      <Dialog open={floorModalOpen} onOpenChange={setFloorModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Add floor to {building.name}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Enter the floor number and an optional label (for example, 1st Floor or Ground Floor).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFloor} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              Floor Details
            </div>

            {floorError && (
              <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                {floorError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="floor_no" className="text-[12px] font-semibold text-[#0F172A]">
                Floor Number *
              </Label>
              <Input
                id="floor_no"
                type="number"
                min="0"
                max="200"
                placeholder="e.g. 1 (Ground is 0)"
                className="tabular-nums"
                value={floorNo}
                onChange={(e) => setFloorNo(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="floor_label" className="text-[12px] font-semibold text-[#0F172A]">
                Display Label (Optional)
              </Label>
              <Input
                id="floor_label"
                placeholder="e.g. 1st Floor"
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
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingFloor}
                className="gap-2"
              >
                {savingFloor && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Floor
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
              Edit building details
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Update the building name, address, floor count, or active status.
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
                <Label htmlFor="edit_b_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Building Name *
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
                <Label htmlFor="edit_b_addr" className="text-[12px] font-semibold text-[#0F172A]">
                  Street Address
                </Label>
                <Input
                  id="edit_b_addr"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_div" className="text-[12px] font-semibold text-[#0F172A]">
                  Division
                </Label>
                <Input
                  id="edit_b_div"
                  value={editForm.division}
                  onChange={(e) => setEditForm({ ...editForm, division: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_dist" className="text-[12px] font-semibold text-[#0F172A]">
                  District
                </Label>
                <Input
                  id="edit_b_dist"
                  value={editForm.district}
                  onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_upz" className="text-[12px] font-semibold text-[#0F172A]">
                  Upazila / Area
                </Label>
                <Input
                  id="edit_b_upz"
                  value={editForm.upazila}
                  onChange={(e) => setEditForm({ ...editForm, upazila: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_floors" className="text-[12px] font-semibold text-[#0F172A]">
                  Planned Total Floors *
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
                <p className="text-[12px] font-semibold text-[#0F172A]">Active Building</p>
                <p className="text-[11px] text-[#64748B]">
                  Include this building in active rent billing and flat lists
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
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingBuilding}
                className="gap-2"
              >
                {savingBuilding && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete building?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">{building.name}</span>?
              Buildings that still have flats cannot be deleted until those flats are removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBuilding}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? 'Deleting...' : 'Delete Building'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!floorToDelete}
        onOpenChange={(open) => !open && setFloorToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete floor?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">
                {floorToDelete?.label || `Floor ${floorToDelete?.floor_no}`}
              </span>
              ? Floors that still have flats cannot be deleted until those flats are removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFloor}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteFloor}
              disabled={deletingFloor}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deletingFloor ? 'Deleting...' : 'Delete Floor'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
