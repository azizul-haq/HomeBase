import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '@/api/axios';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowRight, Check, Clock, KeyRound, Mail, MapPin } from 'lucide-react';

const CONTACT_COPY = {
  en: {
    title: 'Request Setup or Contact Us',
    sub: 'Share a few details about your building. Our Dhaka onboarding team will reach out to help you get started.',
    hoursTitle: 'Onboarding Hours',
    hoursValue: 'Saturday – Thursday · 10:00 AM – 7:00 PM (Asia/Dhaka)',
    locationTitle: 'Location',
    locationValue: 'Dhaka, Bangladesh',
    emailTitle: 'Email',
    emailValue: 'onboarding@homebase.com.bd',
    quickLinksTitle: 'Quick Links',
    residentLink: 'Are you a resident? Join with Building Code',
    existingLink: 'Already have an account? Sign In',
    formTitle: 'Tell us about your building',
    nameLabel: 'Full Name *',
    namePlaceholder: 'e.g. Azizul Haq',
    phoneLabel: 'Phone Number *',
    phonePlaceholder: 'e.g. 01711-000000',
    emailLabel: 'Email (optional)',
    emailPlaceholder: 'you@example.com',
    buildingLabel: 'Building Name (optional)',
    buildingPlaceholder: 'e.g. Subash Villa',
    cityLabel: 'City / Area (optional)',
    cityPlaceholder: 'e.g. Mirpur, Dhaka',
    unitsLabel: 'Estimated Flats (optional)',
    unitsPlaceholder: 'e.g. 18 flats',
    planLabel: 'Preferred Plan',
    cycleLabel: 'Billing Cycle',
    notesLabel: 'Notes (optional)',
    notesPlaceholder: 'Any questions or preferred time to call...',
    submitBtn: 'Submit Setup Request',
    submittingBtn: 'Submitting...',
    successTitle: 'Your setup request is saved',
    successSub: 'Our team will contact you shortly on your phone number.',
    refLabel: 'Reference Code:',
    anotherBtn: 'Send Another Request',
  },
  bn: {
    title: 'সেটআপ অনুরোধ বা যোগাযোগ করুন',
    sub: 'আপনার ভবনের কিছু তথ্য দিন। আমাদের ঢাকা টিম আপনার সাথে যোগাযোগ করে শুরু করতে সাহায্য করবে।',
    hoursTitle: 'যোগাযোগের সময়',
    hoursValue: 'শনি – বৃহস্পতি · সকাল ১০:০০ – সন্ধ্যা ৭:০০ (বাংলাদেশ সময়)',
    locationTitle: 'অবস্থান',
    locationValue: 'ঢাকা, বাংলাদেশ',
    emailTitle: 'ইমেইল',
    emailValue: 'onboarding@homebase.com.bd',
    quickLinksTitle: 'দ্রুত লিংক',
    residentLink: 'আপনি কি ভাড়াটিয়া? ভবন কোড দিয়ে যুক্ত হন',
    existingLink: 'আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন',
    formTitle: 'আপনার ভবন সম্পর্কে জানান',
    nameLabel: 'আপনার পূর্ণ নাম *',
    namePlaceholder: 'যেমন: আজিজুল হক',
    phoneLabel: 'ফোন নম্বর *',
    phonePlaceholder: 'যেমন: 01711-000000',
    emailLabel: 'ইমেইল (ঐচ্ছিক)',
    emailPlaceholder: 'you@example.com',
    buildingLabel: 'ভবনের নাম (ঐচ্ছিক)',
    buildingPlaceholder: 'যেমন: সুবাস ভিলা',
    cityLabel: 'শহর / এলাকা (ঐচ্ছিক)',
    cityPlaceholder: 'যেমন: মিরপুর, ঢাকা',
    unitsLabel: 'ফ্ল্যাট সংখ্যা (ঐচ্ছিক)',
    unitsPlaceholder: 'যেমন: ১৮টি ফ্ল্যাট',
    planLabel: 'পছন্দের প্যাকেজ',
    cycleLabel: 'বিলিং চক্র',
    notesLabel: 'অতিরিক্ত তথ্য (ঐচ্ছিক)',
    notesPlaceholder: 'কোনো প্রশ্ন বা কল করার সুবিধাজনক সময়...',
    submitBtn: 'অনুরোধ পাঠান',
    submittingBtn: 'পাঠানো হচ্ছে...',
    successTitle: 'আপনার অনুরোধ সংরক্ষিত হয়েছে',
    successSub: 'আমাদের টিম শীঘ্রই আপনার ফোন নম্বরে যোগাযোগ করবে।',
    refLabel: 'রেফারেন্স কোড:',
    anotherBtn: 'আরেকটি অনুরোধ পাঠান',
  },
};

