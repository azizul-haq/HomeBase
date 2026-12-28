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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Building2,
  Plus,
  Home,
  Receipt,
  Percent,
  RefreshCw,
  Pencil,
  MoreHorizontal,
  Trash2,
  Loader2,
  ExternalLink,
} from 'lucide-react';

export default function BuildingsPage() {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteBuilding = user?.role === 'OWNER' || hasPermission('building.manage');

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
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
    <div className="space-y-4">
      {/* Top KPI Cards */}
      {loading && buildings.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-[10px]" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <KpiCard
            label="BUILDINGS"
            value={stats.totalBuildings}
            subtitle="Residential towers under management"
            icon={Building2}
            accent="teal"
          />
          <KpiCard
            label="TOTAL UNITS"
            value={stats.totalUnits}
            subtitle={`${stats.occupiedUnits} occupied · ${stats.vacantUnits} vacant`}
            icon={Home}
            accent="blue"
          />
          <KpiCard
            label="MONTHLY RENT ROLL"
            value={formatMoney(stats.rentRoll)}
            subtitle="Scheduled monthly base rent"
            icon={Receipt}
            accent="emerald"
          />
          <KpiCard
            label="AVG OCCUPANCY"
            value={`${stats.avgOcc}%`}
            subtitle="Across portfolio"
            icon={Percent}
            accent="indigo"
          />
        </div>
      )}

      {/* Buildings Data Table */}
      <DataTableShell
        title="Buildings"
        subtitle="Click a building to manage floors, units and expenses"
        primaryAction={{
          label: 'New building',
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
            className="h-9 rounded-lg border border-[#D4DCDF] bg-white px-3 text-[12px] text-[#334155] focus:outline-none focus:ring-1 focus:ring-[#147A6E] focus:border-[#147A6E]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        }
        columns={columns}
        isEmpty={!loading && pagedBuildings.length === 0}
        emptyState={
          <div className="py-6">
            <p className="font-semibold text-[#0F172A]">No buildings found</p>
            <p className="text-[11px] text-[#64748B] mt-1">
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
            <td colSpan={8} className="px-5 py-8 text-center text-[#64748B]">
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

            return (
              <tr
                key={b.id}
                onClick={() => navigate(`/buildings/${b.id}`)}
                className="hover:bg-[#F8FAFB] transition-colors cursor-pointer"
              >
                <td className="px-5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                  {code}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F172A]">{b.name}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {b.address || 'Address not specified'}
                  </div>
                </td>
                <td className="px-5 py-3.5 text-[#334155]">
                  {b.upazila || b.district || 'Dhaka'}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#0F172A] tabular-nums">
                    {b.total_floors} Floors
                  </div>
                  <div className="text-[11px] text-[#64748B] tabular-nums">
                    {total} units
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5 min-w-[120px]">
                    <div className="w-20 h-2 rounded-full bg-[#E5EAEB] overflow-hidden shrink-0">
                      <div
                        className="h-full rounded-full bg-[#0F766E]"
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#475569] tabular-nums">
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
                    label={b.is_active ? 'Active' : 'Inactive'}
                  />
                </td>
                <td
                  className="px-5 py-3.5 text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/buildings/${b.id}`)}
                      title="Manage Building"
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
                        <DropdownMenuItem
                          onClick={() => navigate(`/buildings/${b.id}`)}
                          className="gap-2 cursor-pointer text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Manage Floors & Units
                        </DropdownMenuItem>
                        {canDeleteBuilding && (
                          <DropdownMenuItem
                            onClick={() => {
                              setDeletingBuilding(b);
                              setDeleteAlertOpen(true);
                            }}
                            className="gap-2 cursor-pointer text-xs text-[#D63333]"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Building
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

      {/* Add Building Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[#E5EAEB]">
            <DialogTitle className="text-[16px] font-bold text-[#0F172A]">
              Register new building
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#64748B]">
              Enter property details to establish a new building record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBuilding} className="px-6 py-4 space-y-4">
            <div className="text-[10px] font-bold uppercase tracking-[0.7px] text-[#64748B]">
              BUILDING DETAILS
            </div>

            {formError && (
              <div className="p-3 text-xs bg-[#FEF2F2] text-[#D63333] border border-[#FECACA] rounded-lg">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="building_name" className="text-[12px] font-semibold text-[#0F172A]">
                  Building Name *
                </Label>
                <Input
                  id="building_name"
                  placeholder="e.g. Greenwood Tower"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="address" className="text-[12px] font-semibold text-[#0F172A]">
                  Street Address
                </Label>
                <Input
                  id="address"
                  placeholder="e.g. House 14, Road 7, Gulshan-1"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="district" className="text-[12px] font-semibold text-[#0F172A]">
                  District / City
                </Label>
                <Input
                  id="district"
                  placeholder="Dhaka"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="total_floors" className="text-[12px] font-semibold text-[#0F172A]">
                  Total Floors *
                </Label>
                <Input
                  id="total_floors"
                  type="number"
                  min="1"
                  max="100"
                  className="border-[#D4DCDF] focus:border-[#147A6E] focus:ring-[#147A6E]/20 tabular-nums"
                  value={formData.total_floors}
                  onChange={(e) => setFormData({ ...formData, total_floors: e.target.value })}
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#E5EAEB] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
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
