import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { useBuildingScope } from '@/context/BuildingScopeContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoney, formatEntityId } from '@/lib/utils';
import { KpiCard } from '@/components/ui/KpiCard';
import { toast } from 'sonner';
import {
  Gauge,
  Building2,
  Calendar,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Lock,
  Zap,
} from 'lucide-react';

export default function MeterReadingsPage() {
  const { selectedBuildingId: scopeBuildingId } = useBuildingScope();
  const { isBn } = useWorkspaceLang();
  const [buildings, setBuildings] = useState([]);
  const [billTypes, setBillTypes] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Filters
  const [selectedBuildingId, setSelectedBuildingId] = useState('');
  const [selectedBillTypeId, setSelectedBillTypeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });

  useEffect(() => {
    if (scopeBuildingId !== 'ALL' && buildings.some((b) => String(b.id) === String(scopeBuildingId))) {
      setSelectedBuildingId(String(scopeBuildingId));
    }
  }, [scopeBuildingId, buildings]);

  // Grid Data
  const [gridData, setGridData] = useState([]);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load buildings and metered bill types
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        setLoadingInitial(true);
        const [bRes, btRes] = await Promise.all([
          api.get('/buildings'),
          api.get('/bill-types'),
        ]);

        const bList = bRes.data || [];
        setBuildings(bList);
        if (scopeBuildingId !== 'ALL' && bList.some((b) => String(b.id) === String(scopeBuildingId))) {
          setSelectedBuildingId(String(scopeBuildingId));
        } else if (bList.length > 0) {
          setSelectedBuildingId(String(bList[0].id));
        }

        const metered = (btRes.data || []).filter((b) => b.calc === 'METERED' && b.is_active);
        setBillTypes(metered);
        if (metered.length > 0) setSelectedBillTypeId(String(metered[0].id));
      } catch (err) {
        console.error('Failed to load meter reading metadata:', err);
        toast.error('Failed to load buildings or bill categories');
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchMetadata();
  }, []);

  // Fetch Meter Grid when filters change
  const fetchGrid = async () => {
    if (!selectedBuildingId || !selectedBillTypeId || !selectedMonth) return;

    try {
      setLoadingGrid(true);
      const res = await api.get('/meter-readings', {
        params: {
          building_id: selectedBuildingId,
          bill_type_id: selectedBillTypeId,
          billing_month: selectedMonth,
        },
      });

      // Prepare local editable readings state
      const readings = (res.data?.readings || []).map((r) => ({
        reading_id: r.reading_id || null,
        unit_id: r.unit_id,
        unit_no: r.unit_no,
        floor_no: r.floor_no,
        tenant_name: r.tenant_name,
        previous_reading: Number(r.previous_reading) || 0,
        current_reading: Number(r.current_reading) || 0,
        is_meter_reset: false,
        is_locked: !!r.is_locked,
        is_new: !!r.is_new,
      }));

      setGridData(readings);
    } catch (err) {
      console.error('Failed to load meter reading grid:', err);
      toast.error('Failed to load meter readings for selected building and month');
    } finally {
      setLoadingGrid(false);
    }
  };

  useEffect(() => {
    if (selectedBuildingId && selectedBillTypeId && selectedMonth) {
      fetchGrid();
    }
  }, [selectedBuildingId, selectedBillTypeId, selectedMonth]);

  const handleCurrentReadingChange = (index, value) => {
    const updated = [...gridData];
    updated[index].current_reading = value === '' ? '' : Number(value);
    setGridData(updated);
  };

  const handleResetToggle = (index, checked) => {
    const updated = [...gridData];
    updated[index].is_meter_reset = checked;
    setGridData(updated);
  };

  const handleSaveAll = async () => {
    // Validate all rows
    for (const r of gridData) {
      if (r.current_reading === '') {
        toast.error(`Please enter a valid reading for Unit ${r.unit_no}`);
        return;
      }
      if (!r.is_meter_reset && Number(r.current_reading) < Number(r.previous_reading)) {
        toast.error(
          `Unit ${r.unit_no}: Current reading (${r.current_reading}) cannot be less than previous reading (${r.previous_reading})`
        );
        return;
      }
    }

    try {
      setSaving(true);
      const payload = {
        bill_type_id: Number(selectedBillTypeId),
        billing_month: selectedMonth,
        readings: gridData
          .filter((r) => !r.is_locked)
          .map((r) => ({
            unit_id: r.unit_id,
            previous_reading: Number(r.previous_reading),
            current_reading: Number(r.current_reading),
            is_meter_reset: r.is_meter_reset,
          })),
      };

      if (payload.readings.length === 0) {
        toast.info('All readings for this period are already locked and saved');
        return;
      }

      await api.post('/meter-readings', payload);
      toast.success(`Successfully saved meter readings for ${payload.readings.length} unit(s)`);
      fetchGrid();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to batch save meter readings';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const selectedBillType = billTypes.find((b) => String(b.id) === String(selectedBillTypeId));
  const ratePerUnit = selectedBillType ? Number(selectedBillType.default_amount) : 0;
  const lockedCount = gridData.filter((r) => r.is_locked).length;
  const enteredCount = gridData.filter((r) => !r.is_new).length;
  const totalEstimatedBill = gridData.reduce((sum, r) => {
    const prev = Number(r.previous_reading) || 0;
    const curr = r.current_reading === '' ? prev : Number(r.current_reading);
    const consumed = r.is_meter_reset ? Math.max(0, curr) : Math.max(0, curr - prev);
    return sum + consumed * ratePerUnit;
  }, 0);

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold font-display text-[#0F172A]">
            {isBn ? 'মিটার রিডিং এন্ট্রি' : 'Meter Readings Entry'}
          </h2>
          <p className="text-[13px] text-[#64748B] mt-0.5">
            {isBn
              ? 'বিদ্যুৎ, গ্যাস বা পানির চলতি মাসের রিডিং লিখুন — আগের মাসের রিডিং স্বয়ংক্রিয়ভাবে বসবে।'
              : 'Enter monthly meter readings — previous month values carry forward automatically.'}
          </p>
        </div>

        <Button
          onClick={handleSaveAll}
          disabled={saving || gridData.length === 0}
          className="h-10 rounded-xl gap-2 bg-[#123B36] hover:bg-[#194E47] text-white"
        >
          {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isBn ? 'সব রিডিং সেভ করুন' : 'Save All Readings'}
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label={isBn ? 'সচল ফ্ল্যাট' : 'Active Flats'}
          value={gridData.length}
          subtitle={isBn ? 'নির্বাচিত ভবনের মিটারযুক্ত ফ্ল্যাট' : 'Metered flats in scope'}
          icon={Building2}
          accent="teal"
          highlight
        />
        <KpiCard
          label={isBn ? 'রিডিং সেভ হয়েছে' : 'Readings Saved'}
          value={enteredCount}
          subtitle={isBn ? `${selectedMonth} মাসের জন্য` : `Recorded for ${selectedMonth}`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label={isBn ? 'লক করা ফ্ল্যাট' : 'Locked Flats'}
          value={lockedCount}
          subtitle={isBn ? 'বিল ইতিমধ্যে পরিশোধিত' : 'Bill already has payments'}
          icon={Lock}
          accent="amber"
        />
        <KpiCard
          label={isBn ? 'আনুমানিক বিল' : 'Estimated Bill'}
          value={formatMoney(totalEstimatedBill)}
          subtitle={`Rate ${formatMoney(ratePerUnit)} / unit`}
          icon={Zap}
          accent="blue"
        />
      </div>

      {/* Control Strip */}
      <Card>
        <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Building</Label>
            <select
              className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedBuildingId}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatEntityId('building', b.id)} · {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Metered Bill Type</Label>
            <select
              className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedBillTypeId}
              onChange={(e) => setSelectedBillTypeId(e.target.value)}
            >
              {billTypes.map((bt) => (
                <option key={bt.id} value={bt.id}>
                  {bt.name} ({formatMoney(bt.default_amount)}/unit)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Billing Month</Label>
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* High-Efficiency Spreadsheet Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Gauge className="h-5 w-5 text-primary" /> Month-End Readings: {selectedMonth}
            </CardTitle>
            <CardDescription className="text-xs">
              Showing active apartments with {selectedBillType?.name || 'Metered Utility'} assigned.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-xs">
            Standard Rate: {formatMoney(ratePerUnit)} / unit
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Floor</TableHead>
                <TableHead className="w-28">Unit</TableHead>
                <TableHead>Primary Tenant</TableHead>
                <TableHead className="text-right w-36">Previous Reading</TableHead>
                <TableHead className="w-44 text-right">Current Reading</TableHead>
                <TableHead className="text-right w-36">Units Consumed</TableHead>
                <TableHead className="text-right w-36">Estimated Bill</TableHead>
                <TableHead className="w-28 text-center">Meter Reset?</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingGrid ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-2 block">Loading meter readings...</span>
                  </TableCell>
                </TableRow>
              ) : gridData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-xs">
                    No active lease agreements found in this building with {selectedBillType?.name || 'metered utility'} enabled.
                  </TableCell>
                </TableRow>
              ) : (
                gridData.map((row, idx) => {
                  const prev = Number(row.previous_reading) || 0;
                  const curr = row.current_reading === '' ? '' : Number(row.current_reading);
                  const isInvalid = curr !== '' && !row.is_meter_reset && curr < prev;
                  const consumed = curr !== '' && !isInvalid ? (row.is_meter_reset ? curr : Math.max(0, curr - prev)) : 0;
                  const estCost = consumed * ratePerUnit;

                  return (
                    <TableRow key={row.unit_id} className={row.is_locked ? 'bg-muted/30' : ''}>
                      <TableCell className="font-medium text-xs text-muted-foreground">
                        Floor {row.floor_no}
                      </TableCell>
                      <TableCell className="font-bold text-xs text-foreground">
                        <div className="font-mono text-[10.5px] font-medium text-muted-foreground">
                          {formatEntityId('unit', row.unit_id)}
                          {row.reading_id ? ` · ${formatEntityId('meter', row.reading_id)}` : ''}
                        </div>
                        Unit {row.unit_no}
                      </TableCell>
                      <TableCell className="text-xs">{row.tenant_name}</TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {prev.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.is_locked ? (
                          <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground font-mono">
                            <Lock className="h-3 w-3" />
                            <span>{Number(row.current_reading).toFixed(2)}</span>
                          </div>
                        ) : (
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={row.current_reading}
                            onChange={(e) => handleCurrentReadingChange(idx, e.target.value)}
                            className={`h-8 text-right font-mono text-xs ${
                              isInvalid
                                ? 'border-destructive focus-visible:ring-destructive text-destructive'
                                : ''
                            }`}
                          />
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {isInvalid ? (
                          <Badge variant="destructive" className="text-[10px]">
                            Reading &lt; Prev
                          </Badge>
                        ) : (
                          <Badge
                            variant={consumed > 0 ? 'success' : 'outline'}
                            className="text-[11px] font-mono"
                          >
                            {consumed.toFixed(2)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs text-foreground">
                        {formatMoney(estCost)}
                      </TableCell>
                      <TableCell className="text-center">
                        {!row.is_locked && (
                          <Checkbox
                            checked={row.is_meter_reset}
                            onCheckedChange={(checked) => handleResetToggle(idx, !!checked)}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter className="py-3 border-t flex items-center justify-between text-xs text-muted-foreground">
          <span>Total Units: {gridData.length}</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" /> Auto-persists continuity
            </span>
            <Button
              size="sm"
              onClick={handleSaveAll}
              disabled={saving || gridData.length === 0}
              className="gap-2"
            >
              {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save All Readings
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
