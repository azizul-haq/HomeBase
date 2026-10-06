import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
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
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import {
  Building2,
  Plus,
  MapPin,
  Layers,
  Home,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Search,
  ChevronRight,
  Trash2,
} from 'lucide-react';

export default function BuildingsPage() {
  const { user, hasPermission } = useAuth();
  const canDeleteBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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
      const res = await api.get('/buildings', {
        params: { search: search || undefined },
      });
      setBuildings(res.data || []);
    } catch (err) {
      console.error('Failed to load buildings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
  }, [search]);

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
      alert(err.response?.data?.message || err.message || 'Failed to delete building');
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
            <Building2 className="h-7 w-7 text-primary" />
            Buildings & Properties
          </h2>
          <p className="text-muted-foreground text-sm">
            Manage your buildings, vertical floor plans, and residential units.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Add Building
        </Button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 max-w-sm">
        <div className="relative w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search buildings or locations..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Buildings Cards Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : buildings.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-xl bg-card">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold">No properties registered yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
            Add your first residential or commercial building to begin mapping floors and units.
          </p>
          <Button onClick={() => setModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Register New Building
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {buildings.map((b) => {
            const total = Number(b.total_units) || 0;
            const occupied = Number(b.occupied_units) || 0;
            const vacant = Number(b.vacant_units) || 0;
            const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;

            return (
              <Card key={b.id} className="flex flex-col justify-between hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-lg font-bold">{b.name}</CardTitle>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={b.is_active ? 'success' : 'secondary'}>
                        {b.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                      {canDeleteBuilding && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDeletingBuilding(b);
                            setDeleteAlertOpen(true);
                          }}
                          title="Delete Building"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{b.address || 'Address not specified'}, {b.district || ''}</span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 p-3 bg-muted/40 rounded-lg text-center">
                    <div>
                      <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                        <Layers className="h-3 w-3" /> Floors
                      </div>
                      <div className="text-base font-bold mt-0.5">{b.total_floors}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                        <Home className="h-3 w-3" /> Units
                      </div>
                      <div className="text-base font-bold mt-0.5">{total}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Occupancy
                      </div>
                      <div className="text-base font-bold mt-0.5">{occupancyPct}%</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 text-emerald-600">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
                      {occupied} Occupied
                    </span>
                    <span className="flex items-center gap-1 text-amber-600">
                      <span className="h-2 w-2 rounded-full bg-amber-500 inline-block" />
                      {vacant} Vacant
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="pt-2 border-t bg-muted/10">
                  <Button asChild variant="ghost" className="w-full justify-between text-primary">
                    <Link to={`/buildings/${b.id}`}>
                      <span>Manage Floors & Units</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Building Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Register New Building
            </DialogTitle>
            <DialogDescription>
              Enter the property name and general location to establish a new building record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBuilding} className="space-y-4 py-2">
            {formError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md">
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="building_name">Building Name</Label>
              <Input
                id="building_name"
                placeholder="e.g. Palm Grove Residency"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Street Address</Label>
              <Input
                id="address"
                placeholder="e.g. House 42, Road 11, Banani"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="district">District / City</Label>
                <Input
                  id="district"
                  placeholder="Dhaka"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors">Total Floors</Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.total_floors}
                  onChange={(e) => setFormData({ ...formData, total_floors: e.target.value })}
                  required
                />
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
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
              Are you sure you want to permanently delete <span className="font-semibold text-foreground">{deletingBuilding?.name}</span>?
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
