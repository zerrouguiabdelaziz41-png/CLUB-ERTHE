import React, { useEffect, useState } from 'react';
import { ShieldCheck, ShieldX, LoaderCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Verification = { valid: boolean; name?: string; membership_number?: string; status?: string; issued_at?: string; expires_at?: string; message?: string };

export const MembershipVerificationPage: React.FC = () => {
  const [result, setResult] = useState<Verification | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) { setResult({ valid: false, message: 'رابط التحقق لا يحتوي على رمز صالح.' }); setLoading(false); return; }
    supabase.rpc('verify_membership_card', { p_token: token }).then(({ data, error }) => {
      if (!active) return;
      setResult(error ? { valid: false, message: 'تعذر إتمام التحقق حاليًا. يرجى المحاولة لاحقًا.' } : data as Verification);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const date = (value?: string) => value ? new Date(value).toLocaleDateString('ar-DZ') : '—';
  return <main dir="rtl" className="min-h-screen grid place-items-center bg-gradient-to-br from-[#021226] via-[#073568] to-[#021226] p-5 text-white">
    <section className="w-full max-w-lg rounded-3xl border border-[#D99A43]/60 bg-[#062747]/90 p-8 text-center shadow-2xl">
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-[#F5B45F]">{loading ? <LoaderCircle className="h-9 w-9 animate-spin"/> : result?.valid ? <ShieldCheck className="h-10 w-10"/> : <ShieldX className="h-10 w-10"/>}</div>
      <h1 className="text-2xl font-black text-[#F5B45F]">التحقق من بطاقة عضوية نادي إرث</h1>
      {loading ? <p className="mt-5 text-sky-100">جارٍ التحقق من البطاقة…</p> : result?.valid ? <>
        <p className="mt-5 text-xl font-bold text-emerald-300">البطاقة صحيحة والعضوية نشطة</p>
        <div className="mt-6 space-y-3 rounded-2xl bg-white/5 p-5 text-right">
          <p><span className="text-sky-200">الاسم:</span> <strong>{result.name || '—'}</strong></p>
          <p><span className="text-sky-200">رقم العضوية:</span> <strong dir="ltr">{result.membership_number || '—'}</strong></p>
          <p><span className="text-sky-200">تاريخ الإصدار:</span> <strong>{date(result.issued_at)}</strong></p>
          <p><span className="text-sky-200">صالحة إلى:</span> <strong>{date(result.expires_at)}</strong></p>
        </div>
      </> : <p className="mt-5 font-bold text-rose-300">{result?.message || 'البطاقة غير صالحة أو تم إيقاف العضوية.'}</p>}
      <p className="mt-7 text-xs text-sky-200/70">نادي منير الشباب المبدع · إبداع · تواصل · بناء</p>
    </section>
  </main>;
};
