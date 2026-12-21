/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { isValidEmailAddress } from './lib/validation';
import { clubRepository, DEFAULT_HOMEPAGE_SETTINGS, DEFAULT_ABOUT_PAGE_SETTINGS, DEFAULT_CONTACT_PAGE_SETTINGS, DEFAULT_SOCIAL_LINKS_SETTINGS } from './lib/clubRepository';
import {
  AccountRole,
  ActivityCategoryId,
  ClubActivity,
  ClubEvent,
  ClubMemberRecord,
  ContactSubmission,
  EnrollmentRequest,
  Language,
  NewsArticle,
  PageId,
  RequestStatus,
  ThemeMode,
  MembershipApplication,
  OrganizerApplication,
  AdminContactSubmission,
  ClubResponsibility,
  ResponsibilityAssignment,
  ClubCommittee,
  CommitteeMemberAssignment,
  CommitteeApplication,
  ActivityCertificateData,
  PendingActivityReview,
  PendingNewsReview,
  UserEventRegistration,
  EventEnrollmentRequest,
  HomepageSettings,
  AboutPageSettings,
  ContactPageSettings,
  SocialLinksSettings,
} from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { NewsPage } from './pages/NewsPage';
import { EventsPage } from './pages/EventsPage';
import { MembershipPage } from './pages/MembershipPage';
import { ContactPage } from './pages/ContactPage';
import { AccountPage } from './pages/AccountPage';
import { MembershipVerificationPage } from './pages/MembershipVerificationPage';

function loadStoredChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const value: unknown = JSON.parse(raw);
    return typeof value === 'string' && allowed.includes(value as T) ? value as T : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [language, setLanguage] = useState<Language>(() =>
    loadStoredChoice<Language>('erth_lang', ['ar', 'en'], 'ar')
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    loadStoredChoice<ThemeMode>('erth_theme', ['dark', 'light'], 'dark')
  );
  const [activeRole, setActiveRole] = useState<AccountRole>('member');
  const [canManageGovernance, setCanManageGovernance] = useState(false);
  const [canRequestOrganizer, setCanRequestOrganizer] = useState(false);
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [contentLoadError, setContentLoadError] = useState(false);
  const [userEmail, setUserEmail] = useState<string>('');
  const [authProfile, setAuthProfile] = useState<{ id: string; full_name: string; phone: string | null; avatar_url: string | null; membership_number: string | null; created_at: string; committee_name: string | null; committee_role: string | null; membership_approved_at: string | null } | null>(null);
  const authLoadVersion = useRef(0);
  const verifiedAuthUserId = useRef<string | null>(null);
  const contentLoadVersion = useRef(0);
  const lastAutomaticRefreshAt = useRef(0);

  const loadAuthenticatedProfile = useCallback(async (session: Session | null) => {
    const version = ++authLoadVersion.current;
    const user = session?.user;
    if (!user) {
      verifiedAuthUserId.current = null;
      setIsAuthenticated(false);
      setUserEmail('');
      setAuthProfile(null);
      setActiveRole('member');
      setCanManageGovernance(false);
      setCanRequestOrganizer(false);
      setUserPermissions([]);
      return;
    }

    // Keep an already-verified user's account view stable during token refreshes
    // and visibility/network revalidation. A different user is always fail-closed.
    const isSameVerifiedUser = verifiedAuthUserId.current === user.id;
    if (!isSameVerifiedUser) {
      setIsAuthenticated(false);
      setUserEmail('');
      setAuthProfile(null);
      setActiveRole('member');
      setCanManageGovernance(false);
      setCanRequestOrganizer(false);
      setUserPermissions([]);
    }

    // Load profile and active responsibilities together. Only the newest auth event may
    // update the UI; this prevents a slow previous account request overriding a new login.
    let profileResult: any;
    let assignmentResult: any;
    let committeeResult: any;
    let approvedRequestResult: any;
    try {
      [profileResult, assignmentResult, committeeResult, approvedRequestResult] = await Promise.all([
        supabase.from('profiles').select('id, full_name, phone, avatar_url, membership_status, membership_number, created_at').eq('id', user.id).single(),
        supabase.from('profile_responsibilities').select('responsibilities(code,is_active,permissions)').eq('profile_id', user.id).or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`).eq('responsibilities.is_active', true),
        supabase.from('committee_members').select('committee_role,committees(name)').eq('profile_id', user.id).is('left_at', null).order('joined_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('membership_requests').select('reviewed_at').eq('profile_id', user.id).eq('status', 'approved').order('reviewed_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (assignmentResult.error) throw assignmentResult.error;
      if (committeeResult.error) throw committeeResult.error;
      if (approvedRequestResult.error) throw approvedRequestResult.error;
    } catch (error) {
      if (version !== authLoadVersion.current) return;
      // Never keep previously granted privileges when their current status
      // cannot be verified. Re-authentication is required after this failure.
      verifiedAuthUserId.current = null;
      setIsAuthenticated(false);
      setUserEmail('');
      setAuthProfile(null);
      setActiveRole('member');
      setCanManageGovernance(false);
      setCanRequestOrganizer(false);
      setUserPermissions([]);
      await supabase.auth.signOut({ scope: 'local' });
      throw error;
    }
    if (assignmentResult.error) throw assignmentResult.error;
    if (committeeResult.error) throw committeeResult.error;
    if (approvedRequestResult.error) throw approvedRequestResult.error;
    if (version !== authLoadVersion.current) return;
    const activeAssignments = (assignmentResult.data ?? []).filter((item: any) => item.responsibilities?.is_active);
    const codes = activeAssignments.map((item: any) => item.responsibilities?.code).filter(Boolean);
    const activePermissions = activeAssignments.flatMap((item: any) => item.responsibilities?.permissions ?? []);
    // Verify membership eligibility before publishing permissions to React state.
    // This avoids briefly exposing staff controls while an ineligible session is rejected.
    if (profileResult.data.membership_status !== 'approved' && !(profileResult.data.membership_status === 'pending' && codes.includes('club_director'))) {
      verifiedAuthUserId.current = null;
      await supabase.auth.signOut({ scope: 'local' });
      // Signing out emits another auth event. Do not let this older request clear
      // the state of a newer session that may have been established meanwhile.
      if (version !== authLoadVersion.current) return;
      setIsAuthenticated(false); setUserEmail(''); setAuthProfile(null); setActiveRole('member'); setCanManageGovernance(false); setCanRequestOrganizer(false); setUserPermissions([]);
      return;
    }

    setUserPermissions(activePermissions);
    setCanManageGovernance(activePermissions.includes('manage_governance'));
    setCanRequestOrganizer(profileResult.data.membership_status === 'approved' && !codes.includes('activity_organizer') && !codes.includes('club_director'));
    verifiedAuthUserId.current = user.id;
    setAuthProfile({ ...profileResult.data, committee_name: (committeeResult.data as any)?.committees?.name || null, committee_role: (committeeResult.data as any)?.committee_role || null, membership_approved_at: approvedRequestResult.data?.reviewed_at || null });
    setUserEmail(user.email ?? '');
    setIsAuthenticated(true);
    if (codes.includes('club_director')) setActiveRole('admin');
    else if (codes.includes('admin_member') || codes.includes('committee_head') || codes.includes('activity_organizer')) setActiveRole('supervisor');
    else setActiveRole('member');
  }, []);

  useEffect(() => {
    let mounted = true;
    let authEventSeen = false;
    // Subscribe before reading the initial session. If an auth event arrives while
    // getSession() is pending, its session is newer and must win over that snapshot.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      authEventSeen = true;
      queueMicrotask(() => { if (mounted) loadAuthenticatedProfile(session).catch((e) => console.error('Profile sync failed:', e)); });
    });
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) console.error('Supabase session error:', error.message);
      if (!mounted || authEventSeen) return;
      try { await loadAuthenticatedProfile(data.session); } catch (e) { console.error('Could not load account profile:', e); }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [loadAuthenticatedProfile]);

  const handleSignIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const [{ data: profile, error: profileError }, { data: assignments, error: assignmentError }] = await Promise.all([
      supabase.from('profiles').select('membership_status').eq('id', data.user.id).single(),
      supabase.from('profile_responsibilities').select('responsibilities(code,is_active,permissions)').eq('profile_id', data.user.id).or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`).eq('responsibilities.is_active', true),
    ]);
    if (profileError || assignmentError) { await supabase.auth.signOut({ scope: 'local' }); throw profileError || assignmentError; }
    const isDirector = (assignments ?? []).some((a: any) => a.responsibilities?.is_active && a.responsibilities?.code === 'club_director');
    if (profile.membership_status !== 'approved' && !(profile.membership_status === 'pending' && isDirector)) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new Error('تم إنشاء حسابك بنجاح، لكنه ينتظر موافقة إدارة النادي قبل السماح بتسجيل الدخول.');
    }
    await loadAuthenticatedProfile(data.session);
  };

  const handleSignUp = async (fullName: string, phone: string, email: string, interests: string[], password: string, age?: string, bio?: string, committee?: string) => {
    // Normalize common Algerian formats to the local 0XXXXXXXXX form before
    // the auth trigger writes the profile. The database unique index remains
    // the final authority and is intentionally not bypassed.
    let normalizedPhone = phone.replace(/[^0-9]/g, '');
    if (normalizedPhone.startsWith('00213')) normalizedPhone = `0${normalizedPhone.slice(5)}`;
    else if (normalizedPhone.startsWith('213') && normalizedPhone.length === 12) normalizedPhone = `0${normalizedPhone.slice(3)}`;
    else if (normalizedPhone.length === 9) normalizedPhone = `0${normalizedPhone}`;
    if (normalizedPhone.length < 8 || normalizedPhone.length > 15) throw new Error('يرجى إدخال رقم هاتف صحيح مع رمز الدولة عند الحاجة.');
    if (!fullName.trim()) throw new Error('يرجى إدخال الاسم الكامل.');
    if (!isValidEmailAddress(email)) throw new Error('يرجى إدخال بريد إلكتروني صحيح لا يتجاوز 254 حرفًا.');
    if (password.length < 8) throw new Error('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim(), phone: normalizedPhone, interests, applicant_committee: committee?.trim() || null, applicant_age: age || null, applicant_bio: bio?.trim() || null, motivation: bio?.trim() || 'أرغب في الانضمام إلى نادي إرث والمساهمة في أنشطته.' } },
    });
    if (error) {
      const details = `${error.message || ''} ${(error as any).code || ''} ${(error as any).status || ''}`.toLowerCase();
      if (details.includes('23505') || details.includes('duplicate key') || details.includes('profiles_phone_unique_normalized')) {
        throw new Error('رقم الهاتف مرتبط بحساب أو طلب سابق. استخدم رقمًا آخر، أو سجّل الدخول إذا كان الحساب حسابك.');
      }
      if (details.includes('database error saving new user') || details.includes('500')) {
        throw new Error('تعذر إكمال إنشاء الحساب بسبب تعارض في بيانات التسجيل. تحقق من البريد ورقم الهاتف، وإذا استمرت المشكلة تواصل مع إدارة النادي مع إرسال وقت المحاولة.');
      }
      if (details.includes('user already registered') || details.includes('already been registered')) {
        throw new Error('هذا البريد الإلكتروني مسجل من قبل. انتقل إلى تسجيل الدخول أو استخدم استعادة كلمة المرور.');
      }
      throw new Error(error.message);
    }
    if (data.session) {
      await supabase.auth.signOut({ scope: 'local' });
      await loadAuthenticatedProfile(null);
    }
    return false;
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    await loadAuthenticatedProfile(null);
    navigateTo('home');
  };

  const [selectedActivityCategory, setSelectedActivityCategory] = useState<
    ActivityCategoryId | 'all'
  >('all');
  const [activityNavVersion, setActivityNavVersion] = useState(0);
  const [selectedNewsId, setSelectedNewsId] = useState<string>('');

  const [activities, setActivities] = useState<ClubActivity[]>([]);
  const [managedActivities, setManagedActivities] = useState<ClubActivity[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [requests, setRequests] = useState<EnrollmentRequest[]>([]);
  const [eventRequests, setEventRequests] = useState<EventEnrollmentRequest[]>([]);
  const [members, setMembers] = useState<ClubMemberRecord[]>([]);
  const [enrolledActivityIds, setEnrolledActivityIds] = useState<string[]>([]);
  const [registeredEventIds, setRegisteredEventIds] = useState<string[]>([]);
  const [myEventRegistrations, setMyEventRegistrations] = useState<UserEventRegistration[]>([]);
  const [contactSubmissions, setContactSubmissions] = useState<AdminContactSubmission[]>([]);
  const [membershipApplications, setMembershipApplications] = useState<MembershipApplication[]>([]);
  const [organizerApplications, setOrganizerApplications] = useState<OrganizerApplication[]>([]);
  const [myOrganizerApplication, setMyOrganizerApplication] = useState<OrganizerApplication | null>(null);
  const [managedEvents, setManagedEvents] = useState<ClubEvent[]>([]);
  const [responsibilities, setResponsibilities] = useState<ClubResponsibility[]>([]);
  const [responsibilityAssignments, setResponsibilityAssignments] = useState<ResponsibilityAssignment[]>([]);
  const [committees, setCommittees] = useState<ClubCommittee[]>([]);
  const [committeeMembers, setCommitteeMembers] = useState<CommitteeMemberAssignment[]>([]);
  const [committeeApplications, setCommitteeApplications] = useState<CommitteeApplication[]>([]);
  const [myCommitteeApplications, setMyCommitteeApplications] = useState<CommitteeApplication[]>([]);
  const [myCommitteeIds, setMyCommitteeIds] = useState<string[]>([]);
  const [pendingActivities, setPendingActivities] = useState<PendingActivityReview[]>([]);
  const [pendingNews, setPendingNews] = useState<PendingNewsReview[]>([]);
  const [myNewsSubmissions, setMyNewsSubmissions] = useState<{ id: string; title: string; status: string; createdAt: string; reviewNotes: string }[]>([]);
  const [homepageSettings, setHomepageSettings] = useState<HomepageSettings>(DEFAULT_HOMEPAGE_SETTINGS);
  const [aboutPageSettings, setAboutPageSettings] = useState<AboutPageSettings>(DEFAULT_ABOUT_PAGE_SETTINGS);
  const [contactPageSettings, setContactPageSettings] = useState<ContactPageSettings>(DEFAULT_CONTACT_PAGE_SETTINGS);
  const [socialLinksSettings, setSocialLinksSettings] = useState<SocialLinksSettings>(DEFAULT_SOCIAL_LINKS_SETTINGS);

  const handleUploadHomepageImage = async (file: File) => clubRepository.uploadClubImage(file, 'homepage');
  const handleUploadGalleryImage = async (file: File) => clubRepository.uploadClubImage(file, 'gallery');

  const handleSaveSocialLinksSettings = async (settings: SocialLinksSettings) => {
    await clubRepository.saveSocialLinksSettings(settings);
    setSocialLinksSettings(settings);
  };

  const handleSaveContactPageSettings = async (settings: ContactPageSettings) => {
    await clubRepository.saveContactPageSettings(settings);
    setContactPageSettings(settings);
  };

  const handleSaveAboutPageSettings = async (settings: AboutPageSettings) => {
    await clubRepository.saveAboutPageSettings(settings);
    setAboutPageSettings(settings);
  };

  const handleSaveHomepageSettings = async (settings: HomepageSettings) => {
    await clubRepository.saveHomepageSettings(settings);
    setHomepageSettings(settings);
  };


  const refreshContent = useCallback(async (role: AccountRole, signedIn: boolean) => {
    const version = ++contentLoadVersion.current;
    try {
      const publicData = await clubRepository.loadPublic();
      if (version !== contentLoadVersion.current) return;
      setActivities(publicData.activities);
      setNews(publicData.news);
      setEvents(publicData.events);
      setHomepageSettings(publicData.homepage);
      setAboutPageSettings(publicData.aboutPage);
      setContactPageSettings(publicData.contactPage);
      setSocialLinksSettings(publicData.socialLinks);
      if (role !== 'member' && signedIn) {
        const staffData = await clubRepository.loadStaff();
        if (version !== contentLoadVersion.current) return;
        setRequests(staffData.requests);
        setEventRequests(staffData.eventRequests);
        setMembers(staffData.members);
        setMembershipApplications(staffData.applications);
        setOrganizerApplications(staffData.organizerApplications);
        setContactSubmissions(staffData.contacts);
        setManagedEvents(staffData.events);
        setResponsibilities(staffData.responsibilities);
        setResponsibilityAssignments(staffData.responsibilityAssignments);
        setCommittees(staffData.committees);
        setCommitteeMembers(staffData.committeeMembers);
        setCommitteeApplications(staffData.committeeApplications);
        setPendingActivities(staffData.pendingActivities);
        setManagedActivities(staffData.managedActivities);
        setPendingNews(staffData.pendingNews);
      } else {
        setRequests([]); setEventRequests([]); setMembers([]); setMembershipApplications([]); setOrganizerApplications([]); setContactSubmissions([]);
        setManagedEvents([]); setManagedActivities([]); setResponsibilities([]); setResponsibilityAssignments([]);
        setCommittees([]); setCommitteeMembers([]); setCommitteeApplications([]); setPendingActivities([]); setPendingNews([]); setMyNewsSubmissions([]);
      }
      if (signedIn) {
        const ownNews = await clubRepository.loadMyNewsSubmissions();
        if (version !== contentLoadVersion.current) return;
        setMyNewsSubmissions(ownNews);
        const [registrations, organizerApplication, ownCommitteeApplications, ownCommitteeIds] = await Promise.all([
          clubRepository.loadMyRegistrations(),
          clubRepository.loadMyOrganizerApplication(),
          clubRepository.loadMyCommitteeApplications(),
          clubRepository.loadMyCommitteeMemberships(),
        ]);
        if (version !== contentLoadVersion.current) return;
        setMyOrganizerApplication(organizerApplication);
        setMyCommitteeApplications(ownCommitteeApplications);
        setMyCommitteeIds(ownCommitteeIds);
        if (role === 'member') setCommittees(await clubRepository.loadAvailableCommittees());
        setEnrolledActivityIds(registrations.activityIds);
        setRegisteredEventIds(registrations.eventIds);
        setMyEventRegistrations(registrations.eventRegistrations);
        if (role === 'member') setRequests(registrations.requests);
      } else {
        setEnrolledActivityIds([]); setRegisteredEventIds([]); setMyEventRegistrations([]); setMyOrganizerApplication(null); setMyCommitteeApplications([]); setMyCommitteeIds([]);
      }
      if (version === contentLoadVersion.current) setContentLoadError(false);
    } catch (error) {
      if (version === contentLoadVersion.current) {
        console.error('Supabase content load failed:', error);
        setContentLoadError(true);
      }
    }
  }, []);

  useEffect(() => { void refreshContent(activeRole, isAuthenticated); }, [activeRole, isAuthenticated, authProfile?.id, refreshContent]);

  // Keep public and account data reasonably fresh when the user returns to the tab
  // or the network reconnects. The version guard inside refreshContent prevents an
  // older request from overwriting a newer account/session result.
  useEffect(() => {
    const refreshIfUseful = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastAutomaticRefreshAt.current < 15_000) return;
      lastAutomaticRefreshAt.current = now;
      void refreshContent(activeRole, isAuthenticated);
      void supabase.auth.getSession().then(({ data }) => loadAuthenticatedProfile(data.session)).catch((error) => console.error('Could not refresh account permissions:', error));
    };
    window.addEventListener('online', refreshIfUseful);
    document.addEventListener('visibilitychange', refreshIfUseful);
    return () => {
      window.removeEventListener('online', refreshIfUseful);
      document.removeEventListener('visibilitychange', refreshIfUseful);
    };
  }, [activeRole, isAuthenticated, refreshContent, loadAuthenticatedProfile]);

  // Sync document dir, lang, and Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('erth_lang', JSON.stringify(language));
      window.localStorage.setItem('erth_theme', JSON.stringify(theme));
    } catch {
      // Ignore storage quota issues
    }
  }, [language, theme]);


  const navigateTo = (page: PageId) => {
    if (page === 'activities') {
      setSelectedActivityCategory('all');
      setActivityNavVersion((prev) => prev + 1);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryFromHome = (category: ActivityCategoryId) => {
    setSelectedActivityCategory(category);
    setActivityNavVersion((prev) => prev + 1);
    setCurrentPage('activities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewsArticle = (articleId: string) => {
    setSelectedNewsId(articleId);
    navigateTo('news');
  };

  const reportActionError = (error: unknown) => {
    console.error(error);
    const message = error instanceof Error ? error.message : String(error);
    window.alert(language === 'ar' ? `تعذر إتمام العملية: ${message}` : `The operation failed: ${message}`);
  };

  const handleEnrollActivity = async (act: ClubActivity, details?: {
    fullName?: string; age?: string; phone?: string; email?: string; gender?: 'male' | 'female';
    educationStage?: string; interests?: string; notes?: string; avatarDataUrl?: string;
  }) => {
    try {
      const request = await clubRepository.createEnrollment(act, details ?? {});
      if (request) setRequests((prev) => [request, ...prev.filter((item) => item.id !== request.id)]);
      setEnrolledActivityIds((prev) => prev.includes(act.id) ? prev : [...prev, act.id]);
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleRegisterEvent = async (eventId: string) => {
    try {
      await clubRepository.registerEvent(eventId);
      setRegisteredEventIds((prev) => prev.includes(eventId) ? prev : [...prev, eventId]);
      try {
        const registrations = await clubRepository.loadMyRegistrations();
        setRegisteredEventIds(registrations.eventIds);
        setMyEventRegistrations(registrations.eventRegistrations);
      } catch (refreshError) {
        console.warn('Event registration succeeded, but account data refresh failed.', refreshError);
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleCancelActivityRegistration = async (activityId: string): Promise<boolean> => {
    try {
      await clubRepository.cancelActivityRegistration(activityId);
      setRequests((prev) => prev.filter((request) => request.activityId !== activityId));
      setEnrolledActivityIds((prev) => prev.filter((id) => id !== activityId));
      try {
        const registrations = await clubRepository.loadMyRegistrations();
        setRequests(registrations.requests);
        setEnrolledActivityIds(registrations.activityIds);
      } catch (refreshError) {
        console.warn('Activity cancellation succeeded, but account data refresh failed.', refreshError);
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleCancelEventRegistration = async (eventId: string) => {
    try {
      await clubRepository.cancelEventRegistration(eventId);
      setRegisteredEventIds((prev) => prev.filter((id) => id !== eventId));
      setMyEventRegistrations((prev) => prev.filter((registration) => registration.eventId !== eventId));
      try {
        const registrations = await clubRepository.loadMyRegistrations();
        setRegisteredEventIds(registrations.eventIds);
        setMyEventRegistrations(registrations.eventRegistrations);
      } catch (refreshError) {
        console.warn('Event cancellation succeeded, but account data refresh failed.', refreshError);
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleIssueActivityCertificate = async (registrationId: string): Promise<ActivityCertificateData> => {
    return clubRepository.issueActivityCertificate(registrationId);
  };

  const handleUpdateMyEmail = async (email: string) => {
    await clubRepository.updateMyEmail(email);
  };

  const handleUpdateRequestStatus = async (id: string, status: RequestStatus): Promise<boolean> => {
    try {
      await clubRepository.updateRequestStatus(id, status);
      setRequests((prev) => prev.map((r) => r.id === id ? { ...r, status, isWaitlisted: status === 'approved' ? false : r.isWaitlisted, canCancel: status === 'rejected' ? false : r.canCancel } : r));
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleUpdateEventRequestStatus = async (id: string, status: RequestStatus): Promise<boolean> => {
    try {
      await clubRepository.updateEventRequestStatus(id, status);
      setEventRequests((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleSetMembershipStatus = async (profileId: string, status: 'approved' | 'suspended') => {
    await clubRepository.setMembershipStatus(profileId, status);
    const refreshed = await clubRepository.loadStaff();
    setMembers(refreshed.members);
    setResponsibilityAssignments(refreshed.responsibilityAssignments);
  };

  const handleReviewMembershipApplication = async (id: string, status: 'approved' | 'rejected'): Promise<boolean> => {
    try {
      // The RPC is the authoritative mutation. Once it succeeds, reflect that confirmed
      // result immediately; a later refresh failure must not report the approval itself
      // as failed or invite an administrator to submit the same decision again.
      await clubRepository.reviewMembershipApplication(id, status);
      setMembershipApplications((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      if (status === 'approved') {
        try {
          const refreshed = await clubRepository.loadStaff();
          setMembers(refreshed.members);
        } catch (refreshError) {
          console.error('Membership decision saved, but member list refresh failed:', refreshError);
        }
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleCreateOrganizerApplication = async (motivation: string): Promise<boolean> => {
    try {
      const application = await clubRepository.createOrganizerApplication(motivation);
      setMyOrganizerApplication(application);
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleReviewOrganizerApplication = async (id: string, status: 'approved' | 'rejected'): Promise<boolean> => {
    try {
      await clubRepository.reviewOrganizerApplication(id, status);
      setOrganizerApplications((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      if (status === 'approved') {
        try {
          const refreshed = await clubRepository.loadStaff();
          setResponsibilityAssignments(refreshed.responsibilityAssignments);
        } catch (refreshError) {
          console.error('Organizer access granted, but assignment list refresh failed:', refreshError);
        }
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleCreateEvent = async (draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; imageFile?: File }) => {
    try {
      await clubRepository.assertAnyPermission(['manage_activities']);
      const { imageFile, ...eventDraft } = draft;
      const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'events') : undefined;
      const created = await clubRepository.createEvent({ ...eventDraft, image });
      setManagedEvents((prev) => [...prev, created].sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || '')));
      if (created.status === 'published') setEvents((prev) => [...prev, created].sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || '')));
    } catch (error) { throw error; }
  };

  const handleUpdateEvent = async (id: string, draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; imageFile?: File }) => {
    try {
      await clubRepository.assertAnyPermission(['manage_activities', 'review_activities']);
      const { imageFile, ...eventDraft } = draft;
      const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'events') : undefined;
      const updated = await clubRepository.updateEvent(id, { ...eventDraft, image });
      setManagedEvents((prev) => prev.map((item) => item.id === id ? updated : item).sort((a, b) => (a.startsAt || '').localeCompare(b.startsAt || '')));
      setEvents((prev) => updated.status === 'published'
        ? prev.map((item) => item.id === id ? updated : item)
        : prev.filter((item) => item.id !== id));
    } catch (error) { throw error; }
  };

  const handleUpdateEventStatus = async (id: string, status: 'published' | 'cancelled' | 'completed' | 'draft'): Promise<boolean> => {
    try {
      await clubRepository.updateEventStatus(id, status);
      // Reflect the confirmed database mutation before attempting optional public refresh.
      setManagedEvents((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      setEvents((prev) => status === 'published'
        ? prev
        : prev.filter((item) => item.id !== id));
      if (status === 'published') {
        try {
          const refreshed = await clubRepository.loadPublic();
          setEvents(refreshed.events);
        } catch (refreshError) {
          console.warn('Event status saved, but public event refresh failed:', refreshError);
        }
      }
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const refreshGovernanceData = async () => {
    const refreshed = await clubRepository.loadGovernance();
    setResponsibilities(refreshed.responsibilities);
    setResponsibilityAssignments(refreshed.responsibilityAssignments);
    setCommittees(refreshed.committees);
    setCommitteeMembers(refreshed.committeeMembers);
  };

  const handleCreateCommittee = async (name: string, description: string) => {
    await clubRepository.createCommittee(name, description);
    await refreshGovernanceData();
  };

  const handleUpdateCommittee = async (id: string, values: { name: string; description: string; isActive: boolean }) => {
    await clubRepository.updateCommittee(id, values);
    await refreshGovernanceData();
  };

  const handleAddCommitteeMember = async (committeeId: string, profileId: string, role: string) => {
    await clubRepository.addCommitteeMember(committeeId, profileId, role);
    await refreshGovernanceData();
  };

  const handleRemoveCommitteeMember = async (assignmentId: string) => {
    await clubRepository.removeCommitteeMember(assignmentId);
    await refreshGovernanceData();
  };

  const handleRequestCommitteeMembership = async (committeeId: string, motivation: string) => {
    await clubRepository.requestCommitteeMembership(committeeId, motivation);
    setMyCommitteeApplications(await clubRepository.loadMyCommitteeApplications());
  };

  const handleReviewCommitteeApplication = async (id: string, status: 'approved' | 'rejected') => {
    await clubRepository.reviewCommitteeApplication(id, status);
    setCommitteeApplications((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    await refreshGovernanceData();
  };

  const handleAssignResponsibility = async (profileId: string, responsibilityId: string) => {
    await clubRepository.assignResponsibility(profileId, responsibilityId);
    await refreshGovernanceData();
  };

  const handleEndResponsibilityAssignment = async (assignmentId: string) => {
    await clubRepository.endResponsibilityAssignment(assignmentId);
    await refreshGovernanceData();
  };

  const handleUpdateContactStatus = async (id: string, status: 'new' | 'in_progress' | 'resolved'): Promise<boolean> => {
    try {
      await clubRepository.updateContactStatus(id, status);
      setContactSubmissions((prev) => prev.map((item) => item.id === id ? { ...item, status } : item));
      return true;
    } catch (error) { reportActionError(error); return false; }
  };

  const handleAddActivity = async (draft: Omit<ClubActivity, 'id' | 'participantsCount'> & { imageFile?: File }) => {
    const { imageFile, ...activityDraft } = draft;
    const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'activities') : undefined;
    const result = await clubRepository.createActivity({ ...activityDraft, image: image || activityDraft.image });
    // Manager-created activities publish immediately; organizer submissions stay pending until review.
    if (result.published) {
      setActivities((prev) => [result.activity, ...prev]);
      setManagedActivities((prev) => [result.activity, ...prev]);
    } else {
      await refreshContent(activeRole, isAuthenticated);
    }
  };

  const handlePublishNews = async (draft: Omit<NewsArticle, 'id'> & { imageFile?: File }) => {
    const { imageFile, ...newsDraft } = draft;
    const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'news') : undefined;
    const result = await clubRepository.createNews({ ...newsDraft, image: image || newsDraft.image });
    // Do not leak pending editorial submissions into public news state.
    if (result.published) {
      setNews((prev) => [result.article, ...prev]);
      setSelectedNewsId(result.article.id);
    }
    await refreshContent(activeRole, isAuthenticated);
  };

  const handleUpdateActivity = async (id: string, draft: Omit<ClubActivity, 'id' | 'participantsCount'> & { imageFile?: File }) => {
    const { imageFile, ...activityDraft } = draft;
    const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'activities') : undefined;
    const updated = await clubRepository.updateActivity(id, { ...activityDraft, image: image || activityDraft.image });
    setActivities((prev) => prev.map((item) => item.id === id ? updated : item));
    setManagedActivities((prev) => prev.map((item) => item.id === id ? updated : item));
  };

  const handleDeleteActivity = async (id: string) => {
    await clubRepository.deleteActivity(id);
    setActivities((prev) => prev.filter((item) => item.id !== id));
    setManagedActivities((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateNews = async (id: string, draft: Omit<NewsArticle, 'id'> & { imageFile?: File }) => {
    const { imageFile, ...newsDraft } = draft;
    const image = imageFile ? await clubRepository.uploadClubImage(imageFile, 'news') : undefined;
    const updated = await clubRepository.updateNews(id, { ...newsDraft, image: image || newsDraft.image });
    setNews((prev) => prev.map((item) => item.id === id ? updated : item));
  };

  const handleDeleteNews = async (id: string) => {
    await clubRepository.deleteNews(id);
    setNews((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteEvent = async (id: string) => {
    await clubRepository.deleteEvent(id);
    setManagedEvents((prev) => prev.filter((item) => item.id !== id));
    setEvents((prev) => prev.filter((item) => item.id !== id));
  };

  const handleReviewActivity = async (id: string, status: 'published' | 'rejected') => {
    await clubRepository.reviewActivity(id, status);
    await refreshContent(activeRole, isAuthenticated);
  };

  const handleReviewNews = async (id: string, status: 'published' | 'rejected') => {
    await clubRepository.reviewNews(id, status);
    await refreshContent(activeRole, isAuthenticated);
  };

  const handleUpdateMyProfile = async (values: { fullName: string; phone: string }) => {
    await clubRepository.updateMyProfile(values);
    setAuthProfile((current) => current ? { ...current, full_name: values.fullName.trim(), phone: values.phone.trim() } : current);
    if (authProfile?.id) setMembers((current) => current.map((member) => member.id === authProfile.id ? { ...member, name: { ar: values.fullName.trim(), en: values.fullName.trim() }, phone: values.phone.trim() } : member));
  };

  const handleUpdateMyAvatar = async (file: File) => {
    const avatarUrl = await clubRepository.updateMyAvatar(file);
    setAuthProfile((current) => current ? { ...current, avatar_url: avatarUrl } : current);
    if (authProfile?.id) setMembers((current) => current.map((member) => member.id === authProfile.id ? { ...member, avatarDataUrl: avatarUrl } : member));
    return avatarUrl;
  };

  const handleAddMember = async (draft: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'>) => {
    try { const created = await clubRepository.createMember(draft); setMembers((prev) => [created, ...prev]); }
    catch (error) { throw error; }
  };

  const handleSubmitContact = async (submission: Omit<ContactSubmission, 'id' | 'submittedAt'>) => {
    await clubRepository.createContact(submission);
  };

  if (window.location.pathname === '/verify-membership') return <MembershipVerificationPage />;

  return (
    <div className="relative min-h-screen flex flex-col bg-[#f4f8fc] bg-gradient-to-b from-[#f4f8fc] via-[#eaf2fb] to-[#dfeaf8] text-[#073568] dark:bg-[#03172e] dark:bg-gradient-to-br dark:from-[#021226] dark:via-[#073568]/55 dark:to-[#021226] dark:text-slate-100 transition-colors overflow-x-clip">
      {/* Generative & vibrant atmospheric backdrop (#073568 deep blue + #F28C28 radiant orange) behind frosted glass panels */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="erth-generative-orb absolute -top-44 right-[2%] w-[720px] h-[720px] rounded-full bg-[#073568]/16 dark:bg-[#0d56a5]/32 blur-[155px]" />
        <div className="erth-generative-orb absolute top-[18%] left-[4%] w-[600px] h-[600px] rounded-full bg-[#38bdf8]/16 dark:bg-[#073568]/45 blur-[160px]" style={{ animationDelay: '-6s' }} />
        <div className="erth-generative-orb absolute top-[38%] -left-24 w-[500px] h-[500px] rounded-full bg-[#F28C28]/16 dark:bg-[#F28C28]/16 blur-[150px]" style={{ animationDelay: '-11s' }} />
        <div className="erth-generative-orb absolute -bottom-44 right-[12%] w-[640px] h-[640px] rounded-full bg-[#073568]/14 dark:bg-[#0d4b8e]/28 blur-[155px]" style={{ animationDelay: '-3s' }} />

        {/* Generative algorithmic architectural grid & concentric wave contours */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.065] dark:opacity-[0.095]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="erth-glass-grid" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d="M 72 0 L 0 0 0 72" fill="none" stroke="currentColor" strokeWidth="0.65" />
              <circle cx="0" cy="0" r="1.5" fill="#F28C28" opacity="0.65" />
              <path d="M 36 0 L 72 36 L 36 72 L 0 36 Z" fill="none" stroke="currentColor" strokeWidth="0.35" opacity="0.45" />
            </pattern>
            <radialGradient id="erth-gen-glow" cx="80%" cy="18%" r="55%">
              <stop offset="0%" stopColor="#F28C28" stopOpacity="0.42" />
              <stop offset="45%" stopColor="#073568" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#073568" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#erth-glass-grid)" className="text-[#073568] dark:text-sky-200" />
          <rect width="100%" height="100%" fill="url(#erth-gen-glow)" />
          <g fill="none" stroke="currentColor" className="text-[#073568] dark:text-sky-300" opacity="0.35">
            <circle cx="86%" cy="14%" r="190" strokeWidth="0.9" strokeDasharray="6 6" />
            <circle cx="86%" cy="14%" r="290" strokeWidth="0.7" />
            <circle cx="86%" cy="14%" r="410" strokeWidth="0.5" strokeDasharray="2 8" />
            <circle cx="10%" cy="78%" r="240" strokeWidth="0.8" strokeDasharray="5 7" />
            <circle cx="10%" cy="78%" r="360" strokeWidth="0.55" />
          </g>
        </svg>
      </div>

      <Header
        currentPage={currentPage}
        onNavigate={navigateTo}
        language={language}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        isAuthenticated={isAuthenticated}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onSignOut={handleSignOut}
      />

      <main className="relative z-10 flex-1">
        {contentLoadError && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20">
            <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-50/95 dark:bg-amber-950/45 px-4 py-3 text-amber-950 dark:text-amber-100 shadow-sm">
              <p className="text-sm font-medium">
                {language === 'ar'
                  ? 'تعذر تحميل بعض بيانات الموقع من قاعدة البيانات. تحقق من الاتصال ثم أعد المحاولة.'
                  : 'Some site data could not be loaded from the database. Check your connection and try again.'}
              </p>
              <button type="button" onClick={() => void refreshContent(activeRole, isAuthenticated)} className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2">
                {language === 'ar' ? 'إعادة المحاولة' : 'Try again'}
              </button>
            </div>
          </div>
        )}
        {currentPage === 'home' && (
          <HomePage
            language={language}
            news={news}
            events={events}
            activities={activities}
            homepageSettings={homepageSettings}
            onNavigate={navigateTo}
            onSelectCategory={handleSelectCategoryFromHome}
            onOpenNewsArticle={handleOpenNewsArticle}
            onRegisterEvent={handleRegisterEvent}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage
            language={language}
            members={members}
            activitiesCount={activities.length}
            settings={aboutPageSettings}
            contactSettings={contactPageSettings}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'activities' && (
          <ActivitiesPage
            key={activityNavVersion}
            language={language}
            activities={activities}
            selectedCategory={selectedActivityCategory}
            onSelectCategory={setSelectedActivityCategory}
            enrolledActivityIds={enrolledActivityIds}
            onEnrollActivity={handleEnrollActivity}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'news' && (
          <NewsPage
            language={language}
            news={news}
            selectedArticleId={selectedNewsId}
            onSelectArticle={setSelectedNewsId}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'events' && (
          <EventsPage
            language={language}
            events={events}
            registeredEventIds={registeredEventIds}
            onRegisterEvent={handleRegisterEvent}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'membership' && (
          <MembershipPage
            language={language}
            isAuthenticated={isAuthenticated}
            onNavigate={navigateTo}
            onSignUp={handleSignUp}
          />
        )}

        {currentPage === 'contact' && (
          <ContactPage
            language={language}
            settings={contactPageSettings}
            onNavigate={navigateTo}
            onSubmitContact={handleSubmitContact}
          />
        )}

        {currentPage === 'account' && !isAuthenticated && (
          <section className="max-w-3xl mx-auto px-4 py-20 text-center"><h1 className="text-2xl font-bold mb-3">{language === 'ar' ? 'يلزم تسجيل الدخول' : 'Sign in required'}</h1><p className="text-sm text-slate-500 dark:text-slate-300">{language === 'ar' ? 'سجّل الدخول للوصول إلى لوحة حسابك.' : 'Please sign in to access your account dashboard.'}</p></section>
        )}
        {currentPage === 'account' && isAuthenticated && (
          <AccountPage
            language={language}
            activeRole={activeRole}
            canManageGovernance={canManageGovernance}
            canRequestOrganizer={canRequestOrganizer}
            myOrganizerApplication={myOrganizerApplication}
            activities={activities}
            managedActivities={managedActivities}
            enrolledActivityIds={enrolledActivityIds}
            myEventRegistrations={myEventRegistrations}
            news={news}
            requests={requests}
            eventRequests={eventRequests}
            members={members}
            membershipApplications={membershipApplications}
            organizerApplications={organizerApplications}
            contactSubmissions={contactSubmissions}
            responsibilities={responsibilities}
            responsibilityAssignments={responsibilityAssignments}
            committees={committees}
            committeeMembers={committeeMembers}
            committeeApplications={committeeApplications}
            myCommitteeApplications={myCommitteeApplications}
            myCommitteeIds={myCommitteeIds}
            onRequestCommitteeMembership={handleRequestCommitteeMembership}
            onReviewCommitteeApplication={handleReviewCommitteeApplication}
            pendingActivities={pendingActivities}
            pendingNews={pendingNews}
            myNewsSubmissions={myNewsSubmissions}
            managedEvents={managedEvents}
            homepageSettings={homepageSettings}
            aboutPageSettings={aboutPageSettings}
            onSaveAboutPageSettings={handleSaveAboutPageSettings}
            onUploadGalleryImage={handleUploadGalleryImage}
            contactPageSettings={contactPageSettings}
            onSaveContactPageSettings={handleSaveContactPageSettings}
            socialLinksSettings={socialLinksSettings}
            onSaveSocialLinksSettings={handleSaveSocialLinksSettings}
            onSaveHomepageSettings={handleSaveHomepageSettings}
            onUploadHomepageImage={handleUploadHomepageImage}
            userEmail={userEmail}
            userId={authProfile?.id || ''}
            userPermissions={userPermissions}
            userFullName={authProfile?.full_name || ''}
            memberProfile={authProfile ? { fullName: authProfile.full_name, phone: authProfile.phone || '', avatarUrl: authProfile.avatar_url || '', membershipNumber: authProfile.membership_number || '', createdAt: authProfile.membership_approved_at || authProfile.created_at, committeeName: authProfile.committee_name || '', committeeRole: authProfile.committee_role || '' } : undefined}
            onUpdateMyAvatar={handleUpdateMyAvatar}
            onUpdateMyProfile={handleUpdateMyProfile}
            onUpdateMyEmail={handleUpdateMyEmail}
            onUpdateRequestStatus={handleUpdateRequestStatus}
            onIssueActivityCertificate={handleIssueActivityCertificate}
            onUpdateEventRequestStatus={handleUpdateEventRequestStatus}
            onAddActivity={handleAddActivity}
            onUpdateActivity={handleUpdateActivity}
            onDeleteActivity={handleDeleteActivity}
            onUpdateNews={handleUpdateNews}
            onDeleteNews={handleDeleteNews}
            onDeleteEvent={handleDeleteEvent}
            onReviewActivity={handleReviewActivity}
            onReviewNews={handleReviewNews}
            onPublishNews={handlePublishNews}
            onAddMember={handleAddMember}
            onReviewMembershipApplication={handleReviewMembershipApplication}
            onSetMembershipStatus={handleSetMembershipStatus}
            onReviewOrganizerApplication={handleReviewOrganizerApplication}
            onCreateOrganizerApplication={handleCreateOrganizerApplication}
            onUpdateContactStatus={handleUpdateContactStatus}
            onAssignResponsibility={handleAssignResponsibility}
            onEndResponsibilityAssignment={handleEndResponsibilityAssignment}
            onCreateCommittee={handleCreateCommittee}
            onUpdateCommittee={handleUpdateCommittee}
            onAddCommitteeMember={handleAddCommitteeMember}
            onRemoveCommitteeMember={handleRemoveCommitteeMember}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onUpdateEventStatus={handleUpdateEventStatus}
            onCancelEventRegistration={handleCancelEventRegistration}
            onCancelActivityRegistration={handleCancelActivityRegistration}
            onSignOut={handleSignOut}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <Footer language={language} onNavigate={navigateTo} socialLinks={socialLinksSettings} />
    </div>
  );
}
