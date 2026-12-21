import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Home,
  Mail,
  MapPin,
  Phone,
  Play,
  Quote,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BOARD_MEMBERS, IMAGES } from '../data/clubData';
import { AboutPageSettings, BoardMember, ClubMemberRecord, ContactPageSettings, Language, PageId } from '../types';
import { AvatarIllustration, ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';

interface AboutPageProps {
  language: Language;
  members?: ClubMemberRecord[];
  activitiesCount?: number;
  settings: AboutPageSettings;
  contactSettings: ContactPageSettings;
  onNavigate: (page: PageId) => void;
}

const GALLERY_IMAGES = [
  { src: IMAGES.clubBuilding, ar: 'مقر نادي إرث', en: 'Erth Club Headquarters' },
  { src: IMAGES.workshopSeminar, ar: 'ورش العمل والاجتماعات', en: 'Workshops & Seminars' },
  { src: IMAGES.techAward, ar: 'تكريم الفائزين في المسابقات', en: 'Competition Awards' },
  { src: IMAGES.outdoorTeam, ar: 'لقاءات الحوار المفتوح', en: 'Outdoor Dialogue Sessions' },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  language,
  members = [],
  activitiesCount = 0,
  settings,
  contactSettings,
  onNavigate,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState<BoardMember | null>(null);

  const isAr = language === 'ar';
  const galleryImages = settings.gallery.length ? settings.gallery : GALLERY_IMAGES;
  const safeActivePhotoIdx = activePhotoIdx % galleryImages.length;
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const leadershipList: BoardMember[] = [
    ...BOARD_MEMBERS,
    ...members
      .filter((m) => m.role === 'admin' || m.role === 'supervisor')
      .map((m) => ({
        id: m.id,
        name: m.name,
        role:
          m.role === 'admin'
            ? { ar: 'إدارة النادي', en: 'Club Administration' }
            : { ar: `مشرف — ${m.committee.ar}`, en: `Supervisor — ${m.committee.en}` },
        gender: m.gender,
        bio: {
          ar: m.bio || m.committee.ar,
          en: m.bio || m.committee.en,
        },
      })),
  ];

  return (
    <div className="pb-10">
      {/* Subpage Hero Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-white/15">
        <SafeImage
          src={IMAGES.heroSunset}
          alt={isAr ? 'عن نادي إرث' : 'About Erth Club'}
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
            <span className="text-[#FFA64D] font-semibold">{isAr ? 'عن النادي' : 'About Us'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/12 backdrop-blur-xl border border-white/25 text-[#F28C28] erth-3d-icon flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'عن النادي' : 'About Erth Club'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr ? 'نادي إرث .. مساحة تصنع الفرق' : 'Erth Club .. A Space That Makes a Difference'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Top 3-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Vision, Mission, Goals */}
          <div className="lg:col-span-4 space-y-4 flex flex-col">
            <div className="rounded-2xl erth-glass erth-3d-card p-5 flex-1">
              <div className="flex items-center gap-2.5 mb-2">
                <Eye className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-base text-[#073568] dark:text-white">
                  {isAr ? 'الرؤية' : 'Vision'}
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
                {settings.vision[language]}
              </p>
            </div>

            <div className="rounded-2xl erth-glass erth-3d-card p-5 flex-1">
              <div className="flex items-center gap-2.5 mb-2">
                <Target className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-base text-[#073568] dark:text-white">
                  {isAr ? 'الرسالة' : 'Mission'}
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-relaxed">
                {settings.mission[language]}
              </p>
            </div>

            <div className="rounded-2xl erth-glass erth-3d-card p-5 flex-1">
              <div className="flex items-center gap-2.5 mb-2.5">
                <BarChart3 className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-base text-[#073568] dark:text-white">
                  {isAr ? 'الأهداف' : 'Objectives'}
                </h2>
              </div>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-sky-50/85">
                <li className="flex items-center gap-2">
                  <span className="text-[#F28C28] dark:text-[#FFA64D] font-bold">·</span>
                  <span>{settings.objectives[language][0] || ''}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#F28C28] dark:text-[#FFA64D] font-bold">·</span>
                  <span>{settings.objectives[language][1] || ''}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#F28C28] dark:text-[#FFA64D] font-bold">·</span>
                  <span>{settings.objectives[language][2] || ''}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#F28C28] dark:text-[#FFA64D] font-bold">·</span>
                  <span>{settings.objectives[language][3] || ''}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Historical Overview & Quote */}
          <div className="lg:col-span-4 rounded-2xl erth-glass erth-3d-card erth-generative-surface p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <FileText className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'نبذة تاريخية عن النادي' : 'Historical Overview'}
                </h2>
              </div>

              <p className="text-sm text-slate-600 dark:text-sky-50/85 leading-loose">
                {settings.history[language]}
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-[#F28C28]/45 bg-[#F28C28]/12 dark:bg-[#F28C28]/14 backdrop-blur-md p-5 text-center shadow-[0_10px_28px_rgba(242,140,40,0.14),inset_0_1px_0_rgba(255,255,255,0.28)]">
              <Quote className="w-6 h-6 text-[#F28C28] dark:text-[#FFA64D] mx-auto mb-2" />
              <p className="font-display font-bold text-base sm:text-lg text-[#073568] dark:text-orange-100 leading-relaxed">
                {settings.quote[language]}
              </p>
            </div>
          </div>

          {/* Club HQ Showcase + Stats */}
          <div className="lg:col-span-4 rounded-2xl erth-glass erth-3d-card p-5 flex flex-col justify-between">
            <div className="grid grid-cols-12 gap-3">
              {/* Main HQ Image */}
              <div className="col-span-8 relative rounded-xl erth-3d-frame overflow-hidden h-52 bg-[#03172e] border border-white/20">
                <SafeImage
                  src={galleryImages[safeActivePhotoIdx].src}
                  alt={isAr ? galleryImages[safeActivePhotoIdx].ar : galleryImages[safeActivePhotoIdx].en}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#031934]/85 via-transparent to-transparent" />

                <div className="absolute top-2.5 right-2.5">
                  <ErthLogo size="sm" />
                </div>

                {/* Prev / Next arrows */}
                <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActivePhotoIdx(
                        (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                      )
                    }
                    className="w-7 h-7 rounded-full bg-[#073568]/65 backdrop-blur-md border border-white/25 text-white hover:bg-[#F28C28] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length)
                    }
                    className="w-7 h-7 rounded-full bg-[#073568]/65 backdrop-blur-md border border-white/25 text-white hover:bg-[#F28C28] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 px-3 py-1 rounded-full erth-btn-vibrant text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'معرض الصور' : 'Photo Gallery'}
                </button>
              </div>

              {/* 3 Side Thumbnails */}
              <div className="col-span-4 flex flex-col gap-2">
                {galleryImages.slice(1, 4).map((img, i) => {
                  const realIdx = i + 1;
                  return (
                    <button
                      key={img.ar}
                      type="button"
                      onClick={() => setActivePhotoIdx(realIdx)}
                      className={`relative rounded-lg overflow-hidden flex-1 border transition-all cursor-pointer ${
                        activePhotoIdx === realIdx
                          ? 'border-[#f97316] ring-1 ring-[#f97316]'
                          : 'border-sky-900/15 dark:border-sky-300/20 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={img.src}
                        alt={isAr ? img.ar : img.en}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Club Metrics Strip */}
            <div className="grid grid-cols-3 gap-3 my-4 pt-4 border-t border-[#073568]/10 dark:border-white/15 text-center tabular-nums">
              <div className="flex flex-col items-center">
                <Star className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#073568] dark:text-white">
                  2026
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'سنة التأسيس' : 'Founded Year'}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <Calendar className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#073568] dark:text-white">
                  {activitiesCount}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'برنامج ونشاط' : 'Club Programs'}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <Users className="w-5 h-5 text-[#073568] dark:text-[#38bdf8] mb-1" />
                <div className="font-display font-extrabold text-lg text-[#073568] dark:text-white">
                  {members.length}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-sky-100/65">
                  {isAr ? 'عضو مسجل' : 'Registered Members'}
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="px-5 py-2 rounded-full border border-[#F28C28]/70 dark:border-[#FFA64D]/55 erth-glass-subtle text-[#073568] dark:text-white hover:bg-[#F28C28] hover:text-white hover:border-[#F28C28] text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isAr ? 'اكتشف المزيد' : 'Discover More'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom 2-Column Row: Board & Supervisors | Club Photos & Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Board & Supervisors */}
          <div className="lg:col-span-7 rounded-2xl erth-glass p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'أعضاء الإدارة والمشرفون' : 'Board & Supervisors'}
                </h2>
              </div>
              {leadershipList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllMembers((prev) => !prev)}
                  className="text-xs font-semibold text-[#073568]/80 dark:text-sky-100/75 hover:text-[#F28C28] dark:hover:text-[#FFA64D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>
                    {showAllMembers
                      ? isAr
                        ? 'إخفاء التفاصيل'
                        : 'Compact View'
                      : isAr
                        ? 'عرض جميع الأعضاء'
                        : 'View All Members'}
                  </span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {leadershipList.length === 0 ? (
              <div className="flex-1 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-8 flex flex-col items-center justify-center text-center gap-3">
                <Users className="w-8 h-8 text-[#073568] dark:text-[#38bdf8]" />
                <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'لم تُضف بيانات أعضاء الإدارة والمشرفين بعد.'
                    : 'No board or supervisor profiles have been added yet.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {leadershipList.map((member, idx) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="rounded-xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D]/75 dark:hover:bg-[#073568]/65 p-4 flex flex-col items-center text-center cursor-pointer"
                  >
                    <AvatarIllustration
                      name={isAr ? member.name.ar : member.name.en}
                      gender={member.gender}
                      variant={idx}
                      size="md"
                      className="mb-3"
                    />
                    <h3 className="font-display font-bold text-xs sm:text-sm text-[#073568] dark:text-white leading-snug">
                      {isAr ? member.name.ar : member.name.en}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#F28C28] dark:text-[#FFA64D] mt-1">
                      {isAr ? member.role.ar : member.role.en}
                    </p>
                    {showAllMembers && (
                      <p className="text-[11px] text-slate-600 dark:text-sky-50/75 mt-2 pt-2 border-t border-[#073568]/10 dark:border-white/15">
                        {isAr ? member.bio.ar : member.bio.en}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Club Photos & Contact Info */}
          <div className="lg:col-span-5 rounded-2xl erth-glass p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Camera className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
              <h2 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                {isAr ? 'صور ومعلومات عن النادي' : 'Club Media & Information'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              {/* Media preview + thumbnails */}
              <div className="sm:col-span-7 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="relative w-full h-36 rounded-xl overflow-hidden block group cursor-pointer border border-sky-300/20"
                >
                  <SafeImage
                    src={IMAGES.outdoorTeam}
                    alt={isAr ? 'أنشطة نادي إرث' : 'Erth Club Activities'}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-[#f97316] text-white flex items-center justify-center shadow-lg border border-white/25">
                      <Play className="w-5 h-5 fill-current" />
                    </span>
                  </div>
                </button>
                <div className="grid grid-cols-4 gap-2">
                  {galleryImages.map((img, i) => (
                    <button
                      key={img.ar}
                      type="button"
                      onClick={() => {
                        setActivePhotoIdx(i);
                        setLightboxOpen(true);
                      }}
                      className="h-12 rounded-lg overflow-hidden border border-sky-900/15 dark:border-sky-300/20 hover:border-[#f97316] dark:hover:border-[#fb923c] cursor-pointer"
                    >
                      <SafeImage
                        src={img.src}
                        alt={isAr ? img.ar : img.en}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Info Details */}
              <div className="sm:col-span-5 flex flex-col justify-between space-y-2 text-xs">
                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'مقر النادي' : 'Headquarters'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80">
                      {contactSettings.location[language]}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'ساعات العمل' : 'Hours'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80 tabular-nums">
                      {contactSettings.hours[language]}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <Phone className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'التواصل' : 'Phone'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80 font-mono tabular-nums" dir="ltr">
                      {contactSettings.phone}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl erth-glass-subtle px-3 py-2 flex items-start gap-2">
                  <Mail className="w-4 h-4 text-[#f97316] dark:text-[#fb923c] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#08203a] dark:text-white">
                      {isAr ? 'البريد الإلكتروني' : 'Email'}
                    </div>
                    <div className="text-slate-600 dark:text-sky-50/80 font-mono">
                      {contactSettings.email}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full py-2 rounded-full erth-btn-vibrant font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isAr ? 'كل الصور' : 'All Photos'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021226]/78 backdrop-blur-md">
          <div className="w-full max-w-3xl rounded-2xl erth-glass erth-generative-surface overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#073568]/12 dark:border-white/15">
              <h3 className="font-display font-bold text-base text-[#073568] dark:text-white">
                {isAr
                  ? galleryImages[safeActivePhotoIdx].ar
                  : galleryImages[safeActivePhotoIdx].en}
              </h3>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-[#03172e]">
              <SafeImage
                src={galleryImages[safeActivePhotoIdx].src}
                alt={isAr ? galleryImages[safeActivePhotoIdx].ar : galleryImages[safeActivePhotoIdx].en}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 grid grid-cols-4 gap-3">
              {galleryImages.map((img, i) => (
                <button
                  key={img.ar}
                  type="button"
                  onClick={() => setActivePhotoIdx(i)}
                  className={`h-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    i === activePhotoIdx ? 'border-[#F28C28]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img.src}
                    alt={isAr ? img.ar : img.en}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Board Member Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021226]/78 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl erth-glass erth-generative-surface p-6 text-center">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <AvatarIllustration
              name={isAr ? selectedMember.name.ar : selectedMember.name.en}
              gender={selectedMember.gender}
              size="lg"
              className="mx-auto mb-4"
            />
            <h3 className="font-display font-bold text-xl text-[#073568] dark:text-white">
              {isAr ? selectedMember.name.ar : selectedMember.name.en}
            </h3>
            <p className="text-sm font-semibold text-[#F28C28] dark:text-[#FFA64D] mt-1">
              {isAr ? selectedMember.role.ar : selectedMember.role.en}
            </p>
            <p className="text-sm text-slate-600 dark:text-sky-50/85 mt-4 leading-relaxed">
              {isAr ? selectedMember.bio.ar : selectedMember.bio.en}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedMember(null);
                onNavigate('contact');
              }}
              className="mt-6 px-6 py-2 rounded-full erth-btn-vibrant text-xs font-bold cursor-pointer"
            >
              {isAr ? 'التواصل مع الإدارة' : 'Contact Leadership'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
