import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { Language, PageId, ThemeMode } from '../types';
import { ErthLogo } from './ErthLogo';

interface HeaderProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  language: Language;
  onToggleLanguage: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (fullName: string, phone: string, email: string, interests: string[], password: string, age?: string, bio?: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

const NAV_ITEMS: { id: PageId; ar: string; en: string }[] = [
  { id: 'home', ar: 'الرئيسية', en: 'Home' },
  { id: 'about', ar: 'عن النادي', en: 'About' },
  { id: 'activities', ar: 'الأنشطة', en: 'Activities' },
  { id: 'news', ar: 'الأخبار', en: 'News' },
  { id: 'events', ar: 'الفعاليات', en: 'Events' },
  { id: 'contact', ar: 'تواصل معنا', en: 'Contact Us' },
];

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  language,
  onToggleLanguage,
  isAuthenticated,
  onSignIn,
  onSignUp,
  onSignOut,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginMode, setLoginMode] = useState<'signin' | 'signup'>('signin');
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupInterests, setSignupInterests] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isAr = language === 'ar';
  const isTransparentHero = currentPage !== 'account' && !isScrolled;

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  };

  const handleOpenLogin = () => {
    setAccountMenuOpen(false); setMobileMenuOpen(false); setLoginMode('signin'); setLoginModalOpen(true);
  };
  const handleOpenSignup = () => {
    setAccountMenuOpen(false); setMobileMenuOpen(false); setLoginModalOpen(false); onNavigate('membership');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginNotice('');
    setLoginBusy(true);
    try {
      if (loginMode === 'signup') {
        const signedIn = await onSignUp(signupName.trim(), signupPhone.trim(), loginEmail.trim(), signupInterests.split(/[،,]/).map((v) => v.trim()).filter(Boolean), loginPassword);
        if (signedIn) { setLoginModalOpen(false); onNavigate('account'); }
        else setLoginNotice(isAr ? 'تم إنشاء الحساب وإرسال طلب العضوية تلقائياً. يمكنك تسجيل الدخول بعد موافقة إدارة النادي.' : 'Your account and membership request were created. Sign-in will be available after club approval.');
      } else {
        await onSignIn(loginEmail.trim(), loginPassword);
        setLoginModalOpen(false);
        onNavigate('account');
      }
      setLoginPassword('');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : (isAr ? 'تعذر تسجيل الدخول. تحقق من البيانات.' : 'Unable to sign in. Check your credentials.'));
    } finally {
      setLoginBusy(false);
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          isTransparentHero
            ? 'bg-gradient-to-b from-[#031934]/70 via-[#073568]/28 to-transparent border-b border-white/10 backdrop-blur-[6px] shadow-none'
            : 'border-b border-[#073568]/12 dark:border-white/15 bg-white/82 dark:bg-[#041a35]/80 backdrop-blur-2xl shadow-[0_12px_36px_rgba(7,53,104,0.12)] dark:shadow-[0_14px_40px_rgba(1,10,24,0.65)]'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Zone: Erth Club Logo + Name */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 text-start shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] rounded-xl p-1"
          >
            <ErthLogo size="sm" className="w-[46px] h-[46px] group-hover:scale-105 drop-shadow-[0_6px_14px_rgba(7,53,104,0.35)] transition-transform" />
            <div className="leading-tight">
              <div
                className={`font-display font-bold text-base sm:text-lg whitespace-nowrap transition-colors ${
                  isTransparentHero ? 'text-white drop-shadow-sm' : 'text-[#073568] dark:text-white'
                }`}
              >
                {isAr ? 'نادي إرث' : 'Erth Club'}
              </div>
              <div
                className={`text-[11px] font-medium whitespace-nowrap transition-colors ${
                  isTransparentHero
                    ? 'text-sky-100/95'
                    : 'text-[#073568]/80 dark:text-[#38bdf8]'
                }`}
              >
                {isAr
                  ? 'نصنع الحاضر... ونترك إرث المستقبل'
                  : 'Shaping the Present... Leaving Future Legacy'}
              </div>
            </div>
          </button>

          {/* Center Navigation Links */}
          <nav
            aria-label={isAr ? 'التنقل الرئيسي' : 'Main Navigation'}
            className="hidden lg:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28] rounded ${
                    active
                      ? isTransparentHero
                        ? 'text-[#FFA64D] font-bold'
                        : 'text-[#F28C28] dark:text-[#FFA64D] font-bold'
                      : isTransparentHero
                        ? 'text-white/90 hover:text-white'
                        : 'text-[#073568]/85 hover:text-[#073568] dark:text-sky-50/85 dark:hover:text-white'
                  }`}
                >
                  {isAr ? item.ar : item.en}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-[2.5px] bg-gradient-to-l from-[#FFA64D] via-[#F28C28] to-[#D97214] rounded-full shadow-[0_0_12px_rgba(242,140,40,0.85)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Utility Zone: Segmented Language Toggle + Frosted Sign In / Orange Join CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Segmented EN | AR Language Switcher */}
            <button
              type="button"
              onClick={onToggleLanguage}
              title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
              aria-label={isAr ? 'تبديل اللغة' : 'Switch Language'}
              className={`h-9 p-1 rounded-full border backdrop-blur-xl flex items-center gap-0.5 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ${
                isTransparentHero
                  ? 'border-white/30 bg-white/12 hover:border-white/55'
                  : 'border-[#073568]/18 dark:border-white/20 bg-white/75 dark:bg-[#073568]/50 hover:border-[#F28C28] dark:hover:border-[#F28C28]'
              }`}
            >
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide transition-all ${
                  !isAr
                    ? 'bg-gradient-to-l from-[#FFA64D] to-[#F28C28] text-white shadow-[0_4px_12px_rgba(242,140,40,0.45)]'
                    : isTransparentHero
                      ? 'text-white/85'
                      : 'text-[#073568]/80 dark:text-sky-100/80'
                }`}
              >
                EN
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide transition-all ${
                  isAr
                    ? 'bg-gradient-to-l from-[#FFA64D] to-[#F28C28] text-white shadow-[0_4px_12px_rgba(242,140,40,0.45)]'
                    : isTransparentHero
                      ? 'text-white/85'
                      : 'text-[#073568]/80 dark:text-sky-100/80'
                }`}
              >
                AR
              </span>
            </button>

            {/* Desktop Frosted Sign In & Vibrant Orange Join CTA (or Authenticated Account Menu) */}
            {!isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className={`h-9 px-4 rounded-full border backdrop-blur-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ${
                    isTransparentHero
                      ? 'border-white/35 bg-white/12 hover:bg-white/22 text-white'
                      : 'border-[#073568]/18 dark:border-white/20 bg-white/75 hover:bg-white dark:bg-[#073568]/50 dark:hover:bg-[#073568]/80 text-[#073568] dark:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تسجيل الدخول' : 'Sign In'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenSignup}
                  className="h-9 px-4 rounded-full erth-btn-vibrant text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إنشاء حساب' : 'Create Account'}</span>
                </button>
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-label={isAr ? 'حسابي' : 'My Account'}
                  title={isAr ? 'حسابي' : 'My Account'}
                  className={`h-9 px-3.5 rounded-full border transition-all flex items-center gap-2 cursor-pointer text-xs font-bold ${
                    currentPage === 'account' || accountMenuOpen
                      ? 'border-[#F28C28] bg-gradient-to-l from-[#FFA64D] to-[#F28C28] text-white shadow-[0_6px_22px_rgba(242,140,40,0.48)]'
                      : isTransparentHero
                        ? 'border-white/35 bg-white/12 hover:bg-white/22 backdrop-blur-xl text-white hover:border-[#F28C28]'
                        : 'border-[#073568]/18 dark:border-white/20 bg-white/75 dark:bg-[#073568]/50 backdrop-blur-xl text-[#073568] dark:text-white hover:border-[#F28C28]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isAr ? 'حسابي' : 'Account'}</span>
                </button>

                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setAccountMenuOpen(false)}
                    />
                    <div
                      className={`absolute top-11 ${
                        isAr ? 'left-0' : 'right-0'
                      } z-40 w-64 rounded-2xl erth-glass p-2`}
                    >
                      <div className="px-3 py-2 border-b border-sky-900/10 dark:border-sky-300/18">
                        <p className="text-xs font-semibold text-slate-500 dark:text-sky-200/75">
                          {isAr ? 'حسابك في نادي إرث' : 'Your Erth Account'}
                        </p>
                      </div>

                      <div className="mt-1.5 space-y-1">
                        <button
                          type="button"
                          onClick={() => handleNavClick('account')}
                          className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-semibold erth-btn-vibrant flex items-center gap-2.5 cursor-pointer"
                        >
                          <LayoutDashboard className="w-4 h-4 shrink-0" />
                          <span>{isAr ? 'فتح لوحة الحساب' : 'Open Account Portal'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenSignup}
                          className="w-full text-start px-3 py-2 rounded-xl text-xs font-semibold text-[#073568] dark:text-sky-50 hover:bg-[#073568]/8 dark:hover:bg-white/10 transition-colors flex items-center gap-2.5 cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-[#F28C28] dark:text-[#FFA64D] shrink-0" />
                          <span>{isAr ? 'إنشاء حساب عضوية' : 'Create membership account'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={signOutBusy}
                          onClick={async () => {
                            if (signOutBusy) return;
                            setSignOutBusy(true);
                            setSignOutError('');
                            try {
                              await onSignOut();
                              setAccountMenuOpen(false);
                              onNavigate('home');
                            } catch (error) {
                              setSignOutError(error instanceof Error ? error.message : (isAr ? 'تعذر تسجيل الخروج. حاول مجدداً.' : 'Sign out failed. Please try again.'));
                            } finally {
                              setSignOutBusy(false);
                            }
                          }}
                          className="w-full text-start px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-300 hover:bg-red-500/10 transition-colors flex items-center gap-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>{signOutBusy ? (isAr ? 'جارٍ تسجيل الخروج...' : 'Signing out...') : (isAr ? 'تسجيل الخروج' : 'Sign Out')}</span>
                        </button>
                        {signOutError && <p role="alert" className="px-3 py-2 text-xs text-red-600 dark:text-red-300">{signOutError}</p>}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Mobile User Button (when signed out) */}
            {!isAuthenticated && (
              <button
                type="button"
                onClick={handleOpenLogin}
                aria-label={isAr ? 'تسجيل الدخول' : 'Sign In'}
                className={`sm:hidden h-9 w-9 rounded-full border backdrop-blur-xl flex items-center justify-center cursor-pointer ${
                  isTransparentHero
                    ? 'border-white/35 bg-white/12 text-white'
                    : 'border-[#073568]/18 dark:border-white/20 bg-white/75 dark:bg-[#073568]/50 text-[#073568] dark:text-white'
                }`}
              >
                <User className="w-4 h-4" />
              </button>
            )}

            {/* Mobile Drawer Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={isAr ? 'القائمة' : 'Menu'}
              className={`lg:hidden h-9 w-9 rounded-xl border backdrop-blur-xl flex items-center justify-center cursor-pointer ${
                isTransparentHero
                  ? 'border-white/35 bg-white/12 text-white'
                  : 'border-[#073568]/18 dark:border-white/20 bg-white/75 dark:bg-[#073568]/50 text-[#073568] dark:text-white'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#073568]/12 dark:border-white/15 bg-white/92 dark:bg-[#041a35]/94 backdrop-blur-2xl px-4 py-3 space-y-1 shadow-[0_18px_40px_rgba(7,53,104,0.2)]">
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-start px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'erth-btn-vibrant'
                      : 'text-[#073568] dark:text-sky-50 hover:bg-[#073568]/6 dark:hover:bg-white/10'
                  }`}
                >
                  {isAr ? item.ar : item.en}
                </button>
              );
            })}
            <div className="pt-2 border-t border-[#073568]/10 dark:border-white/15 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleOpenLogin}
                className="px-3 py-2.5 rounded-xl text-sm font-bold erth-btn-vibrant text-center cursor-pointer"
              >
                {isAr ? 'تسجيل الدخول' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={handleOpenSignup}
                className="px-3 py-2.5 rounded-xl text-sm font-bold border border-[#073568]/35 dark:border-[#38bdf8] text-[#073568] dark:text-[#38bdf8] text-center cursor-pointer"
              >
                {isAr ? 'إنشاء حساب' : 'Create Account'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Sign In Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#021226]/78 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl erth-glass erth-generative-surface p-6">
            <div className="flex items-center justify-between border-b border-[#073568]/12 dark:border-white/15 pb-3 mb-5">
              <div className="flex items-center gap-2.5">
                <ErthLogo size="sm" />
                <div>
                  <h2 className="font-display font-bold text-base text-[#073568] dark:text-white">
                    {loginMode === 'signup' ? (isAr ? 'إنشاء حساب — نادي إرث' : 'Create Account — Erth Club') : (isAr ? 'تسجيل الدخول — نادي إرث' : 'Sign In — Erth Club')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-sky-200/75">
                    {loginMode === 'signup' ? (isAr ? 'أنشئ حساباً لإرسال طلب العضوية' : 'Create an account to submit a membership request') : (isAr ? 'أدخل بياناتك لتسجيل الدخول' : 'Enter your credentials to sign in')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {loginMode === 'signup' && <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">{isAr ? 'الاسم الكامل' : 'Full name'}</label>
                <input type="text" required value={signupName} onChange={(e) => setSignupName(e.target.value)} className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white" />
              </div>}
              {loginMode === 'signup' && <>
                <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">{isAr ? 'رقم الهاتف' : 'Phone number'}</label>
                  <input type="tel" required value={signupPhone} onChange={(e) => setSignupPhone(e.target.value)} className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">{isAr ? 'الاهتمامات' : 'Interests'}</label>
                  <input type="text" required value={signupInterests} onChange={(e) => setSignupInterests(e.target.value)} placeholder={isAr ? 'مثال: التطوع، التقنية، الثقافة' : 'e.g. volunteering, technology'} className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white" />
                </div>
              </>}
              <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                  {isAr ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/18 dark:border-white/20 bg-white/80 dark:bg-[#03172e]/65 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28]"
                />
              </div>

              {loginError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{loginError}</p>}
              {loginNotice && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{loginNotice}</p>}
              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-2.5 rounded-xl erth-btn-vibrant font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {loginBusy ? (isAr ? 'جارٍ التنفيذ...' : 'Please wait...') : loginMode === 'signup' ? (isAr ? 'إنشاء الحساب' : 'Create Account') : (isAr ? 'دخول إلى الحساب' : 'Sign In')}
              </button>

              <div className="pt-2 border-t border-sky-900/10 dark:border-sky-300/18 text-center text-xs text-slate-600 dark:text-sky-100/80 space-y-2">
                <div>
                  {loginMode === 'signup' ? (isAr ? 'لديك حساب بالفعل؟' : 'Already have an account?') : (isAr ? 'ليس لديك حساب؟' : "Don't have an account?")}{' '}
                  <button type="button" onClick={() => { setLoginError(''); setLoginNotice(''); if (loginMode === 'signup') setLoginMode('signin'); else { setLoginModalOpen(false); onNavigate('membership'); } }} className="font-bold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer">
                    {loginMode === 'signup' ? (isAr ? 'تسجيل الدخول' : 'Sign in') : (isAr ? 'طلب عضوية جديدة' : 'Apply for membership')}
                  </button>
                </div>

              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
