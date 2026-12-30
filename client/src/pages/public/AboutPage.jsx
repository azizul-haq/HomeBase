import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Building2 } from 'lucide-react';

const ABOUT_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

const ABOUT_COPY = {
  en: {
    title: 'Built to bring calm and clarity to apartment management in Bangladesh.',
    intro:
      'Managing a residential building in Dhaka or Chattogram often means juggling paper rent registers, handwritten utility meter arithmetic, and endless phone calls. HomeBase was created so building owners and managers can run everything cleanly from one place.',
    storyTitle: 'Why we built HomeBase',
    storyBody:
      'Most global property software is designed for Western leasing models and does not fit how residential buildings work in Bangladesh — where gas, water, generator, service charges, and electricity sub-meters are billed together each month, and payments arrive via cash, bKash, Nagad, or bank transfer. HomeBase is tailored from the ground up for these everyday realities.',
    principlesTitle: 'Our core principles',
    principles: [
      {
        title: 'Built for Bangladesh',
        desc: 'Formatted in Bangladeshi Taka (৳), South Asian numbering, and local utility billing practices.',
      },
      {
        title: 'Clear & Accountable',
        desc: 'Every payment, receipt, and adjustment leaves a clear record so owners never lose track.',
      },
      {
        title: 'Simple for Everyone',
        desc: 'Easy enough for a building owner, a property manager, a technician, and every resident.',
      },
    ],
    ctaTitle: 'Want to see HomeBase for your building?',
    ctaSub: 'Request a quick setup call or explore the live demo workspace.',
    contactBtn: 'Contact Us',
    demoBtn: 'Open Demo Sign-In',
  },
  bn: {
    title: 'বাংলাদেশের আবাসিক ভবন পরিচালনায় স্বচ্ছতা ও শৃঙ্খলা আনতে তৈরি।',
    intro:
      'ঢাকা বা চট্টগ্রামের একটি আবাসিক ভবন পরিচালনা করতে গেলে খাতার হিসাব, হাতে লেখা মিটার রিডিং ও বারবার ফোন কল সামলাতে হয়। ভবন মালিক ও ম্যানেজাররা যেন সব কাজ এক জায়গা থেকে সহজে করতে পারেন, সেই লক্ষ্যেই HomeBase তৈরি করা হয়েছে।',
    storyTitle: 'কেন HomeBase তৈরি করা হয়েছে',
    storyBody:
      'বিদেশি সফটওয়্যারগুলো সাধারণত আমাদের দেশের বাড়িভাড়ার নিয়মের সাথে মেলে না। বাংলাদেশে প্রতি মাসে ফ্ল্যাট ভাড়ার সাথে গ্যাস, পানি, জেনারেটর, সার্ভিস চার্জ ও বিদ্যুৎ সাব-মিটারের হিসাব একসাথে করতে হয় এবং ভাড়া আসে নগদ, বিকাশ, নগদ বা ব্যাংকে। HomeBase এই বাস্তবতাগুলো মাথায় রেখেই তৈরি।',
    principlesTitle: 'আমাদের মূল নীতি',
    principles: [
      {
        title: 'বাংলাদেশের উপযোগী',
        desc: 'বাংলাদেশি টাকা (৳), স্থানীয় সংখ্যার ফরম্যাট ও আমাদের দেশের ইউটিলিটি বিলিং নিয়ম অনুযায়ী তৈরি।',
      },
      {
        title: 'স্বচ্ছ ও নির্ভরযোগ্য',
        desc: 'প্রতিটি ভাড়া আদায়, রসিদ ও সমন্বয়ের পরিষ্কার রেকর্ড থাকে, যাতে কোনো হিসাব হারিয়ে না যায়।',
      },
      {
        title: 'সবার জন্য সহজ',
        desc: 'ভবন মালিক, ম্যানেজার, মেইনটেন্যান্স স্টাফ এবং ভাড়াটিয়া—সবার ব্যবহারের জন্য সহজ ও পরিচ্ছন্ন।',
      },
    ],
    ctaTitle: 'আপনার ভবনের জন্য HomeBase দেখতে চান?',
    ctaSub: 'সেটআপের জন্য যোগাযোগ করুন অথবা লাইভ ডেমো ঘুরে দেখুন।',
    contactBtn: 'যোগাযোগ করুন',
    demoBtn: 'ডেমো লগইন',
  },
};

export default function AboutPage() {
  const outletCtx = useOutletContext();
  const lang = outletCtx?.lang === 'bn' ? 'bn' : 'en';
  const t = ABOUT_COPY[lang];
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="bg-white">
      <section className="py-16 lg:py-20 border-b border-[#E2E8F0]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-5">
          <h1 className="text-[32px] sm:text-[40px] font-bold tracking-tight text-[#0F172A] leading-tight">
            {t.title}
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#475569] leading-relaxed">{t.intro}</p>
        </div>
      </section>

      <section className="py-16 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden bg-[#122D2D] border border-[#E2E8F0] aspect-[4/3]">
              {imgFailed ? (
                <div className="w-full h-full flex items-center justify-center text-[#D1E5E4]">
                  <Building2 className="h-10 w-10 text-[#17CF97]" />
                </div>
              ) : (
                <img
                  src={ABOUT_IMAGE}
                  alt="Modern residential apartment building"
                  loading="lazy"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A]">{t.storyTitle}</h2>
            <p className="text-[15px] text-[#334155] leading-relaxed">{t.storyBody}</p>
          </div>
        </div>
      </section>

      <section className="bg-[#F8FAFC] border-y border-[#E2E8F0] py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          <h2 className="text-[24px] font-bold text-[#0F172A]">{t.principlesTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.principles.map((p) => (
              <div
                key={p.title}
                className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-2"
              >
                <h3 className="text-[17px] font-semibold text-[#0F172A]">{p.title}</h3>
                <p className="text-[14px] text-[#475569] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#0F172A]">{t.ctaTitle}</h2>
          <p className="text-[15px] text-[#475569]">{t.ctaSub}</p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/login"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-[14px] font-semibold transition-colors"
            >
              {t.demoBtn}
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#147A6E] hover:bg-[#0F5E55] text-white text-[14px] font-semibold transition-colors"
            >
              {t.contactBtn}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
