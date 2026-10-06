import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import {
  Building2,
  ArrowLeft,
  Plus,
  Layers,
  Home,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Trash2,
} from 'lucide-react';

export default function BuildingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

  const [building, setBuilding] = useState(null);
  const [floors, setFloors] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);

  // Building Deletion State
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteBuilding = async () => {
    setDeleting(true);
    try {
      await api.delete(`/buildings/${id}`);
      navigate('/buildings');
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete building');
    } finally {
      setDeleting(false);
    }
  };

  // Add floor modal
  const [floorModalOpen, setFloorModalOpen] = useState(false);
  const [floorNo, setFloorNo] = useState('');
  const [floorLabel, setFloorLabel] = useState('');
  const [savingFloor, setSavingFloor] = useState(false);
  const [floorError, setFloorError] = useState('');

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

  const handleDeleteFloor = async (floor) => {
    if (!confirm(`Delete ${floor.label || 'Floor ' + floor.floor_no}?`)) return;
    try {
      await api.delete(`/floors/${floor.id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to delete floor');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!building) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-bold">Building not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/buildings">
            <ArrowLeft className="h-4 w-4" /> Return to Buildings
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/buildings">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{building.name}</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {building.address || 'Address'}, {building.district}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canDeleteBuilding && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteAlertOpen(true)}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Delete Building
            </Button>
          )}
        </div>
      </div>

      {/* Building Overview KPIs */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-4 w-4" /> Configured Floors
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold">{floors.length}</div>
            <p className="text-[11px] text-muted-foreground">Planned total: {building.total_floors}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Home className="h-4 w-4" /> Total Units
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold">{units.length}</div>
            <p className="text-[11px] text-muted-foreground">Across all floors</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Occupied Units
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-emerald-600">
              {units.filter((u) => u.status === 'OCCUPIED').length}
            </div>
            <p className="text-[11px] text-muted-foreground">Active lease agreements</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-amber-500" /> Vacant Units
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-amber-600">
              {units.filter((u) => u.status === 'VACANT').length}
            </div>
            <p className="text-[11px] text-muted-foreground">Ready for tenant move-in</p>
          </CardContent>
        </Card>
      </div>

      {/* Floor Plan Management */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Vertical Floor Structure</CardTitle>
            <CardDescription>
              Expand each floor to inspect unit occupancy, floor labels, and base rent rates.
            </CardDescription>
          </div>
          <Button onClick={() => setFloorModalOpen(true)} size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" /> Add Floor
          </Button>
        </CardHeader>

        <CardContent>
          {floors.length === 0 ? (
            <div className="text-center py-10 border border-dashed rounded-lg">
              <Layers className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm font-medium">No floors added yet</p>
              <p className="text-xs text-muted-foreground mb-3">
                Add individual floors or use the bulk unit generator to auto-create them.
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
                  <AccordionItem key={floor.id} value={`floor-${floor.id}`}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center font-bold text-xs text-foreground">
                          {floor.floor_no}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-sm">{floor.label || `Floor ${floor.floor_no}`}</p>
                          <p className="text-xs text-muted-foreground">
                            {floorUnits.length} Units &bull;{' '}
                            {floorUnits.filter((u) => u.status === 'OCCUPIED').length} Occupied
                          </p>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent>
                      {floorUnits.length === 0 ? (
                        <div className="p-4 text-xs text-muted-foreground bg-muted/20 rounded-md flex justify-between items-center">
                          <span>No units configured on this floor yet.</span>
                          <div className="flex items-center gap-2">
                            <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                              <Link to={`/units?building_id=${building.id}&floor_id=${floor.id}`}>
                                Configure Units
                              </Link>
                            </Button>
                            {canDeleteBuilding && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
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
                              className="p-3 border rounded-lg bg-card hover:bg-muted/10 transition-colors space-y-2"
                            >
                              <div className="flex justify-between items-start">
                                <span className="font-bold text-sm text-foreground">{unit.unit_no}</span>
                                <Badge
                                  variant={
                                    unit.status === 'OCCUPIED'
                                      ? 'success'
                                      : unit.status === 'VACANT'
                                      ? 'warning'
                                      : 'secondary'
                                  }
                                  className="text-[10px]"
                                >
                                  {unit.status}
                                </Badge>
                              </div>

                              <div className="text-xs text-muted-foreground space-y-0.5">
                                <p>{unit.bedrooms || 2} Bed &bull; {unit.bathrooms || 2} Bath &bull; {unit.area_sqft || '—'} sqft</p>
                                <p className="font-semibold text-foreground pt-1">
                                  {formatMoney(unit.base_rent)} / mo
                                </p>
                              </div>

                              {unit.tenant_name && (
                                <p className="text-[11px] text-emerald-600 font-medium truncate pt-1 border-t">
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
        </CardContent>
      </Card>

      {/* Add Floor Modal */}
      <Dialog open={floorModalOpen} onOpenChange={setFloorModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              Add Floor to {building.name}
            </DialogTitle>
            <DialogDescription>
              Specify the vertical level and an optional display label.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFloor} className="space-y-4 py-2">
            {floorError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {floorError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="floor_no">Floor Number</Label>
              <Input
                id="floor_no"
                type="number"
                min="0"
                max="200"
                placeholder="e.g. 1 (Ground is 0)"
                value={floorNo}
                onChange={(e) => setFloorNo(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="floor_label">Display Label (Optional)</Label>
              <Input
                id="floor_label"
                placeholder="e.g. 1st Floor / Level 1"
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
              />
            </div>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFloorModalOpen(false)}
                disabled={savingFloor}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingFloor} className="gap-2">
                {savingFloor && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Floor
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
              Are you sure you want to permanently delete <span className="font-semibold text-foreground">{building.name}</span>?
              This action cannot be undone. Properties containing units cannot be deleted until all units are removed or reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteBuilding}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Building'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
