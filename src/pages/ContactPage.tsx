import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Home,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import { ContactPageSettings, ContactSubmission, Language, PageId } from '../types';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';

interface ContactPageProps {
  language: Language;
  settings: ContactPageSettings;
  onNavigate: (page: PageId) => void;
  onSubmitContact: (submission: Omit<ContactSubmission, 'id' | 'submittedAt'>) => void | Promise<void>;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  language,
  settings,
  onNavigate,
  onSubmitContact,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const isAr = language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError(
        isAr
          ? 'يرجى تعبئة الاسم والبريد الإلكتروني ونص الرسالة.'
          : 'Please complete your name, email address, and message.'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    setError('');
    try {
    await onSubmitContact({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim() || (isAr ? 'استفسار عام' : 'General Inquiry'),
      message: message.trim(),
    });
    setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : (isAr ? 'تعذر إرسال الرسالة.' : 'Could not send message.'));
      return;
    }

    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="pb-10">
      {/* Subpage Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-white/15">
        <SafeImage
          src={IMAGES.clubBuilding}
          alt={isAr ? 'تواصل مع نادي إرث' : 'Contact Erth Club'}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#031934]/96 via-[#073568]/82 to-[#073568]/38'
              : 'bg-gradient-to-r from-[#031934]/96 via-[#073568]/82 to-[#073568]/38'
          }`}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 32%, rgba(242, 140, 40, 0.22), transparent 52%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-sky-100/80 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#F28C28] inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFA64D] font-semibold">{isAr ? 'تواصل معنا' : 'Contact Us'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/12 backdrop-blur-xl border border-white/25 text-[#F28C28] erth-3d-icon flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'تواصل معنا' : 'Contact Us'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'يسعد فريق نادي إرث باستقبال استفساراتكم ومقترحاتكم وشراكاتكم'
                  : 'Erth Club welcomes your questions, ideas, and community partnerships'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Club Identity Card + Erth Crest + Contact Info */}
          <div className="lg:col-span-5 rounded-2xl erth-glass erth-generative-surface p-6 flex flex-col justify-between space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-[#073568]/12 dark:border-white/15">
              <ErthLogo size="xl" />
              <div className="text-center sm:text-start">
                <h2 className="font-display font-extrabold text-2xl text-[#073568] dark:text-white">
                  {isAr ? 'نادي إرث' : 'Erth Club'}
                </h2>
                <p className="text-sm font-semibold text-[#F28C28] dark:text-[#FFA64D] mt-1">
                  {settings.tagline[language]}
                </p>
                <p className="text-xs text-slate-600 dark:text-sky-50/80 mt-2 leading-relaxed">
                  {isAr ? `نسعد بزيارتكم في مقر النادي بـ${settings.location.ar} أو تواصلكم عبر قنوات الاتصال الرسمية.` : `Visit our headquarters at ${settings.location.en} or reach out through our official channels.`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl erth-glass-subtle erth-3d-card p-4 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-[#073568] dark:text-white">
                    {isAr ? 'الموقع' : 'Location'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1">
                    {settings.location[language]}
                  </div>
                </div>
              </div>

              <div className="rounded-xl erth-glass-subtle erth-3d-card p-4 flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-[#073568] dark:text-white">
                    {isAr ? 'ساعات العمل' : 'Working Hours'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 tabular-nums">
                    {settings.hours[language]}
                  </div>
                </div>
              </div>

              <div className="rounded-xl erth-glass-subtle erth-3d-card p-4 flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-[#073568] dark:text-white">
                    {isAr ? 'الهاتف' : 'Phone'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 font-mono tabular-nums" dir="ltr">
                    {settings.phone}
                  </div>
                </div>
              </div>

              <div className="rounded-xl erth-glass-subtle erth-3d-card p-4 flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-display font-bold text-[#073568] dark:text-white">
                    {isAr ? 'البريد الإلكتروني' : 'Email'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-sky-50/80 mt-1 font-mono">
                    {settings.email}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl erth-3d-frame overflow-hidden border border-[#073568]/15 dark:border-white/20 h-44 relative">
              <SafeImage
                src={IMAGES.clubBuilding}
                alt={isAr ? 'مقر نادي إرث' : 'Erth Club Headquarters'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#031934]/88 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-semibold text-white">
                  {settings.location[language]}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div className="lg:col-span-7 rounded-2xl erth-glass p-6 sm:p-8">
            <h2 className="font-display font-bold text-xl text-[#073568] dark:text-white mb-1">
              {isAr ? 'أرسل لنا رسالة' : 'Send Us a Message'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-sky-100/75 mb-6">
              {isAr
                ? 'سيقوم فريق العلاقات العامة بالرد عليك خلال 24 ساعة عمل.'
                : 'Our communications team will respond within 24 business hours.'}
            </p>

            {submitted && (
              <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/15 backdrop-blur-md p-4 flex items-center gap-3 text-emerald-800 dark:text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {isAr
                    ? 'تم استلام رسالتك بنجاح! شكراً لتواصلك مع نادي إرث.'
                    : 'Your message has been received! Thank you for contacting Erth Club.'}
                </span>
              </div>
            )}

            {error && (
              <div className="mb-5 rounded-xl border border-red-500/40 bg-red-500/15 backdrop-blur-md p-3.5 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your full name'}
                    className="w-full h-11 px-4 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                    {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-11 px-4 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                  {isAr ? 'الموضوع' : 'Subject'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={isAr ? 'استفسار عن العضوية / شراكة / اقتراح' : 'Membership inquiry / Partnership / Suggestion'}
                  className="w-full h-11 px-4 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                  {isAr ? 'نص الرسالة' : 'Message'}
                </label>
                <textarea
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isAr ? 'اكتب رسالتك هنا...' : 'Write your message here...'}
                  className="w-full p-4 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                />
              </div>

              <button
                type="submit"
                className="px-7 py-3 rounded-xl erth-btn-vibrant font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isAr ? 'إرسال الرسالة' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
