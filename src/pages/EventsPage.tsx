import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  Users,
} from 'lucide-react';
import { IMAGES } from '../data/clubData';
import { ClubEvent, Language, PageId } from '../types';
import { SafeImage } from '../components/SafeImage';

interface EventsPageProps {
  language: Language;
  events: ClubEvent[];
  registeredEventIds: string[];
  onRegisterEvent: (eventId: string) => Promise<boolean> | boolean;
  onNavigate: (page: PageId) => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  language,
  events,
  registeredEventIds,
  onRegisterEvent,
  onNavigate,
}) => {
  const [confirmEventName, setConfirmEventName] = useState<string | null>(null);
  const [registeringEventIds, setRegisteringEventIds] = useState<string[]>([]);
  const isAr = language === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const handleRegister = async (evt: ClubEvent) => {
    if (registeringEventIds.includes(evt.id)) return;
    setRegisteringEventIds((prev) => [...prev, evt.id]);
    try {
      const succeeded = await onRegisterEvent(evt.id);
      if (succeeded) {
        setConfirmEventName(isAr ? evt.title.ar : evt.title.en);
        window.setTimeout(() => setConfirmEventName(null), 4000);
      }
    } finally {
      setRegisteringEventIds((prev) => prev.filter((id) => id !== evt.id));
    }
  };

  return (
    <div className="pb-10">
      {/* Subpage Banner */}
      <section className="relative h-64 sm:h-72 pt-16 flex items-center overflow-hidden bg-[#03172e] border-b border-white/15">
        <SafeImage
          src={IMAGES.campEvent}
          alt={isAr ? 'فعاليات نادي إرث' : 'Erth Club Events'}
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
            <span className="text-[#FFA64D] font-semibold">{isAr ? 'الفعاليات' : 'Events'}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/12 backdrop-blur-xl border border-white/25 text-[#F28C28] erth-3d-icon flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                {isAr ? 'الفعاليات القادمة' : 'Upcoming Events'}
              </h1>
              <p className="text-sm text-sky-100/90 mt-0.5">
                {isAr
                  ? 'المخيمات والملتقيات والأمسيات الحوارية المفتوحة لأعضاء وزوار نادي إرث'
                  : 'Camps, forums, and dialogue evenings open to Erth Club members and guests'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {confirmEventName && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 backdrop-blur-md px-4 py-3 flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {isAr
                ? `تم تأكيد حجز مقعدك في "${confirmEventName}" بنجاح.`
                : `Your seat for "${confirmEventName}" has been reserved!`}
            </span>
          </div>
        )}

        {events.length === 0 ? (
          <div className="rounded-2xl erth-glass erth-generative-surface p-12 text-center flex flex-col items-center gap-4">
            <Calendar className="w-10 h-10 text-[#F28C28] dark:text-[#FFA64D]" />
            <div className="space-y-1 max-w-md">
              <h2 className="font-display font-bold text-xl text-[#073568] dark:text-white">
                {isAr ? 'لا توجد فعاليات قادمة معلنة حالياً' : 'No Upcoming Events Scheduled'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-sky-100/80">
                {isAr
                  ? 'سيتم نشر الملتقيات والفعاليات الجديدة فور الإعلان عنها من إدارة النادي.'
                  : 'New camps and dialogue forums will appear here once announced by the club.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="px-6 py-2.5 rounded-full erth-btn-vibrant text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{isAr ? 'تصفح الأنشطة' : 'Explore Activities'}</span>
              <ArrowIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {events.map((evt) => {
              const isRegistered = registeredEventIds.includes(evt.id);
              const isRegistering = registeringEventIds.includes(evt.id);
              return (
                <article
                  key={evt.id}
                  className="group rounded-2xl erth-glass erth-3d-card overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-52 bg-[#03172e] overflow-hidden">
                      <SafeImage
                        src={evt.image}
                        alt={isAr ? evt.title.ar : evt.title.en}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#031934]/88 via-transparent to-transparent" />
                      <div
                        className={`absolute top-4 ${
                          isAr ? 'left-4' : 'right-4'
                        } rounded-xl erth-btn-vibrant px-3.5 py-2 text-center tabular-nums`}
                      >
                        <div className="text-xl font-extrabold leading-none">{evt.day}</div>
                        <div className="text-xs font-semibold mt-0.5">
                          {isAr ? evt.month.ar : evt.month.en}
                        </div>
                        <div className="text-[10px] opacity-90">{evt.year}</div>
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="text-xs font-bold text-[#073568] dark:text-[#38bdf8]">
                        {isAr ? evt.category.ar : evt.category.en}
                      </div>
                      <h2 className="font-display font-bold text-xl text-[#073568] dark:text-white">
                        {isAr ? evt.title.ar : evt.title.en}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-sky-50/80 leading-relaxed">
                        {isAr ? evt.description.ar : evt.description.en}
                      </p>

                      <div className="pt-2 space-y-2 text-xs text-slate-500 dark:text-sky-100/70">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#F28C28] dark:text-[#FFA64D] shrink-0" />
                          <span>{isAr ? evt.location.ar : evt.location.en}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#F28C28] dark:text-[#FFA64D] shrink-0" />
                          <span className="tabular-nums">{isAr ? evt.time.ar : evt.time.en}</span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <Users className="w-4 h-4 text-[#073568] dark:text-[#38bdf8] shrink-0" />
                          <span>
                            {isAr
                              ? `المقاعد المتبقية: ${Math.max(0, evt.seatsLeft - (isRegistered ? 1 : 0))}`
                              : `Seats remaining: ${Math.max(0, evt.seatsLeft - (isRegistered ? 1 : 0))}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <button
                      type="button"
                      disabled={isRegistered || isRegistering}
                      onClick={() => void handleRegister(evt)}
                      className={`w-full py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isRegistered
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'erth-btn-vibrant'
                      }`}
                    >
                      <span>
                        {isRegistering
                          ? (isAr ? 'جارٍ التسجيل...' : 'Registering...')
                          : isRegistered
                          ? isAr
                            ? 'تم تأكيد تسجيلك'
                            : 'Seat Reserved'
                          : isAr
                            ? 'سجل الآن'
                            : 'Register Now'}
                      </span>
                      {!isRegistered && <ArrowIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
