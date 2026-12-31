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
      <div className="bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04)] text-center py-12">
        <h3 className="text-[14px] font-bold text-[#0C2522]">Building not found</h3>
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
      {/* Building Header Card with Bangladeshi Apartment Photo */}
      <section className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#123B36] via-[#15453F] to-[#1B554D] text-white p-5 sm:p-6 border border-[#25635A] shadow-[0_14px_36px_-12px_rgba(18,59,54,0.38)]">
        <img
          src={heroPhoto.src}
          alt={heroPhoto.alt}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-28"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#123B36]/94 via-[#123B36]/84 to-[#194E47]/62"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Button
              asChild
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-xl border-[#A9CDB8]/30 bg-white/10 hover:bg-white/20 text-white hover:text-white shrink-0"
            >
              <Link to="/buildings" aria-label="Back to buildings">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-white/15 border border-[#A9CDB8]/35 px-2 py-0.5 font-mono text-[11px] font-bold text-[#E4EEEA]">
                  {formatEntityId('building', building.id)}
                </span>
                <h2 className="text-[18px] sm:text-[20px] font-bold font-display text-white truncate">
                  {building.name}
                </h2>
                <StatusBadge
                  status={building.is_active ? 'ACTIVE' : 'INACTIVE'}
                  label={building.is_active ? 'Active' : 'Inactive'}
                />
              </div>
              <p className="text-[12px] text-[#C8DFD6] flex items-center gap-1.5 mt-1">
                <MapPin className="h-3.5 w-3.5 text-[#A9CDB8] shrink-0" />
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
                className="gap-1.5 border-[#A9CDB8]/35 bg-white/10 hover:bg-white/20 text-white hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Building
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteAlertOpen(true)}
                className="gap-1.5 border-rose-300/40 bg-rose-500/15 hover:bg-rose-600 text-rose-100 hover:text-white hover:border-rose-500"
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
          label="TOTAL FLATS"
          value={units.length}
          subtitle={`${floors.length} of ${building.total_floors} floors added`}
          icon={Home}
          highlight
        />
        <KpiCard
          label="OCCUPIED FLATS"
          value={occupiedCount}
          subtitle="Active rental agreements"
          icon={CheckCircle2}
          accent="teal"
        />
        <KpiCard
          label="VACANT FLATS"
          value={vacantCount}
          subtitle="Ready for new tenants"
          icon={AlertCircle}
          accent="amber"
        />
        <KpiCard
          label="MAINTENANCE"
          value={maintenanceCount}
          subtitle="Closed for repair"
          icon={Wrench}
          accent="purple"
        />
      </div>

      {/* Floor Plan Management */}
      <div className="bg-white rounded-2xl border border-[#D8E5DF] shadow-[0_1px_2px_rgba(18,59,54,0.04),0_4px_14px_-2px_rgba(18,59,54,0.05)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4EEEA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold font-display text-[#0C2522]">Floors &amp; Flats</h3>
            <p className="text-[12px] text-[#55706C] mt-0.5">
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
            <div className="text-center py-10 border border-dashed border-[#A9CDB8] bg-[#F7FAF8] rounded-xl">
              <Layers className="h-8 w-8 text-[#3E8E7E] mx-auto mb-2" />
              <p className="text-[13px] font-semibold text-[#0C2522]">No floors added yet</p>
              <p className="text-[11.5px] text-[#55706C] mb-3">
                Add floors one by one, or use Bulk Generator on the Units page to create floors and flats together.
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
                  <AccordionItem key={floor.id} value={`floor-${floor.id}`} className="border-[#E4EEEA]">
                    <AccordionTrigger className="hover:no-underline py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#E4EEEA] border border-[#A9CDB8]/70 flex items-center justify-center font-bold text-xs text-[#123B36] tabular-nums">
                          {floor.floor_no}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-[13px] text-[#0C2522]">
                            <span className="font-mono text-[11px] font-semibold text-[#3E8E7E] mr-1.5">
                              {formatEntityId('floor', floor.id)}
                            </span>
                            {floor.label || `Floor ${floor.floor_no}`}
                          </p>
                          <p className="text-[11px] text-[#55706C] tabular-nums">
                            {floorUnits.length} Flats ·{' '}
                            {floorUnits.filter((u) => u.status === 'OCCUPIED').length} Occupied
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent>
                      {floorUnits.length === 0 ? (
                        <div className="p-4 text-[12px] text-[#55706C] bg-[#F7FAF8] rounded-xl border border-[#D8E5DF] flex flex-wrap justify-between items-center gap-2">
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
                                className="h-7 text-xs text-[#D63333] hover:bg-[#FEF2F2] hover:text-[#D63333]"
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
                              className="p-3.5 border border-[#D8E5DF] rounded-xl bg-white hover:bg-[#F7FAF8] hover:border-[#A9CDB8] transition-colors space-y-2"
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <span className="block font-mono text-[10px] font-medium text-[#3E8E7E]">
                                    {formatEntityId('unit', unit.id)}
                                  </span>
                                  <span className="font-bold text-[13.5px] text-[#0C2522]">
                                    Flat {unit.unit_no}
                                  </span>
                                </div>
                                <StatusBadge status={unit.status} />
                              </div>

                              <div className="text-[11.5px] text-[#55706C] space-y-0.5">
                                <p>
                                  {unit.bedrooms || 2} Bed · {unit.bathrooms || 2} Bath ·{' '}
                                  {unit.area_sqft || '—'} sqft
                                </p>
                                <p className="font-bold text-[12.5px] text-[#0C2522] pt-1 tabular-nums">
                                  {formatMoney(unit.base_rent)} / mo
                                </p>
                              </div>

                              {unit.tenant_name && (
                                <p className="text-[11px] text-[#2E7D6D] font-semibold truncate pt-1.5 border-t border-[#E4EEEA]">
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
          <DialogHeader className="px-6 py-4 border-b border-[#D8E5DF] bg-[#F7FAF8]">
            <DialogTitle className="text-[16px] font-bold text-[#0C2522]">
              Add floor to {building.name}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#55706C]">
              Enter the floor number and an optional label (for example, 1st Floor or Ground Floor).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFloor} className="px-6 py-4 space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.7px] text-[#425B57]">
              FLOOR DETAILS
            </div>

            {floorError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {floorError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="floor_no" className="text-[12px] font-semibold text-[#0C2522]">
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
              <Label htmlFor="floor_label" className="text-[12px] font-semibold text-[#0C2522]">
                Display Label (Optional)
              </Label>
              <Input
                id="floor_label"
                placeholder="e.g. 1st Floor"
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#D8E5DF] gap-2">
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
          <DialogHeader className="px-6 py-4 border-b border-[#D8E5DF] bg-[#F7FAF8]">
            <DialogTitle className="text-[16px] font-bold text-[#0C2522]">
              Edit building details
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#55706C]">
              Update the building name, address, floor count, or active status.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateBuilding} className="px-6 py-4 space-y-4">
            {editError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {editError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit_b_name" className="text-[12px] font-semibold text-[#0C2522]">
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
                <Label htmlFor="edit_b_addr" className="text-[12px] font-semibold text-[#0C2522]">
                  Street Address
                </Label>
                <Input
                  id="edit_b_addr"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_div" className="text-[12px] font-semibold text-[#0C2522]">
                  Division
                </Label>
                <Input
                  id="edit_b_div"
                  value={editForm.division}
                  onChange={(e) => setEditForm({ ...editForm, division: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_dist" className="text-[12px] font-semibold text-[#0C2522]">
                  District
                </Label>
                <Input
                  id="edit_b_dist"
                  value={editForm.district}
                  onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_upz" className="text-[12px] font-semibold text-[#0C2522]">
                  Upazila / Area
                </Label>
                <Input
                  id="edit_b_upz"
                  value={editForm.upazila}
                  onChange={(e) => setEditForm({ ...editForm, upazila: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_b_floors" className="text-[12px] font-semibold text-[#0C2522]">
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

            <div className="flex items-center justify-between p-3 border border-[#D8E5DF] bg-[#F7FAF8] rounded-xl">
              <div>
                <p className="text-[12px] font-semibold text-[#0C2522]">Active Building</p>
                <p className="text-[11px] text-[#55706C]">
                  Include this building in active rent billing and flat lists
                </p>
              </div>
              <Switch
                checked={editForm.is_active}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_active: checked })}
              />
            </div>

            <DialogFooter className="pt-3 border-t border-[#D8E5DF] gap-2">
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
            <AlertDialogTitle>Delete Building?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-foreground">{building.name}</span>?
              This cannot be undone. Buildings that still have flats cannot be deleted until those flats are removed.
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

      <AlertDialog
        open={!!floorToDelete}
        onOpenChange={(open) => !open && setFloorToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Floor?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">
                {floorToDelete?.label || `Floor ${floorToDelete?.floor_no}`}
              </span>
              ? Floors containing units cannot be deleted until units are removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingFloor}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteFloor}
              disabled={deletingFloor}
              className="bg-[#D63333] text-white hover:bg-[#B91C1C]"
            >
              {deletingFloor ? 'Deleting...' : 'Delete Floor'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
