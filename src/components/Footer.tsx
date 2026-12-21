import React, { useState } from 'react';
import { Facebook, Instagram, Youtube, X } from 'lucide-react';
import { Language, PageId, SocialLinksSettings } from '../types';
import { ErthLogo } from './ErthLogo';

interface FooterProps {
  language: Language;
  onNavigate: (page: PageId) => void;
  socialLinks: SocialLinksSettings;
}

export const Footer: React.FC<FooterProps> = ({ language, onNavigate, socialLinks }) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const isAr = language === 'ar';

  return (
    <footer className="relative z-10 border-t border-[#073568]/12 dark:border-white/15 bg-white/78 dark:bg-[#041a35]/80 backdrop-blur-2xl text-slate-600 dark:text-sky-100/80 mt-12 shadow-[0_-10px_36px_rgba(7,53,104,0.06)] dark:shadow-[0_-12px_40px_rgba(1,10,24,0.5)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-l from-transparent via-[#F28C28]/55 to-transparent" aria-hidden="true" />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Right: Erth Logo + Copyright */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="shrink-0 cursor-pointer hover:scale-105 transition-transform"
          >
            <ErthLogo size="sm" />
          </button>
          <div className="text-xs sm:text-sm leading-relaxed">
            <div className="font-display font-bold text-[#073568] dark:text-white">
              {isAr ? 'نادي إرث' : 'Erth Club'}{' '}
              <span className="text-[#F28C28] dark:text-[#FFA64D] font-medium mx-1 text-[13px]">
                {isAr ? 'نصنع الحاضر... ونترك إرث المستقبل' : 'Shaping the Present... Leaving Future Legacy'}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-sky-100/60 tabular-nums">
              {isAr
                ? 'جميع الحقوق محفوظة لنادي إرث © 2026'
                : 'All rights reserved to Erth Club © 2026'}
            </div>
          </div>
        </div>

        {/* Center: Social Links */}
        <div className="flex items-center gap-3">
          {([
            { key: 'youtube', label: 'YouTube', Icon: Youtube },
            { key: 'instagram', label: 'Instagram', Icon: Instagram },
            { key: 'x', label: 'X', Icon: null },
            { key: 'facebook', label: 'Facebook', Icon: Facebook },
          ] as const).filter(({ key }) => /^https:\/\//i.test(socialLinks[key])).map(({ key, label, Icon }) => (
            <a key={key} href={socialLinks[key]} target="_blank" rel="noopener noreferrer" aria-label={label}
              className="w-9 h-9 rounded-xl erth-glass-subtle erth-3d-icon hover:border-[#F28C28] dark:hover:border-[#FFA64D] hover:text-[#F28C28] dark:hover:text-[#FFA64D] hover:-translate-y-0.5 text-[#073568] dark:text-sky-100 flex items-center justify-center transition-all">
              {Icon ? <Icon className="w-4 h-4" /> : <span className="font-bold text-xs">𝕏</span>}
            </a>
          ))}
        </div>

        {/* Left: Legal Links */}
        <div className="flex items-center gap-3 text-xs font-medium">
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="hover:text-[#F28C28] dark:hover:text-[#FFA64D] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
          </button>
          <span className="text-slate-400 dark:text-sky-200/35" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="hover:text-[#F28C28] dark:hover:text-[#FFA64D] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'شروط الاستخدام' : 'Terms of Use'}
          </button>
        </div>
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021226]/78 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl erth-glass erth-generative-surface p-6">
            <div className="flex items-center justify-between border-b border-[#073568]/12 dark:border-white/15 pb-3 mb-4">
              <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                {legalModal === 'privacy'
                  ? isAr
                    ? 'سياسة الخصوصية — نادي إرث'
                    : 'Privacy Policy — Erth Club'
                  : isAr
                    ? 'شروط الاستخدام — نادي إرث'
                    : 'Terms of Use — Erth Club'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-sky-50/85">
              {legalModal === 'privacy'
                ? isAr
                  ? 'يلتزم نادي إرث بحماية بيانات الأعضاء والمشاركين واستخدامها حصرياً لتنسيق الأنشطة والفعاليات والتواصل الرسمي ضمن لوائح النادي المعتمدة.'
                  : 'Erth Club is committed to safeguarding member and participant information, using submitted details strictly for coordinating club activities, events, and official communications.'
                : isAr
                  ? 'يخضع التسجيل والمشاركة في برامج وأنشطة نادي إرث للوائح التنظيمية وقيم العمل الجماعي والاحترام المتبادل بين جميع الأعضاء والمشرفين.'
                  : 'Participation in Erth Club programs and events is governed by club guidelines, mutual respect, and collaborative community standards.'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 py-2 rounded-xl erth-btn-vibrant text-sm font-semibold cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
