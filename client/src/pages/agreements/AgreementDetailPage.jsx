import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/context/AuthContext';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatMoney, formatEntityId, formatHumanLabel, getTodayDhaka } from '@/lib/utils';
import { toast } from 'sonner';
import {
  FileText,
  ArrowLeft,
  Home,
  Users,
  ShieldCheck,
  DollarSign,
  Calendar,
  Clock,
  Printer,
  Wrench,
  AlertTriangle,
  Receipt,
  PlusCircle,
  Zap,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Sliders,
  LogOut,
  Trash2,
  Download,
} from 'lucide-react';

export default function AgreementDetailPage() {
  const { id } = useParams();
  const { isBn } = useWorkspaceLang();
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);

  // Deposit Ledger State (AP-08)
  const [deposits, setDeposits] = useState(null);
  const [loadingDeposits, setLoadingDeposits] = useState(false);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [depositSubmitting, setDepositSubmitting] = useState(false);
  const [depositForm, setDepositForm] = useState({
    kind: 'SECURITY',
    txn: 'RECEIVED',
    amount: '',
    note: '',
    txn_date: getTodayDhaka(),
  });

  // Utility Bills State (AP-09)
  const [agreementBills, setAgreementBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billSubmitting, setBillSubmitting] = useState(false);
  const [editableBills, setEditableBills] = useState([]);

  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const canDeleteAgreement = user?.role === 'OWNER' || hasPermission('agreement.manage');
  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloadingAgreementPdf, setDownloadingAgreementPdf] = useState(false);
  const [downloadingSettlementPdf, setDownloadingSettlementPdf] = useState(false);

  const handleDownloadAgreementPdf = async () => {
    if (!agreement) return;
    try {
      setDownloadingAgreementPdf(true);
      const blob = await api.get(`/agreements/${agreement.id}/pdf`, {
        responseType: 'blob',
      });
      const code = formatEntityId('agreement', agreement.id);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Agreement-${code}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message || 'Failed to download Agreement PDF');
    } finally {
      setDownloadingAgreementPdf(false);
    }
  };

  const handleDownloadSettlementPdf = async () => {
    const targetId = agreement?.id || settlementSummary?.agreement_id || id;
    try {
      setDownloadingSettlementPdf(true);
      const blob = await api.get(`/agreements/${targetId}/settlement/pdf`, {
        responseType: 'blob',
      });
      const code = formatEntityId('agreement', targetId);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `MoveOut-Settlement-${code}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message || 'Failed to download Settlement PDF');
    } finally {
      setDownloadingSettlementPdf(false);
    }
  };

  const handleDeleteAgreement = async () => {
    setDeleting(true);
    try {
      await api.delete(`/agreements/${id}`);
      toast.success('Lease agreement deleted successfully');
      navigate('/agreements');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete agreement');
    } finally {
      setDeleting(false);
    }
  };

  // Lease Renewal State (AP-17)
  const [renewModalOpen, setRenewModalOpen] = useState(false);
  const [renewSubmitting, setRenewSubmitting] = useState(false);
  const [renewForm, setRenewForm] = useState({
    new_start_date: '',
    new_end_date: '',
    monthly_rent: '',
    annual_increment_percent: 0,
    carry_deposits: true,
  });

  // Move-Out Settlement State (AP-16)
  const [moveOutModalOpen, setMoveOutModalOpen] = useState(false);
  const [moveOutSubmitting, setMoveOutSubmitting] = useState(false);
  const [settlementResultOpen, setSettlementResultOpen] = useState(false);
  const [settlementSummary, setSettlementSummary] = useState(null);
  const [moveOutForm, setMoveOutForm] = useState({
    move_out_date: getTodayDhaka(),
    termination_reason: 'Lease ended / Tenant moving out',
    damages: [],
    create_make_ready: false,
  });

  const handleOpenRenewModal = () => {
    if (!agreement) return;
    const oldEnd = new Date(agreement.end_date);
    oldEnd.setDate(oldEnd.getDate() + 1);
    const startDate = getTodayDhaka(oldEnd);

    const d = new Date(`${startDate}T00:00:00Z`);
    d.setUTCFullYear(d.getUTCFullYear() + 1);
    d.setUTCDate(d.getUTCDate() - 1);
    const endDate = d.toISOString().split('T')[0];

    const inc = Number(agreement.annual_increment_percent) || 0;
    const calculatedRent = Math.round(Number(agreement.monthly_rent) * (1 + inc / 100) * 100) / 100;

    setRenewForm({
      new_start_date: startDate,
      new_end_date: endDate,
      monthly_rent: calculatedRent,
      annual_increment_percent: inc,
      carry_deposits: true,
    });
    setRenewModalOpen(true);
  };

  const handleRenewAgreement = async (e) => {
    e.preventDefault();
    try {
      setRenewSubmitting(true);
      const res = await api.post(`/agreements/${id}/renew`, renewForm);
      toast.success('Lease agreement renewed successfully!');
      setRenewModalOpen(false);
      const newAgId = res.data?.new_agreement?.id || res.data?.id;
      if (newAgId) {
        navigate(`/agreements/${newAgId}`);
      } else {
        fetchAgreement();
        fetchDeposits();
      }
    } catch (err) {
      console.error('Failed to renew agreement:', err);
      toast.error(err.response?.data?.message || 'Failed to renew agreement');
    } finally {
      setRenewSubmitting(false);
    }
  };

  const handleOpenMoveOutModal = () => {
    setMoveOutForm({
      move_out_date: getTodayDhaka(),
      termination_reason: 'Lease ended / Tenant moving out',
      damages: [],
      create_make_ready: false,
    });
    setMoveOutModalOpen(true);
  };

  const handleAddDamageItem = () => {
    setMoveOutForm((prev) => ({
      ...prev,
      damages: [...prev.damages, { description: '', amount: '' }],
    }));
  };

  const handleRemoveDamageItem = (idx) => {
    setMoveOutForm((prev) => ({
      ...prev,
      damages: prev.damages.filter((_, i) => i !== idx),
    }));
  };

  const handleDamageChange = (idx, field, val) => {
    setMoveOutForm((prev) => {
      const damages = [...prev.damages];
      damages[idx][field] = val;
      return { ...prev, damages };
    });
  };

  const handleExecuteMoveOut = async (e) => {
    e.preventDefault();
    try {
      setMoveOutSubmitting(true);
      const payload = {
        move_out_date: moveOutForm.move_out_date,
        termination_reason: moveOutForm.termination_reason,
        damages: moveOutForm.damages
          .filter((d) => d.description && Number(d.amount) > 0)
          .map((d) => ({ description: d.description, amount: Number(d.amount) })),
        create_make_ready: Boolean(moveOutForm.create_make_ready),
      };
      const res = await api.post(`/agreements/${id}/move-out`, payload);
      toast.success('Move-out settlement processed successfully');
      setMoveOutModalOpen(false);
      setSettlementSummary(res.data);
      setSettlementResultOpen(true);
      fetchAgreement();
      fetchDeposits();
    } catch (err) {
      console.error('Failed to execute move-out:', err);
      toast.error(err.response?.data?.message || 'Move-out failed');
    } finally {
      setMoveOutSubmitting(false);
    }
  };

  const fetchAgreement = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/agreements/${id}`);
      setAgreement(res.data);
    } catch (err) {
      console.error('Failed to load agreement:', err);
      toast.error('Failed to load agreement details');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeposits = async () => {
    try {
      setLoadingDeposits(true);
      const res = await api.get(`/agreements/${id}/deposits`);
      setDeposits(res.data);
    } catch (err) {
      console.error('Failed to load deposits:', err);
    } finally {
      setLoadingDeposits(false);
    }
  };

  const fetchBills = async () => {
    try {
      setLoadingBills(true);
      const res = await api.get(`/agreements/${id}/bills`);
      setAgreementBills(res.data);
    } catch (err) {
      console.error('Failed to load agreement bills:', err);
    } finally {
      setLoadingBills(false);
    }
  };

  useEffect(() => {
    fetchAgreement();
    fetchDeposits();
    fetchBills();
  }, [id]);

  // Open Manage Bills Dialog
  const handleOpenBillModal = () => {
    setEditableBills(
      agreementBills.map((b) => ({
        bill_type_id: b.bill_type_id,
        name: b.bill_name,
        calc: b.calc,
        default_amount: b.default_amount,
        is_assigned: b.is_assigned,
        override_amount: b.override_amount !== null && b.override_amount !== undefined ? b.override_amount : '',
      }))
    );
    setBillModalOpen(true);
  };

  const handleSaveBills = async (e) => {
    e.preventDefault();
    try {
      setBillSubmitting(true);
      const payload = {
        bills: editableBills
          .filter((b) => b.is_assigned)
          .map((b) => ({
            bill_type_id: b.bill_type_id,
            override_amount: b.override_amount !== '' && b.override_amount !== null ? Number(b.override_amount) : null,
          })),
      };

      await api.put(`/agreements/${id}/bills`, payload);
      toast.success('Assigned utility bills updated successfully');
      setBillModalOpen(false);
      fetchBills();
      fetchAgreement();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save utility bills';
      toast.error(msg);
    } finally {
      setBillSubmitting(false);
    }
  };

  // Submit Deposit Transaction
  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    const numAmt = Number(depositForm.amount);
    if (!numAmt || numAmt <= 0) {
      toast.error('Please enter a valid amount greater than zero');
      return;
    }

    try {
      setDepositSubmitting(true);
      await api.post(`/agreements/${id}/deposits`, {
        kind: depositForm.kind,
        txn: depositForm.txn,
        amount: numAmt,
        note: depositForm.note,
        txn_date: depositForm.txn_date,
      });

      toast.success(
        `${depositForm.kind === 'ADVANCE_RENT' ? 'Advance rent' : 'Security deposit'} ${depositForm.txn.toLowerCase()} recorded`
      );
      setDepositModalOpen(false);
      setDepositForm({
        kind: 'SECURITY',
        txn: 'RECEIVED',
        amount: '',
        note: '',
        txn_date: getTodayDhaka(),
      });
      fetchDeposits();
      fetchAgreement();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to record deposit transaction';
      toast.error(msg);
    } finally {
      setDepositSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!agreement) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-bold">Lease agreement not found</h3>
        <Button asChild variant="outline" className="mt-4 gap-2">
          <Link to="/agreements">
            <ArrowLeft className="h-4 w-4" /> Back to Agreements
          </Link>
        </Button>
      </div>
    );
  }

  const daysLeft = Number(agreement.days_until_expiry);
  const isExpiringSoon = agreement.status === 'ACTIVE' && daysLeft <= 30 && daysLeft >= 0;

  // Max refundable balance for current selection in modal
  const maxRefundable =
    depositForm.kind === 'ADVANCE_RENT'
      ? deposits?.summary?.advance_rent?.balance || 0
      : deposits?.summary?.security_deposit?.balance || 0;

  return (
    <div className="space-y-5">
      {/* Crisp White Agreement Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-xl border-[#E2E8F0] shrink-0"
          >
            <Link to="/agreements" aria-label={isBn ? 'চুক্তির তালিকায় ফিরুন' : 'Back to agreements'}>
              <ArrowLeft className="h-4 w-4 text-[#475569]" />
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-md bg-[#F1F5F9] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#0F766E] border border-[#E2E8F0]">
                {formatEntityId('agreement', agreement.id)}
              </span>
              <h2 className="text-[19px] sm:text-[20px] font-bold font-display text-[#0F172A] truncate">
                {isBn ? `ফ্ল্যাট ${agreement.unit_no}` : `Flat ${agreement.unit_no}`} ·{' '}
                {agreement.tenant_name}
              </h2>
              <Badge
                variant={
                  agreement.status === 'ACTIVE'
                    ? 'success'
                    : agreement.status === 'EXPIRED'
                    ? 'secondary'
                    : 'destructive'
                }
              >
                {agreement.status === 'ACTIVE'
                  ? isBn
                    ? 'সচল'
                    : 'Active'
                  : agreement.status === 'EXPIRED'
                    ? isBn
                      ? 'মেয়াদোত্তীর্ণ'
                      : 'Expired'
                    : agreement.status === 'TERMINATED'
                      ? isBn
                        ? 'সমাপ্ত'
                        : 'Ended'
                      : formatHumanLabel(agreement.status)}
              </Badge>
            </div>
            <p className="text-[12.5px] text-[#64748B] mt-1">
              {agreement.building_name ? `${agreement.building_name} · ` : ''}
              {formatDate(agreement.start_date)} → {formatDate(agreement.end_date)} ·{' '}
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {formatMoney(agreement.monthly_rent)}/{isBn ? 'মাস' : 'mo'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          {agreement.status === 'ACTIVE' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenMoveOutModal}
              className="h-9 rounded-xl gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" /> {isBn ? 'মুভ-আউট হিসাব' : 'Move-Out'}
            </Button>
          )}
          {agreement.status === 'TERMINATED' && (
            <Button
              variant="outline"
              size="sm"
              disabled={downloadingSettlementPdf}
              onClick={handleDownloadSettlementPdf}
              className="h-9 rounded-xl gap-1.5 border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Download className="h-3.5 w-3.5" />
              {downloadingSettlementPdf
                ? isBn
                  ? 'তৈরি হচ্ছে...'
                  : 'Generating...'
                : isBn
                  ? 'সেটেলমেন্ট PDF'
                  : 'Settlement PDF'}
            </Button>
          )}
          {(agreement.status === 'ACTIVE' || agreement.status === 'EXPIRED') && (
            <Button
              size="sm"
              onClick={handleOpenRenewModal}
              className="h-9 rounded-xl gap-1.5 bg-[#123B36] hover:bg-[#194E47] text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {isBn ? 'চুক্তি নবায়ন' : 'Renew Lease'}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={downloadingAgreementPdf}
            onClick={handleDownloadAgreementPdf}
            className="h-9 rounded-xl gap-1.5 border-[#E2E8F0]"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingAgreementPdf
              ? isBn
                ? 'তৈরি হচ্ছে...'
                : 'Generating...'
              : isBn
                ? 'চুক্তি PDF'
                : 'Agreement PDF'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-9 rounded-xl gap-1.5 border-[#E2E8F0]"
          >
            <Printer className="h-3.5 w-3.5" /> {isBn ? 'প্রিন্ট' : 'Print'}
          </Button>
          {canDeleteAgreement && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteAlertOpen(true)}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" /> Delete Agreement
            </Button>
          )}
        </div>
      </div>

      {/* Expiry Alert Banner */}
      {isExpiringSoon && (
        <Card className="border-amber-500/30 bg-amber-500/10">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <div>
                <h4 className="font-semibold text-sm text-amber-900 dark:text-amber-100">
                  Lease Expiring Soon ({daysLeft} days remaining)
                </h4>
                <p className="text-xs text-muted-foreground">
                  The lease contract for {agreement.tenant_name} will expire on {formatDate(agreement.end_date)}.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grid: 3 Main Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Card 1: Financial & Duration Terms */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" /> Financial Lease Terms
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b">
              <span className="text-muted-foreground">Monthly Rent</span>
              <span className="font-bold text-sm text-foreground">{formatMoney(agreement.monthly_rent)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b">
              <span className="text-muted-foreground">Service Charge</span>
              <span className="font-medium">{formatMoney(agreement.service_charge)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b">
              <span className="text-muted-foreground">Invoice Due Day</span>
              <span className="font-medium">Day {agreement.due_day} of each month</span>
            </div>
            <div className="flex justify-between py-1.5 border-b">
              <span className="text-muted-foreground">Grace Period</span>
              <span>{agreement.grace_days} Days</span>
            </div>
            <div className="flex justify-between py-1.5 border-b">
              <span className="text-muted-foreground">Late Fee Rule</span>
              <span>
                {agreement.late_fee_type === 'NONE'
                  ? 'No late fee'
                  : `${formatHumanLabel(agreement.late_fee_type)}: ${formatMoney(agreement.late_fee_value)}`}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-muted-foreground">Annual Increment</span>
              <span>{agreement.annual_increment_percent}% yearly</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Tenant & Apartment Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" /> Apartment & Tenant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="p-3 bg-muted/40 rounded-lg space-y-1">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground">Assigned Property</span>
              <p className="font-bold text-sm text-foreground">Unit {agreement.unit_no}</p>
              <p className="text-muted-foreground">{agreement.building_name} (Floor {agreement.floor_no})</p>
              <p className="text-muted-foreground">{agreement.building_address}</p>
            </div>

            <div className="p-3 bg-muted/40 rounded-lg space-y-1">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground">Primary Tenant</span>
              <p className="font-bold text-sm text-foreground">{agreement.tenant_name}</p>
              <p className="text-muted-foreground font-mono">{agreement.tenant_phone}</p>
              <div className="pt-1">
                <Button asChild variant="link" className="p-0 h-auto text-xs text-primary">
                  <Link to={`/tenants/${agreement.tenant_id}`}>View Tenant Dossier &rarr;</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Deposit Ledger Balances (AP-08 Integration) */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2 text-primary">
                <ShieldCheck className="h-5 w-5" /> Deposit Balances
              </CardTitle>
              <CardDescription className="text-xs">
                Derived from the immutable ledger.
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDepositModalOpen(true)}
              className="text-xs gap-1 border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Record
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            <div className="p-3 border rounded-lg bg-card space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Advance Rent Balance</span>
                <Badge variant="outline" className="text-[10px]">Auto-adjusts</Badge>
              </div>
              <div className="text-xl font-bold text-foreground">
                {formatMoney(deposits?.summary?.advance_rent?.balance ?? agreement.advance_balance ?? 0)}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Originally {agreement.advance_months} month(s) advance
              </p>
            </div>

            <div className="p-3 border rounded-lg bg-card space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Security Deposit Balance</span>
                <Badge variant="outline" className="text-[10px]">Held in Trust</Badge>
              </div>
              <div className="text-xl font-bold text-foreground">
                {formatMoney(deposits?.summary?.security_deposit?.balance ?? agreement.security_balance ?? 0)}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Refundable upon move-out settlement
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section for AP-08 and AP-09 */}
      <Tabs defaultValue="deposits" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="deposits" className="gap-2">
            <ShieldCheck className="h-4 w-4" /> Deposit Ledger
          </TabsTrigger>
          <TabsTrigger value="bills" className="gap-2">
            <Zap className="h-4 w-4" /> Utility Bills & Overrides
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Deposit Ledger (AP-08) */}
        <TabsContent value="deposits" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Deposit Transaction Ledger</h3>
              <p className="text-xs text-muted-foreground">
                Immutable audit trail of all advance rent and security deposit movements.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setDepositModalOpen(true)}
              className="gap-1.5"
            >
              <PlusCircle className="h-4 w-4" /> Record Deposit / Refund
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Note / Ref</TableHead>
                    <TableHead>Recorded By</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingDeposits ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : !deposits?.transactions || deposits.transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                        No deposit transactions recorded yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    deposits.transactions.map((txn) => {
                      const isAddition = txn.txn === 'RECEIVED';
                      const isRefund = txn.txn === 'REFUNDED';
                      const isAdjust = txn.txn === 'ADJUSTED';
                      const isDeduct = txn.txn === 'DEDUCTED';

                      return (
                        <TableRow key={txn.id}>
                          <TableCell className="font-mono text-xs">
                            {formatDate(txn.txn_date)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[11px]">
                              {txn.kind === 'ADVANCE_RENT' ? 'Advance Rent' : 'Security Deposit'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                isAddition
                                  ? 'success'
                                  : isRefund
                                  ? 'secondary'
                                  : isAdjust
                                  ? 'warning'
                                  : 'destructive'
                              }
                              className="text-[11px] gap-1"
                            >
                              {isAddition ? (
                                <ArrowDownLeft className="h-3 w-3" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3" />
                              )}
                              {formatHumanLabel(txn.txn)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-bold text-xs font-mono">
                            {formatMoney(txn.amount)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {txn.invoice_no ? `Invoice #${txn.invoice_no}: ` : ''}
                            {txn.note || '—'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {txn.created_by_name || 'System'}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Utility Bills & Overrides (AP-09) */}
        <TabsContent value="bills" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">Assigned Utility Bills & Rates</h3>
              <p className="text-xs text-muted-foreground">
                Configure utility categories billed each month and override catalog rates for this lease.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleOpenBillModal}
              className="gap-1.5"
            >
              <Sliders className="h-4 w-4" /> Manage Utility Bills
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill Name</TableHead>
                    <TableHead>Calculation Type</TableHead>
                    <TableHead className="text-right">Catalog Default Rate</TableHead>
                    <TableHead className="text-right">Agreement Override Rate</TableHead>
                    <TableHead className="text-right">Effective Rate</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingBills ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : agreementBills.filter((b) => b.is_assigned).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                        No utility bills assigned to this lease yet. Click &quot;Manage Utility Bills&quot; to assign categories.
                      </TableCell>
                    </TableRow>
                  ) : (
                    agreementBills
                      .filter((b) => b.is_assigned)
                      .map((b) => {
                        const hasOverride = b.override_amount !== null && b.override_amount !== undefined;
                        return (
                          <TableRow key={b.bill_type_id}>
                            <TableCell className="font-semibold text-xs flex items-center gap-2">
                              <Zap className="h-4 w-4 text-amber-500" />
                              {b.bill_name}
                              {b.is_system && (
                                <Badge variant="secondary" className="text-[10px] py-0">
                                  System
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[11px]">
                                {b.calc}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground font-mono">
                              {formatMoney(b.default_amount)}
                              {b.calc === 'METERED' && '/unit'}
                            </TableCell>
                            <TableCell className="text-right text-xs font-mono">
                              {hasOverride ? (
                                <span className="font-bold text-primary">
                                  {formatMoney(b.override_amount)}
                                  {b.calc === 'METERED' && '/unit'}
                                </span>
                              ) : (
                                <span className="text-muted-foreground italic">None (Default)</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right font-bold text-xs font-mono text-foreground">
                              {formatMoney(b.effective_rate)}
                              {b.calc === 'METERED' && '/unit'}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="success" className="text-[10px]">
                                Assigned
                              </Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal 1: Record Deposit / Refund (AP-08) */}
      <Dialog open={depositModalOpen} onOpenChange={setDepositModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <form onSubmit={handleDepositSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Record Deposit Transaction
              </DialogTitle>
              <DialogDescription className="text-xs">
                Record manual deposit additions or refunds against this lease agreement.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Deposit Kind</Label>
                  <select
                    className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={depositForm.kind}
                    onChange={(e) => setDepositForm({ ...depositForm, kind: e.target.value })}
                  >
                    <option value="SECURITY">Security Deposit</option>
                    <option value="ADVANCE_RENT">Advance Rent</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Transaction Type</Label>
                  <select
                    className="w-full flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={depositForm.txn}
                    onChange={(e) => setDepositForm({ ...depositForm, txn: e.target.value })}
                  >
                    <option value="RECEIVED">Deposit Received (+)</option>
                    <option value="REFUNDED">Deposit Refund (-)</option>
                  </select>
                </div>
              </div>

              {depositForm.txn === 'REFUNDED' && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-100 flex items-center justify-between text-xs">
                  <span>Available balance for refund:</span>
                  <span className="font-bold font-mono">{formatMoney(maxRefundable)}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount (৳)</Label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="e.g. 5000"
                    value={depositForm.amount}
                    onChange={(e) => setDepositForm({ ...depositForm, amount: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Transaction Date</Label>
                  <Input
                    type="date"
                    value={depositForm.txn_date}
                    onChange={(e) => setDepositForm({ ...depositForm, txn_date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Notes / Reason</Label>
                <Input
                  placeholder="e.g. Additional security deposit or partial return"
                  value={depositForm.note}
                  onChange={(e) => setDepositForm({ ...depositForm, note: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDepositModalOpen(false)}
                disabled={depositSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={depositSubmitting}>
                {depositSubmitting ? 'Recording...' : 'Submit Transaction'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal 2: Manage Utility Bills & Overrides (AP-09) */}
      <Dialog open={billModalOpen} onOpenChange={setBillModalOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <form onSubmit={handleSaveBills}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-500" /> Manage Assigned Utility Bills
              </DialogTitle>
              <DialogDescription className="text-xs">
                Enable utility bill categories for this lease and set optional custom override rates.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3 max-h-[60vh] overflow-y-auto">
              {editableBills.map((b, idx) => (
                <div
                  key={b.bill_type_id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={b.is_assigned}
                      onCheckedChange={(checked) => {
                        const updated = [...editableBills];
                        updated[idx].is_assigned = checked;
                        setEditableBills(updated);
                      }}
                    />
                    <div>
                      <p className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                        {b.name}
                        <Badge variant="outline" className="text-[10px]">
                          {b.calc}
                        </Badge>
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Default: {formatMoney(b.default_amount)}
                        {b.calc === 'METERED' && '/unit'}
                      </p>
                    </div>
                  </div>

                  {b.is_assigned && (
                    <div className="w-36 space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Override Rate (৳)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Leave for default"
                        className="h-8 text-xs font-mono"
                        value={b.override_amount}
                        onChange={(e) => {
                          const updated = [...editableBills];
                          updated[idx].override_amount = e.target.value;
                          setEditableBills(updated);
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBillModalOpen(false)}
                disabled={billSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={billSubmitting}>
                {billSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* RENEW AGREEMENT DIALOG (AP-17) */}
      <Dialog open={renewModalOpen} onOpenChange={setRenewModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" /> Renew Lease Agreement
            </DialogTitle>
            <DialogDescription>
              Extend lease contract for Unit {agreement.unit_no} &bull; {agreement.tenant_name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRenewAgreement} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="renew_start_date">New Start Date</Label>
                <Input
                  id="renew_start_date"
                  type="date"
                  required
                  value={renewForm.new_start_date}
                  onChange={(e) => setRenewForm({ ...renewForm, new_start_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="renew_end_date">New End Date</Label>
                <Input
                  id="renew_end_date"
                  type="date"
                  required
                  value={renewForm.new_end_date}
                  onChange={(e) => setRenewForm({ ...renewForm, new_end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="renew_rent">New Monthly Rent (৳)</Label>
                <Input
                  id="renew_rent"
                  type="number"
                  step="0.01"
                  required
                  value={renewForm.monthly_rent}
                  onChange={(e) => setRenewForm({ ...renewForm, monthly_rent: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="renew_inc">Annual Increment (%)</Label>
                <Input
                  id="renew_inc"
                  type="number"
                  step="0.1"
                  value={renewForm.annual_increment_percent}
                  onChange={(e) => {
                    const inc = Number(e.target.value) || 0;
                    const calculated = Math.round(Number(agreement.monthly_rent) * (1 + inc / 100) * 100) / 100;
                    setRenewForm({
                      ...renewForm,
                      annual_increment_percent: inc,
                      monthly_rent: calculated,
                    });
                  }}
                />
              </div>
            </div>

            <div className="p-3 bg-muted/40 rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Previous Rent:</span>
                <span className="font-mono">{formatMoney(agreement.monthly_rent)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Increment Applied:</span>
                <span className="font-semibold text-emerald-600">+{renewForm.annual_increment_percent}%</span>
              </div>
              <div className="flex justify-between pt-1 border-t">
                <span className="font-medium text-foreground">Updated Rent:</span>
                <span className="font-bold text-foreground font-mono">{formatMoney(renewForm.monthly_rent)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold">Carry Over Deposit Balances</Label>
                <p className="text-[11px] text-muted-foreground">
                  Transfer existing advance rent & security deposits to new lease ledger.
                </p>
              </div>
              <Switch
                checked={renewForm.carry_deposits}
                onCheckedChange={(checked) => setRenewForm({ ...renewForm, carry_deposits: checked })}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenewModalOpen(false)}
                disabled={renewSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={renewSubmitting} className="gap-1.5">
                {renewSubmitting ? 'Processing...' : 'Confirm & Renew Lease'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MOVE-OUT SETTLEMENT DIALOG (AP-16) */}
      <Dialog open={moveOutModalOpen} onOpenChange={setMoveOutModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <LogOut className="h-5 w-5" /> Move-Out & Final Settlement
            </DialogTitle>
            <DialogDescription>
              Execute formal lease termination, ledger adjustments, damages deduction, and return of deposits.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleExecuteMoveOut} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="move_out_date">Move-Out Date</Label>
                <Input
                  id="move_out_date"
                  type="date"
                  required
                  value={moveOutForm.move_out_date}
                  onChange={(e) => setMoveOutForm({ ...moveOutForm, move_out_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="termination_reason">Reason for Moving</Label>
                <Input
                  id="termination_reason"
                  placeholder="e.g. Relocating, Lease ended"
                  required
                  value={moveOutForm.termination_reason}
                  onChange={(e) => setMoveOutForm({ ...moveOutForm, termination_reason: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Damage & Repair Deductions</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddDamageItem}
                  className="h-7 text-xs gap-1"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Add Deduction
                </Button>
              </div>

              {moveOutForm.damages.length === 0 ? (
                <div className="p-3 border border-dashed rounded-md text-center text-xs text-muted-foreground">
                  No repair or damage deductions claimed.
                </div>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {moveOutForm.damages.map((d, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        placeholder="Damage description (e.g. wall repaint, broken lock)"
                        className="text-xs h-8 flex-1"
                        value={d.description}
                        onChange={(e) => handleDamageChange(idx, 'description', e.target.value)}
                      />
                      <Input
                        type="number"
                        min="0"
                        placeholder="Amount (৳)"
                        className="text-xs h-8 w-28 font-mono"
                        value={d.amount}
                        onChange={(e) => handleDamageChange(idx, 'amount', e.target.value)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleRemoveDamageItem(idx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 bg-muted/40 rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Advance Rent Balance:</span>
                <span className="font-mono text-emerald-600 font-semibold">
                  {formatMoney(deposits?.summary?.advance_rent?.balance || 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Security Deposit Balance:</span>
                <span className="font-mono text-emerald-600 font-semibold">
                  {formatMoney(deposits?.summary?.security_deposit?.balance || 0)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t text-[11px] text-muted-foreground">
                <span>Deduction Order:</span>
                <span>1. Advance &rarr; 2. Security &rarr; 3. Damages</span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] cursor-pointer text-xs">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#0F766E]"
                checked={Boolean(moveOutForm.create_make_ready)}
                onChange={(e) =>
                  setMoveOutForm({ ...moveOutForm, create_make_ready: e.target.checked })
                }
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-[#0F172A] block">
                  Create make-ready maintenance task &amp; set unit to Maintenance
                </span>
                <span className="text-[11px] text-[#475569] block">
                  Notifies maintenance staff with a turnaround job instead of marking the unit vacant immediately.
                </span>
              </div>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setMoveOutModalOpen(false)}
                disabled={moveOutSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={moveOutSubmitting}>
                {moveOutSubmitting ? 'Settling...' : 'Confirm Move-Out & Settle'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SETTLEMENT STATEMENT SUMMARY MODAL (AP-16) */}
      <Dialog open={settlementResultOpen} onOpenChange={setSettlementResultOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-emerald-600" /> Settlement Statement
            </DialogTitle>
            <DialogDescription>
              Move-out completed for Unit {settlementSummary?.unit_no} &bull; {settlementSummary?.tenant_name}
            </DialogDescription>
          </DialogHeader>

          {settlementSummary && (
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-muted/40 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Move-Out Date:</span>
                  <span>{formatDate(settlementSummary.move_out_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Initial Unpaid Dues:</span>
                  <span className="font-mono">{formatMoney(settlementSummary.summary.initial_dues)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Advance Applied to Dues:</span>
                  <span className="font-mono text-amber-600">
                    -{formatMoney(settlementSummary.summary.advance_dues_applied)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Security Applied to Dues:</span>
                  <span className="font-mono text-amber-600">
                    -{formatMoney(settlementSummary.summary.security_dues_applied)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Damages Deducted:</span>
                  <span className="font-mono text-destructive">
                    -{formatMoney(settlementSummary.summary.damages_deducted)}
                  </span>
                </div>
              </div>

              <div className="p-4 border rounded-lg bg-card">
                {Number(settlementSummary.summary.total_refund_to_tenant) > 0 ? (
                  <div className="text-center space-y-1">
                    <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wide">
                      Net Refund Due to Tenant
                    </span>
                    <h3 className="text-2xl font-bold font-mono text-emerald-600">
                      {formatMoney(settlementSummary.summary.total_refund_to_tenant)}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Security & advance balances refunded in ledger.
                    </p>
                  </div>
                ) : (
                  <div className="text-center space-y-1">
                    <span className="text-[11px] font-semibold text-destructive uppercase tracking-wide">
                      Remaining Amount Payable by Tenant
                    </span>
                    <h3 className="text-2xl font-bold font-mono text-destructive">
                      {formatMoney(settlementSummary.summary.total_payable_by_tenant)}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Outstanding invoice dues persist on tenant ledger.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-wrap items-center justify-between gap-2 sm:justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingSettlementPdf}
                onClick={handleDownloadSettlementPdf}
                className="gap-1.5 border-[#0F766E]/30 text-[#0F172A] hover:bg-[#F3F4F6]"
              >
                <Download className="h-4 w-4" />
                {downloadingSettlementPdf ? 'Generating...' : 'Download Settlement PDF'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
                <Printer className="h-4 w-4" /> Print
              </Button>
            </div>
            <Button size="sm" onClick={() => setSettlementResultOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lease Agreement?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this lease agreement for Unit <span className="font-semibold text-foreground">{agreement.unit_no}</span> ({agreement.tenant_name})?
              Agreements with generated invoices cannot be deleted (they must be terminated or moved-out). If deleted, the unit status will automatically revert to VACANT.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAgreement}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Agreement'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
