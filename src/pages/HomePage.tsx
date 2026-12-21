import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  Laptop,
  Leaf,
  MapPin,
  Megaphone,
  Palette,
  Play,
  BookOpen,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  HERO_SLIDES,
} from '../data/clubData';
import {
  ActivityCategoryId,
  ClubEvent,
  ClubActivity,
  Language,
  NewsArticle,
  PageId,
  HomepageSettings,
} from '../types';
import { ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';

interface HomePageProps {
  language: Language;
  news: NewsArticle[];
  events: ClubEvent[];
  activities: ClubActivity[];
  homepageSettings: HomepageSettings;
  onNavigate: (page: PageId) => void;
  onSelectCategory: (category: ActivityCategoryId) => void;
  onOpenNewsArticle: (articleId: string) => void;
  onRegisterEvent: (eventId: string) => void;
}

const CATEGORY_ICONS: Record<ActivityCategoryId, React.ComponentType<{ className?: string }>> = {
  volunteer: Heart,
  art: Palette,
  cultural: BookOpen,
  sports: Trophy,
  tech: Laptop,
  environmental: Leaf,
  media: Camera,
  social: Users,
  scouting: Compass,
};

export const HomePage: React.FC<HomePageProps> = ({
  language,
  news,
  events,
  activities,
  homepageSettings,
  onNavigate,
  onSelectCategory,
  onOpenNewsArticle,
  onRegisterEvent,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const ChevronNav = isAr ? ChevronLeft : ChevronRight;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];
  const featuredEvent = events[0];
  const topRowCategories = ACTIVITY_CATEGORIES.slice(0, 5);
  const bottomRowCategories = ACTIVITY_CATEGORIES.slice(5, 9);

  return (
    <div className="pb-6">
      {/* Hero Banner */}
      <section className="relative min-h-[520px] sm:min-h-[580px] flex items-center overflow-hidden bg-[#03172e]">
        <SafeImage
          src={homepageSettings.hero_image_url || currentSlide.image}
          alt={isAr ? currentSlide.eyebrow.ar : currentSlide.eyebrow.en}
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 scale-[1.02]"
        />
        {/* Deep #073568 atmospheric wash & vibrant #F28C28 rim bloom over hero photography */}
        <div
          className={`absolute inset-0 ${
            isAr
              ? 'bg-gradient-to-l from-[#031934]/96 via-[#073568]/80 to-[#073568]/32'
              : 'bg-gradient-to-r from-[#031934]/96 via-[#073568]/80 to-[#073568]/32'
          }`}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 20% 28%, rgba(242, 140, 40, 0.22), transparent 48%)',
          }}
          aria-hidden="true"
        />
        {/* Subtle generative orbital geometry in Hero */}
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.14]"
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <g fill="none" stroke="#FFFFFF" strokeWidth="0.8">
            <circle cx={isAr ? '220' : '980'} cy="250" r="180" strokeDasharray="5 7" />
            <circle cx={isAr ? '220' : '980'} cy="250" r="270" stroke="#F28C28" strokeOpacity="0.65" />
            <circle cx={isAr ? '220' : '980'} cy="250" r="360" strokeDasharray="2 9" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#f4f8fc] dark:from-[#03172e] via-[#f4f8fc]/45 dark:via-[#03172e]/65 to-transparent" />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-28">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-semibold text-[#38bdf8] tracking-wide mb-2">
              {isAr ? currentSlide.eyebrow.ar : currentSlide.eyebrow.en}
            </p>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[56px] leading-[1.14] text-white mb-4 drop-shadow-[0_6px_22px_rgba(2,18,38,0.55)]">
              {((isAr ? homepageSettings.hero_title.ar : homepageSettings.hero_title.en).trim()) || (isAr ? `${currentSlide.titlePart1.ar} ${currentSlide.titleHighlight.ar}` : `${currentSlide.titlePart1.en} ${currentSlide.titleHighlight.en}`)}
            </h1>

            <p className="text-base sm:text-lg text-sky-50/90 leading-relaxed mb-7 max-w-md">
              {(isAr ? homepageSettings.hero_subtitle.ar : homepageSettings.hero_subtitle.en) || (isAr ? currentSlide.subtitle.ar : currentSlide.subtitle.en)}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('activities')}
                className="px-7 py-3 rounded-full erth-btn-vibrant font-bold text-sm sm:text-base inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span>{(isAr ? homepageSettings.primary_cta_label.ar : homepageSettings.primary_cta_label.en) || (isAr ? 'اكتشف أنشطتنا' : 'Explore Activities')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="px-5 py-2.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/30 backdrop-blur-2xl text-white font-semibold text-sm sm:text-base transition-all inline-flex items-center gap-2.5 shadow-[0_10px_28px_rgba(3,23,46,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-[#F28C28]/25 border border-[#F28C28]/55 flex items-center justify-center shadow-[0_0_12px_rgba(242,140,40,0.4)]">
                  <Play className="w-3.5 h-3.5 fill-current text-[#FFA64D]" />
                </span>
                <span>{isAr ? 'شاهد الفيديو' : 'Watch Video'}</span>
              </button>
            </div>
          </div>

          {/* Slide Indicators */}
          <div className="mt-10 flex items-center justify-center gap-2">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeSlide
                    ? 'w-8 bg-gradient-to-l from-[#FFA64D] to-[#F28C28] shadow-[0_0_12px_rgba(242,140,40,0.75)]'
                    : 'w-2 bg-white/40 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 -mt-3 mb-6">
        <div className="rounded-2xl erth-glass erth-generative-surface p-5 text-center">
          <p className="text-sm sm:text-base text-slate-700 dark:text-sky-100/85 leading-relaxed">{(isAr ? homepageSettings.about_text.ar : homepageSettings.about_text.en) || (isAr ? 'نادي إرث — مبادرات وأنشطة هادفة لخدمة المجتمع.' : 'ERTH Club — meaningful initiatives and activities for the community.')}</p>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Club Activities 9-Category Frosted Glass Card */}
        <section className={`-mt-16 relative z-20 rounded-3xl erth-glass erth-generative-surface p-6 sm:p-8 ${homepageSettings.show_activities ? '' : 'hidden'}`}>
          <div className="text-center mb-6">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#073568] dark:text-white">
              {isAr ? 'أنشطة النادي' : 'Club Activities'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-sky-100/75 mt-1">
              {isAr
                ? 'فرص حقيقية لاكتشاف قدراتك وتطوير مهاراتك'
                : 'Real opportunities to discover your talents and sharpen your skills'}
            </p>
          </div>

          {/* Top 5 Categories */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {topRowCategories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="group rounded-2xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D]/80 hover:bg-white/92 dark:hover:bg-[#073568]/65 px-4 py-5 flex flex-col items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span
                    className="w-12 h-12 rounded-xl bg-white/80 dark:bg-white/10 border border-[#073568]/10 dark:border-white/15 erth-3d-icon flex items-center justify-center transition-transform group-hover:-translate-y-1 group-hover:scale-105"
                    style={{ color: cat.accentColor }}
                  >
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="font-display font-semibold text-sm text-[#073568] dark:text-sky-50 whitespace-nowrap">
                    {isAr ? cat.name.ar : cat.name.en}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom 4 Categories Centered */}
          <div className="mt-3 sm:mt-4 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {bottomRowCategories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="group rounded-2xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D]/80 hover:bg-white/92 dark:hover:bg-[#073568]/65 px-4 py-5 flex flex-col items-center justify-center gap-2.5 cursor-pointer"
                >
                  <span
                    className="w-12 h-12 rounded-xl bg-white/80 dark:bg-white/10 border border-[#073568]/10 dark:border-white/15 erth-3d-icon flex items-center justify-center transition-transform group-hover:-translate-y-1 group-hover:scale-105"
                    style={{ color: cat.accentColor }}
                  >
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="font-display font-semibold text-sm text-[#073568] dark:text-sky-50 whitespace-nowrap">
                    {isAr ? cat.name.ar : cat.name.en}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom 3-Column Bento Grid: Upcoming Events | Latest News | Join CTA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Upcoming Events */}
          <div className={`lg:col-span-4 rounded-3xl erth-glass erth-3d-card p-5 flex flex-col justify-between ${homepageSettings.show_events ? '' : 'hidden'}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'الفعاليات القادمة' : 'Upcoming Events'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-xs font-semibold text-[#073568]/80 dark:text-sky-100/80 hover:text-[#F28C28] dark:hover:text-[#FFA64D] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>{isAr ? 'عرض الكل' : 'View All'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {featuredEvent ? (
              <div className="relative rounded-2xl erth-3d-frame overflow-hidden flex-1 min-h-[220px] flex flex-col justify-end border border-white/25 group">
                <SafeImage
                  src={featuredEvent.image}
                  alt={isAr ? featuredEvent.title.ar : featuredEvent.title.en}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#031934]/95 via-[#073568]/55 to-transparent" />

                {/* Date block */}
                <div
                  className={`absolute top-3 ${
                    isAr ? 'left-3' : 'right-3'
                  } rounded-xl erth-btn-vibrant px-3 py-2 text-center tabular-nums`}
                >
                  <div className="text-lg font-extrabold leading-none">{featuredEvent.day}</div>
                  <div className="text-[11px] font-semibold mt-0.5">
                    {isAr ? featuredEvent.month.ar : featuredEvent.month.en}
                  </div>
                  <div className="text-[10px] opacity-90">{featuredEvent.year}</div>
                </div>

                <div className="relative z-10 p-4">
                  <h4 className="font-display font-bold text-base text-white">
                    {isAr ? featuredEvent.title.ar : featuredEvent.title.en}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-sky-100/90 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    <span>
                      {isAr ? featuredEvent.location.ar : featuredEvent.location.en}
                    </span>
                  </div>
                  <p className="text-xs text-sky-50/80 mt-1.5 line-clamp-2">
                    {isAr ? featuredEvent.description.ar : featuredEvent.description.en}
                  </p>
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => onRegisterEvent(featuredEvent.id)}
                      className="px-4 py-1.5 rounded-full erth-btn-vibrant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>{isAr ? 'سجل الآن' : 'Register Now'}</span>
                      <ArrowIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-[220px] rounded-2xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-6 flex flex-col items-center justify-center text-center gap-3">
                <Calendar className="w-8 h-8 text-[#F28C28] dark:text-[#FFA64D]" />
                <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'لا توجد فعاليات قادمة معلنة حالياً'
                    : 'No upcoming events scheduled at the moment'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('activities')}
                  className="px-4 py-1.5 rounded-full border border-[#F28C28]/70 dark:border-[#FFA64D]/60 text-xs font-bold text-[#F28C28] dark:text-[#FFA64D] hover:bg-[#F28C28] hover:text-white transition-colors cursor-pointer"
                >
                  {isAr ? 'تصفح الأنشطة' : 'Browse Activities'}
                </button>
              </div>
            )}
          </div>

          {/* Latest News */}
          <div className={`lg:col-span-4 rounded-3xl erth-glass erth-3d-card p-5 flex flex-col ${homepageSettings.show_news ? '' : 'hidden'}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'أحدث الأخبار' : 'Latest News'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="text-xs font-semibold text-[#073568]/80 dark:text-sky-100/80 hover:text-[#F28C28] dark:hover:text-[#FFA64D] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>{isAr ? 'عرض الكل' : 'View All'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 flex flex-col">
              {news.length === 0 ? (
                <div className="flex-1 min-h-[220px] rounded-2xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 p-6 flex flex-col items-center justify-center text-center gap-3">
                  <Megaphone className="w-8 h-8 text-[#073568] dark:text-[#38bdf8]" />
                  <p className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                    {isAr
                      ? 'لا توجد أخبار منشورة حالياً'
                      : 'No news articles published yet'}
                  </p>
                </div>
              ) : (
                <div className="flex-1 divide-y divide-[#073568]/10 dark:divide-white/12">
                  {news.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenNewsArticle(item.id)}
                      className="w-full py-3 first:pt-0 last:pb-0 flex items-center gap-3 text-start group cursor-pointer"
                    >
                      <SafeImage
                        src={item.image}
                        alt={isAr ? item.title.ar : item.title.en}
                        className="w-24 h-16 rounded-xl object-cover shrink-0 border border-[#073568]/12 dark:border-white/20 shadow-[0_6px_16px_rgba(7,53,104,0.18)] group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display font-semibold text-sm text-[#073568] dark:text-white group-hover:text-[#F28C28] dark:group-hover:text-[#FFA64D] transition-colors line-clamp-2">
                          {isAr ? item.title.ar : item.title.en}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-sky-100/60 mt-1 tabular-nums">
                          {isAr ? item.date.ar : item.date.en}
                        </p>
                      </div>
                      <ChevronNav className="w-4 h-4 text-slate-400 dark:text-sky-200/60 group-hover:text-[#F28C28] dark:group-hover:text-[#FFA64D] shrink-0 transition-colors" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Join Us CTA Card */}
          <div className="lg:col-span-4 rounded-3xl erth-glass erth-3d-card erth-generative-surface p-6 flex flex-col justify-between relative overflow-hidden">
            {/* Subtle generative geometric accent inside CTA card */}
            <svg
              className="pointer-events-none absolute -top-10 -left-10 w-52 h-52 opacity-15 dark:opacity-20"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <g fill="none" stroke="#F28C28" strokeWidth="1">
                <circle cx="100" cy="100" r="45" />
                <circle cx="100" cy="100" r="70" strokeDasharray="4 6" />
                <circle cx="100" cy="100" r="95" stroke="#073568" className="dark:stroke-sky-300" />
              </g>
            </svg>

            <div className="relative z-10">
              <div className="w-11 h-11 rounded-xl bg-[#F28C28]/14 dark:bg-white/10 border border-[#F28C28]/35 dark:border-white/20 text-[#F28C28] dark:text-[#FFA64D] erth-3d-icon flex items-center justify-center mb-4">
                <Users className="w-6 h-6" />
              </div>

              <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-snug text-[#073568] dark:text-white">
                {isAr ? 'معاً ..' : 'Together ..'}
                <span className="block text-[#F28C28] dark:text-[#FFA64D]">
                  {isAr
                    ? 'نصنع جيلاً مبدعاً ومؤثراً'
                    : 'Building an Inspiring Generation'}
                </span>
              </h3>

              <p className="text-sm text-slate-600 dark:text-sky-100/80 mt-3 leading-relaxed">
                {isAr
                  ? 'انضم إلى نادي إرث، وكن جزءاً من مجتمع شبابي ملهم يساهم في صناعة التغيير وتنمية المهارات.'
                  : 'Join Erth Club and become part of an inspiring youth community driving positive change and growth.'}
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onNavigate('membership')}
                className="px-6 py-2.5 rounded-full erth-btn-vibrant text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>{isAr ? 'انضم الآن' : 'Join Now'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <ErthLogo size="md" className="opacity-95 drop-shadow-[0_8px_18px_rgba(7,53,104,0.3)]" />
            </div>
          </div>
        </section>
      </div>

      {/* Live activity registration snapshot from Supabase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="rounded-3xl erth-glass erth-generative-surface p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div><p className="text-xs font-bold tracking-wider text-[#F28C28]">{isAr ? 'مؤشرات مباشرة' : 'LIVE CLUB DATA'}</p><h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#073568] dark:text-white mt-1">{isAr ? 'المشاركة في أنشطة النادي' : 'Participation in Club Activities'}</h2><p className="text-xs text-slate-500 dark:text-sky-100/65 mt-1">{isAr ? 'الأعداد تمثل التسجيلات التي اعتمدها المنظم أو الإدارة.' : 'Counts include registrations approved by an organizer or administrator.'}</p></div>
            <button type="button" onClick={() => onNavigate('activities')} className="rounded-full erth-btn-vibrant px-4 py-2 text-xs font-bold">{isAr ? 'عرض كل الأنشطة' : 'View all activities'}</button>
          </div>
          {activities.length === 0 ? <p className="text-sm text-slate-500 dark:text-sky-100/70 py-5 text-center">{isAr ? 'ستظهر الأنشطة المنشورة هنا بعد إضافتها.' : 'Published activities will appear here when available.'}</p> : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{activities.slice(0, 6).map((activity) => {
            const percent = Math.min(100, Math.round((activity.participantsCount / Math.max(1, activity.capacity)) * 100));
            return <button key={activity.id} type="button" onClick={() => onNavigate('activities')} className="text-start rounded-2xl erth-glass-subtle p-4 hover:-translate-y-0.5 transition-transform border border-sky-900/10 dark:border-sky-100/10">
              <div className="flex items-start justify-between gap-3"><span className="font-bold text-sm text-[#073568] dark:text-white line-clamp-2">{isAr ? activity.title.ar : activity.title.en}</span><span className="shrink-0 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-1 text-[11px] font-bold tabular-nums">{activity.participantsCount} {isAr ? 'مسجل' : 'registered'}</span></div>
              <div className="mt-4 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#F28C28] to-emerald-500 transition-all duration-700" style={{ width: `${percent}%` }}/></div>
              <div className="mt-2 flex justify-between text-[11px] text-slate-500 dark:text-sky-100/65"><span>{isAr ? 'نسبة اكتمال المقاعد' : 'Capacity used'}</span><span className="tabular-nums">{activity.participantsCount}/{activity.capacity}</span></div>
            </button>;
          })}</div>}
        </div>
      </section>

      {/* Club Video Showcase Modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021226]/78 backdrop-blur-md">
          <div className="w-full max-w-2xl rounded-2xl erth-glass erth-generative-surface overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#073568]/12 dark:border-white/15">
              <h3 className="font-display font-bold text-base text-[#073568] dark:text-white">
                {isAr ? 'الفيلم التعريفي — نادي إرث' : 'Erth Club Showcase Film'}
              </h3>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-video bg-[#03172e]">
              <SafeImage
                src={currentSlide.image}
                alt="Erth Club Video Showcase"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#031934] via-[#073568]/45 to-transparent flex flex-col justify-end p-6">
                <div className="flex items-center gap-3 mb-2">
                  <ErthLogo size="sm" />
                  <span className="text-white font-display font-bold text-lg">
                    {isAr
                      ? 'نادي إرث — نصنع الحاضر... ونترك إرث المستقبل'
                      : 'Erth Club — Shaping the Present... Leaving Future Legacy'}
                  </span>
                </div>
                <p className="text-sm text-sky-50/90">
                  {isAr
                    ? 'منصة شبابية تأسست عام 2026م في دار الشباب مراكب قدور بسوق أهراس لصقل المواهب وتنمية القدرات عبر تسعة مجالات ثقافية وفنية وتقنية وتطوعية.'
                    : 'A youth platform founded in 2026 at Dar El Chebab Marakeb Kaddour, Souk Ahras, cultivating talent across nine cultural, artistic, tech, and volunteer tracks.'}
                </p>
              </div>
            </div>
            <div className="px-5 py-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setVideoModalOpen(false);
                  onNavigate('about');
                }}
                className="px-4 py-2 rounded-xl erth-btn-vibrant text-xs font-bold cursor-pointer"
              >
                {isAr ? 'تعرّف أكثر عن النادي' : 'Learn More About Us'}
              </button>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#073568]/18 dark:border-white/20 text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