export default function ContactPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = CONTACT_COPY[lang];

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    building_name: '',
    city: '',
    estimated_units: '',
    plan_slug: 'growth',
    billing_cycle: 'YEARLY',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/public/setup-inquiries', {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        building_name: form.building_name.trim(),
        city: form.city.trim(),
        estimated_units: form.estimated_units.trim(),
        plan_slug: form.plan_slug,
        billing_cycle: form.billing_cycle,
        notes: form.notes.trim(),
      });
      setReceipt(res?.data || { inquiry_code: 'INQ' });
    } catch (err) {
      setError(err.message || 'Could not submit inquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setReceipt(null);
    setError('');
    setForm({
      full_name: '',
      phone: '',
      email: '',
      building_name: '',
      city: '',
      estimated_units: '',
      plan_slug: 'growth',
      billing_cycle: 'YEARLY',
      notes: '',
    });
  };

  return (
    <div className="bg-white py-16 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Info Column */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-3">
            <h1 className="text-[32px] sm:text-[38px] font-bold tracking-tight text-[#0F172A] leading-tight">
              {t.title}
            </h1>
            <p className="text-[15.5px] text-[#475569] leading-relaxed">{t.sub}</p>
          </div>

          <div className="space-y-5 pt-2 border-t border-[#E2E8F0]">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13.5px] font-semibold text-[#0F172A]">{t.hoursTitle}</div>
                <div className="text-[14px] text-[#475569]">{t.hoursValue}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13.5px] font-semibold text-[#0F172A]">
                  {t.locationTitle}
                </div>
                <div className="text-[14px] text-[#475569]">{t.locationValue}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-[#147A6E] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13.5px] font-semibold text-[#0F172A]">{t.emailTitle}</div>
                <a
                  href={`mailto:${t.emailValue}`}
                  className="text-[14px] text-[#147A6E] hover:underline"
                >
                  {t.emailValue}
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-5 space-y-3">
            <div className="text-[13.5px] font-semibold text-[#0F172A]">{t.quickLinksTitle}</div>
            <div className="space-y-2 text-[13.5px]">
              <Link
                to="/register?join=HB-AZIZUL"
                className="flex items-center gap-2 text-[#147A6E] font-medium hover:underline"
              >
                <KeyRound className="h-4 w-4 shrink-0" />
                <span>{t.residentLink}</span>
              </Link>
              <Link
                to="/login"
                className="flex items-center gap-2 text-[#334155] font-medium hover:text-[#147A6E]"
              >
                <ArrowRight className="h-4 w-4 shrink-0" />
                <span>{t.existingLink}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8">
            {receipt ? (
              <div className="space-y-5 py-4">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#147A6E]/15 text-[#147A6E]">
                  <Check className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-[22px] font-bold text-[#0F172A]">{t.successTitle}</h2>
                  <p className="text-[14.5px] text-[#475569]">{t.successSub}</p>
                </div>
                {receipt.inquiry_code && (
                  <div className="rounded-xl bg-white border border-[#E2E8F0] p-4 text-[14px] text-[#334155]">
                    {t.refLabel}{' '}
                    <span className="font-mono font-bold text-[#147A6E]">
                      {receipt.inquiry_code}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[13.5px] font-semibold text-[#0F172A]"
                >
                  {t.anotherBtn}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-[20px] font-bold text-[#0F172A] pb-1">{t.formTitle}</h2>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="c_name" className="text-[#334155] font-semibold">
                      {t.nameLabel}
                    </Label>
                    <Input
                      id="c_name"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      placeholder={t.namePlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c_phone" className="text-[#334155] font-semibold">
                      {t.phoneLabel}
                    </Label>
                    <Input
                      id="c_phone"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder={t.phonePlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="c_email" className="text-[#334155] font-semibold">
                      {t.emailLabel}
                    </Label>
                    <Input
                      id="c_email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder={t.emailPlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c_building" className="text-[#334155] font-semibold">
                      {t.buildingLabel}
                    </Label>
                    <Input
                      id="c_building"
                      value={form.building_name}
                      onChange={(e) => setForm({ ...form, building_name: e.target.value })}
                      placeholder={t.buildingPlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="c_city" className="text-[#334155] font-semibold">
                      {t.cityLabel}
                    </Label>
                    <Input
                      id="c_city"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder={t.cityPlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c_units" className="text-[#334155] font-semibold">
                      {t.unitsLabel}
                    </Label>
                    <Input
                      id="c_units"
                      value={form.estimated_units}
                      onChange={(e) => setForm({ ...form, estimated_units: e.target.value })}
                      placeholder={t.unitsPlaceholder}
                      className="bg-white text-[#0F172A] placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[#334155] font-semibold">{t.planLabel}</Label>
                    <Select
                      value={form.plan_slug}
                      onValueChange={(v) => setForm({ ...form, plan_slug: v })}
                    >
                      <SelectTrigger className="bg-white text-[#0F172A]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="starter">Starter (Up to 20 units)</SelectItem>
                        <SelectItem value="growth">Growth (Up to 50 units)</SelectItem>
                        <SelectItem value="enterprise">Enterprise (100+ units)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[#334155] font-semibold">{t.cycleLabel}</Label>
                    <Select
                      value={form.billing_cycle}
                      onValueChange={(v) => setForm({ ...form, billing_cycle: v })}
                    >
                      <SelectTrigger className="bg-white text-[#0F172A]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HALF_YEARLY">Half-Yearly (6 Months)</SelectItem>
                        <SelectItem value="YEARLY">Yearly (12 Months)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="c_notes" className="text-[#334155] font-semibold">
                    {t.notesLabel}
                  </Label>
                  <Textarea
                    id="c_notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder={t.notesPlaceholder}
                    className="bg-white text-[#0F172A] placeholder:text-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14.5px] font-semibold transition-colors disabled:opacity-60"
                >
                  {submitting ? t.submittingBtn : t.submitBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
