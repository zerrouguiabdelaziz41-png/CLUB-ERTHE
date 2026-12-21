import React, { useEffect, useRef, useState } from 'react';
import { isValidEmailAddress } from '../lib/validation';
import {
  Award,
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  MessageSquare,
  Phone,
  Send,
  Star,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES, IMAGES } from '../data/clubData';
import { Language, PageId } from '../types';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';

interface MembershipPageProps {
  language: Language;
  onNavigate: (page: PageId) => void;
  isAuthenticated: boolean;
  onSignUp: (fullName: string, phone: string, email: string, interests: string[], password: string, age?: string, bio?: string, committee?: string) => Promise<boolean>;
}

const AGE_OPTIONS = Array.from({ length: 28 }, (_, i) => String(18 + i));

export const MembershipPage: React.FC<MembershipPageProps> = ({
  language,
  onNavigate,
  isAuthenticated,
  onSignUp,
}) => {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState('');
  const [bio, setBio] = useState('');
  const [password, setPassword] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [avatarFileName, setAvatarFileName] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [joined, setJoined] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isAr = language === 'ar';



  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError(
        isAr
          ? 'يرجى اختيار صورة بصيغة PNG أو JPG أو WEBP.'
          : 'Please upload a PNG, JPG, or WEBP image.'
      );
      return;
    }
    setError('');
    setAvatarFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (isAuthenticated) {
      setError(isAr ? 'لديك حساب معتمد بالفعل. يمكنك متابعة بياناتك من حساب العضو.' : 'You already have an approved account. Please use your member account.');
      return;
    }
    if (!fullName.trim() || !age || !phone.trim() || !email.trim()) {
      setError(
        isAr
          ? 'يرجى تعبئة الحقول المطلوبة: الاسم الكامل، العمر، رقم الهاتف، والبريد الإلكتروني.'
          : 'Please fill in all required fields: full name, age, phone, and email.'
      );
      return;
    }
    if (!isValidEmailAddress(email)) {
      setError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (!acceptedTerms) {
      setError(
        isAr
          ? 'يرجى الموافقة على الشروط والأحكام وسياسة الخصوصية لإرسال الطلب.'
          : 'Please agree to the terms, conditions, and privacy policy to continue.'
      );
      return;
    }
    if (!isAuthenticated && password.length < 8) {
      setError(isAr ? 'أنشئ كلمة مرور من 8 أحرف على الأقل.' : 'Create a password with at least 8 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    const chosenCategory = ACTIVITY_CATEGORIES.find((c) => c.name.ar === interest || c.name.en === interest);
    const selectedInterests = chosenCategory ? [chosenCategory.name.ar] : [];

    try {
      await onSignUp(fullName.trim(), phone.trim(), email.trim(), selectedInterests, password, age, bio.trim(), undefined);
      setJoined(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : (isAr ? 'تعذر إرسال الطلب.' : 'Could not submit application.'));
      setSubmitting(false);
      return;
    }
    setSubmitting(false);

    setFullName('');
    setAge('');
    setPhone('');
    setEmail('');
    setInterest('');
    setBio('');
    setPassword('');
    setAvatarDataUrl(null);
    setAvatarFileName('');
  };

  const conditions = [
    {
      icon: GraduationCap,
      ar: 'الاهتمام بالمجالات الإبداعية والتطويرية',
      en: 'Interest in creative and developmental fields',
    },
    {
      icon: Heart,
      ar: 'الالتزام بقيم النادي وأهدافه',
      en: 'Commitment to club values and goals',
    },
    {
      icon: User,
      ar: 'أن يكون المتقدم من الفئة العمرية المستهدفة (18 - 45 سنة)',
      en: 'Applicant falls within target age group (18 - 45 years)',
    },
    {
      icon: FileText,
      ar: 'تقديم طلب الانضمام عبر الموقع الإلكتروني',
      en: 'Submit membership request via the website',
    },
  ];

  const benefits = [
    {
      icon: Calendar,
      ar: 'المشاركة في الفعاليات والأنشطة',
      en: 'Join events & activities',
    },
    {
      icon: Award,
      ar: 'الحصول على دورات وورش عمل',
      en: 'Access courses & workshops',
    },
    {
      icon: Users,
      ar: 'التواصل مع خبراء ومختصين',
      en: 'Connect with mentors',
    },
    {
      icon: HeartHandshake,
      ar: 'فرص التطوع والمبادرات',
      en: 'Volunteer & initiatives',
    },
    {
      icon: BadgeCheck,
      ar: 'شهادات معتمدة عند المشاركة',
      en: 'Verified certificates',
    },
  ];

  return (
    <div className="pb-12">
      {/* Subpage Hero Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#031934] border-b border-sky-300/20">
        <SafeImage
          src={IMAGES.heroSunset}
          alt={isAr ? 'العضوية والانضمام — نادي إرث' : 'Erth Club Membership'}
          className="absolute inset-0 w-full h-full object-cover opacity-75"
        />
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#031934]/95 via-[#073568]/82 to-[#073568]/45'
              : 'bg-gradient-to-r from-[#031934]/95 via-[#073568]/82 to-[#073568]/45'
          }`}
        />
        <div
          className="pointer-events-none absolute -top-20 end-10 w-72 h-72 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(242,140,40,0.45), transparent 70%)' }}
        />
        <svg
          className="pointer-events-none absolute -bottom-16 end-8 w-56 h-56 text-white/10"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="100" cy="100" r="82" stroke="currentColor" strokeWidth="1" strokeDasharray="5 6" />
          <circle cx="100" cy="100" r="52" stroke="#F28C28" strokeOpacity="0.4" strokeWidth="1" />
        </svg>

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-sky-100/80 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#FFA64D] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#FFA64D] font-semibold">
              {isAr ? 'العضوية والانضمام' : 'Membership & Joining'}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white/12 backdrop-blur-xl border border-white/25 text-[#FFA64D] flex items-center justify-center shrink-0 erth-3d-icon">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white drop-shadow-sm">
                {isAr ? 'العضوية والانضمام' : 'Membership & Joining'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-1">
                {isAr
                  ? 'كن جزءاً من مجتمعنا الإبداعي .. وانضم إلى نادي إرث'
                  : 'Become part of our creative community .. and join Erth Club'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Membership Layout */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Right Column (RTL Start): Registration Form */}
          <div className="lg:col-span-6 rounded-3xl erth-glass erth-generative-surface p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start gap-3 pb-4 border-b border-[#073568]/12 dark:border-sky-300/18 mb-5">
                <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center shrink-0 mt-0.5 erth-3d-icon">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#073568] dark:text-white">
                    {isAr ? 'استمارة التسجيل' : 'Registration Form'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-1">
                    {isAr
                      ? 'يرجى تعبئة البيانات التالية بدقة، وسيتم إرسال طلبك إلى إدارة النادي لمراجعته والموافقة عليه.'
                      : 'Please fill out your details accurately; your request will be reviewed by club management.'}
                  </p>
                </div>
              </div>

              {joined && (
                <div className="mb-5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 backdrop-blur-md p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-800 dark:text-emerald-200">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      {isAr
                        ? 'تم إنشاء حسابك وإرسال طلب العضوية بنجاح. حسابك قيد المراجعة، ولن تتمكن من الدخول قبل موافقة المدير.'
                        : 'Your account and membership request were created. Your account is pending review; sign-in is unavailable until management approves it.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="text-xs font-bold underline cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'العودة إلى الرئيسية' : 'Return to Home'}
                  </button>
                </div>
              )}

              {error && (
                <div className="mb-5 rounded-xl border border-red-500/40 bg-red-500/15 backdrop-blur-md p-3.5 text-sm text-red-700 dark:text-red-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  {/* Right sub-column (RTL): Full Name, Phone, Interests */}
                  <div className="space-y-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <User className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? 'الاسم الكامل *' : 'Full Name *'}</span>
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your full name'}
                        className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? 'رقم الهاتف *' : 'Phone Number *'}</span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={isAr ? 'أدخل رقم هاتفك' : 'Enter your phone number'}
                        className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <Star className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? 'التخصصات / الاهتمامات' : 'Specialties / Interests'}</span>
                      </label>
                      <select
                        value={interest}
                        onChange={(e) => setInterest(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-[#073568] dark:text-white focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                      >
                        <option value="">{isAr ? 'اختر اهتماماتك' : 'Select your interests'}</option>
                        {ACTIVITY_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={isAr ? cat.name.ar : cat.name.en}>
                            {isAr ? cat.name.ar : cat.name.en}
                          </option>
                        ))}
                      </select>
                    </div>

                  </div>

                  {/* Left sub-column (RTL): Age, Email, Personal Photo Upload */}
                  <div className="space-y-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? 'العمر *' : 'Age *'}</span>
                      </label>
                      <select
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-[#073568] dark:text-white focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                      >
                        <option value="">{isAr ? 'اختر عمرك' : 'Select your age'}</option>
                        {AGE_OPTIONS.map((yr) => (
                          <option key={yr} value={yr}>
                            {isAr ? `${yr} سنة` : `${yr} years`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? 'البريد الإلكتروني *' : 'Email Address *'}</span>
                      </label>
                      <input
                        type="email"
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isAr ? 'أدخل بريدك الإلكتروني' : 'Enter your email address'}
                        className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                      />
                    </div>

                    {!isAuthenticated && <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">{isAr ? 'كلمة مرور الحساب *' : 'Account Password *'}</label>
                      <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder={isAr ? '8 أحرف على الأقل' : 'At least 8 characters'} className="w-full h-11 px-4 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm" />
                      <p className="text-[11px] text-slate-500 mt-1">{isAr ? 'سيتم إنشاء الحساب بحالة قيد المراجعة ولن يسمح بالدخول قبل موافقة المدير.' : 'The account will remain pending and sign-in will be blocked until management approval.'}</p>
                    </div>}

                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                        <Camera className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                        <span>{isAr ? (isAuthenticated ? 'الصورة الشخصية' : 'الصورة الشخصية (تُضاف بعد اعتماد الحساب)') : (isAuthenticated ? 'Personal Photo' : 'Profile photo (added after approval)')}</span>
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        disabled={!isAuthenticated}
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleFileSelected(e.target.files?.[0])}
                      />
                      <div
                        role={isAuthenticated ? 'button' : undefined}
                        tabIndex={isAuthenticated ? 0 : -1}
                        aria-disabled={!isAuthenticated}
                        onClick={() => { if (isAuthenticated) fileInputRef.current?.click(); }}
                        onKeyDown={(e) => {
                          if (isAuthenticated && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          if (!isAuthenticated) return;
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => {
                          if (!isAuthenticated) return;
                          e.preventDefault();
                          setDragOver(false);
                          handleFileSelected(e.dataTransfer.files?.[0]);
                        }}
                        className={`rounded-xl border border-dashed px-3 py-3 text-center transition-colors cursor-pointer ${
                          dragOver
                            ? 'border-[#F28C28] bg-[#F28C28]/15'
                            : 'border-[#073568]/20 dark:border-sky-300/25 bg-white/65 dark:bg-[#031934]/45 hover:border-[#F28C28] dark:hover:border-[#FFA64D]'
                        }`}
                      >
                        {avatarDataUrl ? (
                          <div className="flex items-center justify-center gap-3">
                            <img
                              src={avatarDataUrl}
                              alt={avatarFileName || 'Preview'}
                              className="w-11 h-11 rounded-full object-cover border border-[#F28C28]"
                            />
                            <div className="text-start min-w-0">
                              <div className="text-xs font-semibold text-[#073568] dark:text-white truncate max-w-[140px]">
                                {avatarFileName}
                              </div>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setAvatarDataUrl(null);
                                  setAvatarFileName('');
                                }}
                                className="text-[11px] text-[#073568] dark:text-[#38bdf8] hover:underline cursor-pointer"
                              >
                                {isAr ? 'تغيير الصورة' : 'Change photo'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <div className="w-9 h-9 rounded-full bg-[#073568]/10 dark:bg-white/10 border border-[#073568]/20 dark:border-sky-300/25 flex items-center justify-center text-[#073568] dark:text-[#38bdf8] erth-3d-icon">
                              <User className="w-4 h-4" />
                            </div>
                            <span className="text-xs font-semibold text-[#073568] dark:text-sky-50">
                              {isAuthenticated ? (isAr ? 'اضغط لرفع الصورة أو اسحبها هنا' : 'Click to upload or drag & drop') : (isAr ? 'يمكنك إضافة صورتك بعد موافقة المدير وتفعيل الحساب' : 'You can add your photo after management approval')}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-sky-100/60">
                              {isAr
                                ? 'الصيغ المقبولة: PNG, JPG, WEBP | الحد الأقصى 5 ميغابايت'
                                : 'Accepted: PNG, JPG, WEBP | Maximum 5 MB'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Short Bio (Optional) */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                    <span>{isAr ? 'نبذة مختصرة عنك (اختياري)' : 'Short Bio (Optional)'}</span>
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتب نبذة قصيرة عن نفسك، مهاراتك أو أي معلومات إضافية ترغب بمشاركتها.'
                        : 'Write a brief note about yourself, your skills, or interests.'
                    }
                    className="w-full p-3.5 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                  />
                </div>

                {/* Terms Agreement */}
                <div className="flex items-center justify-end gap-2 text-xs text-slate-600 dark:text-sky-100/75">
                  <input
                    id="membership-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#F28C28] cursor-pointer"
                  />
                  <label htmlFor="membership-terms" className="cursor-pointer">
                    {isAr ? 'أوافق على ' : 'I agree to the '}
                    <button
                      type="button"
                      onClick={() => setTermsModalOpen(true)}
                      className="text-[#073568] dark:text-[#38bdf8] underline hover:opacity-80 cursor-pointer"
                    >
                      {isAr ? 'الشروط والأحكام' : 'Terms & Conditions'}
                    </button>
                    {isAr ? ' وسياسة ' : ' and '}
                    <button
                      type="button"
                      onClick={() => setTermsModalOpen(true)}
                      className="text-[#073568] dark:text-[#38bdf8] underline hover:opacity-80 cursor-pointer"
                    >
                      {isAr ? 'الخصوصية' : 'Privacy Policy'}
                    </button>
                    {isAr ? ' الخاصة بالنادي' : ' of Erth Club'}
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting || joined}
                  className="w-full py-3.5 rounded-xl erth-btn-vibrant font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? (isAr ? 'جارٍ إرسال الطلب...' : 'Submitting...') : (isAr ? 'إرسال الطلب' : 'Submit Application')}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Left Column (RTL End): Conditions + Benefits + Promotional Banner */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Membership Conditions Card */}
            <div className="rounded-3xl erth-glass erth-generative-surface p-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center shrink-0 erth-3d-icon">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#073568] dark:text-white">
                    {isAr ? 'شروط الانضمام' : 'Membership Conditions'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-0.5">
                    {isAr
                      ? 'للانضمام إلى نادي إرث، يرجى استيفاء الشروط التالية:'
                      : 'To join Erth Club, please meet the following requirements:'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {conditions.map((cond, idx) => {
                  const Icon = cond.icon;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl erth-glass-subtle erth-3d-card px-3 py-4 flex flex-col items-center justify-center text-center gap-2.5"
                    >
                      <Icon className="w-6 h-6 text-[#F28C28] dark:text-[#FFA64D]" />
                      <p className="text-xs font-semibold text-[#073568] dark:text-sky-50 leading-relaxed">
                        {isAr ? cond.ar : cond.en}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Membership Benefits + Bottom Promotional Banner Card */}
            <div className="rounded-3xl erth-glass erth-generative-surface p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center shrink-0 erth-3d-icon">
                    <Star className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-xl text-[#073568] dark:text-white">
                      {isAr ? 'مميزات العضوية' : 'Membership Benefits'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-0.5">
                      {isAr
                        ? 'بعد انضمامك إلى النادي ستحصل على العديد من المميزات:'
                        : 'Once you join Erth Club, you gain access to key benefits:'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {benefits.map((benefit, idx) => {
                    const Icon = benefit.icon;
                    return (
                      <div
                        key={idx}
                        className="rounded-2xl erth-glass-subtle erth-3d-card px-2.5 py-4 flex flex-col items-center justify-center text-center gap-2.5"
                      >
                        <div className="w-10 h-10 rounded-full border border-[#F28C28]/45 bg-[#F28C28]/12 dark:bg-white/10 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                          <Icon className="w-5 h-5" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-semibold text-[#073568] dark:text-sky-50 leading-snug">
                          {isAr ? benefit.ar : benefit.en}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Promotional Banner */}
              <div className="relative rounded-2xl overflow-hidden border border-[#073568]/15 dark:border-sky-300/25 h-36 sm:h-40 flex items-center px-6 bg-[#031934] erth-3d-frame erth-generative-surface">
                <SafeImage
                  src={IMAGES.outdoorTeam}
                  alt={isAr ? 'معاً .. نصنع فرقاً' : 'Together .. Making a Difference'}
                  className="absolute inset-0 w-full h-full object-cover opacity-75"
                />
                <div
                  className={`absolute inset-0 ${
                    isAr
                      ? 'bg-gradient-to-l from-[#031934]/95 via-[#073568]/82 to-[#073568]/35'
                      : 'bg-gradient-to-r from-[#031934]/95 via-[#073568]/82 to-[#073568]/35'
                  }`}
                />
                <div
                  className="pointer-events-none absolute -top-10 end-4 w-44 h-44 rounded-full opacity-40 blur-2xl"
                  style={{ background: 'radial-gradient(circle, rgba(242,140,40,0.45), transparent 70%)' }}
                />
                <div className="relative z-10 flex items-center gap-4">
                  <ErthLogo size="md" className="shrink-0" />
                  <div>
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white drop-shadow-sm">
                      {isAr ? 'معاً .. ' : 'Together .. '}
                      <span className="text-[#F28C28]">
                        {isAr ? 'نصنع فرقاً' : 'We Make a Difference'}
                      </span>
                    </h3>
                    <p className="text-xs sm:text-sm text-sky-100/90 mt-1">
                      {isAr
                        ? 'انضم إلينا وكن جزءاً من رحلة الإبداع والتغيير'
                        : 'Join us and be part of a journey of creativity and positive change'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Privacy Modal */}
      {termsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#031934]/78 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl erth-glass erth-generative-surface p-6">
            <div className="flex items-center justify-between border-b border-[#073568]/12 dark:border-sky-300/18 pb-3 mb-4">
              <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                {isAr ? 'الشروط والأحكام وسياسة الخصوصية' : 'Terms & Privacy Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
              {isAr
                ? 'يلتزم نادي إرث بحماية بيانات الأعضاء واستخدامها حصراً لأغراض التسجيل، التنسيق الإداري، وإصدار شهادات المشاركة المعتمدة. يشترط الالتزام بمدونة السلوك الشبابي واحترام قيم العمل التطوعي والتعاون داخل جميع أنشطة النادي.'
                : 'Erth Club safeguards member data strictly for registration, administrative coordination, and certified participation records. Members agree to uphold the youth code of conduct and collaborative values across all activities.'}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                className="px-5 py-2 rounded-xl erth-btn-vibrant text-xs font-bold cursor-pointer"
              >
                {isAr ? 'موافق' : 'Understood'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
