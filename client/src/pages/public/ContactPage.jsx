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
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MonitorPlay,
} from 'lucide-react';

const CONTACT_COPY = {
  en: {
    pill: 'CONTACT',
    title: 'How can we help you?',
    sub: 'Send us a message or request a building setup. We reply within one working day.',
    cards: [
      {
        icon: Mail,
        label: 'Email Support',
        value: 'support@homebase.com.bd',
        href: 'mailto:support@homebase.com.bd',
        external: true,
      },
      {
        icon: Mail,
        label: 'Onboarding & Sales',
        value: 'onboarding@homebase.com.bd',
        href: 'mailto:onboarding@homebase.com.bd',
        external: true,
      },
      {
        icon: MapPin,
        label: 'Office Location & Hours',
        value: 'Dhaka, Bangladesh · Sun–Thu, 10 AM – 7 PM (BDT)',
        href: null,
      },
      {
        icon: MonitorPlay,
        label: 'Try Live Demo',
        value: 'Explore Owner, Manager, Staff & Tenant portals',
        href: '/login',
      },
      {
        icon: KeyRound,
        label: 'Resident Joining a Building?',
        value: 'Enter your Building Join Code (e.g. HB-AZIZUL)',
        href: '/w/md-azizul-haques-workspace/register',
      },
    ],
    nextTitle: 'What happens next',
    nextSteps: [
      {
        num: '1',
        title: 'We review your request',
        desc: 'Within one working day.',
      },
      {
        num: '2',
        title: 'We match the right plan',
        desc: 'Based on your buildings, flat count, and Half-Yearly or Yearly preference.',
      },
      {
        num: '3',
        title: 'We provision your workspace',
        desc: 'Your Owner account, Join QR, and staff access go live.',
      },
    ],
    msgFormTitle: 'Send a message',
    nameLabel: 'Your name *',
    namePlaceholder: 'e.g. Azizul Haq',
    phoneLabel: 'Mobile number *',
    phonePlaceholder: '01XXXXXXXXX',
    emailLabel: 'Email (optional)',
    emailPlaceholder: 'you@example.com',
    buildingLabel: 'Building name',
    buildingPlaceholder: 'e.g. Subash Villa',
    messageLabel: 'Message',
    messagePlaceholder: 'Tell us how we can help...',
    sendBtn: 'Send',
    sendingBtn: 'Sending...',
    privacyNote: 'We never share your number.',
    msgSuccessTitle: 'Message received',
    msgSuccessSub: 'Our team will reach out within one working day.',
    refLabel: 'Reference:',
    sendAnother: 'Send another message',
    setupPill: 'BUILDING SETUP',
    setupTitle: 'Ready to move off paper registers?',
    setupDesc:
      'Share your building details and we will prepare your isolated HomeBase workspace and onboarding walkthrough.',
    setupChecks: [
      'One-time setup + Half-Yearly or Yearly plans',
      'Available in English & Bangla',
      'Dedicated Dhaka onboarding guidance',
    ],
    setupCardTitle: 'Request your building setup',
    cityLabel: 'Area / City',
    cityPlaceholder: 'Dhaka',
    unitsLabel: 'Number of flats',
    unitsPlaceholder: 'e.g. 18 flats',
    planLabel: 'Preferred Plan',
    cycleLabel: 'Billing Cycle',
    setupBtn: 'Request setup',
    setupSuccessTitle: 'Setup request saved',
    setupSuccessSub: 'We will contact you shortly to schedule your building setup.',
  },
  bn: {
    pill: 'যোগাযোগ',
    title: 'আমরা কীভাবে সাহায্য করতে পারি?',
    sub: 'আমাদের বার্তা পাঠান অথবা ভবনের সেটআপের জন্য অনুরোধ করুন। এক কর্মদিবসের মধ্যে উত্তর পাবেন।',
    cards: [
      {
        icon: Mail,
        label: 'ইমেইল সাপোর্ট',
        value: 'support@homebase.com.bd',
        href: 'mailto:support@homebase.com.bd',
        external: true,
      },
      {
        icon: Mail,
        label: 'অনবোর্ডিং ও সেলস',
        value: 'onboarding@homebase.com.bd',
        href: 'mailto:onboarding@homebase.com.bd',
        external: true,
      },
      {
        icon: MapPin,
        label: 'অফিস ও সময়সূচী',
        value: 'ঢাকা, বাংলাদেশ · রবি–বৃহঃ, সকাল ১০ – সন্ধ্যা ৭',
        href: null,
      },
      {
        icon: MonitorPlay,
        label: 'লাইভ ডেমো দেখুন',
        value: 'Owner, Manager, Staff ও Tenant পোর্টাল পরীক্ষা করুন',
        href: '/login',
      },
      {
        icon: KeyRound,
        label: 'আপনি কি ভাড়াটিয়া?',
        value: 'ভবন কোড দিয়ে যুক্ত হন (যেমন HB-AZIZUL)',
        href: '/w/md-azizul-haques-workspace/register',
      },
    ],
    nextTitle: 'এরপর কী হবে',
    nextSteps: [
      {
        num: '১',
        title: 'আমরা আপনার অনুরোধ দেখি',
        desc: 'এক কর্মদিবসের মধ্যেই।',
      },
      {
        num: '২',
        title: 'সঠিক প্যাকেজ নির্ধারণ',
        desc: 'আপনার ভবন, ফ্ল্যাট সংখ্যা ও ষাণ্মাসিক বা বাৎসরিক পছন্দ অনুযায়ী।',
      },
      {
        num: '৩',
        title: 'ওয়ার্কস্পেস চালু করা',
        desc: 'আপনার Owner অ্যাকাউন্ট, জয়েন QR ও স্টাফ অ্যাক্সেস চালু হয়ে যায়।',
      },
    ],
    msgFormTitle: 'বার্তা পাঠান',
    nameLabel: 'আপনার নাম *',
    namePlaceholder: 'যেমন: আজিজুল হক',
    phoneLabel: 'মোবাইল নম্বর *',
    phonePlaceholder: '01XXXXXXXXX',
    emailLabel: 'ইমেইল (ঐচ্ছিক)',
    emailPlaceholder: 'you@example.com',
    buildingLabel: 'ভবনের নাম',
    buildingPlaceholder: 'যেমন: সুবাস ভিলা',
    messageLabel: 'বার্তা',
    messagePlaceholder: 'কীভাবে সাহায্য করতে পারি তা লিখুন...',
    sendBtn: 'পাঠান',
    sendingBtn: 'পাঠানো হচ্ছে...',
    privacyNote: 'আমরা আপনার নম্বর কখনো শেয়ার করি না।',
    msgSuccessTitle: 'বার্তা গৃহীত হয়েছে',
    msgSuccessSub: 'আমাদের টিম এক কর্মদিবসের মধ্যে যোগাযোগ করবে।',
    refLabel: 'রেফারেন্স:',
    sendAnother: 'আরেকটি বার্তা পাঠান',
    setupPill: 'ভবন সেটআপ',
    setupTitle: 'কাগজের খাতা বাদ দিতে প্রস্তুত?',
    setupDesc:
      'আপনার ভবনের তথ্য দিন—আমরা আপনার আলাদা HomeBase ওয়ার্কস্পেস ও অনবোর্ডিং প্রস্তুত করে দেবো।',
    setupChecks: [
      'এককালীন সেটআপ + ষাণ্মাসিক বা বাৎসরিক প্যাকেজ',
      'ইংরেজি ও বাংলা দুই ভাষাতেই ব্যবহারযোগ্য',
      'ঢাকায় ডেডিকেটেড অনবোর্ডিং সহায়তা',
    ],
    setupCardTitle: 'ভবন সেটআপের অনুরোধ করুন',
    cityLabel: 'এলাকা / শহর',
    cityPlaceholder: 'ঢাকা',
    unitsLabel: 'ফ্ল্যাট সংখ্যা',
    unitsPlaceholder: 'যেমন: ১৮টি ফ্ল্যাট',
    planLabel: 'পছন্দের প্যাকেজ',
    cycleLabel: 'বিলিং চক্র',
    setupBtn: 'সেটআপ অনুরোধ পাঠান',
    setupSuccessTitle: 'সেটআপ অনুরোধ সংরক্ষিত হয়েছে',
    setupSuccessSub: 'আপনার ভবনের সেটআপের জন্য আমরা শীঘ্রই যোগাযোগ করবো।',
  },
};

