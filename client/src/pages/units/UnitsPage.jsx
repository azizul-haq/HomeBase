import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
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
import { formatMoney } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import {
  Home,
  Plus,
  Wand2,
  Search,
  Filter,
  MoreVertical,
  Building2,
  DollarSign,
  AlertTriangle,
  Clock,
  Loader2,
  Edit,
  Trash2,
} from 'lucide-react';

export default function UnitsPage() {
  const { user, hasPermission } = useAuth();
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

  // Search & filter state from URL
  const search = searchParams.get('search') || '';
  const buildingFilter = searchParams.get('building_id') || 'ALL';
  const statusFilter = searchParams.get('status') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);

  // Modals state
  const [singleModalOpen, setSingleModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Single unit form state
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

  // Bulk generator form state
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

  // Edit unit form state
  const [editForm, setEditForm] = useState({
    unit_no: '',
    base_rent: '',
    area_sqft: '',
    bedrooms: '',
    bathrooms: '',
    status: 'VACANT',
  });

  // Load buildings catalog for filters & selects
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

  // Load floors when building is selected in single unit form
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

  // Fetch vacant KPIs & units list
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

      const [unitRes, vacantRes] = await Promise.all([
        api.get('/units', { params }),
        api.get('/units/vacant'),
      ]);

      setUnits(unitRes.data || []);
      setMeta(unitRes.meta || { page: 1, limit: 10, total: 0, totalPages: 1 });
      setVacantSummary(vacantRes.data);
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
    next.set('page', '1'); // reset page on filter change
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
      // Only allow updating status if unit is not currently OCCUPIED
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
      alert(err.response?.data?.message || err.message || 'Failed to delete unit');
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
            <Home className="h-7 w-7 text-primary" />
            Apartment Units & Inventory
          </h2>
          <p className="text-muted-foreground text-sm">
            Track individual unit availability, tenant occupancy, and generate floors in bulk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={() => setBulkModalOpen(true)} variant="outline" className="gap-2">
            <Wand2 className="h-4 w-4 text-primary" /> Bulk Generator
          </Button>
          <Button onClick={() => setSingleModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Add Unit
          </Button>
        </div>
      </div>

      {/* Vacancy Analytics Strip (BR-P6) */}
      {vacantSummary && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-amber-500/20 bg-amber-500/5">
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> Vacant Units Available
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold text-amber-900 dark:text-amber-100">
                {vacantSummary.vacant_count}
              </div>
              <p className="text-[11px] text-muted-foreground">Ready for lease onboarding</p>
            </CardContent>
          </Card>

          <Card className="border-destructive/20 bg-destructive/5">
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                <DollarSign className="h-4 w-4" /> Potential Monthly Rent Loss
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold text-destructive">
                {formatMoney(vacantSummary.potential_lost_rent)}
              </div>
              <p className="text-[11px] text-muted-foreground">Sum of base rent for unoccupied units</p>
            </CardContent>
          </Card>

          <Card className="border-muted">
            <CardHeader className="p-4 pb-1">
              <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> Avg. Vacancy Duration
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-1">
              <div className="text-2xl font-bold">
                {vacantSummary.avg_vacant_days} <span className="text-sm font-normal text-muted-foreground">days</span>
              </div>
              <p className="text-[11px] text-muted-foreground">Average days units stay unoccupied</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search unit #, tenant, building..."
                className="pl-9 h-9"
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="w-48">
                <Select
                  value={buildingFilter}
                  onValueChange={(val) => updateParam('building_id', val)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="All Buildings" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Buildings</SelectItem>
                    {buildings.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-40">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => updateParam('status', val)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="VACANT">Vacant</SelectItem>
                    <SelectItem value="OCCUPIED">Occupied</SelectItem>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Units Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : units.length === 0 ? (
            <div className="text-center py-16">
              <Home className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
              <p className="font-semibold text-sm">No units found</p>
              <p className="text-xs text-muted-foreground mb-4">
                No apartment units match your current filter criteria.
              </p>
              <Button onClick={() => setBulkModalOpen(true)} size="sm" variant="outline">
                Generate Units in Bulk
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit #</TableHead>
                  <TableHead>Building & Floor</TableHead>
                  <TableHead>Specs</TableHead>
                  <TableHead>Base Rent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Occupant / Vacancy</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {units.map((unit) => (
                  <TableRow key={unit.id}>
                    <TableCell className="font-bold text-foreground">
                      {unit.unit_no}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-xs">{unit.building_name}</div>
                      <div className="text-[11px] text-muted-foreground">Floor {unit.floor_no}</div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {unit.bedrooms || 2} Bed &bull; {unit.bathrooms || 2} Bath
                      {unit.area_sqft && <span> &bull; {unit.area_sqft} sqft</span>}
                    </TableCell>
                    <TableCell className="font-semibold text-sm">
                      {formatMoney(unit.base_rent)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          unit.status === 'OCCUPIED'
                            ? 'success'
                            : unit.status === 'VACANT'
                            ? 'warning'
                            : 'secondary'
                        }
                      >
                        {unit.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {unit.status === 'OCCUPIED' ? (
                        <span className="font-medium text-emerald-600">
                          {unit.tenant_name || 'Active Tenant'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Vacant for {unit.vacant_days ?? 0} days
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {unit.status === 'VACANT' && (
                            <DropdownMenuItem asChild>
                              <Link
                                to={`/move-in?unit_id=${unit.id}`}
                                className="gap-2 cursor-pointer text-emerald-600 focus:text-emerald-600 font-medium"
                              >
                                <Home className="h-4 w-4" /> Move-In Tenant
                              </Link>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => openEditModal(unit)}
                            className="gap-2 cursor-pointer"
                          >
                            <Edit className="h-4 w-4" /> Edit Specs
                          </DropdownMenuItem>
                          {canDeleteUnit && (
                            <DropdownMenuItem
                              onClick={() => {
                                setDeletingUnit(unit);
                                setDeleteAlertOpen(true);
                              }}
                              className="gap-2 cursor-pointer text-destructive focus:text-destructive font-medium"
                            >
                              <Trash2 className="h-4 w-4" /> Delete Unit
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

          {/* Pagination Controls */}
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t text-xs text-muted-foreground">
              <span>
                Showing {((meta.page - 1) * meta.limit) + 1} to {Math.min(meta.page * meta.limit, meta.total)} of {meta.total} units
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

      {/* 1. Add Single Unit Modal */}
      <Dialog open={singleModalOpen} onOpenChange={setSingleModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Add Single Unit
            </DialogTitle>
            <DialogDescription>
              Assign a new unit to an existing building and floor level.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSingle} className="space-y-4 py-2">
            {modalError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {modalError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="single_b">Select Building</Label>
              <Select
                value={singleForm.building_id}
                onValueChange={(val) => setSingleForm({ ...singleForm, building_id: val, floor_id: '' })}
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
              <Label htmlFor="single_f">Select Floor</Label>
              <Select
                value={singleForm.floor_id}
                onValueChange={(val) => setSingleForm({ ...singleForm, floor_id: val })}
                disabled={!singleForm.building_id || floors.length === 0}
                required
              >
                <SelectTrigger id="single_f">
                  <SelectValue placeholder={floors.length === 0 ? "No floors available" : "Choose floor"} />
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="unit_no">Unit Number</Label>
                <Input
                  id="unit_no"
                  placeholder="e.g. 3A or 302"
                  value={singleForm.unit_no}
                  onChange={(e) => setSingleForm({ ...singleForm, unit_no: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="base_rent">Monthly Base Rent (৳)</Label>
                <Input
                  id="base_rent"
                  type="number"
                  min="0"
                  value={singleForm.base_rent}
                  onChange={(e) => setSingleForm({ ...singleForm, base_rent: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="bedrooms">Bedrooms</Label>
                <Input
                  id="bedrooms"
                  type="number"
                  min="0"
                  value={singleForm.bedrooms}
                  onChange={(e) => setSingleForm({ ...singleForm, bedrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bathrooms">Bathrooms</Label>
                <Input
                  id="bathrooms"
                  type="number"
                  min="0"
                  value={singleForm.bathrooms}
                  onChange={(e) => setSingleForm({ ...singleForm, bathrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sqft">Area (sqft)</Label>
                <Input
                  id="sqft"
                  type="number"
                  min="0"
                  value={singleForm.area_sqft}
                  onChange={(e) => setSingleForm({ ...singleForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSingleModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Unit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Bulk Unit Generator Modal (BR-P5) */}
      <Dialog open={bulkModalOpen} onOpenChange={setBulkModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" />
              Bulk Unit Generator
            </DialogTitle>
            <DialogDescription>
              Automatically create floors and generate all apartment units in a single atomic transaction.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBulkGenerate} className="space-y-4 py-2">
            {modalError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {modalError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="bulk_b">Target Building</Label>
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

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start_floor">Starting Floor</Label>
                <Input
                  id="start_floor"
                  type="number"
                  min="1"
                  value={bulkForm.start_floor}
                  onChange={(e) => setBulkForm({ ...bulkForm, start_floor: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors">Total Floors to Generate</Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="50"
                  value={bulkForm.total_floors}
                  onChange={(e) => setBulkForm({ ...bulkForm, total_floors: Number(e.target.value) })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="units_per_f">Units per Floor</Label>
                <Input
                  id="units_per_f"
                  type="number"
                  min="1"
                  max="12"
                  value={bulkForm.units_per_floor}
                  onChange={(e) => setBulkForm({ ...bulkForm, units_per_floor: Number(e.target.value) })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="naming_p">Naming Convention</Label>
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bulk_rent">Default Rent (৳)</Label>
                <Input
                  id="bulk_rent"
                  type="number"
                  min="0"
                  value={bulkForm.base_rent}
                  onChange={(e) => setBulkForm({ ...bulkForm, base_rent: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bulk_sqft">Area (sqft)</Label>
                <Input
                  id="bulk_sqft"
                  type="number"
                  min="0"
                  value={bulkForm.area_sqft}
                  onChange={(e) => setBulkForm({ ...bulkForm, area_sqft: Number(e.target.value) })}
                />
              </div>
            </div>

            {/* Live generation preview */}
            <div className="p-3 bg-muted/30 border rounded-lg text-xs space-y-1">
              <span className="font-semibold text-foreground">Generation Summary Preview:</span>
              <p className="text-muted-foreground">
                Will create <strong>{bulkForm.total_floors} floors</strong> &times;{' '}
                <strong>{bulkForm.units_per_floor} units</strong> ={' '}
                <span className="text-primary font-bold">
                  {bulkForm.total_floors * bulkForm.units_per_floor} total units
                </span>
                .
              </p>
              <p className="text-[11px] text-muted-foreground font-mono">
                Sample unit IDs: {bulkForm.naming_pattern === 'letter' ? '1A, 1B, 2A, 2B...' : '101, 102, 201, 202...'}
              </p>
            </div>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBulkModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !bulkForm.building_id} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Generate Units Now
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Edit Unit Specs Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-primary" />
              Edit Unit {selectedUnit?.unit_no}
            </DialogTitle>
            <DialogDescription>
              Update unit dimensions, room specs, and base rent.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateUnit} className="space-y-4 py-2">
            {modalError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {modalError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit_u">Unit Number</Label>
                <Input
                  id="edit_u"
                  value={editForm.unit_no}
                  onChange={(e) => setEditForm({ ...editForm, unit_no: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit_r">Monthly Base Rent (৳)</Label>
                <Input
                  id="edit_r"
                  type="number"
                  min="0"
                  value={editForm.base_rent}
                  onChange={(e) => setEditForm({ ...editForm, base_rent: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit_bed">Bedrooms</Label>
                <Input
                  id="edit_bed"
                  type="number"
                  min="0"
                  value={editForm.bedrooms}
                  onChange={(e) => setEditForm({ ...editForm, bedrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit_bath">Bathrooms</Label>
                <Input
                  id="edit_bath"
                  type="number"
                  min="0"
                  value={editForm.bathrooms}
                  onChange={(e) => setEditForm({ ...editForm, bathrooms: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit_sqft">Area (sqft)</Label>
                <Input
                  id="edit_sqft"
                  type="number"
                  min="0"
                  value={editForm.area_sqft}
                  onChange={(e) => setEditForm({ ...editForm, area_sqft: e.target.value })}
                />
              </div>
            </div>

            {selectedUnit?.status !== 'OCCUPIED' && (
              <div className="space-y-1.5">
                <Label htmlFor="edit_status">Operational Status</Label>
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

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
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
              Are you sure you want to permanently delete Unit <span className="font-semibold text-foreground">{deletingUnit?.unit_no}</span> ({deletingUnit?.building_name})?
              This action cannot be undone. Units with active lease agreements or unpaid invoices cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUnit}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Unit'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
