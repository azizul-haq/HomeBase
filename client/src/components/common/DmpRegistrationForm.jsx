import React, { useState, useEffect } from 'react';
import api from '@/api/axios';
import { useWorkspaceLang } from '@/context/WorkspaceLangContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDate, getDocumentUrl } from '@/lib/utils';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Printer,
  Check,
} from 'lucide-react';

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDateStr(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Opens a clean A4 print window matching the official Dhaka Metropolitan Police (DMP)
 * 17-point Tenant Registration Form (ভাড়াটিয়া নিবন্ধন ফরম).
 */
export function printOfficialDmpForm({ tenant = {}, lease = null, familyMembers = [] }) {
  const dmp = (tenant?.dmp_registration_data && typeof tenant.dmp_registration_data === 'object')
    ? tenant.dmp_registration_data
    : {};

  const photoAbsUrl = tenant?.photo_url
    ? new URL(getDocumentUrl(tenant.photo_url), window.location.origin).href
    : '';

  const flatFloor = lease
    ? `Flat ${lease.unit_no}${lease.floor_label ? `, ${lease.floor_label}` : ''}`
    : tenant?.unit_no
      ? `Flat ${tenant.unit_no}`
      : dmp.flat_floor || '';

  const buildingName =
    lease?.building_name || tenant?.building_name || tenant?.applied_building_name || '';
  const buildingAddr =
    lease?.building_address || tenant?.building_address || tenant?.applied_building_address || '';

  const houseHolding = dmp.house_holding || buildingName || '';
  const roadNo = dmp.road_no || '';
  const areaName = dmp.area || buildingAddr || '';
  const postCode = dmp.post_code || '';

  const occupationLine = [tenant?.occupation, tenant?.workplace].filter(Boolean).join(' — ');
  const ownerName = tenant?.owner_name || dmp.current_landlord_name || '';
  const ownerPhone = tenant?.owner_phone || dmp.current_landlord_phone || '';
  const moveInDate = fmtDateStr(lease?.start_date || tenant?.lease_start || dmp.move_in_date);

  const members = Array.isArray(familyMembers) ? familyMembers : [];
  const paddedRows = Math.max(3, members.length);
  const memberRowsHtml = Array.from({ length: paddedRows })
    .map((_, idx) => {
      const m = members[idx];
      return `
        <tr>
          <td style="text-align:center;width:44px;">${idx + 1}</td>
          <td>${esc(m?.name || '')}${m?.relation ? ` (${esc(m.relation)})` : ''}</td>
          <td style="text-align:center;width:62px;">${esc(m?.age ?? '')}</td>
          <td style="width:140px;">${esc(m?.occupation || '')}</td>
          <td style="width:125px;">${esc(m?.phone || '')}</td>
        </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>ভাড়াটিয়া নিবন্ধন ফরম — ${esc(tenant?.full_name || 'DMP')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    @page { size: A4; margin: 12mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Hind Siliguri', sans-serif;
      color: #111827;
      font-size: 12.5px;
      line-height: 1.45;
      margin: 0;
      padding: 0;
      background: #fff;
    }
    .page { max-width: 780px; margin: 0 auto; }
    .top-grid {
      display: grid;
      grid-template-columns: 125px 1fr 220px;
      gap: 12px;
      align-items: start;
      margin-bottom: 12px;
    }
    .photo-box {
      width: 118px;
      height: 138px;
      border: 1.5px solid #1f2937;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 11px;
      color: #4b5563;
      overflow: hidden;
      padding: 4px;
    }
    .photo-box img { width: 100%; height: 100%; object-fit: cover; border-radius: 6px; }
    .center-head { text-align: center; padding-top: 2px; }
    .center-head h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.2px; }
    .center-head .sub-line {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-top: 4px;
      font-size: 12.5px;
    }
    .center-head .sub-line .dot {
      display: inline-block;
      min-width: 135px;
      border-bottom: 1px dotted #374151;
      text-align: left;
      padding: 0 4px;
      font-weight: 600;
    }
    .form-title {
      display: inline-block;
      margin-top: 8px;
      font-size: 16px;
      font-weight: 700;
      border-bottom: 2px double #111827;
      padding-bottom: 1px;
    }
    .addr-box {
      border: 1.5px solid #1f2937;
      border-radius: 10px;
      padding: 7px 10px;
      font-size: 11.5px;
    }
    .addr-row { display: flex; gap: 5px; margin-bottom: 3px; }
    .addr-row:last-child { margin-bottom: 0; }
    .addr-row .lbl { width: 64px; flex-shrink: 0; font-weight: 600; }
    .addr-row .val { flex: 1; border-bottom: 1px dotted #374151; min-height: 16px; }
    .field-row {
      display: flex;
      flex-wrap: nowrap;
      gap: 12px;
      margin-bottom: 6px;
      align-items: baseline;
    }
    .field { flex: 1; display: flex; align-items: baseline; gap: 5px; min-width: 0; }
    .field .lbl { white-space: nowrap; font-weight: 600; }
    .field .val {
      flex: 1;
      border-bottom: 1px dotted #374151;
      min-height: 17px;
      padding: 0 4px;
      font-weight: 500;
    }
    .section-indent { padding-left: 18px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 5px 0 8px 0;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #1f2937;
      padding: 4px 6px;
      height: 24px;
    }
    th { background: #f3f4f6; font-weight: 700; text-align: center; }
    .footer-sign {
      display: flex;
      justify-content: space-between;
      margin-top: 26px;
      padding-top: 6px;
    }
    .sign-line {
      width: 175px;
      border-top: 1px dotted #1f2937;
      text-align: center;
      padding-top: 3px;
      font-weight: 600;
    }
    .note {
      margin-top: 12px;
      font-size: 11.5px;
      font-weight: 600;
    }
    .no-print {
      text-align: right;
      margin-bottom: 10px;
    }
    .no-print button {
      background: #123B36;
      color: #fff;
      border: none;
      padding: 7px 16px;
      border-radius: 8px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="no-print">
      <button onclick="window.print()">প্রিন্ট / PDF সংরক্ষণ করুন</button>
    </div>

    <div class="top-grid">
      <div class="photo-box">
        ${photoAbsUrl ? `<img src="${esc(photoAbsUrl)}" alt="Photo" />` : 'ভাড়াটিয়ার এক কপি<br/>পাসপোর্ট সাইজ ছবি'}
      </div>

      <div class="center-head">
        <h1>ঢাকা মেট্রোপলিটন পুলিশ</h1>
        <div class="sub-line">
          <span>বিভাগ :</span>
          <span class="dot">${esc(dmp.police_division || '')}</span>
        </div>
        <div class="sub-line">
          <span>থানা :</span>
          <span class="dot">${esc(dmp.police_station || '')}</span>
        </div>
        <div class="form-title">ভাড়াটিয়া নিবন্ধন ফরম</div>
      </div>

      <div class="addr-box">
        <div class="addr-row"><span class="lbl">ফ্ল্যাট/তলা :</span><span class="val">${esc(flatFloor)}</span></div>
        <div class="addr-row"><span class="lbl">বাড়ী/হোল্ডিং :</span><span class="val">${esc(houseHolding)}</span></div>
        <div class="addr-row"><span class="lbl">রাস্তা :</span><span class="val">${esc(roadNo)}</span></div>
        <div class="addr-row"><span class="lbl">এলাকা :</span><span class="val">${esc(areaName)}</span></div>
        <div class="addr-row"><span class="lbl">পোস্ট কোড :</span><span class="val">${esc(postCode)}</span></div>
      </div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১. ভাড়াটিয়ার নাম :</span><span class="val">${esc(tenant?.full_name || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">২. পিতার নাম :</span><span class="val">${esc(tenant?.father_name || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৩. জন্ম তারিখ :</span><span class="val">${esc(fmtDateStr(dmp.date_of_birth))}</span></div>
      <div class="field"><span class="lbl">বৈবাহিক অবস্থা :</span><span class="val">${esc(dmp.marital_status || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৪. স্থায়ী ঠিকানা :</span><span class="val">${esc(tenant?.permanent_address || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৫. পেশা ও প্রতিষ্ঠান/কর্মস্থলের ঠিকানা :</span><span class="val">${esc(occupationLine)}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৬. ধর্ম :</span><span class="val">${esc(dmp.religion || '')}</span></div>
      <div class="field"><span class="lbl">শিক্ষাগত যোগ্যতা :</span><span class="val">${esc(dmp.education || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৭. মোবাইল নম্বর :</span><span class="val">${esc(tenant?.phone || '')}</span></div>
      <div class="field"><span class="lbl">ই-মেইল আইডি :</span><span class="val">${esc(tenant?.email || tenant?.portal_email || '')}</span></div>
    </div>
    <div class="field-row">
      <div class="field"><span class="lbl">৮. জাতীয় পরিচয়পত্র নম্বর :</span><span class="val">${esc(tenant?.nid_number || '')}</span></div>
      <div class="field"><span class="lbl">৯. পাসপোর্ট নম্বর (যদি থাকে) :</span><span class="val">${esc(dmp.passport_no || '')}</span></div>
    </div>

    <div class="field-row" style="margin-bottom:3px;">
      <div class="field"><span class="lbl">১০. জরুরি যোগাযোগ :</span></div>
    </div>
    <div class="section-indent">
      <div class="field-row">
        <div class="field"><span class="lbl">(ক) নাম :</span><span class="val">${esc(tenant?.emergency_contact_name || '')}</span></div>
        <div class="field"><span class="lbl">(খ) সম্পর্ক :</span><span class="val">${esc(tenant?.emergency_contact_relation || '')}</span></div>
      </div>
      <div class="field-row">
        <div class="field"><span class="lbl">(গ) ঠিকানা :</span><span class="val">${esc(dmp.emergency_contact_address || '')}</span></div>
        <div class="field"><span class="lbl">(ঘ) মোবাইল নম্বর :</span><span class="val">${esc(tenant?.emergency_contact_phone || '')}</span></div>
      </div>
    </div>

    <div class="field-row" style="margin-bottom:2px;">
      <div class="field"><span class="lbl">১১. পরিবার / মেসের সঙ্গীয় সদস্যদের বিবরণ :</span></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>ক্রঃ নং</th>
          <th>নাম ও সম্পর্ক</th>
          <th>বয়স</th>
          <th>পেশা</th>
          <th>মোবাইল নম্বর</th>
        </tr>
      </thead>
      <tbody>${memberRowsHtml}</tbody>
    </table>

    <div class="field-row">
      <div class="field"><span class="lbl">১২. গৃহকর্মীর নাম :</span><span class="val">${esc(dmp.housemaid_name || '')}</span></div>
      <div class="field"><span class="lbl">জাতীয় পরিচয়পত্র নং :</span><span class="val">${esc(dmp.housemaid_nid || '')}</span></div>
    </div>
    <div class="field-row section-indent">
      <div class="field"><span class="lbl">মোবাইল নম্বর :</span><span class="val">${esc(dmp.housemaid_phone || '')}</span></div>
      <div class="field"><span class="lbl">স্থায়ী ঠিকানা :</span><span class="val">${esc(dmp.housemaid_address || '')}</span></div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১৩. ড্রাইভারের নাম :</span><span class="val">${esc(dmp.driver_name || '')}</span></div>
      <div class="field"><span class="lbl">জাতীয় পরিচয়পত্র নং :</span><span class="val">${esc(dmp.driver_nid || '')}</span></div>
    </div>
    <div class="field-row section-indent">
      <div class="field"><span class="lbl">মোবাইল নম্বর :</span><span class="val">${esc(dmp.driver_phone || '')}</span></div>
      <div class="field"><span class="lbl">স্থায়ী ঠিকানা :</span><span class="val">${esc(dmp.driver_address || '')}</span></div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১৪. পূর্ববর্তী বাড়িওয়ালার নাম :</span><span class="val">${esc(dmp.prev_landlord_name || '')}</span></div>
      <div class="field"><span class="lbl">মোবাইল নম্বর :</span><span class="val">${esc(dmp.prev_landlord_phone || '')}</span></div>
    </div>
    <div class="field-row section-indent">
      <div class="field"><span class="lbl">ঠিকানা :</span><span class="val">${esc(dmp.prev_landlord_address || '')}</span></div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১৫. পূর্ববর্তী বাসা ছাড়ার কারণ :</span><span class="val">${esc(dmp.reason_for_leaving || '')}</span></div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১৬. বর্তমান বাড়িওয়ালার নাম :</span><span class="val">${esc(ownerName)}</span></div>
      <div class="field"><span class="lbl">মোবাইল নম্বর :</span><span class="val">${esc(ownerPhone)}</span></div>
    </div>

    <div class="field-row">
      <div class="field"><span class="lbl">১৭. বর্তমান বাড়িতে কোন তারিখ থেকে বসবাস :</span><span class="val">${esc(moveInDate)}</span></div>
    </div>

    <div class="footer-sign">
      <div class="sign-line">তারিখ : ${esc(fmtDateStr(new Date()))}</div>
      <div class="sign-line">ভাড়াটিয়ার স্বাক্ষর</div>
    </div>

    <div class="note">বিঃ দ্রঃ এই ফরমের একটি কপি বাড়ির মালিক অবশ্যই সংরক্ষণ করবেন।</div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=950');
  if (!win) {
    toast.error('Please allow pop-ups in your browser to print the DMP form.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function DmpRegistrationPanel({
  tenant,
  lease = null,
  familyMembers = [],
  canEdit = false,
  onSaved,
}) {
  const { isBn } = useWorkspaceLang();
  const dmp = (tenant?.dmp_registration_data && typeof tenant.dmp_registration_data === 'object')
    ? tenant.dmp_registration_data
    : {};

  const [editOpen, setEditOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    father_name: '',
    workplace: '',
    police_division: '',
    police_station: '',
    house_holding: '',
    road_no: '',
    area: '',
    post_code: '',
    date_of_birth: '',
    marital_status: 'Married',
    religion: 'Islam',
    education: '',
    passport_no: '',
    emergency_contact_address: '',
    housemaid_name: '',
    housemaid_nid: '',
    housemaid_phone: '',
    housemaid_address: '',
    driver_name: '',
    driver_nid: '',
    driver_phone: '',
    driver_address: '',
    prev_landlord_name: '',
    prev_landlord_phone: '',
    prev_landlord_address: '',
    reason_for_leaving: '',
  });

  useEffect(() => {
    const d = (tenant?.dmp_registration_data && typeof tenant.dmp_registration_data === 'object')
      ? tenant.dmp_registration_data
      : {};
    setForm({
      father_name: tenant?.father_name || '',
      workplace: tenant?.workplace || '',
      police_division: d.police_division || '',
      police_station: d.police_station || '',
      house_holding: d.house_holding || lease?.building_name || tenant?.building_name || '',
      road_no: d.road_no || '',
      area: d.area || lease?.building_address || tenant?.building_address || '',
      post_code: d.post_code || '',
      date_of_birth: d.date_of_birth || '',
      marital_status: d.marital_status || 'Married',
      religion: d.religion || 'Islam',
      education: d.education || '',
      passport_no: d.passport_no || '',
      emergency_contact_address: d.emergency_contact_address || '',
      housemaid_name: d.housemaid_name || '',
      housemaid_nid: d.housemaid_nid || '',
      housemaid_phone: d.housemaid_phone || '',
      housemaid_address: d.housemaid_address || '',
      driver_name: d.driver_name || '',
      driver_nid: d.driver_nid || '',
      driver_phone: d.driver_phone || '',
      driver_address: d.driver_address || '',
      prev_landlord_name: d.prev_landlord_name || '',
      prev_landlord_phone: d.prev_landlord_phone || '',
      prev_landlord_address: d.prev_landlord_address || '',
      reason_for_leaving: d.reason_for_leaving || '',
    });
  }, [tenant, lease]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { father_name, workplace, ...dmpPayload } = form;
      await api.patch('/portal/profile', {
        father_name: father_name.trim(),
        workplace: workplace.trim(),
        dmp_registration_data: dmpPayload,
      });
      toast.success(isBn ? 'DMP নিবন্ধন ফরম সংরক্ষণ হয়েছে' : 'DMP registration form saved');
      setEditOpen(false);
      setStep(1);
      if (onSaved) await onSaved();
    } catch (err) {
      toast.error(err.message || (isBn ? 'সংরক্ষণ করা যায়নি' : 'Could not save DMP form'));
    } finally {
      setSaving(false);
    }
  };

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const ownerName = tenant?.owner_name || dmp.current_landlord_name || '—';
  const ownerPhone = tenant?.owner_phone || dmp.current_landlord_phone || '—';
  const moveIn = lease?.start_date || tenant?.lease_start;

  return (
    <div className="space-y-4">
      {/* Header Bar with 1-Click Print Official DMP Form + Edit */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs px-5 py-3.5">
        <div>
          <h3 className="text-[15px] font-semibold text-[#0D1828]">
            {isBn ? 'ঢাকা মেট্রোপলিটন পুলিশ — ভাড়াটিয়া নিবন্ধন ফরম' : 'DMP Tenant Registration Form'}
          </h3>
          <p className="text-[12.5px] text-[#687282] mt-0.5">
            {isBn
              ? '১৭-পয়েন্ট অফিসিয়াল পুলিশ নিবন্ধন তথ্য ও প্রিন্টযোগ্য ফরম'
              : 'Official 17-point Bangladesh police tenant verification record'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setStep(1);
                setEditOpen(true);
              }}
              className="h-9 rounded-xl border-[#CBD5E1] bg-white text-[#0D1828] hover:bg-[#F8FAFC] gap-1.5 text-[13px] font-semibold"
            >
              <Pencil className="h-3.5 w-3.5 text-[#475565]" />
              {isBn ? 'তথ্য পূরণ / এডিট' : 'Update Form'}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => printOfficialDmpForm({ tenant, lease, familyMembers })}
            className="h-9 rounded-xl bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5 text-[13px] font-semibold"
          >
            <Printer className="h-3.5 w-3.5 text-[#5EEAD4]" />
            {isBn ? 'DMP ফরম প্রিন্ট / PDF' : 'Print DMP Form'}
          </Button>
        </div>
      </div>

      {/* Section 1: Personal & Police Station (Points 1-9) */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-[#E2E8F0]">
          <h4 className="text-[14px] font-semibold text-[#0D1828]">
            {isBn ? 'ব্যক্তিগত, কর্মস্থল ও থানা তথ্য (১–৯)' : 'Personal, Workplace & Station (1–9)'}
          </h4>
        </div>
        <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'পিতার নাম' : "Father's Name"}
            </dt>
            <dd className="text-[13.5px] font-medium text-[#0D1828] mt-1">
              {tenant?.father_name || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'জন্ম তারিখ ও বৈবাহিক অবস্থা' : 'DOB & Marital Status'}
            </dt>
            <dd className="text-[13.5px] font-medium text-[#0D1828] mt-1">
              {dmp.date_of_birth ? formatDate(dmp.date_of_birth) : '—'}
              {dmp.marital_status ? ` · ${dmp.marital_status}` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'ধর্ম ও শিক্ষাগত যোগ্যতা' : 'Religion & Education'}
            </dt>
            <dd className="text-[13.5px] font-medium text-[#0D1828] mt-1">
              {[dmp.religion, dmp.education].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'বিভাগ ও থানা' : 'Police Division & Thana'}
            </dt>
            <dd className="text-[13.5px] font-medium text-[#0D1828] mt-1">
              {[dmp.police_division, dmp.police_station].filter(Boolean).join(' · ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'পাসপোর্ট নম্বর' : 'Passport Number'}
            </dt>
            <dd className="text-[13.5px] font-mono font-medium text-[#0D1828] mt-1">
              {dmp.passport_no || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
              {isBn ? 'কর্মস্থলের ঠিকানা' : 'Workplace Address'}
            </dt>
            <dd className="text-[13.5px] font-medium text-[#0D1828] mt-1">
              {tenant?.workplace || '—'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Section 2: Household Staff & Previous / Current Landlord (Points 12-17) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E2E8F0]">
            <h4 className="text-[14px] font-semibold text-[#0D1828]">
              {isBn ? 'গৃহকর্মী ও ড্রাইভার (১২–১৩)' : 'Domestic Help & Driver (12–13)'}
            </h4>
          </div>
          <dl className="p-5 space-y-4">
            <div>
              <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                {isBn ? 'গৃহকর্মী' : 'Domestic Help / Housemaid'}
              </dt>
              <dd className="text-[13.5px] text-[#0D1828] mt-1">
                {dmp.housemaid_name ? (
                  <>
                    <span className="font-semibold">{dmp.housemaid_name}</span>
                    {dmp.housemaid_phone ? ` · ${dmp.housemaid_phone}` : ''}
                    {dmp.housemaid_nid ? ` · NID: ${dmp.housemaid_nid}` : ''}
                  </>
                ) : (
                  <span className="text-[#687282]">{isBn ? 'প্রযোজ্য নয়' : 'Not applicable'}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                {isBn ? 'ড্রাইভার' : 'Driver'}
              </dt>
              <dd className="text-[13.5px] text-[#0D1828] mt-1">
                {dmp.driver_name ? (
                  <>
                    <span className="font-semibold">{dmp.driver_name}</span>
                    {dmp.driver_phone ? ` · ${dmp.driver_phone}` : ''}
                    {dmp.driver_nid ? ` · NID: ${dmp.driver_nid}` : ''}
                  </>
                ) : (
                  <span className="text-[#687282]">{isBn ? 'প্রযোজ্য নয়' : 'Not applicable'}</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E2E8F0]">
            <h4 className="text-[14px] font-semibold text-[#0D1828]">
              {isBn ? 'পূর্ববর্তী ও বর্তমান বাড়িওয়ালা (১৪–১৭)' : 'Previous & Current Landlord (14–17)'}
            </h4>
          </div>
          <dl className="p-5 space-y-4">
            <div>
              <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                {isBn ? 'পূর্ববর্তী বাড়িওয়ালা' : 'Previous Landlord'}
              </dt>
              <dd className="text-[13.5px] text-[#0D1828] mt-1">
                {dmp.prev_landlord_name ? (
                  <>
                    <span className="font-semibold">{dmp.prev_landlord_name}</span>
                    {dmp.prev_landlord_phone ? ` · ${dmp.prev_landlord_phone}` : ''}
                    {dmp.reason_for_leaving ? (
                      <div className="text-[12.5px] text-[#687282] mt-0.5">
                        {isBn ? 'বাসা ছাড়ার কারণ:' : 'Reason:'} {dmp.reason_for_leaving}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <span className="text-[#687282]">—</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                {isBn ? 'বর্তমান বাড়িওয়ালা ও ওঠার তারিখ' : 'Current Landlord & Move-in'}
              </dt>
              <dd className="text-[13.5px] text-[#0D1828] mt-1">
                <span className="font-semibold">{ownerName}</span>
                {ownerPhone !== '—' ? ` · ${ownerPhone}` : ''}
                {moveIn ? ` · ${formatDate(moveIn)}` : ''}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* 3-Step Clean DMP Registration Editor Modal */}
      {canEdit && (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-w-xl rounded-2xl border-[#E2E8F0] p-0 overflow-hidden">
            <form onSubmit={handleSave}>
              <DialogHeader className="px-6 py-4 border-b border-[#E2E8F0]">
                <DialogTitle className="text-[16px] font-semibold text-[#0D1828]">
                  {isBn ? 'DMP ভাড়াটিয়া নিবন্ধন ফরম' : 'DMP Tenant Registration Form'}
                </DialogTitle>
                <DialogDescription className="text-[12.5px] text-[#687282]">
                  {step === 1
                    ? isBn
                      ? 'ধাপ ১/৩ — ব্যক্তিগত, কর্মস্থল ও থানার তথ্য'
                      : 'Step 1 of 3 — Personal, Workplace & Police Station'
                    : step === 2
                      ? isBn
                        ? 'ধাপ ২/৩ — গৃহকর্মী ও ড্রাইভার (থাকলে)'
                        : 'Step 2 of 3 — Domestic Help & Driver (Optional)'
                      : isBn
                        ? 'ধাপ ৩/৩ — পূর্ববর্তী বাড়িওয়ালা ও বাসার তথ্য (ঐচ্ছিক)'
                        : 'Step 3 of 3 — Previous Landlord & Address (Optional)'}
                </DialogDescription>

                {/* Stepper Indicators */}
                <div className="flex items-center gap-2 pt-2">
                  {[1, 2, 3].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStep(s)}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        s <= step ? 'bg-[#123B36]' : 'bg-[#E2E8F0]'
                      }`}
                    />
                  ))}
                </div>
              </DialogHeader>

              <div className="px-6 py-4 space-y-4 max-h-[60vh] overflow-y-auto text-[13px]">
                {step === 1 && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'পিতার নাম' : "Father's Name"}</Label>
                        <Input
                          value={form.father_name}
                          onChange={(e) => setField('father_name', e.target.value)}
                          placeholder={isBn ? 'পিতার পূর্ণ নাম' : "Father's full name"}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'জন্ম তারিখ' : 'Date of Birth'}</Label>
                        <Input
                          type="date"
                          value={form.date_of_birth}
                          onChange={(e) => setField('date_of_birth', e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'বৈবাহিক অবস্থা' : 'Marital Status'}</Label>
                        <Select
                          value={form.marital_status}
                          onValueChange={(v) => setField('marital_status', v)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Married">{isBn ? 'বিবাহিত' : 'Married'}</SelectItem>
                            <SelectItem value="Unmarried">{isBn ? 'অবিবাহিত' : 'Unmarried'}</SelectItem>
                            <SelectItem value="Other">{isBn ? 'অন্যান্য' : 'Other'}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'ধর্ম' : 'Religion'}</Label>
                        <Input
                          value={form.religion}
                          onChange={(e) => setField('religion', e.target.value)}
                          placeholder="Islam / Hinduism / ..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'শিক্ষাগত যোগ্যতা' : 'Education'}</Label>
                        <Input
                          value={form.education}
                          onChange={(e) => setField('education', e.target.value)}
                          placeholder="e.g. B.Sc in CSE"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'পাসপোর্ট নম্বর (যদি থাকে)' : 'Passport No (Optional)'}</Label>
                        <Input
                          value={form.passport_no}
                          onChange={(e) => setField('passport_no', e.target.value)}
                          placeholder="A01234567"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <Label>{isBn ? 'প্রতিষ্ঠান / কর্মস্থলের ঠিকানা' : 'Workplace Address'}</Label>
                        <Input
                          value={form.workplace}
                          onChange={(e) => setField('workplace', e.target.value)}
                          placeholder={isBn ? 'প্রতিষ্ঠানের নাম ও ঠিকানা' : 'Company name & office address'}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'পুলিশ বিভাগ' : 'Police Division'}</Label>
                        <Input
                          value={form.police_division}
                          onChange={(e) => setField('police_division', e.target.value)}
                          placeholder="e.g. Ramna / Uttara / Gulshan"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'থানা' : 'Thana / Police Station'}</Label>
                        <Input
                          value={form.police_station}
                          onChange={(e) => setField('police_station', e.target.value)}
                          placeholder="e.g. Dhanmondi"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'রাস্তা ও পোস্ট কোড' : 'Road No'}</Label>
                        <Input
                          value={form.road_no}
                          onChange={(e) => setField('road_no', e.target.value)}
                          placeholder="e.g. Road 6"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'পোস্ট কোড' : 'Post Code'}</Label>
                        <Input
                          value={form.post_code}
                          onChange={(e) => setField('post_code', e.target.value)}
                          placeholder="e.g. 1205"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <Label>{isBn ? 'জরুরি যোগাযোগের ঠিকানা' : 'Emergency Contact Address'}</Label>
                        <Input
                          value={form.emergency_contact_address}
                          onChange={(e) => setField('emergency_contact_address', e.target.value)}
                          placeholder={isBn ? 'জরুরি যোগাযোগকারীর ঠিকানা' : 'Address of emergency contact'}
                        />
                      </div>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                        {isBn ? '১২. গৃহকর্মীর তথ্য (যদি থাকে)' : '12. Domestic Help / Housemaid (Optional)'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          value={form.housemaid_name}
                          onChange={(e) => setField('housemaid_name', e.target.value)}
                          placeholder={isBn ? 'গৃহকর্মীর নাম' : 'Name'}
                        />
                        <Input
                          value={form.housemaid_nid}
                          onChange={(e) => setField('housemaid_nid', e.target.value)}
                          placeholder={isBn ? 'জাতীয় পরিচয়পত্র নং' : 'NID Number'}
                        />
                        <Input
                          value={form.housemaid_phone}
                          onChange={(e) => setField('housemaid_phone', e.target.value)}
                          placeholder={isBn ? 'মোবাইল নম্বর' : 'Phone'}
                        />
                        <Input
                          value={form.housemaid_address}
                          onChange={(e) => setField('housemaid_address', e.target.value)}
                          placeholder={isBn ? 'স্থায়ী ঠিকানা' : 'Permanent Address'}
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
                      <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                        {isBn ? '১৩. ড্রাইভারের তথ্য (যদি থাকে)' : '13. Driver (Optional)'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Input
                          value={form.driver_name}
                          onChange={(e) => setField('driver_name', e.target.value)}
                          placeholder={isBn ? 'ড্রাইভারের নাম' : 'Name'}
                        />
                        <Input
                          value={form.driver_nid}
                          onChange={(e) => setField('driver_nid', e.target.value)}
                          placeholder={isBn ? 'জাতীয় পরিচয়পত্র নং' : 'NID Number'}
                        />
                        <Input
                          value={form.driver_phone}
                          onChange={(e) => setField('driver_phone', e.target.value)}
                          placeholder={isBn ? 'মোবাইল নম্বর' : 'Phone'}
                        />
                        <Input
                          value={form.driver_address}
                          onChange={(e) => setField('driver_address', e.target.value)}
                          placeholder={isBn ? 'স্থায়ী ঠিকানা' : 'Permanent Address'}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-3.5">
                    <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#687282]">
                      {isBn ? '১৪–১৫. পূর্ববর্তী বাসার তথ্য (ঐচ্ছিক)' : '14–15. Previous Residence (Optional)'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'পূর্ববর্তী বাড়িওয়ালার নাম' : 'Previous Landlord Name'}</Label>
                        <Input
                          value={form.prev_landlord_name}
                          onChange={(e) => setField('prev_landlord_name', e.target.value)}
                          placeholder={isBn ? 'নাম' : 'Full name'}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}</Label>
                        <Input
                          value={form.prev_landlord_phone}
                          onChange={(e) => setField('prev_landlord_phone', e.target.value)}
                          placeholder="017XXXXXXXX"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isBn ? 'পূর্ববর্তী বাসার ঠিকানা' : 'Previous Address'}</Label>
                      <Input
                        value={form.prev_landlord_address}
                        onChange={(e) => setField('prev_landlord_address', e.target.value)}
                        placeholder={isBn ? 'বাসা, রোড ও এলাকা' : 'House, road, area'}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{isBn ? 'পূর্ববর্তী বাসা ছাড়ার কারণ' : 'Reason for Leaving Previous Home'}</Label>
                      <Textarea
                        rows={2}
                        value={form.reason_for_leaving}
                        onChange={(e) => setField('reason_for_leaving', e.target.value)}
                        placeholder={isBn ? 'যেমন: কর্মস্থলের কাছাকাছি বাসা পরিবর্তন' : 'e.g. Relocated closer to workplace'}
                      />
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="px-6 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between sm:justify-between gap-2">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep((s) => s - 1)}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> {isBn ? 'পূর্ববর্তী' : 'Back'}
                  </Button>
                ) : (
                  <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </Button>
                )}

                {step < 3 ? (
                  <Button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1"
                  >
                    {isBn ? 'পরবর্তী' : 'Next'} <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-[#123B36] hover:bg-[#194E47] text-white gap-1.5"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5 text-[#5EEAD4]" />
                    )}
                    {saving
                      ? isBn
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : isBn
                        ? 'ফরম সংরক্ষণ করুন'
                        : 'Save DMP Form'}
                  </Button>
                )}
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
