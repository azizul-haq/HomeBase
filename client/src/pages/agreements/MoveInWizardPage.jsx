import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import { formatMoney, formatEntityId, getTodayDhaka } from '@/lib/utils';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import {
  UserCheck,
  ArrowLeft,
  Home,
  Users,
  DollarSign,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ShieldCheck,
  Building2,
  Info,
} from 'lucide-react';

export default function MoveInWizardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isBn } = useWorkspaceLang();

  const preselectedUnitId = searchParams.get('unit_id') || '';
  const preselectedTenantId = searchParams.get('tenant_id') || '';

  const [step, setStep] = useState(1);
  const [vacantUnits, setVacantUnits] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Form State (Asia/Dhaka safe)
  const todayStr = getTodayDhaka();
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const nextYearDate = new Date(Date.UTC(ty + 1, tm - 1, td));
  const nextYearStr = nextYearDate.toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    unit_id: preselectedUnitId,
    tenant_id: preselectedTenantId,
    start_date: todayStr,
    end_date: nextYearStr,
    monthly_rent: 25000,
    service_charge: 2500,
    due_day: 10,
    grace_days: 3,
    late_fee_type: 'FIXED',
    late_fee_value: 500,
    annual_increment_percent: 5,
    advance_months: 1,
    security_deposit: 50000,
  });

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [stepError, setStepError] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoadingData(true);
        const [uRes, tRes] = await Promise.all([
          api.get('/units?status=VACANT&limit=100'),
          api.get('/tenants?limit=100'),
        ]);

        const loadedUnits = uRes.data || [];
        const loadedTenants = tRes.data || [];

        setVacantUnits(loadedUnits);
        setTenants(loadedTenants);

        // Preselect unit rent if preselectedUnitId exists
        if (preselectedUnitId) {
          let match = loadedUnits.find((u) => String(u.id) === String(preselectedUnitId));
          if (!match) {
            try {
              const directUnitRes = await api.get(`/units/${preselectedUnitId}`);
              if (directUnitRes.data) {
                match = directUnitRes.data;
                setVacantUnits((prev) => [match, ...prev]);
              }
            } catch (e) {
              console.warn('Could not fetch preselected unit:', e);
            }
          }
          if (match) {
            setFormData((prev) => ({
              ...prev,
              unit_id: String(match.id),
              monthly_rent: Number(match.base_rent) || prev.monthly_rent,
            }));
          }
        }

        // If preselected tenant is not in first 100, fetch directly
        if (preselectedTenantId) {
          const tenantMatch = loadedTenants.find((t) => String(t.id) === String(preselectedTenantId));
          if (!tenantMatch) {
            try {
              const directTenantRes = await api.get(`/tenants/${preselectedTenantId}`);
              if (directTenantRes.data) {
                setTenants((prev) => [directTenantRes.data, ...prev]);
              }
            } catch (e) {
              console.warn('Could not fetch preselected tenant details:', e);
            }
          }
          setFormData((prev) => ({
            ...prev,
            tenant_id: String(preselectedTenantId),
          }));
        }
      } catch (err) {
        console.error('Failed to load move-in prerequisites:', err);
        setError('Failed to load vacant units or tenants list. Please refresh.');
      } finally {
        setLoadingData(false);
      }
    }
    loadData();
  }, [preselectedUnitId, preselectedTenantId]);

  const selectedUnit = vacantUnits.find((u) => String(u.id) === String(formData.unit_id));
  const selectedTenant = tenants.find((t) => String(t.id) === String(formData.tenant_id));

  const handleUnitSelect = (unitId) => {
    const unit = vacantUnits.find((u) => String(u.id) === String(unitId));
    setFormData((prev) => ({
      ...prev,
      unit_id: unitId,
      monthly_rent: unit ? Number(unit.base_rent) : prev.monthly_rent,
    }));
  };

  const handleSetTermPreset = (months) => {
    const start = new Date(formData.start_date || new Date());
    const end = new Date(start);
    end.setMonth(end.getMonth() + months);
    setFormData((prev) => ({
      ...prev,
      end_date: end.toISOString().split('T')[0],
    }));
  };

  const validateStep3 = () => {
    setStepError('');
    if (!formData.start_date) {
      setStepError('Please enter a lease start date.');
      return false;
    }
    if (!formData.end_date) {
      setStepError('Please enter a lease end date.');
      return false;
    }
    if (new Date(formData.end_date) <= new Date(formData.start_date)) {
      setStepError('Lease end date must be strictly after the start date.');
      return false;
    }
    if (!formData.monthly_rent || Number(formData.monthly_rent) <= 0) {
      setStepError('Monthly rent must be greater than zero.');
      return false;
    }
    const dueDay = Number(formData.due_day);
    if (!dueDay || dueDay < 1 || dueDay > 28) {
      setStepError('Invoice due day must be between 1 and 28.');
      return false;
    }
    return true;
  };

  const handleGoToStep4 = () => {
    if (validateStep3()) {
      setStep(4);
    }
  };

  const handleExecuteMoveIn = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/agreements/move-in', {
        ...formData,
        unit_id: Number(formData.unit_id),
        tenant_id: Number(formData.tenant_id),
        monthly_rent: Number(formData.monthly_rent),
        service_charge: Number(formData.service_charge) || 0,
        due_day: Number(formData.due_day) || 10,
        grace_days: Number(formData.grace_days) || 0,
        late_fee_type: formData.late_fee_type || 'NONE',
        late_fee_value: formData.late_fee_type === 'NONE' ? 0 : Number(formData.late_fee_value) || 0,
        annual_increment_percent: Number(formData.annual_increment_percent) || 0,
        advance_months: Number(formData.advance_months) || 0,
        security_deposit: Number(formData.security_deposit) || 0,
      });

      setConfirmDialogOpen(false);
      navigate(`/agreements/${res.data.id}`);
    } catch (err) {
      const errMsg = err.errors?.length
        ? err.errors.map((x) => x.message).join('. ')
        : (err.message || 'Move-in execution failed. Please verify your entries.');
      setError(errMsg);
      setConfirmDialogOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const totalAdvance = (Number(formData.monthly_rent) || 0) * (Number(formData.advance_months) || 0);
  const totalDueAtMoveIn = totalAdvance + (Number(formData.security_deposit) || 0);

  // Group tenants: unassigned vs currently assigned
  const availableTenants = tenants.filter((t) => !t.active_agreement_id);
  const assignedTenants = tenants.filter((t) => !!t.active_agreement_id);

  const wizardSteps = [
    { num: 1, label: isBn ? 'ফ্ল্যাট নির্বাচন' : 'Select Flat', icon: Home },
    { num: 2, label: isBn ? 'ভাড়াটিয়া' : 'Select Tenant', icon: Users },
    { num: 3, label: isBn ? 'ভাড়া ও ডিপোজিট' : 'Rent & Deposit', icon: DollarSign },
    { num: 4, label: isBn ? 'নিশ্চিত করুন' : 'Confirm', icon: CheckCircle2 },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Crisp White Header */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-xl border-[#E2E8F0] shrink-0"
          >
            <Link to="/agreements" aria-label={isBn ? 'ফিরে যান' : 'Back'}>
              <ArrowLeft className="h-4 w-4 text-[#475569]" />
            </Link>
          </Button>
          <div>
            <h2 className="text-[19px] font-bold font-display text-[#0F172A]">
              {isBn ? 'নতুন মুভ-ইন সেটআপ' : 'New Move-In'}
            </h2>
            <p className="text-[#64748B] text-[12.5px]">
              {isBn
                ? 'খালি ফ্ল্যাট নির্বাচন করুন, ভাড়া ও সিকিউরিটি ডিপোজিট ঠিক করে চুক্তি চালু করুন।'
                : 'Pick a vacant flat, set rent and security deposit, and activate the lease.'}
            </p>
          </div>
        </div>

        {step >= 3 && (
          <div className="rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] px-3.5 py-2 text-right shrink-0">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0F766E]">
              {isBn ? 'মুভ-ইনে মোট জমা' : 'Total at Move-In'}
            </div>
            <div className="text-[16px] font-extrabold font-display text-[#123B36] tabular-nums">
              {formatMoney(totalDueAtMoveIn)}
            </div>
          </div>
        )}
      </div>

      {/* Preselected Context Banner */}
      {selectedTenant && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-teal-200 bg-teal-50/70 text-[13px] text-[#123B36]">
          <Info className="h-4 w-4 text-[#0F766E] shrink-0" />
          <span>
            {isBn ? 'নির্বাচিত ভাড়াটিয়া:' : 'Selected tenant:'}{' '}
            <strong>
              {selectedTenant.full_name} ({formatEntityId('tenant', selectedTenant.id)})
            </strong>
            {selectedTenant.phone ? ` · ${selectedTenant.phone}` : ''}
          </span>
        </div>
      )}

      {/* Connected 4-Step Visual Progress Stepper */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5">
        <div className="grid grid-cols-4 gap-2 relative">
          {wizardSteps.map((s, idx) => {
            const isCurrent = step === s.num;
            const isCompleted = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                disabled={!isCompleted}
                onClick={() => isCompleted && setStep(s.num)}
                className={`relative flex flex-col items-center text-center gap-2 group ${
                  isCompleted ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Connector line */}
                {idx < wizardSteps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`hidden sm:block absolute top-4 left-[calc(50%+18px)] right-[calc(-50%+18px)] h-[2px] ${
                      step > s.num ? 'bg-emerald-500' : 'bg-[#E2E8F0]'
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 h-8 w-8 rounded-full flex items-center justify-center text-[13px] font-bold transition-colors ${
                    isCurrent
                      ? 'bg-[#123B36] text-white ring-4 ring-[#CCFBF1]'
                      : isCompleted
                        ? 'bg-emerald-500 text-white group-hover:bg-emerald-600'
                        : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : s.num}
                </span>
                <span
                  className={`text-[12px] sm:text-[12.5px] font-semibold leading-tight ${
                    isCurrent
                      ? 'text-[#0F172A]'
                      : isCompleted
                        ? 'text-emerald-700'
                        : 'text-[#64748B]'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-[13.5px] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Select Vacant Unit */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" /> Step 1: Select Vacant Apartment
            </CardTitle>
            <CardDescription>
              Choose from available vacant units ready for lease assignment.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loadingData ? (
              <div className="space-y-2">
                <div className="h-9 w-full rounded bg-muted animate-pulse" />
                <div className="h-20 w-full rounded bg-muted animate-pulse" />
              </div>
            ) : vacantUnits.length === 0 ? (
              <div className="text-center py-8 border border-dashed rounded-lg space-y-2">
                <Home className="h-8 w-8 text-muted-foreground mx-auto mb-1" />
                <p className="font-semibold text-sm">No vacant units available</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  All units in your properties are currently occupied or under maintenance. You can vacate a unit or create a new unit first.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-2">
                  <Link to="/units">View & Manage Units</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Available Vacant Units ({vacantUnits.length})</Label>
                  <Select
                    value={formData.unit_id ? String(formData.unit_id) : undefined}
                    onValueChange={handleUnitSelect}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a vacant unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {vacantUnits.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          {formatEntityId('unit', u.id)} · Unit {u.unit_no} &bull; {u.building_name} (Floor {u.floor_no}) &bull; {formatMoney(u.base_rent)}/mo
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedUnit && (
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-primary text-base">
                          {formatEntityId('unit', selectedUnit.id)} · Unit {selectedUnit.unit_no}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {selectedUnit.building_name} &bull; Floor {selectedUnit.floor_no} {selectedUnit.floor_label ? `(${selectedUnit.floor_label})` : ''}
                        </p>
                      </div>
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                        Vacant
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/50 text-xs text-muted-foreground">
                      <div>Bedrooms: <span className="font-semibold text-foreground">{selectedUnit.bedrooms || '—'}</span></div>
                      <div>Bathrooms: <span className="font-semibold text-foreground">{selectedUnit.bathrooms || '—'}</span></div>
                      <div>Area: <span className="font-semibold text-foreground">{selectedUnit.area_sqft ? `${selectedUnit.area_sqft} sqft` : '—'}</span></div>
                      <div>Base Rent: <span className="font-semibold text-foreground">{formatMoney(selectedUnit.base_rent)}</span></div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button
              onClick={() => setStep(2)}
              disabled={!formData.unit_id}
              className="gap-2"
            >
              Next: Select Tenant <ChevronRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 2: Select Tenant */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" /> Step 2: Select Primary Tenant
            </CardTitle>
            <CardDescription>
              Assign the primary resident responsible for the rental contract and automated bills.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label>Choose Tenant</Label>
                <Link to="/tenants/new" className="text-xs text-primary font-medium hover:underline">
                  + Register New Tenant
                </Link>
              </div>

              <Select
                value={formData.tenant_id ? String(formData.tenant_id) : undefined}
                onValueChange={(val) => setFormData((prev) => ({ ...prev, tenant_id: val }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a tenant from directory" />
                </SelectTrigger>
                <SelectContent>
                  {availableTenants.length > 0 && (
                    <>
                      <div className="px-2 py-1 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        Available (No Active Unit)
                      </div>
                      {availableTenants.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {formatEntityId('tenant', t.id)} · {t.full_name} ({t.phone}) {t.nid_verified ? '✓ Verified' : ''}
                        </SelectItem>
                      ))}
                    </>
                  )}

                  {assignedTenants.length > 0 && (
                    <>
                      <div className="px-2 py-1 text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-1 border-t">
                        Currently Assigned
                      </div>
                      {assignedTenants.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {formatEntityId('tenant', t.id)} · {t.full_name} ({t.phone}) • Unit {t.unit_no || 'Occupied'}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedTenant && (
              <div className="p-4 bg-muted/40 border rounded-lg space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-foreground text-sm">
                      {formatEntityId('tenant', selectedTenant.id)} · {selectedTenant.full_name}
                    </h4>
                    <p className="text-xs text-muted-foreground font-mono">{selectedTenant.phone}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant={selectedTenant.nid_verified ? 'success' : 'secondary'} className="text-[10px]">
                      {selectedTenant.nid_verified ? 'NID Verified' : 'NID Pending'}
                    </Badge>
                    {selectedTenant.active_agreement_id ? (
                      <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 bg-amber-500/10">
                        In Unit {selectedTenant.unit_no}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                        Ready for Lease
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/50">
                  <div>Email: <span className="text-foreground">{selectedTenant.email || 'None'}</span></div>
                  <div>Occupation: <span className="text-foreground">{selectedTenant.occupation || '—'}</span></div>
                  <div>NID: <span className="font-mono text-foreground">{selectedTenant.nid_number || '—'}</span></div>
                  <div>Family: <span className="text-foreground">{selectedTenant.family_count ? `${selectedTenant.family_count} members` : 'None'}</span></div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              onClick={() => setStep(3)}
              disabled={!formData.tenant_id}
              className="gap-2"
            >
              Next: Financial Terms <ChevronRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 3: Lease Financial Terms */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" /> Step 3: Lease Terms & Deposit Setup
            </CardTitle>
            <CardDescription>
              Configure the contract dates, monthly rent, deposits, and billing rules.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stepError && (
              <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{stepError}</span>
              </div>
            )}

            {/* Contract Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="start_date" className="text-xs">Lease Start Date</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, start_date: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label htmlFor="end_date" className="text-xs">Lease End Date</Label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleSetTermPreset(6)}
                      className="text-[10px] text-primary hover:underline"
                    >
                      +6m
                    </button>
                    <span className="text-muted-foreground text-[10px]">&bull;</span>
                    <button
                      type="button"
                      onClick={() => handleSetTermPreset(12)}
                      className="text-[10px] text-primary hover:underline"
                    >
                      +1y
                    </button>
                    <span className="text-muted-foreground text-[10px]">&bull;</span>
                    <button
                      type="button"
                      onClick={() => handleSetTermPreset(24)}
                      className="text-[10px] text-primary hover:underline"
                    >
                      +2y
                    </button>
                  </div>
                </div>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData((prev) => ({ ...prev, end_date: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Monthly Financials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rent" className="text-xs">Monthly Rent (৳)</Label>
                <Input
                  id="rent"
                  type="number"
                  min="1"
                  value={formData.monthly_rent}
                  onChange={(e) => setFormData((prev) => ({ ...prev, monthly_rent: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="service_charge" className="text-xs">Monthly Service Charge (৳)</Label>
                <Input
                  id="service_charge"
                  type="number"
                  min="0"
                  value={formData.service_charge}
                  onChange={(e) => setFormData((prev) => ({ ...prev, service_charge: e.target.value }))}
                />
              </div>
            </div>

            {/* Invoicing Schedule & Increment */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="due_day" className="text-xs">Invoice Due Day (1 - 28)</Label>
                <Input
                  id="due_day"
                  type="number"
                  min="1"
                  max="28"
                  value={formData.due_day}
                  onChange={(e) => setFormData((prev) => ({ ...prev, due_day: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="grace" className="text-xs">Grace Period (Days)</Label>
                <Input
                  id="grace"
                  type="number"
                  min="0"
                  value={formData.grace_days}
                  onChange={(e) => setFormData((prev) => ({ ...prev, grace_days: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="annual_increment" className="text-xs">Annual Increment (%)</Label>
                <Input
                  id="annual_increment"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.annual_increment_percent}
                  onChange={(e) => setFormData((prev) => ({ ...prev, annual_increment_percent: e.target.value }))}
                />
              </div>
            </div>

            {/* Late Fee Setting */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/20">
              <div className="space-y-1.5">
                <Label className="text-xs">Late Fee Policy</Label>
                <Select
                  value={formData.late_fee_type}
                  onValueChange={(val) => setFormData((prev) => ({ ...prev, late_fee_type: val }))}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Late fee type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No Late Fee</SelectItem>
                    <SelectItem value="FIXED">Fixed Amount (৳)</SelectItem>
                    <SelectItem value="PERCENT">Percentage (%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.late_fee_type !== 'NONE' && (
                <div className="space-y-1.5">
                  <Label htmlFor="late_fee_val" className="text-xs">
                    {formData.late_fee_type === 'FIXED' ? 'Fee Amount (৳)' : 'Fee Percentage (%)'}
                  </Label>
                  <Input
                    id="late_fee_val"
                    type="number"
                    min="0"
                    value={formData.late_fee_value}
                    onChange={(e) => setFormData((prev) => ({ ...prev, late_fee_value: e.target.value }))}
                    className="h-9"
                  />
                </div>
              )}
            </div>

            {/* Deposits & Advances */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="advance_months" className="text-xs">Advance Rent (Months)</Label>
                <Input
                  id="advance_months"
                  type="number"
                  min="0"
                  max="12"
                  value={formData.advance_months}
                  onChange={(e) => setFormData((prev) => ({ ...prev, advance_months: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">
                  Advance Rent Ledger Amount: <strong>{formatMoney(totalAdvance)}</strong>
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sec_dep" className="text-xs">Security Deposit (৳)</Label>
                <Input
                  id="sec_dep"
                  type="number"
                  min="0"
                  value={formData.security_deposit}
                  onChange={(e) => setFormData((prev) => ({ ...prev, security_deposit: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">
                  Refundable Security Balance
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={handleGoToStep4} className="gap-2">
              Review Move-In <ChevronRight className="h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 4: Summary & Confirm */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Step 4: Review & Confirm Move-In
            </CardTitle>
            <CardDescription>
              Verify lease parameters before executing the atomic transaction.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 border rounded-lg bg-card space-y-1">
                <span className="font-semibold text-muted-foreground uppercase text-[10px] flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-primary" /> Apartment Unit
                </span>
                <p className="font-bold text-sm text-foreground">Unit {selectedUnit?.unit_no}</p>
                <p className="text-muted-foreground">{selectedUnit?.building_name} &bull; Floor {selectedUnit?.floor_no}</p>
              </div>

              <div className="p-3 border rounded-lg bg-card space-y-1">
                <span className="font-semibold text-muted-foreground uppercase text-[10px] flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-primary" /> Primary Tenant
                </span>
                <p className="font-bold text-sm text-foreground">{selectedTenant?.full_name}</p>
                <p className="text-muted-foreground">{selectedTenant?.phone} {selectedTenant?.email ? `• ${selectedTenant.email}` : ''}</p>
              </div>
            </div>

            <div className="p-4 border rounded-lg bg-muted/20 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Contract Term</span>
                <span className="font-medium">{formData.start_date} &rarr; {formData.end_date}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Monthly Rent</span>
                <span className="font-bold">{formatMoney(formData.monthly_rent)}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Monthly Service Charge</span>
                <span>{formatMoney(formData.service_charge)}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Due Day & Grace</span>
                <span>Day {formData.due_day} of month (+{formData.grace_days} grace days)</span>
              </div>
              {Number(formData.annual_increment_percent) > 0 && (
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Annual Rent Increment</span>
                  <span>+{formData.annual_increment_percent}% yearly</span>
                </div>
              )}
              {formData.late_fee_type !== 'NONE' && (
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Late Fee</span>
                  <span>{formData.late_fee_type === 'FIXED' ? `৳${formData.late_fee_value}` : `${formData.late_fee_value}%`}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b text-emerald-700 dark:text-emerald-400">
                <span>Advance Rent ({formData.advance_months} months)</span>
                <span className="font-bold">{formatMoney(totalAdvance)}</span>
              </div>
              <div className="flex justify-between py-1 border-b text-emerald-700 dark:text-emerald-400">
                <span>Security Deposit</span>
                <span className="font-bold">{formatMoney(formData.security_deposit)}</span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-bold text-foreground">
                <span>Total Collected on Move-In</span>
                <span>{formatMoney(totalDueAtMoveIn)}</span>
              </div>
            </div>

            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>
                By committing, unit <strong>{selectedUnit?.unit_no}</strong> will be set to <strong>OCCUPIED</strong>, an active agreement will be created, and upfront deposits will be posted to the deposit ledger.
              </span>
            </div>
          </CardContent>

          <CardFooter className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(3)}>
              Back
            </Button>
            <Button
              onClick={() => setConfirmDialogOpen(true)}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <UserCheck className="h-4 w-4" /> Confirm &amp; Start Move-In
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Tenant Move-In?</DialogTitle>
            <DialogDescription>
              Are you sure you want to move <strong>{selectedTenant?.full_name}</strong> into{' '}
              <strong>Unit {selectedUnit?.unit_no}</strong>? This marks the unit as Occupied and records <strong>{formatMoney(totalDueAtMoveIn)}</strong> into the deposit ledger.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="p-3 text-xs bg-destructive/15 text-destructive border border-destructive/20 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter className="flex gap-2 justify-end mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleExecuteMoveIn}
              disabled={submitting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Committing...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Complete Move-In</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
