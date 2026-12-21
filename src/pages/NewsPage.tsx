import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Camera,
  Home,
  Megaphone,
  Newspaper,
  Search,
  Trophy,
  User,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import { Language, NewsArticle, NewsCategoryId, PageId } from '../types';
import { SafeImage } from '../components/SafeImage';

interface NewsPageProps {
  language: Language;
  news: NewsArticle[];
  selectedArticleId: string;
  onSelectArticle: (id: string) => void;
  onNavigate: (page: PageId) => void;
}

const NEWS_CATEGORIES: { id: NewsCategoryId; ar: string; en: string }[] = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'competitions', ar: 'نتائج المسابقات', en: 'Competitions' },
  { id: 'gallery', ar: 'التغطيات المصورة', en: 'Photo Coverage' },
  { id: 'achievements', ar: 'إنجازات الأعضاء', en: 'Achievements' },
  { id: 'general', ar: 'أخبار عامة', en: 'General' },
];

export const NewsPage: React.FC<NewsPageProps> = ({
  language,
  news,
  selectedArticleId,
  onSelectArticle,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<NewsCategoryId>('all');
  const [activeGalleryImage, setActiveGalleryImage] = useState<string | null>(null);

  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const filteredNews = useMemo(() => {
    return news.filter((article) => {
      const matchesCat = categoryFilter === 'all' || article.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCat;
      const title = (isAr ? article.title.ar : article.title.en).toLowerCase();
      const summary = (isAr ? article.summary.ar : article.summary.en).toLowerCase();
      return matchesCat && (title.includes(q) || summary.includes(q));
    });
  }, [news, categoryFilter, searchQuery, isAr]);

  const activeArticle = useMemo(() => {
    return (
      news.find((n) => n.id === selectedArticleId) ||
      filteredNews[0] ||
      news[0]
    );
  }, [news, filteredNews, selectedArticleId]);

  const displayedHeroImage = activeGalleryImage || activeArticle?.image;

  const getCategoryIcon = (cat: NewsArticle['category']) => {
    switch (cat) {
      case 'competitions':
        return Trophy;
      case 'gallery':
        return Camera;
      case 'achievements':
        return Award;
      default:
        return Megaphone;
    }
  };

  return (
    <div className="pb-10">
      {/* Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#031934] border-b border-sky-300/20">
        <SafeImage
          src={IMAGES.heroSunset}
          alt={isAr ? 'أخبار نادي إرث' : 'Erth Club News'}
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
            <span className="text-[#FFA64D] font-semibold">{isAr ? 'الأخبار' : 'News'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/12 backdrop-blur-xl border border-white/25 text-[#FFA64D] flex items-center justify-center erth-3d-icon">
              <Newspaper className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white drop-shadow-sm">
                {isAr ? 'الأخبار' : 'News & Updates'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'كل ما هو جديد عن النادي من إنجازات، فعاليات، وتغطيات مميزة'
                  : 'All the latest club achievements, events, and photo coverage'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Master-Detail News Layout */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right (RTL Start): News Filter & List */}
          <div className="lg:col-span-6 rounded-2xl erth-glass erth-generative-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#F28C28] dark:text-[#FFA64D]" />
                <h2 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'أحدث الأخبار' : 'Latest News'}
                </h2>
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as NewsCategoryId)}
                  aria-label={isAr ? 'تصفية حسب القسم' : 'Filter by category'}
                  className="h-9 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-xs font-medium text-[#073568] dark:text-sky-50 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                >
                  <option value="all">{isAr ? 'جميع الأقسام' : 'All Sections'}</option>
                  {NEWS_CATEGORIES.slice(1).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {isAr ? cat.ar : cat.en}
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-44">
                  <Search className={`w-4 h-4 text-slate-400 dark:text-sky-200/60 absolute top-2.5 ${isAr ? 'left-3' : 'right-3'}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث في الأخبار...' : 'Search news...'}
                    className={`w-full h-9 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-xs text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors ${
                      isAr ? 'pr-3 pl-8' : 'pl-3 pr-8'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Category Segmented Buttons */}
            <div className="flex flex-wrap gap-2">
              {NEWS_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'erth-btn-vibrant'
                        : 'erth-glass-subtle text-[#073568] dark:text-sky-50 hover:border-[#F28C28] dark:hover:border-[#FFA64D]'
                    }`}
                  >
                    {isAr ? cat.ar : cat.en}
                  </button>
                );
              })}
            </div>

            {/* News Cards List */}
            {filteredNews.length === 0 ? (
              <div className="py-12 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 bg-white/45 dark:bg-[#041d38]/40 text-center text-sm text-slate-600 dark:text-sky-100/80">
                {news.length === 0
                  ? isAr
                    ? 'لا توجد أخبار منشورة حالياً.'
                    : 'No news articles have been published yet.'
                  : isAr
                    ? 'لا توجد أخبار مطابقة لبحثك حالياً.'
                    : 'No news articles match your current filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNews.map((article) => {
                  const isSelected = activeArticle?.id === article.id;
                  const CatIcon = getCategoryIcon(article.category);
                  return (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => {
                        onSelectArticle(article.id);
                        setActiveGalleryImage(null);
                      }}
                      className={`w-full text-start rounded-xl border p-3.5 erth-3d-card flex flex-col sm:flex-row gap-3.5 cursor-pointer ${
                        isSelected
                          ? 'border-[#F28C28] dark:border-[#FFA64D] bg-[#F28C28]/10 dark:bg-[#073568]/80 shadow-[0_12px_28px_-8px_rgba(242,140,40,0.3)]'
                          : 'erth-glass-subtle hover:border-[#F28C28]/60 dark:hover:border-[#FFA64D]/60'
                      }`}
                    >
                      <SafeImage
                        src={article.image}
                        alt={isAr ? article.title.ar : article.title.en}
                        className="w-full sm:w-36 h-28 rounded-lg object-cover shrink-0 erth-3d-frame"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F28C28] dark:text-[#FFA64D] mb-1">
                            <CatIcon className="w-3.5 h-3.5" />
                            <span>
                              {isAr ? article.categoryLabel.ar : article.categoryLabel.en}
                            </span>
                          </div>
                          <h3 className="font-display font-bold text-sm sm:text-base text-[#073568] dark:text-white line-clamp-2">
                            {isAr ? article.title.ar : article.title.en}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-sky-50/75 mt-1 line-clamp-2">
                            {isAr ? article.summary.ar : article.summary.en}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-sky-100/60">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5" />
                            {isAr ? article.date.ar : article.date.en}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#073568] dark:text-[#38bdf8] font-semibold">
                            <span>{isAr ? 'اقرأ المزيد' : 'Read More'}</span>
                            <ArrowIcon className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left (RTL End): Selected Article Detail */}
          {activeArticle ? (
            <article className="lg:col-span-6 rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-sky-100/70">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span>{isAr ? 'الرئيسية' : 'Home'}</span>
                  <span>/</span>
                  <span>{isAr ? 'الأخبار' : 'News'}</span>
                  <span>/</span>
                  <span className="text-[#073568] dark:text-white font-medium">
                    {isAr ? activeArticle.categoryLabel.ar : activeArticle.categoryLabel.en}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 text-slate-600 dark:text-sky-100/80 hover:text-[#F28C28] dark:hover:text-[#FFA64D] cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>{isAr ? 'العودة إلى الأخبار' : 'Back to News'}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F28C28] dark:text-[#FFA64D] mb-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    {isAr ? activeArticle.categoryLabel.ar : activeArticle.categoryLabel.en}
                  </span>
                </div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#073568] dark:text-white leading-snug">
                  {isAr ? activeArticle.title.ar : activeArticle.title.en}
                </h2>
                <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#F28C28] dark:text-[#FFA64D]" />
                    {isAr ? activeArticle.date.ar : activeArticle.date.en}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-[#073568] dark:text-[#38bdf8]" />
                    {isAr ? activeArticle.author.ar : activeArticle.author.en}
                  </span>
                </div>
              </div>

              {/* Hero Article Photo */}
              <div className="rounded-xl overflow-hidden border border-[#073568]/15 dark:border-sky-300/20 aspect-video bg-[#031934] erth-3d-frame">
                <SafeImage
                  src={displayedHeroImage}
                  alt={isAr ? activeArticle.title.ar : activeArticle.title.en}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Article Body */}
              <div className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-sky-50/90 leading-relaxed">
                {activeArticle.body.map((para, i) => (
                  <p key={i}>{isAr ? para.ar : para.en}</p>
                ))}
              </div>

              <div className="text-center py-2">
                <p className="font-display font-bold text-base text-[#F28C28] dark:text-[#FFA64D]">
                  {isAr ? activeArticle.quote.ar : activeArticle.quote.en}
                </p>
              </div>

              {/* Gallery Thumbnails */}
              <div className="grid grid-cols-4 gap-2.5">
                {activeArticle.gallery.map((thumb, idx) => {
                  const selected = (activeGalleryImage || activeArticle.image) === thumb;
                  return (
                    <button
                      key={`${thumb}-${idx}`}
                      type="button"
                      onClick={() => setActiveGalleryImage(thumb)}
                      className={`h-16 sm:h-20 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#F28C28] shadow-[0_6px_16px_rgba(242,140,40,0.35)]'
                          : 'border-[#073568]/15 dark:border-sky-300/20 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={thumb}
                        alt={`${isAr ? activeArticle.title.ar : activeArticle.title.en} ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-full py-3 rounded-xl erth-btn-vibrant font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{isAr ? 'العودة إلى قائمة الأخبار' : 'Back to News & Home'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </article>
          ) : (
            <div className="lg:col-span-6 rounded-2xl erth-glass erth-generative-surface p-10 flex flex-col items-center justify-center text-center gap-4">
              <Newspaper className="w-10 h-10 text-[#F28C28] dark:text-[#FFA64D]" />
              <div className="space-y-1">
                <h2 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'لا توجد أخبار لعرضها حالياً' : 'No News Selected'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-sky-100/80">
                  {isAr
                    ? 'ستظهر تفاصيل الأخبار والتغطيات هنا فور نشرها من إدارة النادي.'
                    : 'Article details and photo coverage will appear here once published by the club.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="px-6 py-2.5 rounded-full erth-btn-vibrant text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{isAr ? 'العودة إلى الرئيسية' : 'Return Home'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