export default function ContactPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = CONTACT_COPY[lang];

  // Top "Send a message" form state
  const [msgForm, setMsgForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    building_name: '',
    notes: '',
  });
  const [msgSubmitting, setMsgSubmitting] = useState(false);
  const [msgError, setMsgError] = useState('');
  const [msgReceipt, setMsgReceipt] = useState(null);

  // Bottom "Request your building setup" form state
  const [setupForm, setSetupForm] = useState({
    full_name: '',
    phone: '',
    building_name: '',
    city: 'Dhaka',
    estimated_units: '',
    plan_slug: 'growth',
    billing_cycle: 'YEARLY',
  });
  const [setupSubmitting, setSetupSubmitting] = useState(false);
  const [setupError, setSetupError] = useState('');
  const [setupReceipt, setSetupReceipt] = useState(null);

  const handleMsgSubmit = async (e) => {
    e.preventDefault();
    setMsgError('');
    setMsgSubmitting(true);
    try {
      const res = await api.post('/public/setup-inquiries', {
        full_name: msgForm.full_name.trim(),
        phone: msgForm.phone.trim(),
        email: msgForm.email.trim(),
        building_name: msgForm.building_name.trim(),
        notes: msgForm.notes.trim(),
      });
      setMsgReceipt(res?.data || { inquiry_code: 'INQ' });
    } catch (err) {
      setMsgError(err.message || 'Could not send message right now. Please try again.');
    } finally {
      setMsgSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    setSetupError('');
    setSetupSubmitting(true);
    try {
      const res = await api.post('/public/setup-inquiries', {
        full_name: setupForm.full_name.trim(),
        phone: setupForm.phone.trim(),
        building_name: setupForm.building_name.trim(),
        city: setupForm.city.trim(),
        estimated_units: setupForm.estimated_units.trim(),
        plan_slug: setupForm.plan_slug,
        billing_cycle: setupForm.billing_cycle,
      });
      setSetupReceipt(res?.data || { inquiry_code: 'INQ' });
    } catch (err) {
      setSetupError(err.message || 'Could not submit setup request. Please try again.');
    } finally {
      setSetupSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      {/* 1. Clean Architectural Header */}
      <section className="bg-gradient-to-br from-[#081B16] via-[#0B221C] to-[#11332A] text-white py-16 lg:py-20 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-3.5">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#17CF97]">
            {t.pill}
          </p>
          <h1 className="text-[34px] sm:text-[42px] font-extrabold font-display tracking-[-0.03em] leading-[1.1]">
            {t.title}
          </h1>
          <p className="text-[16px] text-[#CBE0D9] max-w-xl leading-relaxed">{t.sub}</p>
        </div>
      </section>

      {/* 2. Primary 2-Column Section */}
      <section className="bg-white py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: 5 Stacked Cards + What Happens Next */}
          <div className="lg:col-span-5 space-y-3">
            {t.cards.map((card) => {
              const Icon = card.icon;
              const inner = (
                <>
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#0F766E] flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-slate-500">{card.label}</div>
                      <div className="text-[13.5px] font-semibold text-slate-900 truncate">
                        {card.value}
                      </div>
                    </div>
                  </div>
                  {card.href && (
                    <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#0F766E] shrink-0 transition-colors" />
                  )}
                </>
              );

              if (!card.href) {
                return (
                  <div
                    key={card.label}
                    className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    {inner}
                  </div>
                );
              }
              if (card.external) {
                return (
                  <a
                    key={card.label}
                    href={card.href}
                    className="group rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:shadow-sm transition-all"
                  >
                    {inner}
                  </a>
                );
              }
              return (
                <Link
                  key={card.label}
                  to={card.href}
                  className="group rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-emerald-300 hover:shadow-sm transition-all"
                >
                  {inner}
                </Link>
              );
            })}

            {/* Executive Dark Forest "What happens next" Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0B221C] to-[#12362C] border border-[#1E4D40] p-6 mt-4 space-y-4 text-white shadow-[0_12px_30px_-8px_rgba(11,34,28,0.28)]">
              <h2 className="text-[16px] font-bold font-display text-white">{t.nextTitle}</h2>
              <div className="space-y-3.5">
                {t.nextSteps.map((st) => (
                  <div key={st.num} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-[#17CF97]/20 border border-[#17CF97]/40 text-[#17CF97] text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {st.num}
                    </div>
                    <div>
                      <div className="text-[13.5px] font-semibold text-white">{st.title}</div>
                      <div className="text-[12.5px] text-[#B7D0C7] leading-snug mt-0.5">
                        {st.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Elevated "Send a message" Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-8px_rgba(15,23,42,0.06)] p-6 sm:p-8">
              {msgReceipt ? (
                <div className="space-y-4 py-4">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-[#0F766E]">
                    <Check className="h-5 w-5" />
                  </div>
                  <h2 className="text-[22px] font-bold font-display text-slate-900">
                    {t.msgSuccessTitle}
                  </h2>
                  <p className="text-[14.5px] text-slate-600">{t.msgSuccessSub}</p>
                  {msgReceipt.inquiry_code && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 text-[13.5px] text-slate-700">
                      {t.refLabel}{' '}
                      <span className="font-mono font-bold text-[#0F766E]">
                        {msgReceipt.inquiry_code}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMsgReceipt(null);
                      setMsgForm({
                        full_name: '',
                        phone: '',
                        email: '',
                        building_name: '',
                        notes: '',
                      });
                    }}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-slate-200 text-[13.5px] font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    {t.sendAnother}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMsgSubmit} className="space-y-4">
                  <h2 className="text-[20px] font-bold font-display text-slate-900 pb-1">
                    {t.msgFormTitle}
                  </h2>

                  {msgError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700">
                      {msgError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="m_name" className="text-slate-700 font-semibold">
                        {t.nameLabel}
                      </Label>
                      <Input
                        id="m_name"
                        required
                        value={msgForm.full_name}
                        onChange={(e) => setMsgForm({ ...msgForm, full_name: e.target.value })}
                        placeholder={t.namePlaceholder}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m_phone" className="text-slate-700 font-semibold">
                        {t.phoneLabel}
                      </Label>
                      <Input
                        id="m_phone"
                        required
                        value={msgForm.phone}
                        onChange={(e) => setMsgForm({ ...msgForm, phone: e.target.value })}
                        placeholder={t.phonePlaceholder}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="m_email" className="text-slate-700 font-semibold">
                        {t.emailLabel}
                      </Label>
                      <Input
                        id="m_email"
                        type="email"
                        value={msgForm.email}
                        onChange={(e) => setMsgForm({ ...msgForm, email: e.target.value })}
                        placeholder={t.emailPlaceholder}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m_bldg" className="text-slate-700 font-semibold">
                        {t.buildingLabel}
                      </Label>
                      <Input
                        id="m_bldg"
                        value={msgForm.building_name}
                        onChange={(e) =>
                          setMsgForm({ ...msgForm, building_name: e.target.value })
                        }
                        placeholder={t.buildingPlaceholder}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="m_msg" className="text-slate-700 font-semibold">
                      {t.messageLabel}
                    </Label>
                    <Textarea
                      id="m_msg"
                      rows={4}
                      value={msgForm.notes}
                      onChange={(e) => setMsgForm({ ...msgForm, notes: e.target.value })}
                      placeholder={t.messagePlaceholder}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={msgSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#0B221C] hover:bg-[#13382E] text-white text-[14.5px] font-semibold shadow-sm transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {msgSubmitting ? t.sendingBtn : t.sendBtn}
                    {!msgSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[12px] text-slate-500 pt-1">
                    <Lock className="h-3.5 w-3.5" />
                    <span>{t.privacyNote}</span>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bottom Split "Request Building Setup" Section */}
      <section className="bg-[#F8FAFC] border-t border-slate-200/80 py-16 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#0F766E]">
              {t.setupPill}
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-bold font-display text-slate-900 tracking-[-0.02em] leading-[1.18]">
              {t.setupTitle}
            </h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">{t.setupDesc}</p>
            <ul className="space-y-3 pt-1 text-[14.5px] text-slate-700">
              {t.setupChecks.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="h-5 w-5 rounded-full bg-emerald-50 border border-emerald-200 text-[#0F766E] flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-8px_rgba(15,23,42,0.06)] p-6 sm:p-8">
              {setupReceipt ? (
                <div className="space-y-4 py-4">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F4F6] text-[#0F172A]">
                    <Check className="h-5 w-5" />
                  </div>
                  <h3 className="text-[22px] font-bold text-[#0F172A]">{t.setupSuccessTitle}</h3>
                  <p className="text-[14.5px] text-[#475569]">{t.setupSuccessSub}</p>
                  {setupReceipt.inquiry_code && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] p-3.5 text-[13.5px] text-[#334155]">
                      {t.refLabel}{' '}
                      <span className="font-mono font-bold text-[#0F766E]">
                        {setupReceipt.inquiry_code}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSetupReceipt(null);
                      setSetupForm({
                        full_name: '',
                        phone: '',
                        building_name: '',
                        city: 'Dhaka',
                        estimated_units: '',
                        plan_slug: 'growth',
                        billing_cycle: 'YEARLY',
                      });
                    }}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-[#E5E7EB] text-[13.5px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    {t.sendAnother}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSetupSubmit} className="space-y-4">
                  <h3 className="text-[20px] font-bold text-[#0F172A] pb-1">
                    {t.setupCardTitle}
                  </h3>

                  {setupError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700">
                      {setupError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="s_name" className="text-[#334155] font-semibold">
                        {t.nameLabel}
                      </Label>
                      <Input
                        id="s_name"
                        required
                        value={setupForm.full_name}
                        onChange={(e) =>
                          setSetupForm({ ...setupForm, full_name: e.target.value })
                        }
                        placeholder={t.namePlaceholder}
                        className="text-[#0F172A] placeholder:text-slate-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="s_phone" className="text-[#334155] font-semibold">
                        {t.phoneLabel}
                      </Label>
                      <Input
                        id="s_phone"
                        required
                        value={setupForm.phone}
                        onChange={(e) => setSetupForm({ ...setupForm, phone: e.target.value })}
                        placeholder={t.phonePlaceholder}
                        className="text-[#0F172A] placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="s_bldg" className="text-[#334155] font-semibold">
                        {t.buildingLabel}
                      </Label>
                      <Input
                        id="s_bldg"
                        value={setupForm.building_name}
                        onChange={(e) =>
                          setSetupForm({ ...setupForm, building_name: e.target.value })
                        }
                        placeholder={t.buildingPlaceholder}
                        className="text-[#0F172A] placeholder:text-slate-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="s_city" className="text-[#334155] font-semibold">
                        {t.cityLabel}
                      </Label>
                      <Input
                        id="s_city"
                        value={setupForm.city}
                        onChange={(e) => setSetupForm({ ...setupForm, city: e.target.value })}
                        placeholder={t.cityPlaceholder}
                        className="text-[#0F172A] placeholder:text-slate-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="s_units" className="text-[#334155] font-semibold">
                        {t.unitsLabel}
                      </Label>
                      <Input
                        id="s_units"
                        value={setupForm.estimated_units}
                        onChange={(e) =>
                          setSetupForm({ ...setupForm, estimated_units: e.target.value })
                        }
                        placeholder={t.unitsPlaceholder}
                        className="text-[#0F172A] placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[#334155] font-semibold">{t.planLabel}</Label>
                      <Select
                        value={setupForm.plan_slug}
                        onValueChange={(v) => setSetupForm({ ...setupForm, plan_slug: v })}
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
                        value={setupForm.billing_cycle}
                        onValueChange={(v) => setSetupForm({ ...setupForm, billing_cycle: v })}
                      >
                        <SelectTrigger className="bg-white text-[#0F172A]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HALF_YEARLY">Half-Yearly (6 mo)</SelectItem>
                          <SelectItem value="YEARLY">Yearly (12 mo)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={setupSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#0E2620] hover:bg-[#173B32] text-white text-[14.5px] font-semibold transition-colors disabled:opacity-60"
                  >
                    {setupSubmitting ? t.sendingBtn : t.setupBtn}
                    {!setupSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
