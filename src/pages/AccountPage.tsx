import React, { useEffect, useState } from 'react';
import * as QRCode from 'qrcode';
import {
  Bell,
  Calendar,
  Check,
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Home,
  Image,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plus,
  Printer,
  Share2,
  Shield,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ACTIVITY_CATEGORIES, IMAGES } from '../data/clubData';
import {
  AccountRole,
  ActivityCategoryId,
  ClubActivity,
  ClubEvent,
  ClubMemberRecord,
  EnrollmentRequest,
  Language,
  NewsArticle,
  PageId,
  RequestStatus,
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
} from '../types';
import { AvatarIllustration, ErthLogo } from '../components/ErthLogo';
import { SafeImage } from '../components/SafeImage';
import { supabase } from '../lib/supabase';

function escapeCertificateText(value: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return value.replace(/[&<>"']/g, (character) => entities[character] || character);
}

function writeActivityCertificate(popup: Window, certificate: ActivityCertificateData, language: Language) {
  const isAr = language === 'ar';
  const recipient = escapeCertificateText(certificate.recipientName);
  const activity = escapeCertificateText(certificate.activityTitle);
  const number = escapeCertificateText(certificate.certificateNumber);
  const date = escapeCertificateText(certificate.activityDate ? new Date(certificate.activityDate).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB') : new Date(certificate.issuedAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB'));
  const issuedDate = new Date(certificate.issuedAt);
  const issued = escapeCertificateText(issuedDate.toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB'));
  const issueYear = issuedDate.getFullYear();
  popup.document.open();
  popup.document.write(`<!doctype html><html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${isAr ? 'شهادة مشاركة - نادي إرث' : 'ERTH Club Certificate'}</title><style>
    @page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#102a43;font-family:Arial,Tahoma,sans-serif}.sheet{height:186mm;border:5px double #c58b3a;padding:12mm 18mm;position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}.eyebrow{font-size:15px;letter-spacing:3px;color:#9a6a2b;font-weight:700}.brand{font-size:20px;font-weight:900;color:#0a3156;margin:7px}.title{font-size:42px;color:#0a3156;margin:18px 0 8px}.subtitle{font-size:18px;color:#526579}.recipient{font-size:34px;font-weight:800;color:#a66d22;margin:18px 0;padding:0 10px;border-bottom:1px solid #c58b3a}.body{font-size:19px;line-height:1.8;max-width:850px}.activity{font-size:23px;font-weight:800;color:#0a3156}.meta{position:absolute;bottom:13mm;left:18mm;right:18mm;display:flex;justify-content:space-between;font-size:12px;color:#526579;border-top:1px solid #d8c19a;padding-top:8px}.seal{margin-top:15px;border:1px solid #c58b3a;border-radius:50%;width:72px;height:72px;display:grid;place-items:center;color:#a66d22;font-weight:900;font-size:12px}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
  </style></head><body><main class="sheet"><div class="eyebrow">ERTH CLUB · نادي إرث</div><div class="brand">${isAr ? 'نادي إرث' : 'ERTH CLUB'}</div><div class="title">${isAr ? 'شهادة مشاركة' : 'Certificate of Participation'}</div><div class="subtitle">${isAr ? 'يشهد نادي إرث بأن' : 'This is to certify that'}</div><div class="recipient">${recipient}</div><div class="body">${isAr ? 'قد شارك في نشاط' : 'has participated in the activity'}<div class="activity">${activity}</div><div>${isAr ? 'وذلك تقديراً لمشاركته ومساهمته.' : 'in recognition of their participation and contribution.'}</div></div><div class="seal">ERTH<br/>${issueYear}</div><div class="meta"><span>${isAr ? 'رقم الشهادة:' : 'Certificate No:'} ${number}</span><span>${isAr ? 'تاريخ النشاط:' : 'Activity date:'} ${date}</span><span>${isAr ? 'تاريخ الإصدار:' : 'Issued:'} ${issued}</span></div></main></body></html>`);
  popup.document.close();
  popup.onload = () => { popup.focus(); popup.print(); };
}

async function cropImageForDisplay(file: File, aspect: '16:9' | '4:3' | '1:1', focus: 'center' | 'top' | 'bottom'): Promise<File> {
  if (typeof createImageBitmap !== 'function') return file;
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = aspect === '16:9' ? 16 / 9 : aspect === '4:3' ? 4 / 3 : 1;
    let cropWidth = bitmap.width;
    let cropHeight = bitmap.height;
    if (cropWidth / cropHeight > ratio) cropWidth = cropHeight * ratio;
    else cropHeight = cropWidth / ratio;
    const maxOffsetY = bitmap.height - cropHeight;
    const sourceY = focus === 'top' ? 0 : focus === 'bottom' ? maxOffsetY : maxOffsetY / 2;
    const sourceX = (bitmap.width - cropWidth) / 2;
    const scale = Math.min(1, 1600 / cropWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(cropWidth * scale));
    canvas.height = Math.max(1, Math.round(cropHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, sourceX, sourceY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('تعذر تجهيز الصورة للعرض.')), 'image/webp', 0.88));
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'erth-image';
    return new File([blob], `${baseName}-display.webp`, { type: 'image/webp', lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

function printErthMembershipCard() {
  const card = document.getElementById('erth-membership-card');
  if (!card) return;
  const popup = window.open('', '_blank', 'width=920,height=680');
  if (!popup) return;
  const styles = `
    @page { size: 100mm 67mm; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin:0; width:100%; min-height:100%; font-family:Arial,Tahoma,sans-serif; }
    body { display:grid; place-items:center; padding:0; background:#fff; }
    #erth-membership-card { width:100mm; height:67mm; min-height:67mm; padding:0; position:relative; overflow:hidden; isolation:isolate; direction:rtl; color:#fff; border:1px solid #e8b45e; border-radius:3mm; background:linear-gradient(145deg,#052747,#03152d 68%,#062e53); box-shadow:none; }
    #erth-membership-card .card-hero { height:30mm; padding:3mm 5mm; display:flex; align-items:flex-start; justify-content:space-between; gap:3mm; background-image:linear-gradient(90deg,rgba(2,20,39,.28),rgba(2,20,39,.82)),url('/erth-images/erth_hero_sunset_1797087206831.jpg'); background-size:cover; background-position:center 47%; border-bottom:1px solid #d99a43; }
    #erth-membership-card .card-brand { display:flex; align-items:center; gap:2mm; }
    #erth-membership-card .card-brand img { width:13mm; height:13mm; object-fit:contain; }
    #erth-membership-card .card-brand-name { font-size:3.1mm; font-weight:800; }
    #erth-membership-card .card-brand-tag { color:#f5b45f; font-size:2mm; }
    #erth-membership-card .card-heading { text-align:left; align-self:center; }
    #erth-membership-card .card-title { color:#f6a33d; font-size:5mm; font-weight:900; line-height:1.2; }
    #erth-membership-card .card-subtitle { font-size:2mm; letter-spacing:.25mm; }
    #erth-membership-card .card-body { height:37mm; padding:3mm 5mm 4mm; display:grid; grid-template-columns:1fr 22mm; gap:4mm; position:relative; }
    #erth-membership-card .card-data { display:grid; grid-template-columns:1fr 1fr; align-content:start; gap:2.8mm 4mm; padding-top:1mm; }
    #erth-membership-card .card-data > div { min-width:0; display:flex; flex-direction:column; gap:.5mm; }
    #erth-membership-card .card-label { color:#b9d1e4; font-size:2.1mm; }
    #erth-membership-card .card-value { color:#fff; font-size:3mm; font-weight:700; overflow-wrap:anywhere; }
    #erth-membership-card .card-side { display:flex; flex-direction:column; align-items:center; gap:2mm; margin-top:-13mm; z-index:2; }
    #erth-membership-card .card-avatar { width:21mm; height:21mm; border:1mm solid #f4a23b; border-radius:4mm; object-fit:cover; background:#082b4a; box-shadow:0 0 0 1mm #f4a23b30; }
    #erth-membership-card .card-avatar-fallback { width:21mm; height:21mm; border:1mm solid #f4a23b; border-radius:4mm; display:grid; place-items:center; background:#082b4a; }
    #erth-membership-card .card-qr-placeholder { width:13mm; height:13mm; border:1px dashed #f5b45f; border-radius:1.5mm; display:grid; place-items:center; color:#f5b45f; font-size:1.7mm; text-align:center; padding:1mm; }
    #erth-membership-card .card-validity { position:absolute; bottom:2mm; left:5mm; right:5mm; display:flex; justify-content:space-between; align-items:center; border-top:1px solid #ffffff30; padding-top:1.5mm; color:#f5b45f; font-size:2mm; }
    #erth-membership-card .card-validity strong { color:#fff; }
    #erth-membership-card .card-motto { color:#f5a33c; font-size:3mm; font-weight:900; }
    #erth-membership-card .pointer-events-none { display:none !important; }
    @media print { body { padding:0; } #erth-membership-card { break-inside:avoid; } }
  `;
  popup.document.write(`<!doctype html><html lang="ar"><head><meta charset="utf-8"><base href="${window.location.origin}/"><title>بطاقة عضوية نادي إرث</title><style>${styles}</style></head><body>${card.outerHTML}</body></html>`);
  popup.document.close();
  popup.onload = () => { popup.focus(); popup.print(); };
}

interface AccountPageProps {
  language: Language;
  activeRole: AccountRole;
  canManageGovernance: boolean;
  canRequestOrganizer: boolean;
  myOrganizerApplication: OrganizerApplication | null;
  activities: ClubActivity[];
  managedActivities: ClubActivity[];
  enrolledActivityIds: string[];
  myEventRegistrations: UserEventRegistration[];
  news: NewsArticle[];
  requests: EnrollmentRequest[];
  eventRequests: EventEnrollmentRequest[];
  members: ClubMemberRecord[];
  membershipApplications: MembershipApplication[];
  organizerApplications: OrganizerApplication[];
  contactSubmissions: AdminContactSubmission[];
  responsibilities: ClubResponsibility[];
  responsibilityAssignments: ResponsibilityAssignment[];
  committees: ClubCommittee[];
  committeeMembers: CommitteeMemberAssignment[];
  committeeApplications: CommitteeApplication[];
  myCommitteeApplications: CommitteeApplication[];
  myCommitteeIds: string[];
  onRequestCommitteeMembership: (committeeId: string, motivation: string) => Promise<void>;
  onReviewCommitteeApplication: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  pendingActivities: PendingActivityReview[];
  pendingNews: PendingNewsReview[];
  myNewsSubmissions: { id: string; title: string; status: string; createdAt: string; reviewNotes: string }[];
  managedEvents: ClubEvent[];
  homepageSettings: HomepageSettings;
  aboutPageSettings: AboutPageSettings;
  onSaveAboutPageSettings: (settings: AboutPageSettings) => Promise<void>;
  onUploadGalleryImage: (file: File) => Promise<string>;
  contactPageSettings: ContactPageSettings;
  onSaveContactPageSettings: (settings: ContactPageSettings) => Promise<void>;
  socialLinksSettings: SocialLinksSettings;
  onSaveSocialLinksSettings: (settings: SocialLinksSettings) => Promise<void>;
  onSaveHomepageSettings: (settings: HomepageSettings) => Promise<void>;
  onUploadHomepageImage: (file: File) => Promise<string>;
  userEmail?: string;
  userId?: string;
  userPermissions?: string[];
  userFullName?: string;
  memberProfile?: { fullName: string; phone: string; avatarUrl: string; membershipNumber: string; createdAt: string; committeeName: string; committeeRole: string };
  onUpdateMyAvatar: (file: File) => Promise<string>;
  onUpdateMyProfile: (values: { fullName: string; phone: string }) => Promise<void>;
  onUpdateMyEmail: (email: string) => Promise<void>;
  onUpdateRequestStatus: (id: string, status: RequestStatus) => Promise<boolean>;
  onIssueActivityCertificate: (registrationId: string) => Promise<ActivityCertificateData>;
  onUpdateEventRequestStatus: (id: string, status: RequestStatus) => Promise<boolean>;
  onAddActivity: (activity: Omit<ClubActivity, 'id' | 'participantsCount'> & { imageFile?: File }) => void | Promise<void>;
  onUpdateActivity: (id: string, activity: Omit<ClubActivity, 'id' | 'participantsCount'> & { imageFile?: File }) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onUpdateNews: (id: string, article: Omit<NewsArticle, 'id'> & { imageFile?: File }) => Promise<void>;
  onDeleteNews: (id: string) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onReviewActivity: (id: string, status: 'published' | 'rejected') => Promise<void>;
  onReviewNews: (id: string, status: 'published' | 'rejected') => Promise<void>;
  onPublishNews: (article: Omit<NewsArticle, 'id'> & { imageFile?: File }) => void | Promise<void>;
  onAddMember: (member: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'>) => void | Promise<void>;
  onReviewMembershipApplication: (id: string, status: 'approved' | 'rejected') => Promise<boolean>;
  onSetMembershipStatus: (profileId: string, status: 'approved' | 'suspended') => Promise<void>;
  onReviewOrganizerApplication: (id: string, status: 'approved' | 'rejected') => Promise<boolean>;
  onCreateOrganizerApplication: (motivation: string) => Promise<boolean>;
  onUpdateContactStatus: (id: string, status: 'new' | 'in_progress' | 'resolved') => Promise<boolean>;
  onAssignResponsibility: (profileId: string, responsibilityId: string) => Promise<void>;
  onEndResponsibilityAssignment: (assignmentId: string) => Promise<void>;
  onCreateCommittee: (name: string, description: string) => Promise<void>;
  onUpdateCommittee: (id: string, values: { name: string; description: string; isActive: boolean }) => Promise<void>;
  onAddCommitteeMember: (committeeId: string, profileId: string, role: string) => Promise<void>;
  onRemoveCommitteeMember: (assignmentId: string) => Promise<void>;
  onCreateEvent: (draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; imageFile?: File }) => void | Promise<void>;
  onUpdateEvent: (id: string, draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; imageFile?: File }) => void | Promise<void>;
  onUpdateEventStatus: (id: string, status: 'published' | 'cancelled' | 'completed' | 'draft') => Promise<boolean>;
  onCancelEventRegistration: (eventId: string) => Promise<boolean>;
  onCancelActivityRegistration: (activityId: string) => Promise<boolean>;
  onSignOut?: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

interface CircularRingProps {
  value: number;
  max?: number;
  label: string;
  displayText: string;
}

const CircularRing: React.FC<CircularRingProps> = ({
  value,
  max = 100,
  label,
  displayText,
}) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center gap-2">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            className="text-sky-950/12 dark:text-white/15"
          />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="#F28C28"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            style={{ filter: 'drop-shadow(0 0 6px rgba(242, 140, 40, 0.45))' }}
          />
        </svg>
        <span className="absolute font-display font-extrabold text-lg text-[#073568] dark:text-white tabular-nums">
          {displayText}
        </span>
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-sky-100/75 leading-snug max-w-[110px]">
        {label}
      </span>
    </div>
  );
};

export const AccountPage: React.FC<AccountPageProps> = ({
  language,
  activeRole,
  canManageGovernance,
  canRequestOrganizer,
  myOrganizerApplication,
  activities,
  managedActivities,
  enrolledActivityIds,
  myEventRegistrations,
  news,
  requests,
  eventRequests,
  members,
  membershipApplications,
  organizerApplications,
  contactSubmissions,
  responsibilities,
  responsibilityAssignments,
  committees,
  committeeMembers,
  committeeApplications,
  myCommitteeApplications,
  myCommitteeIds,
  onRequestCommitteeMembership,
  onReviewCommitteeApplication,
  pendingActivities,
  pendingNews,
  myNewsSubmissions,
  managedEvents,
  homepageSettings,
  aboutPageSettings,
  onSaveAboutPageSettings,
  onUploadGalleryImage,
  contactPageSettings,
  onSaveContactPageSettings,
  socialLinksSettings,
  onSaveSocialLinksSettings,
  onSaveHomepageSettings,
  onUploadHomepageImage,
  userEmail = '',
  userId = '',
  userPermissions = [],
  userFullName = '',
  memberProfile,
  onUpdateMyAvatar,
  onUpdateMyProfile,
  onUpdateMyEmail,
  onUpdateRequestStatus,
  onIssueActivityCertificate,
  onUpdateEventRequestStatus,
  onAddActivity,
  onUpdateActivity,
  onDeleteActivity,
  onUpdateNews,
  onDeleteNews,
  onDeleteEvent,
  onReviewActivity,
  onReviewNews,
  onPublishNews,
  onAddMember,
  onReviewMembershipApplication,
  onSetMembershipStatus,
  onReviewOrganizerApplication,
  onCreateOrganizerApplication,
  onUpdateContactStatus,
  onAssignResponsibility,
  onEndResponsibilityAssignment,
  onCreateCommittee,
  onUpdateCommittee,
  onAddCommitteeMember,
  onRemoveCommitteeMember,
  onCreateEvent,
  onUpdateEvent,
  onUpdateEventStatus,
  onCancelEventRegistration,
  onCancelActivityRegistration,
  onSignOut,
  onNavigate,
}) => {
  const [sidebarTab, setSidebarTab] = useState<string>('overview');
  // A live role change must never leave a previously opened privileged workspace
  // visible. Database RLS remains the authority; this also clears stale UI state.
  useEffect(() => {
    setSidebarTab('overview');
    if (activeRole !== 'admin') {
      setMembershipCards([]);
      setMembershipCardsSearch('');
      setMembershipCardsFilter('all');
    }
  }, [activeRole]);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<'all' | 'active' | 'inactive' | 'suspended'>('all');
  const [organizerSearch, setOrganizerSearch] = useState('');
  const [organizerMotivation, setOrganizerMotivation] = useState('');
  const [organizerSubmitting, setOrganizerSubmitting] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState(memberProfile?.fullName || '');
  const [profilePhoneDraft, setProfilePhoneDraft] = useState(memberProfile?.phone || '');
  const [profileEmailDraft, setProfileEmailDraft] = useState(userEmail || '');
  const [emailSaving, setEmailSaving] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [notifications, setNotifications] = useState<Array<{id:string;title:string;message:string;link:string|null;read_at:string|null;created_at:string}>>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [membershipQr, setMembershipQr] = useState<string>('');
  const [membershipVerifyUrl, setMembershipVerifyUrl] = useState('');
  const [membershipQrError, setMembershipQrError] = useState(false);
  const [membershipCards, setMembershipCards] = useState<Array<{profile_id:string;full_name:string;membership_number:string|null;membership_status:string;token_issued_at:string|null;token_expires_at:string|null;token_revoked_at:string|null;last_action_at:string|null;last_note:string|null}>>([]);
  const [membershipCardsLoading, setMembershipCardsLoading] = useState(false);
  const [membershipCardsSearch, setMembershipCardsSearch] = useState('');
  const [membershipCardsFilter, setMembershipCardsFilter] = useState<'all'|'active'|'suspended'|'revoked'|'expired'|'not_issued'>('all');
  useEffect(() => {
    let active = true;
    if (sidebarTab !== 'membershipCards' || activeRole !== 'admin') return () => { active = false; };
    setMembershipCardsLoading(true);
    void (async () => {
      try {
        const { data, error } = await supabase.rpc('admin_list_membership_cards');
        if (!active) return;
        if (error) {
          console.error('Membership card registry unavailable:', error);
          setMembershipCards([]);
          showFeedback(isAr ? 'تعذر تحميل سجل بطاقات العضوية.' : 'Could not load membership card registry.');
        } else {
          setMembershipCards(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (active) {
          console.error('Membership card registry unavailable:', error);
          setMembershipCards([]);
          showFeedback(isAr ? 'تعذر تحميل سجل بطاقات العضوية.' : 'Could not load membership card registry.');
        }
      } finally {
        if (active) setMembershipCardsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [sidebarTab, activeRole]);
  useEffect(() => {
    let active = true;
    if (!userId || !memberProfile?.membershipNumber) { setMembershipQr(''); setMembershipVerifyUrl(''); return () => { active = false; }; }
    (async () => {
      try {
        const { data, error } = await supabase.rpc('get_my_membership_card_token');
        if (error) throw error;
        const token = typeof data === 'string' ? data : '';
        if (!token) throw new Error('Verification token unavailable');
        const url = `${window.location.origin}/verify-membership?token=${encodeURIComponent(token)}`;
        const qr = await QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 1, width: 280, color: { dark: '#06264a', light: '#ffffff' } });
        if (active) { setMembershipQr(qr); setMembershipVerifyUrl(url); setMembershipQrError(false); }
      } catch (error) { console.error('Membership QR unavailable:', error); if (active) { setMembershipQr(''); setMembershipVerifyUrl(''); setMembershipQrError(true); } }
    })();
    return () => { active = false; };
  }, [userId, memberProfile?.membershipNumber]);
  useEffect(() => { setProfileNameDraft(memberProfile?.fullName || ''); setProfilePhoneDraft(memberProfile?.phone || ''); }, [memberProfile?.fullName, memberProfile?.phone]);
  useEffect(() => { setProfileEmailDraft(userEmail || ''); }, [userEmail]);
  useEffect(() => {
    let active = true;
    if (!userId) {
      setNotifications([]);
      setNotificationsLoading(false);
      return () => { active = false; };
    }
    const loadNotifications = () => {
      if (!active || !userId) return;
      setNotifications([]);
      setNotificationsLoading(true);
      supabase.from('notifications').select('id,title,message,link,read_at,created_at').order('created_at', { ascending: false }).limit(50)
        .then(({ data, error }) => {
          if (!active) return;
          if (error) console.error('Could not load notifications:', error.message);
          setNotifications(data || []);
          setNotificationsLoading(false);
        });
    };
    loadNotifications();
    const channel = supabase.channel(`account-notifications:${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `profile_id=eq.${userId}` }, (payload) => {
        const notification = payload.new as { id: string; title: string; message: string; link: string | null; read_at: string | null; created_at: string };
        if (!active) return;
        setNotifications((current) => [notification, ...current.filter((item) => item.id !== notification.id)].slice(0, 50));
      })
      .subscribe();
    const refreshOnReturn = () => { if (document.visibilityState === 'visible') loadNotifications(); };
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', refreshOnReturn);
      void supabase.removeChannel(channel);
    };
  }, [userEmail, userId, activeRole]);
  const [homepageDraft, setHomepageDraft] = useState<HomepageSettings>(homepageSettings);
  const [homepageSaving, setHomepageSaving] = useState(false);
  const [aboutDraft, setAboutDraft] = useState<AboutPageSettings>(aboutPageSettings);
  const [aboutSaving, setAboutSaving] = useState(false);
  const [gallerySaving, setGallerySaving] = useState(false);
  const [galleryUploadingIndex, setGalleryUploadingIndex] = useState<number | null>(null);
  const [contactDraft, setContactDraft] = useState<ContactPageSettings>(contactPageSettings);
  const [contactSaving, setContactSaving] = useState(false);
  const [socialDraft, setSocialDraft] = useState<SocialLinksSettings>(socialLinksSettings);
  const [socialSaving, setSocialSaving] = useState(false);
  useEffect(() => setSocialDraft(socialLinksSettings), [socialLinksSettings]);
  useEffect(() => setContactDraft(contactPageSettings), [contactPageSettings]);
  useEffect(() => setAboutDraft(aboutPageSettings), [aboutPageSettings]);
  const [homepageImageUploading, setHomepageImageUploading] = useState(false);
  useEffect(() => setHomepageDraft(homepageSettings), [homepageSettings]);
  const [modalMode, setModalMode] = useState<'news' | 'activity' | 'member' | 'event' | null>(null);

  // Quick modal states
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<ActivityCategoryId>('cultural');
  const [activityContentType, setActivityContentType] = useState<'activity' | 'initiative'>('activity');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newsImage, setNewsImage] = useState<File | undefined>();
  const [activityImage, setActivityImage] = useState<File | undefined>();
  const [imageAspectRatio, setImageAspectRatio] = useState<'16:9' | '4:3' | '1:1'>('16:9');
  const [imageFocus, setImageFocus] = useState<'center' | 'top' | 'bottom'>('center');
  const [activityLocation, setActivityLocation] = useState('');
  const [activityAgeGroup, setActivityAgeGroup] = useState('');
  const [activityCapacity, setActivityCapacity] = useState('40');
  const [selectedActivitySupervisorId, setSelectedActivitySupervisorId] = useState('');
  const [eventAgeGroup, setEventAgeGroup] = useState('');
  const [newsLocation, setNewsLocation] = useState('');
  const [newsDate, setNewsDate] = useState(new Date().toISOString().slice(0, 10));
  const [activityStart, setActivityStart] = useState(new Date().toISOString().slice(0, 10));
  const [activityEnd, setActivityEnd] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [eventLocation, setEventLocation] = useState('');
  const [eventCategory, setEventCategory] = useState('عام');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventCapacity, setEventCapacity] = useState('100');
  const [eventImage, setEventImage] = useState<File | undefined>();
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [selectedResponsibilityProfile, setSelectedResponsibilityProfile] = useState('');
  const [selectedResponsibilityId, setSelectedResponsibilityId] = useState('');
  const [savingResponsibility, setSavingResponsibility] = useState(false);
  const [committeeName, setCommitteeName] = useState('');
  const [committeeDescription, setCommitteeDescription] = useState('');
  const [committeeProfileId, setCommitteeProfileId] = useState('');
  const [committeeId, setCommitteeId] = useState('');
  const [committeeRole, setCommitteeRole] = useState<'member' | 'head'>('member');
  const [committeeMotivation, setCommitteeMotivation] = useState<Record<string, string>>({});
  const [committeeSubmittingId, setCommitteeSubmittingId] = useState('');
  const [savingCommittee, setSavingCommittee] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);

  useEffect(() => {
    setProfileNameDraft(memberProfile?.fullName || '');
    setProfilePhoneDraft(memberProfile?.phone || '');
  }, [memberProfile?.fullName, memberProfile?.phone]);

  useEffect(() => {
    setProfileEmailDraft(userEmail || '');
  }, [userEmail]);

  const isAr = language === 'ar';
  const filteredMembers = members.filter((member) => {
    const query = memberSearch.trim().toLocaleLowerCase();
    const searchable = [member.name.ar, member.name.en, member.email, member.phone || '', member.membershipNumber || ''].join(' ').toLocaleLowerCase();
    const matchesQuery = !query || searchable.includes(query);
    const matchesStatus = memberStatusFilter === 'all' || member.status === memberStatusFilter;
    return matchesQuery && matchesStatus;
  });
  const organizerAssignments = responsibilityAssignments.filter((assignment) => assignment.responsibilityCode === 'activity_organizer');
  const filteredOrganizerAssignments = organizerAssignments.filter((assignment) => {
    const query = organizerSearch.trim().toLocaleLowerCase();
    return !query || assignment.profileName.toLocaleLowerCase().includes(query);
  });
  const canSubmitActivities = activeRole === 'admin' || userPermissions.includes('submit_activity') || userPermissions.includes('manage_activities');
  const canAccessActivityDashboard = canSubmitActivities || userPermissions.includes('review_activities');
  const canManageEvents = activeRole === 'admin' || userPermissions.includes('manage_activities') || userPermissions.includes('review_activities');
  const canSubmitContent = activeRole === 'admin' || userPermissions.includes('manage_content') || userPermissions.includes('submit_content');
  const canReviewContent = activeRole === 'admin' || userPermissions.includes('manage_content') || userPermissions.includes('review_content');
  const canAccessContentDashboard = canSubmitContent || canReviewContent;
  const isActivityOrganizer = activeRole === 'supervisor' && userPermissions.includes('submit_activity');

  const showFeedback = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 3500);
  };

  const renderStatusBadge = (status: RequestStatus) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{isAr ? 'مقبول' : 'Approved'}</span>
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35">
          <Clock className="w-3.5 h-3.5" />
          <span>{isAr ? 'قيد المراجعة' : 'Pending'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30">
        <XCircle className="w-3.5 h-3.5" />
        <span>{isAr ? 'مرفوض' : 'Declined'}</span>
      </span>
    );
  };

  // Sidebar Items per Role
  const sidebarItems =
    activeRole === 'member'
      ? [
          { id: 'overview', ar: 'الصفحة الرئيسية', en: 'Dashboard Home', icon: Home },
          { id: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell },
          { id: 'profile', ar: 'ملفي الشخصي', en: 'My Profile', icon: User },
          { id: 'activities', ar: 'الأنشطة', en: 'My Activities', icon: Calendar },
          { id: 'requests', ar: 'تسجيلاتي في الأنشطة والفعاليات', en: 'My Activity & Event Registrations', icon: ClipboardList },
          { id: 'news', ar: 'الإعلانات والأخبار', en: 'Announcements', icon: Megaphone },
          { id: 'committees', ar: 'اللجان', en: 'Committees', icon: Users },
        ]
      : activeRole === 'supervisor'
        ? [
            { id: 'overview', ar: 'الصفحة الرئيسية', en: 'Dashboard Home', icon: Home },
            { id: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell },
            { id: 'profile', ar: 'إعدادات الحساب', en: 'Account Settings', icon: User },
            ...(canAccessActivityDashboard ? [
              { id: 'activities', ar: 'إدارة الأنشطة', en: 'Manage Activities', icon: Calendar },
              { id: 'participants', ar: 'المشاركون', en: 'Participants', icon: Users },
              { id: 'requests', ar: 'الطلبات', en: 'Requests', icon: ClipboardList },
            ] : []),
            ...(canManageGovernance ? [{ id: 'organizers', ar: 'طلبات منظمي الأنشطة', en: 'Organizer Applications', icon: UserCheck }] : []),
            ...(canAccessContentDashboard ? [{ id: 'news', ar: 'المحتوى والأخبار', en: 'Content & News', icon: Megaphone }] : []),
            { id: 'committees', ar: 'اللجان', en: 'Committees', icon: Users },
          ]
        : [
            { id: 'overview', ar: 'لوحة التحكم', en: 'Admin Console', icon: LayoutDashboard },
            { id: 'notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell },
            { id: 'profile', ar: 'إعدادات الحساب', en: 'Account Settings', icon: User },
            { id: 'members', ar: 'إدارة الأعضاء', en: 'Manage Members', icon: Users },
            { id: 'membershipCards', ar: 'سجل بطاقات العضوية', en: 'Membership Card Registry', icon: Shield },
            { id: 'organizerManagement', ar: 'إدارة منظمي النشاط', en: 'Manage Activity Organizers', icon: UserCheck },
            { id: 'membership', ar: 'طلبات العضوية', en: 'Membership Applications', icon: UserPlus },
            ...(canManageGovernance ? [{ id: 'organizers', ar: 'طلبات منظمي الأنشطة', en: 'Organizer Applications', icon: UserCheck }] : []),
            { id: 'inbox', ar: 'رسائل التواصل', en: 'Contact Inbox', icon: Bell },
            { id: 'activities', ar: 'إدارة الأنشطة', en: 'Manage Activities', icon: Calendar },
            { id: 'events', ar: 'إدارة الفعاليات', en: 'Manage Events', icon: Calendar },
            { id: 'requests', ar: 'طلبات التسجيل', en: 'Registration Requests', icon: ClipboardList },
            { id: 'news', ar: 'الأخبار والإعلانات', en: 'News & Announcements', icon: Megaphone },
            { id: 'committees', ar: 'إدارة اللجان', en: 'Committees', icon: Users },
            { id: 'permissions', ar: 'الصلاحيات', en: 'Permissions', icon: Shield },
            { id: 'homepage', ar: 'تحرير الصفحة الرئيسية', en: 'Edit Homepage', icon: Home },
            { id: 'about', ar: 'تحرير صفحة عن النادي', en: 'Edit About Page', icon: FileText },
            { id: 'gallery', ar: 'معرض الصور', en: 'Photo Gallery', icon: Image },
            { id: 'contact', ar: 'بيانات التواصل', en: 'Contact Details', icon: Bell },
            { id: 'social', ar: 'روابط التواصل الاجتماعي', en: 'Social Media Links', icon: Users },
          ];

  const matchedMember =
    (userEmail ? members.find((m) => m.email.toLowerCase() === userEmail.toLowerCase()) : undefined)
    || ((memberProfile?.fullName || activeRole === 'admin') ? {
      id: 'current-user', name: { ar: memberProfile?.fullName || (isAr ? 'مدير النادي' : 'Club Director'), en: memberProfile?.fullName || 'Club Director' }, email: userEmail,
      role: activeRole, committee: { ar: memberProfile?.committeeName || 'لم تُسند لجنة بعد', en: memberProfile?.committeeName || 'No committee assigned' },
      joinedDate: memberProfile?.createdAt ? new Date(memberProfile.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB') : new Date().toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB'),
      membershipNumber: memberProfile?.membershipNumber || (activeRole === 'admin' ? 'مدير النادي' : undefined), status: 'active' as const, gender: 'male' as const,
      phone: memberProfile?.phone || '', avatarDataUrl: memberProfile?.avatarUrl || undefined,
    } : undefined);

  const profileInfo =
    activeRole === 'member'
      ? {
          greeting: matchedMember
            ? isAr
              ? `مرحباً ${matchedMember.name.ar}`
              : `Welcome, ${matchedMember.name.en}`
            : isAr
              ? 'مرحباً بك في حساب العضو'
              : 'Member Portal',
          roleSubtitle: userEmail
            ? userEmail
            : isAr
              ? 'عضو في نادي إرث'
              : 'Member at Erth Club',
          gender: matchedMember?.gender || ('male' as const),
          variant: 0,
        }
      : activeRole === 'supervisor'
        ? {
            greeting: isActivityOrganizer ? (isAr ? 'لوحة منظم النشاط' : 'Activity Organizer Portal') : (isAr ? 'لوحة المسؤول' : 'Staff Portal'),
            roleSubtitle: userFullName || userEmail
              ? (userFullName || userEmail)
              : isAr
                ? (isActivityOrganizer ? 'إدارة أنشطتك ومشاركيها — نادي إرث' : 'المسؤوليات المسندة — نادي إرث')
                : (isActivityOrganizer ? 'Manage your activities and participants — Erth Club' : 'Assigned responsibilities — Erth Club'),
            gender: 'male' as const,
            variant: 1,
          }
        : {
            greeting: isAr ? 'لوحة مدير الموقع' : 'Site Admin Console',
            roleSubtitle: userFullName || userEmail
              ? (userFullName || userEmail)
              : isAr
                ? 'إدارة نادي إرث'
                : 'Erth Club Administration',
            gender: 'female' as const,
            variant: 2,
          };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {

    if (modalMode === 'news') {
      const formattedDate = new Date().toLocaleDateString(isAr ? 'ar-DZ' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const newsDraft = {
        category: 'general' as const,
        categoryLabel: { ar: 'أخبار عامة', en: 'General News' },
        title: { ar: newTitle.trim(), en: newTitle.trim() },
        summary: {
          ar: newDesc.trim() || newTitle.trim(),
          en: newDesc.trim() || newTitle.trim(),
        },
        body: [
          {
            ar: newDesc.trim() || newTitle.trim(),
            en: newDesc.trim() || newTitle.trim(),
          },
        ],
        quote: {
          ar: '« نصنع الحاضر... ونترك إرث المستقبل »',
          en: '"Shaping the Present... Leaving Future Legacy"',
        },
        date: { ar: formattedDate, en: formattedDate },
        author: { ar: userFullName || userEmail || 'إدارة النادي', en: userFullName || userEmail || 'Club Administration' },
        location: { ar: newsLocation.trim(), en: newsLocation.trim() },
        publishedDate: newsDate,
        image: '',
        imageFile: newsImage ? await cropImageForDisplay(newsImage, imageAspectRatio, imageFocus) : undefined,
        gallery: [],
      };
      if (editingNewsId) await onUpdateNews(editingNewsId, newsDraft); else await onPublishNews(newsDraft);
      showFeedback(isAr ? (userPermissions.includes('manage_content') || activeRole === 'admin' ? 'تم نشر الخبر.' : 'تم إرسال المحتوى للمراجعة، وسيظهر بعد موافقة المراجع.') : (userPermissions.includes('manage_content') || activeRole === 'admin' ? 'News published.' : 'Content submitted for review. It will appear after approval.'));
    } else if (modalMode === 'activity') {
      if (!activityStart || !activityEnd || new Date(activityEnd).getTime() < new Date(activityStart).getTime()) throw new Error(isAr ? 'تاريخ نهاية النشاط يجب أن يكون بعد تاريخ بدايته.' : 'Activity end date must be on or after its start date.');
      const startDateStr = activityStart.replace(/-/g, '/');
      const endDateStr = activityEnd.replace(/-/g, '/');
      const activityDraft = {
        contentType: activityContentType,
        category: newCategory,
        title: { ar: newTitle.trim(), en: newTitle.trim() },
        description: {
          ar: newDesc.trim() || 'برنامج شبابي تفاعلي ضمن خطة نادي إرث.',
          en: newDesc.trim() || 'Interactive youth program within Erth Club.',
        },
        schedule: { ar: 'وفق جدول النادي الأسبوعي', en: 'Per club weekly schedule' },
        dateRange: `${startDateStr} - ${endDateStr}`, 
        ageGroup: { ar: activityAgeGroup.trim(), en: activityAgeGroup.trim() },
        supervisor: { ar: activeRole === 'admin' ? (responsibilityAssignments.find((a) => a.profileId === selectedActivitySupervisorId && a.responsibilityCode === 'activity_organizer')?.profileName || 'مشرف النشاط') : (userFullName || userEmail || 'مشرف النشاط'), en: activeRole === 'admin' ? (responsibilityAssignments.find((a) => a.profileId === selectedActivitySupervisorId && a.responsibilityCode === 'activity_organizer')?.profileName || 'Activity Supervisor') : (userFullName || userEmail || 'Activity Supervisor') },
        supervisorId: activeRole === 'admin' ? selectedActivitySupervisorId || undefined : undefined,
        capacity: Math.max(1, Number(activityCapacity) || 1),
        image: '',
        imageFile: activityImage ? await cropImageForDisplay(activityImage, imageAspectRatio, imageFocus) : undefined,
        location: { ar: activityLocation.trim(), en: activityLocation.trim() },
        status: 'active' as const,
      };
      if (editingActivityId) await onUpdateActivity(editingActivityId, activityDraft); else await onAddActivity(activityDraft);
      showFeedback(activeRole === 'admin' ? (isAr ? 'تم إنشاء النشاط ونشره، مع إسناد الإشراف للمنظم المختار.' : 'Activity created and published with the selected organizer assigned.') : (isAr ? 'تم إرسال النشاط للمراجعة، ولن يظهر للزوار إلا بعد موافقة الإدارة.' : 'Activity submitted for review. It will become public only after management approval.'));
    } else if (modalMode === 'event') {
      if (!eventLocation.trim() || !eventStart || !eventEnd) return;
      if (eventEnd && new Date(eventEnd).getTime() < new Date(eventStart).getTime()) throw new Error(isAr ? 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.' : 'End time must be after start time.');
      const eventDraft = {
        title: newTitle.trim(), description: newDesc.trim(), category: eventCategory,
        location: eventLocation.trim(), startsAt: eventStart, endsAt: eventEnd || undefined,
        capacity: Math.max(1, Number(eventCapacity) || 1), ageGroup: eventAgeGroup.trim(), supervisor: userFullName || userEmail || 'مشرف الفعالية', imageFile: eventImage ? await cropImageForDisplay(eventImage, imageAspectRatio, imageFocus) : undefined,
      };
      if (editingEventId) {
        await onUpdateEvent(editingEventId, eventDraft);
        showFeedback(isAr ? 'تم تحديث الفعالية بنجاح.' : 'Event updated successfully.');
      } else {
        await onCreateEvent(eventDraft);
        showFeedback(isAr ? 'تم حفظ الفعالية. قد تحتاج إلى مراجعة قبل النشر.' : 'Event saved. It may require review before publishing.');
      }
    } else if (modalMode === 'member') {
      if (!newMemberEmail.trim()) return;
      await onAddMember({
        name: { ar: newTitle.trim(), en: newTitle.trim() },
        email: newMemberEmail.trim(),
        role: 'member',
        committee: { ar: 'اللجنة الثقافية', en: 'Cultural Committee' },
        gender: 'male',
      });
      showFeedback(isAr ? 'تم اعتماد طلب العضوية بنجاح.' : 'Membership request approved successfully.');
    }

    setNewTitle('');
    setNewDesc('');
    setNewsImage(undefined); setActivityImage(undefined); setEditingNewsId(null); setEditingActivityId(null);
    setNewMemberEmail('');
    setEventLocation(''); setEventCategory('عام'); setEventStart(''); setEventEnd(''); setEventCapacity('100'); setEventImage(undefined); setEventAgeGroup(''); setActivityLocation(''); setActivityAgeGroup(''); setNewsLocation(''); setNewsDate(new Date().toISOString().slice(0,10)); setEditingEventId(null);
    setModalMode(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : String(error));
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const enrolledActivities = activities.filter((a) => enrolledActivityIds.includes(a.id));
  const activeActivitiesCount = activities.filter((a) => a.status === 'active').length;
  const totalParticipants = activities.reduce((sum, a) => sum + a.participantsCount, 0);
  const totalCapacity = activities.reduce((sum, a) => sum + a.capacity, 0);
  const participationRate =
    totalCapacity > 0 ? Math.round((totalParticipants / totalCapacity) * 100) : 0;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 space-y-6">
      {feedbackBanner && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 backdrop-blur-md px-4 py-3 flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {/* Main Dashboard Grid: Sidebar + Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Role Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl erth-glass erth-generative-surface p-3 flex flex-col justify-between">
          <div className="space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = sidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSidebarTab(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#F28C28]/15 text-[#F28C28] dark:text-[#FFA64D] border border-[#F28C28]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_6px_16px_-6px_rgba(242,140,40,0.3)]'
                      : 'text-[#073568] dark:text-sky-50/85 hover:bg-[#073568]/6 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{isAr ? item.ar : item.en}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-3 border-t border-[#073568]/12 dark:border-sky-300/18">
            <button
              type="button"
              disabled={signOutBusy}
              onClick={async () => {
                if (!onSignOut) { onNavigate('home'); return; }
                if (signOutBusy) return;
                setSignOutBusy(true);
                try {
                  await onSignOut();
                  onNavigate('home');
                } catch (error) {
                  showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر تسجيل الخروج. حاول مجدداً.' : 'Sign out failed. Please try again.'));
                } finally {
                  setSignOutBusy(false);
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-sky-100/80 hover:bg-red-500/10 hover:text-red-500 flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{signOutBusy ? (isAr ? 'جارٍ تسجيل الخروج...' : 'Signing out...') : (isAr ? 'تسجيل الخروج' : 'Sign Out')}</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <div className="lg:col-span-9 space-y-5">
          {/* Profile Greeting Header Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-[#073568]/15 dark:border-sky-300/25 h-32 sm:h-36 flex items-center px-6 bg-[#031934] erth-3d-frame">
            <SafeImage
              src={
                activeRole === 'member'
                  ? IMAGES.heroSunset
                  : activeRole === 'supervisor'
                    ? IMAGES.techAward
                    : IMAGES.workshopSeminar
              }
              alt={profileInfo.greeting}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div
              className={`absolute inset-0 ${
                isAr
                  ? 'bg-gradient-to-l from-[#031934]/95 via-[#073568]/78 to-transparent'
                  : 'bg-gradient-to-r from-[#031934]/95 via-[#073568]/78 to-transparent'
              }`}
            />
            <div
              className="pointer-events-none absolute -top-12 end-8 w-48 h-48 rounded-full opacity-40 blur-2xl"
              style={{ background: 'radial-gradient(circle, rgba(242,140,40,0.45), transparent 70%)' }}
            />

            <div className="relative z-10 flex items-center gap-4">
              <AvatarIllustration
                name={profileInfo.greeting}
                gender={profileInfo.gender}
                variant={profileInfo.variant}
                size="lg"
              />
              <div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white drop-shadow-sm">
                  {profileInfo.greeting}
                </h2>
                <p className="text-xs sm:text-sm text-[#FFA64D] mt-0.5">
                  {profileInfo.roleSubtitle}
                </p>
              </div>
            </div>
          </div>

          {/* VIEW 1: OVERVIEW (Member) */}
          {sidebarTab === 'overview' && activeRole === 'member' && (
            <>
              {/* Member KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Bell className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'الإعلانات المنشورة' : 'Announcements'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {news.length}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#073568]/10 dark:bg-sky-500/15 border border-[#073568]/20 dark:border-sky-300/25 text-[#073568] dark:text-[#38bdf8] flex items-center justify-center erth-3d-icon">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'طلبات التسجيل' : 'Enrollment Requests'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {requests.length}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'الأنشطة المسجلة' : 'Enrolled Activities'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {enrolledActivities.length}
                  </span>
                </div>
              </div>

              {/* Member 3 Cards Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Announcements */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                      {isAr ? 'آخر الإعلانات والأخبار' : 'Latest Announcements'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onNavigate('news')}
                      className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {news.length === 0 ? (
                    <div className="flex-1 py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 flex items-center justify-center text-center text-xs text-slate-500 dark:text-sky-100/70 px-3">
                      {isAr ? 'لا توجد إعلانات منشورة حالياً.' : 'No announcements published yet.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {news.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onNavigate('news')}
                          className="w-full flex items-center gap-3 text-start hover:bg-sky-950/5 dark:hover:bg-white/10 p-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <SafeImage
                            src={item.image}
                            alt={isAr ? item.title.ar : item.title.en}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#08203a] dark:text-white line-clamp-1">
                              {isAr ? item.title.ar : item.title.en}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-sky-100/60 mt-0.5 tabular-nums">
                              {isAr ? item.date.ar : item.date.en}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Request Status */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                      {isAr ? 'حالة طلبات التسجيل' : 'Enrollment Status'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('requests')}
                      className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {requests.length === 0 ? (
                    <div className="flex-1 py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 flex items-center justify-center text-center text-xs text-slate-500 dark:text-sky-100/70 px-3">
                      {isAr ? 'لا توجد طلبات تسجيل مسجلة حالياً.' : 'No enrollment requests submitted yet.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {requests.slice(0, 3).map((req) => (
                        <div
                          key={req.id}
                          className="rounded-xl erth-glass-subtle px-3.5 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#08203a] dark:text-white">
                              {isAr ? req.activityTitle.ar : req.activityTitle.en}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                              {req.date}
                            </div>
                          </div>
                          {renderStatusBadge(req.status)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Enrolled Activities */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                      {isAr ? 'الأنشطة التي سجلت فيها' : 'Registered Activities'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onNavigate('activities')}
                      className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {enrolledActivities.length === 0 ? (
                    <div className="flex-1 py-6 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 flex flex-col items-center justify-center text-center gap-2.5 px-3">
                      <p className="text-xs text-slate-500 dark:text-sky-100/70">
                        {isAr ? 'لم تسجل في أي نشاط بعد.' : 'You have not enrolled in any activities yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('activities')}
                        className="px-3.5 py-1.5 rounded-full erth-btn-vibrant text-[11px] font-bold cursor-pointer"
                      >
                        {isAr ? 'استعراض الأنشطة' : 'Browse Activities'}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {enrolledActivities.slice(0, 4).map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => onNavigate('activities')}
                          className="rounded-xl overflow-hidden erth-glass-subtle erth-3d-card text-start hover:border-[#F28C28] dark:hover:border-[#FFA64D] cursor-pointer"
                        >
                          <SafeImage
                            src={act.image}
                            alt={isAr ? act.title.ar : act.title.en}
                            className="w-full h-16 object-cover"
                          />
                          <div className="p-2">
                            <div className="text-[11px] font-bold text-[#073568] dark:text-white line-clamp-1">
                              {isAr ? act.title.ar : act.title.en}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-sky-100/60 tabular-nums mt-0.5">
                              {act.dateRange.split(' - ')[0]}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {sidebarTab === 'overview' && activeRole === 'supervisor' && !canAccessActivityDashboard && (
            <section className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-2">
              <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'لوحة المسؤول' : 'Staff dashboard'}</h3>
              <p className="text-sm text-slate-600 dark:text-sky-100/80">{isAr ? 'حسابك لديه صلاحية الاطلاع على لوحة المسؤول، لكن لا توجد حالياً صلاحية لإدارة الأنشطة أو المشاركين. تظهر هنا فقط الأقسام التي تسمح بها مسؤولياتك.' : 'Your account can view the staff dashboard, but it does not currently have permission to manage activities or participants. Only sections allowed by your assigned responsibilities are shown.'}</p>
            </section>
          )}

          {/* VIEW 2: SUPERVISOR OVERVIEW */}
          {sidebarTab === 'overview' && activeRole === 'supervisor' && canAccessActivityDashboard && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'الأنشطة النشطة' : 'Active Activities'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {activeActivitiesCount}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#073568]/10 dark:bg-sky-500/15 border border-[#073568]/20 dark:border-sky-300/25 text-[#073568] dark:text-[#38bdf8] flex items-center justify-center erth-3d-icon">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'المشاركون' : 'Participants'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {totalParticipants}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'إدارة الأنشطة الجديدة' : 'New Activity Drafts'}
                    </span>
                  </div>
                  {canSubmitActivities && <button
                    type="button"
                    onClick={() => { setEditingActivityId(null); setSelectedActivitySupervisorId(''); setActivityContentType('activity'); setNewTitle(''); setNewDesc(''); setActivityLocation(''); setActivityAgeGroup(''); setActivityCapacity('40'); setActivityImage(undefined); setImageAspectRatio('16:9'); setImageFocus('center'); setActivityStart(new Date().toISOString().slice(0,10)); setActivityEnd(new Date(Date.now()+30*86400000).toISOString().slice(0,10)); setModalMode('activity'); }}
                    className="px-3 py-1.5 rounded-lg erth-btn-vibrant text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'إضافة +' : 'Add +'}
                  </button>}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Quick Stats Rings */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white">
                      {isAr ? 'إحصائيات سريعة' : 'Quick Stats'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('participants')}
                      className="text-xs font-semibold text-[#073568] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <CircularRing
                      value={activeActivitiesCount}
                      max={Math.max(activities.length, 1)}
                      displayText={String(activeActivitiesCount)}
                      label={isAr ? 'أنشطة نشطة' : 'Active'}
                    />
                    <CircularRing
                      value={pendingCount}
                      max={Math.max(requests.length, 1)}
                      displayText={String(pendingCount)}
                      label={isAr ? 'طلبات قيد المراجعة' : 'Pending'}
                    />
                    <CircularRing
                      value={totalParticipants}
                      max={Math.max(totalCapacity, 1)}
                      displayText={String(totalParticipants)}
                      label={isAr ? 'المشاركون' : 'Attendees'}
                    />
                  </div>
                </div>

                {/* Recent Submissions */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white">
                      {isAr ? 'آخر الإعلانات والتقارير' : 'Recent Activity Reports'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('news')}
                      className="text-xs font-semibold text-[#073568] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {news.length === 0 ? (
                    <div className="flex-1 py-8 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 flex items-center justify-center text-center text-xs text-slate-500 dark:text-sky-100/70 px-3">
                      {isAr ? 'لا توجد تقارير أو أخبار منشورة حالياً.' : 'No reports or news published yet.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {news.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-2 rounded-xl erth-glass-subtle"
                        >
                          <SafeImage
                            src={item.image}
                            alt={isAr ? item.title.ar : item.title.en}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#073568] dark:text-white line-clamp-1">
                              {isAr ? item.title.ar : item.title.en}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums mt-0.5">
                              {isAr ? item.date.ar : item.date.en}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Assigned Current Activities */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white">
                      {isAr ? 'الأنشطة الحالية' : 'Current Activities'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('activities')}
                      className="text-xs font-semibold text-[#073568] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {activities.slice(0, 3).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl erth-glass-subtle"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#073568] dark:text-white line-clamp-1">
                            {isAr ? act.title.ar : act.title.en}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums mt-0.5">
                            {act.dateRange}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSidebarTab('activities')}
                          className="px-3 py-1.5 rounded-lg border border-[#073568] dark:border-[#38bdf8] text-[#073568] dark:text-[#38bdf8] hover:bg-[#073568] hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                        >
                          {isAr ? 'إدارة' : 'Manage'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* VIEW 3: ADMIN OVERVIEW */}
          {sidebarTab === 'overview' && activeRole === 'admin' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'إجمالي الأعضاء' : 'Total Members'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {members.length}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#073568]/10 dark:bg-sky-500/15 border border-[#073568]/20 dark:border-sky-300/25 text-[#073568] dark:text-[#38bdf8] flex items-center justify-center erth-3d-icon">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'الأنشطة الكلية' : 'Total Activities'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {activities.length}
                  </span>
                </div>

                <div className="rounded-xl erth-glass erth-3d-card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/35 dark:border-sky-300/25 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Megaphone className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-slate-600 dark:text-sky-100/80">
                      {isAr ? 'الأخبار والإعلانات' : 'News & Posts'}
                    </span>
                  </div>
                  <span className="font-display font-extrabold text-2xl text-[#073568] dark:text-white tabular-nums">
                    {news.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Site Analytics */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5">
                  <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white mb-5">
                    {isAr ? 'إحصائيات الموقع' : 'Site Analytics'}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <CircularRing
                      value={participationRate}
                      max={100}
                      displayText={`${participationRate}%`}
                      label={isAr ? 'نسبة الإشغال' : 'Participation Rate'}
                    />
                    <CircularRing
                      value={activeActivitiesCount}
                      max={Math.max(activities.length, 1)}
                      displayText={String(activeActivitiesCount)}
                      label={isAr ? 'أنشطة نشطة' : 'Active Programs'}
                    />
                  </div>
                </div>

                {/* Recent News */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#08203a] dark:text-white">
                      {isAr ? 'أحدث الأخبار' : 'Latest News'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('news')}
                      className="text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {news.length === 0 ? (
                    <div className="flex-1 py-8 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 flex items-center justify-center text-center text-xs text-slate-500 dark:text-sky-100/70 px-3">
                      {isAr ? 'لا توجد أخبار منشورة حالياً.' : 'No news articles published yet.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {news.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 p-2 rounded-xl erth-glass-subtle"
                        >
                          <SafeImage
                            src={item.image}
                            alt={isAr ? item.title.ar : item.title.en}
                            className="w-11 h-11 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#08203a] dark:text-white line-clamp-1">
                              {isAr ? item.title.ar : item.title.en}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                              {isAr ? item.date.ar : item.date.en}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Requests */}
                <div className="lg:col-span-4 rounded-2xl erth-glass p-5 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white">
                      {isAr ? 'الطلبات الأخيرة' : 'Recent Requests'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('requests')}
                      className="text-xs font-semibold text-[#073568] dark:text-[#38bdf8] hover:underline cursor-pointer"
                    >
                      {isAr ? 'عرض الكل +' : 'View All +'}
                    </button>
                  </div>
                  {requests.length === 0 ? (
                    <div className="flex-1 py-8 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 flex items-center justify-center text-center text-xs text-slate-500 dark:text-sky-100/70 px-3">
                      {isAr ? 'لا توجد طلبات تسجيل مسجلة حالياً.' : 'No requests submitted yet.'}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {requests.slice(0, 3).map((req) => (
                        <div
                          key={req.id}
                          className="rounded-xl erth-glass-subtle px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarIllustration
                              name={isAr ? req.applicantName.ar : req.applicantName.en}
                              gender={req.gender}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#073568] dark:text-white truncate">
                                {isAr ? req.applicantName.ar : req.applicantName.en}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-sky-100/60 tabular-nums">
                                {req.date}
                              </div>
                            </div>
                          </div>
                          {renderStatusBadge(req.status)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Quick Actions Row */}
              <div className="rounded-2xl erth-glass erth-generative-surface p-5">
                <h3 className="font-display font-bold text-sm text-[#073568] dark:text-white mb-4">
                  {isAr ? 'إدارة سريعة' : 'Quick Management'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => { setEditingNewsId(null); setNewTitle(''); setNewDesc(''); setNewsLocation(''); setNewsDate(new Date().toISOString().slice(0,10)); setNewsImage(undefined); setModalMode('news'); }}
                    className="rounded-xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D] p-4 flex flex-col items-center gap-2.5 text-center cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/30 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Megaphone className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#073568] dark:text-white">
                      {isAr ? 'نشر خبر / إعلان' : 'Publish News'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setEditingActivityId(null); setSelectedActivitySupervisorId(''); setActivityContentType('activity'); setNewTitle(''); setNewDesc(''); setActivityLocation(''); setActivityAgeGroup(''); setActivityCapacity('40'); setActivityImage(undefined); setActivityStart(new Date().toISOString().slice(0,10)); setActivityEnd(new Date(Date.now()+30*86400000).toISOString().slice(0,10)); setModalMode('activity'); }}
                    className="rounded-xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D] p-4 flex flex-col items-center gap-2.5 text-center cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/30 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#073568] dark:text-white">
                      {isAr ? 'إضافة نشاط جديد' : 'Add Activity'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalMode('member')}
                    className="rounded-xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D] p-4 flex flex-col items-center gap-2.5 text-center cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/30 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#073568] dark:text-white">
                      {isAr ? 'إضافة عضو جديد' : 'Add Member'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSidebarTab('requests')}
                    className="rounded-xl erth-glass-subtle erth-3d-card hover:border-[#F28C28] dark:hover:border-[#FFA64D] p-4 flex flex-col items-center gap-2.5 text-center cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#F28C28]/15 dark:bg-white/10 border border-[#F28C28]/30 text-[#F28C28] dark:text-[#FFA64D] flex items-center justify-center erth-3d-icon">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#073568] dark:text-white">
                      {isAr ? 'مراجعة الطلبات' : 'Review Requests'}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}

          {/* SUB-VIEWS FOR SIDEBAR NAVIGATION */}
          {sidebarTab === 'profile' && (
            <div className="rounded-2xl erth-glass p-6 space-y-5">
              {matchedMember ? (
                <>
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b border-sky-900/10 dark:border-sky-300/18">
                    <div className="flex items-center gap-4">
                      <ErthLogo size="md" />
                      <div>
                        <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                          {isAr ? 'بطاقة العضوية الرقمية — نادي إرث' : 'Erth Club Digital ID'}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
                          {isAr ? `تاريخ الإصدار: ${matchedMember.joinedDate}` : `Issued: ${matchedMember.joinedDate}`}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${matchedMember.status === 'suspended' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
                      {matchedMember.status === 'suspended' ? (isAr ? 'عضوية موقوفة' : 'Membership suspended') : (isAr ? 'عضوية نشطة' : 'Active Membership')}
                    </span>
                  </div>

                  <div id="erth-membership-card" className="relative isolate aspect-[3/2] w-full max-w-[760px] mx-auto overflow-hidden rounded-[22px] border border-[#D99A43] bg-[#031a33] text-white shadow-[0_18px_50px_rgba(2,18,39,.45)]">
                    <div className="card-hero relative flex h-[42%] items-start justify-between gap-3 border-b border-[#D99A43]/70 bg-cover bg-center px-5 py-4 sm:px-7" style={{ backgroundImage: "linear-gradient(90deg,rgba(2,20,39,.25),rgba(2,20,39,.78)),url('/erth-images/erth_hero_sunset_1797087206831.jpg')" }}>
                      <div className="card-brand flex items-center gap-3">
                        <div className="rounded-full border-2 border-[#E7A64E] bg-[#08294B]/80 p-1"><ErthLogo size="md" /></div>
                        <div><div className="card-brand-name text-base sm:text-lg font-extrabold">نادي منير الشباب المبدع</div><div className="card-brand-tag text-xs text-[#F5B45F]">إبداع · تواصل · بناء</div></div>
                      </div>
                      <div className="card-heading self-center text-left"><div className="card-title text-xl sm:text-3xl font-black text-[#F6A33D]">بطاقة عضوية</div><div className="card-subtitle text-[9px] tracking-[.2em] text-white">MEMBERSHIP CARD</div></div>
                    </div>
                    <div className="card-body relative grid h-[58%] grid-cols-[1fr_112px] gap-4 px-5 py-4 sm:grid-cols-[1fr_140px] sm:px-7">
                      <div className="card-data grid grid-cols-2 content-start gap-x-5 gap-y-4 text-right">
                        <div><div className="card-label text-xs text-sky-200/75">الاسم الكامل</div><div className="card-value mt-1 text-sm sm:text-base font-bold">{matchedMember.name.ar}</div></div>
                        <div><div className="card-label text-xs text-sky-200/75">رقم العضوية</div><div className="card-value mt-1 text-sm sm:text-base font-extrabold tracking-wider">{matchedMember.membershipNumber || 'قيد الإصدار'}</div></div>
                        <div><div className="card-label text-xs text-sky-200/75">نوع العضوية</div><div className="card-value mt-1 text-sm sm:text-base font-bold">{activeRole === 'admin' ? 'مدير' : activeRole === 'supervisor' ? (isActivityOrganizer ? 'منظم نشاط' : 'مسؤول') : 'عضو'}</div></div>
                        <div><div className="card-label text-xs text-sky-200/75">تاريخ الانضمام</div><div className="card-value mt-1 text-sm sm:text-base font-bold">{matchedMember.joinedDate}</div></div>
                      </div>
                      <div className="card-side -mt-10 flex flex-col items-center gap-3 sm:-mt-14">
                        {matchedMember.avatarDataUrl ? <img src={matchedMember.avatarDataUrl} alt="الصورة الشخصية للعضو" className="card-avatar h-24 w-24 sm:h-32 sm:w-32 rounded-2xl border-4 border-[#F4A23B] object-cover shadow-[0_0_0_5px_rgba(242,140,40,.12)]" /> : <div className="card-avatar-fallback h-24 w-24 sm:h-32 sm:w-32 rounded-2xl border-4 border-[#F4A23B] bg-[#0b3155] flex items-center justify-center"><User className="h-12 w-12 text-[#F5B45F]" /></div>}
                        <div className="card-qr-placeholder h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">{membershipQr ? <img src={membershipQr} alt="رمز QR للتحقق من العضوية" className="h-full w-full object-contain" /> : <span className="text-[8px] text-center text-slate-700">{membershipQrError ? "تعذر إنشاء الرمز" : "جارٍ تجهيز رمز التحقق"}</span>}</div>
                      </div>
                      <div className="card-validity absolute bottom-3 left-5 right-5 flex items-center justify-between border-t border-white/20 pt-2 text-xs sm:left-7 sm:right-7"><span className="card-motto text-sm font-extrabold text-[#F5A33C]">معًا.. نصنع فرقًا</span><span className="text-sky-100">حالة البطاقة: <strong className="text-white">{matchedMember.status === 'suspended' ? 'موقوفة' : 'نشطة'}</strong></span></div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <label className="inline-flex items-center gap-2 rounded-lg border border-sky-900/20 dark:border-sky-300/20 px-3 py-2 text-xs font-bold cursor-pointer">
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarUploading} className="sr-only" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; setAvatarUploading(true); try { await onUpdateMyAvatar(file); showFeedback(isAr ? 'تم تحديث الصورة الشخصية.' : 'Profile photo updated.'); } catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر تحديث الصورة.' : 'Could not update photo.')); } finally { setAvatarUploading(false); event.target.value = ''; } }} />
                      <User className="w-4 h-4" />{avatarUploading ? (isAr ? 'جارٍ رفع الصورة…' : 'Uploading photo…') : (isAr ? 'تحديث الصورة الشخصية' : 'Update profile photo')}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={printErthMembershipCard} className="inline-flex items-center gap-2 rounded-lg bg-[#073568] px-4 py-2 text-sm font-bold text-white hover:bg-[#0b477f]">
                        <Printer size={16} /> {isAr ? 'تحميل / طباعة البطاقة' : 'Download / Print card'}
                      </button>
                      <button type="button" disabled={!membershipVerifyUrl || matchedMember.status === 'suspended'} onClick={async () => { try { if (navigator.share) await navigator.share({ title: isAr ? 'بطاقة عضوية نادي إرث' : 'Erth Club membership card', text: isAr ? 'رابط التحقق من بطاقة العضوية' : 'Membership card verification link', url: membershipVerifyUrl }); else { await navigator.clipboard.writeText(membershipVerifyUrl); showFeedback(isAr ? 'تم نسخ رابط التحقق.' : 'Verification link copied.'); } } catch (error) { if (error instanceof Error && error.name !== 'AbortError') showFeedback(isAr ? 'تعذرت مشاركة الرابط.' : 'Could not share the link.'); } }} className="inline-flex items-center gap-2 rounded-lg border border-[#D99A43]/70 px-4 py-2 text-sm font-bold text-[#073568] dark:text-[#F5B45F] disabled:cursor-not-allowed disabled:opacity-50">
                        <Share2 size={16} /> {isAr ? 'مشاركة رابط التحقق' : 'Share verification link'}
                      </button>
                    </div>
                  </div>
                  <form onSubmit={async (event) => {
                    event.preventDefault(); setProfileSaving(true);
                    try { await onUpdateMyProfile({ fullName: profileNameDraft, phone: profilePhoneDraft }); showFeedback(isAr ? 'تم حفظ بيانات الملف الشخصي.' : 'Profile details saved.'); }
                    catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر حفظ البيانات.' : 'Could not save profile.')); }
                    finally { setProfileSaving(false); }
                  }} className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl erth-glass-subtle p-4 print:hidden">
                    <label className="text-xs font-bold">{isAr ? 'الاسم الكامل' : 'Full name'}
                      <input required minLength={2} maxLength={120} value={profileNameDraft} onChange={(e) => setProfileNameDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" />
                    </label>
                    <label className="text-xs font-bold">{isAr ? 'رقم الهاتف' : 'Phone number'}
                      <input required type="tel" value={profilePhoneDraft} onChange={(e) => setProfilePhoneDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" />
                    </label>
                    <button disabled={profileSaving} className="sm:col-span-2 justify-self-start rounded-lg bg-[#073568] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{profileSaving ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'حفظ بياناتي' : 'Save profile')}</button>
                  </form>
                  <form onSubmit={async (event) => {
                    event.preventDefault();
                    const nextEmail = profileEmailDraft.trim().toLowerCase();
                    if (!nextEmail || nextEmail === userEmail.trim().toLowerCase()) { showFeedback(isAr ? 'أدخل بريداً إلكترونياً جديداً.' : 'Enter a different email address.'); return; }
                    setEmailSaving(true);
                    try { await onUpdateMyEmail(nextEmail); showFeedback(isAr ? 'أرسلنا رابط تأكيد إلى البريد الجديد. سيبقى بريدك الحالي فعالاً حتى تؤكد التغيير.' : 'A confirmation link was sent to the new email. Your current email remains active until you confirm the change.'); }
                    catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر طلب تغيير البريد.' : 'Could not request the email change.')); }
                    finally { setEmailSaving(false); }
                  }} className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 rounded-xl erth-glass-subtle p-4 print:hidden">
                    <label className="text-xs font-bold">{isAr ? 'تغيير البريد الإلكتروني' : 'Change email address'}
                      <input required type="email" maxLength={254} value={profileEmailDraft} onChange={(e) => setProfileEmailDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" />
                      <span className="block mt-1 text-[11px] font-normal text-slate-500">{isAr ? 'يتطلب التغيير تأكيد الرابط المرسل إلى البريد الجديد.' : 'The change takes effect after confirming the link sent to the new address.'}</span>
                    </label>
                    <button disabled={emailSaving || !profileEmailDraft.trim()} className="self-end rounded-lg border border-[#D99A43]/70 px-5 py-2.5 text-sm font-bold text-[#073568] dark:text-[#F5B45F] disabled:opacity-60">{emailSaving ? (isAr ? 'جارٍ الإرسال…' : 'Sending…') : (isAr ? 'طلب تغيير البريد' : 'Request email change')}</button>
                  </form>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm print:hidden">
                    <div className="p-4 rounded-xl erth-glass-subtle"><div className="text-xs text-slate-500 dark:text-sky-100/70">{isAr ? 'الصفة' : 'Role'}</div><div className="font-bold mt-1 text-[#0284c7] dark:text-[#38bdf8]">{activeRole === 'admin' ? (isAr ? 'مدير' : 'Administrator') : activeRole === 'supervisor' ? (isActivityOrganizer ? (isAr ? 'منظم نشاط' : 'Activity Organizer') : (isAr ? 'مسؤول' : 'Staff')) : (isAr ? 'عضو' : 'Member')}</div></div>
                    <div className="p-4 rounded-xl erth-glass-subtle"><div className="text-xs text-slate-500 dark:text-sky-100/70">{isAr ? 'البريد الإلكتروني' : 'Email'}</div><div className="font-bold mt-1 text-[#08203a] dark:text-white break-all">{userEmail || '—'}</div></div>
                    <div className="p-4 rounded-xl erth-glass-subtle"><div className="text-xs text-slate-500 dark:text-sky-100/70">{isAr ? 'اللجنة' : 'Committee'}</div><div className="font-bold mt-1 text-[#0284c7] dark:text-[#38bdf8]">{isAr ? matchedMember.committee.ar : matchedMember.committee.en}{memberProfile?.committeeRole ? ` · ${memberProfile.committeeRole === 'head' ? (isAr ? 'رئيس اللجنة' : 'Committee Head') : (isAr ? 'عضو لجنة' : 'Committee Member')}` : ''}</div></div>
                    <div className="p-4 rounded-xl erth-glass-subtle"><div className="text-xs text-slate-500 dark:text-sky-100/70">{isAr ? 'رقم الهاتف' : 'Phone'}</div><div className="font-bold mt-1 text-[#08203a] dark:text-white">{matchedMember.phone || '—'}</div></div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center flex flex-col items-center gap-3">
                  <ErthLogo size="md" />
                  <h3 className="font-display font-bold text-lg text-[#08203a] dark:text-white">
                    {isAr ? 'لم تُصدر بطاقة عضوية بعد' : 'No Membership Profile Yet'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-sky-100/80 max-w-md">
                    {isAr
                      ? 'أكمل إنشاء حسابك من زر إنشاء حساب. سيُرسل طلب عضويتك تلقائياً إلى إدارة النادي.'
                      : 'Create your account using the Create Account button. Your membership request will be sent to the club automatically.'}
                  </p>
                  <div className="mt-1 rounded-xl border border-sky-400/25 bg-sky-400/5 px-4 py-3 text-xs text-slate-600 dark:text-sky-100/80">
                    {isAr ? 'يتم إرسال طلب العضوية تلقائياً عند إنشاء الحساب، وتظهر البطاقة بعد اعتماد الإدارة.' : 'Your membership request is created automatically with your account. The card appears after approval.'}
                  </div>
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'notifications' && (
            <section className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-4">
              <div className="flex items-center justify-between gap-3"><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إشعارات حسابك' : 'Your notifications'}</h3><span className="text-xs text-slate-500">{notifications.filter((n) => !n.read_at).length} {isAr ? 'غير مقروء' : 'unread'}</span></div>
              {notificationsLoading ? <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'جارٍ تحميل الإشعارات…' : 'Loading notifications…'}</p> : notifications.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد إشعارات حتى الآن.' : 'No notifications yet.'}</p> : (
                <div className="space-y-3">{notifications.map((item) => <article key={item.id} className={`rounded-xl p-4 border ${item.read_at ? 'border-slate-300/40 dark:border-sky-300/10 opacity-75' : 'border-[#F28C28]/45 bg-orange-400/5'}`}>
                  <div className="flex items-start justify-between gap-3"><h4 className="font-bold text-sm text-[#073568] dark:text-white">{item.title}</h4><span className="shrink-0 text-[10px] text-slate-500">{new Date(item.created_at).toLocaleString(isAr ? 'ar-DZ' : 'en-GB')}</span></div>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-sky-100/80">{item.message}</p>
                  {!item.read_at && <button type="button" onClick={async () => { const readAt = new Date().toISOString(); const { data, error } = await supabase.from('notifications').update({ read_at: readAt }).eq('id', item.id).eq('profile_id', userId).select('id').maybeSingle(); if (error) { showFeedback(error.message); return; } if (!data) { showFeedback(isAr ? 'تعذر تحديث الإشعار؛ أعد تحميل القائمة.' : 'Notification could not be updated. Refresh the list.'); return; } setNotifications((current) => current.map((n) => n.id === item.id ? { ...n, read_at: readAt } : n)); }} className="mt-3 text-xs font-bold text-[#0284c7] dark:text-sky-300">{isAr ? 'وضع علامة كمقروء' : 'Mark as read'}</button>}
                </article>)}</div>
              )}
            </section>
          )}

          {sidebarTab === 'membership' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'طلبات العضوية' : 'Membership Applications'}</h3>
                <span className="text-xs text-slate-500">{membershipApplications.filter((a) => a.status === 'pending').length} {isAr ? 'قيد المراجعة' : 'pending'}</span>
              </div>
              {membershipApplications.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد طلبات عضوية.' : 'No membership applications.'}</p> : (
                <div className="space-y-3">
                  {membershipApplications.map((app) => (
                    <article key={app.id} className="rounded-xl erth-glass-subtle p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><h4 className="font-bold text-[#073568] dark:text-white">{app.fullName}</h4><p className="text-xs text-slate-500">{app.email} · {app.phone || '—'} · {app.age || '—'}</p><p className="text-xs text-slate-500 mt-1">{app.committee || '—'} · {new Date(app.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}</p></div>
                        <span className="text-xs font-bold">{app.status === 'pending' ? (isAr ? 'قيد المراجعة' : 'Pending') : app.status === 'approved' ? (isAr ? 'مقبول' : 'Approved') : (isAr ? 'مرفوض' : 'Rejected')}</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-sky-100/80 mt-3 whitespace-pre-wrap">{app.motivation}</p>
                      {app.status === 'pending' && <div className="flex gap-2 mt-3"><button type="button" onClick={async () => { const ok = await onReviewMembershipApplication(app.id, 'approved'); if (ok) showFeedback(isAr ? 'تمت الموافقة على العضوية.' : 'Membership approved.'); }} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isAr ? 'قبول العضوية' : 'Approve'}</button><button type="button" onClick={async () => { const ok = await onReviewMembershipApplication(app.id, 'rejected'); if (ok) showFeedback(isAr ? 'تم رفض طلب العضوية.' : 'Membership rejected.'); }} className="px-3 py-2 rounded-lg bg-slate-600 text-white text-xs font-bold">{isAr ? 'رفض' : 'Reject'}</button></div>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'organizers' && canManageGovernance && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'طلبات الانضمام إلى منظمي الأنشطة' : 'Activity Organizer Applications'}</h3>
                <span className="text-xs text-slate-500">{organizerApplications.filter((item) => item.status === 'pending').length} {isAr ? 'قيد المراجعة' : 'pending'}</span>
              </div>
              {organizerApplications.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد طلبات منظمي أنشطة.' : 'No organizer applications.'}</p> : (
                <div className="space-y-3">
                  {organizerApplications.map((app) => (
                    <article key={app.id} className="rounded-xl erth-glass-subtle p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><h4 className="font-bold text-[#073568] dark:text-white">{app.fullName}</h4><p className="text-xs text-slate-500">{app.phone || '—'} · {new Date(app.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}</p></div>
                        <span className="text-xs font-bold">{app.status === 'pending' ? (isAr ? 'قيد المراجعة' : 'Pending') : app.status === 'approved' ? (isAr ? 'مقبول' : 'Approved') : (isAr ? 'مرفوض' : 'Rejected')}</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-sky-100/80 mt-3 whitespace-pre-wrap">{app.motivation}</p>
                      {app.status === 'pending' && <div className="flex gap-2 mt-3"><button type="button" onClick={async () => { const ok = await onReviewOrganizerApplication(app.id, 'approved'); if (ok) showFeedback(isAr ? 'تم اعتماد المنظم وإسناد الصلاحية.' : 'Organizer approved and responsibility assigned.'); }} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isAr ? 'قبول ومنح الصلاحية' : 'Approve & grant access'}</button><button type="button" onClick={async () => { const ok = await onReviewOrganizerApplication(app.id, 'rejected'); if (ok) showFeedback(isAr ? 'تم رفض طلب المنظم.' : 'Organizer request rejected.'); }} className="px-3 py-2 rounded-lg bg-slate-600 text-white text-xs font-bold">{isAr ? 'رفض' : 'Reject'}</button></div>}
                    </article>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-sky-100/65 mt-4">{isAr ? 'تُمنح مسؤولية منظم النشاط تلقائياً بعد الموافقة، بشرط أن تكون عضوية مقدم الطلب معتمدة.' : 'The Activity Organizer responsibility is assigned automatically on approval, provided the applicant has approved membership.'}</p>
            </div>
          )}

          {sidebarTab === 'inbox' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4"><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'رسائل التواصل' : 'Contact Inbox'}</h3><span className="text-xs text-slate-500">{contactSubmissions.length}</span></div>
              {contactSubmissions.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد رسائل.' : 'No messages.'}</p> : <div className="space-y-3">
                {contactSubmissions.map((message) => <article key={message.id} className="rounded-xl erth-glass-subtle p-4"><div className="flex flex-wrap justify-between gap-2"><div><h4 className="font-bold text-[#073568] dark:text-white">{message.subject}</h4><p className="text-xs text-slate-500">{message.name} · {message.email}</p></div><select aria-label={isAr ? 'حالة الرسالة' : 'Message status'} value={message.status} onChange={async (e) => { const status = e.target.value as 'new' | 'in_progress' | 'resolved'; const ok = await onUpdateContactStatus(message.id, status); if (ok) showFeedback(isAr ? 'تم تحديث حالة الرسالة.' : 'Message status updated.'); }} className="rounded-lg border border-slate-300 bg-white/80 text-slate-800 px-2 py-1 text-xs"><option value="new">{isAr ? 'جديدة' : 'New'}</option><option value="in_progress">{isAr ? 'قيد المعالجة' : 'In progress'}</option><option value="resolved">{isAr ? 'تم الحل' : 'Resolved'}</option></select></div><p className="mt-3 text-sm whitespace-pre-wrap text-slate-700 dark:text-sky-100/85">{message.message}</p><p className="mt-2 text-[11px] text-slate-500">{new Date(message.submittedAt).toLocaleString(isAr ? 'ar-DZ' : 'en-GB')}</p></article>)}
              </div>}
            </div>
          )}

          {sidebarTab === 'requests' && (
            <>
            {canRequestOrganizer && (
              <div className="rounded-2xl erth-glass erth-generative-surface p-6 mb-5">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'طلب الانضمام إلى منظمي الأنشطة' : 'Apply to Become an Activity Organizer'}</h3>
                <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-1">{isAr ? 'هذه الصلاحية تتيح لك إنشاء أنشطة وإرسالها للمراجعة وفق صلاحيات النادي.' : 'This responsibility allows you to create activities and submit them for review under club permissions.'}</p>
                {myOrganizerApplication?.status === 'pending' ? (
                  <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"><div className="font-bold text-amber-700 dark:text-amber-300 text-sm">{isAr ? 'طلبك قيد المراجعة' : 'Your request is pending review'}</div><p className="text-sm mt-2 whitespace-pre-wrap">{myOrganizerApplication.motivation}</p><p className="text-xs text-slate-500 mt-2">{new Date(myOrganizerApplication.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}</p></div>
                ) : (
                  <>
                    {myOrganizerApplication?.status === 'rejected' && <p className="text-xs text-rose-600 dark:text-rose-300 mt-3">{isAr ? 'تم رفض طلبك السابق. يمكنك إرسال طلب جديد بعد مراجعة ملاحظاتك.' : 'Your previous request was declined. You may submit a new request.'}</p>}
                    <label className="block text-xs font-bold mt-4">{isAr ? 'لماذا ترغب في تنظيم أنشطة النادي؟' : 'Why would you like to organize club activities?'}</label>
                    <textarea value={organizerMotivation} onChange={(e) => setOrganizerMotivation(e.target.value)} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border border-sky-900/15 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" placeholder={isAr ? 'اكتب دوافعك وخبراتك وأفكارك...' : 'Describe your motivation, experience, and ideas...'} />
                    <div className="flex items-center justify-between gap-3 mt-3"><span className="text-xs text-slate-500">{organizerMotivation.length}/2000</span><button type="button" disabled={organizerSubmitting || organizerMotivation.trim().length < 20} onClick={async () => { setOrganizerSubmitting(true); try { const ok = await onCreateOrganizerApplication(organizerMotivation); if (ok) { setOrganizerMotivation(''); showFeedback(isAr ? 'تم إرسال طلبك إلى الإدارة.' : 'Your request has been sent to management.'); } } finally { setOrganizerSubmitting(false); } }} className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold disabled:opacity-50">{organizerSubmitting ? (isAr ? 'جارٍ الإرسال…' : 'Submitting…') : (isAr ? 'إرسال الطلب' : 'Submit request')}</button></div>
                  </>
                )}
              </div>
            )}
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {activeRole === 'member' ? (isAr ? 'تسجيلاتي في الأنشطة والفعاليات' : 'My Activity & Event Registrations') : (isAr ? 'إدارة طلبات التسجيل' : 'Enrollment Requests')}
                </h3>
                <span className="text-xs text-slate-500 dark:text-sky-100/70 tabular-nums">
                  {requests.length} {isAr ? 'طلبات' : 'requests'}
                </span>
              </div>
              {requests.length === 0 ? (
                <div className="py-10 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75">
                  {isAr
                    ? 'لا توجد طلبات تسجيل حالياً. ستظهر الطلبات هنا فور التسجيل في أي نشاط.'
                    : 'No enrollment requests yet. Submitted activity registrations will appear here.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl erth-glass-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <AvatarIllustration
                          name={isAr ? req.applicantName.ar : req.applicantName.en}
                          gender={req.gender}
                          size="sm"
                        />
                        <div>
                          <div className="font-bold text-sm text-[#073568] dark:text-white">
                            {isAr ? req.applicantName.ar : req.applicantName.en}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                            {isAr ? req.activityTitle.ar : req.activityTitle.en} · {req.date}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-sky-100/60 flex flex-wrap gap-x-3 gap-y-1">
                            {req.phone && <span>{isAr ? 'الهاتف:' : 'Phone:'} {req.phone}</span>}
                            {req.email && <span>{isAr ? 'البريد:' : 'Email:'} {req.email}</span>}
                            {req.age && <span>{isAr ? 'العمر:' : 'Age:'} {req.age}</span>}
                            <span>{isAr ? 'الجنس:' : 'Gender:'} {req.gender === 'female' ? (isAr ? 'أنثى' : 'Female') : (isAr ? 'ذكر' : 'Male')}</span>
                            {req.educationStage && <span>{isAr ? 'المستوى:' : 'Education:'} {req.educationStage}</span>}
                          </div>
                          {(req.interests || req.notes) && <div className="mt-1 text-[11px] text-slate-500 dark:text-sky-100/60">{req.interests && <span>{isAr ? 'الاهتمامات:' : 'Interests:'} {req.interests}</span>}{req.interests && req.notes && ' · '}{req.notes && <span>{isAr ? 'ملاحظات:' : 'Notes:'} {isAr ? req.notes.ar : req.notes.en}</span>}</div>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {req.isAttended ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            <Check className="w-3.5 h-3.5" />
                            <span>{isAr ? 'تم الحضور' : 'Attended'}</span>
                          </span>
                        ) : req.isWaitlisted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isAr ? 'قائمة الانتظار' : 'Waitlisted'}</span>
                          </span>
                        ) : renderStatusBadge(req.status)}
                        {activeRole !== 'member' && req.status === 'approved' && !req.isWaitlisted && (
                          <button type="button" onClick={async () => { const popup = window.open('', '_blank', 'width=1100,height=800'); if (!popup) { showFeedback(isAr ? 'اسمح بفتح النوافذ المنبثقة لطباعة الشهادة.' : 'Allow pop-ups to print the certificate.'); return; } try { const certificate = await onIssueActivityCertificate(req.id); writeActivityCertificate(popup, certificate, language); showFeedback(isAr ? 'تم تجهيز الشهادة للطباعة أو الحفظ بصيغة PDF.' : 'Certificate is ready to print or save as PDF.'); } catch (error) { popup.close(); window.alert(error instanceof Error ? error.message : String(error)); } }} title={isAr ? 'إصدار وطباعة الشهادة' : 'Issue and print certificate'} className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-bold"><Award className="w-4 h-4" />{isAr ? 'شهادة' : 'Certificate'}</button>
                        )}
                        {activeRole !== 'member' && (req.status === 'pending' || req.isWaitlisted) && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await onUpdateRequestStatus(req.id, 'approved');
                                if (ok) showFeedback(isAr ? 'تم قبول الطلب.' : 'Request approved.');
                              }}
                              title={isAr ? 'قبول' : 'Approve'}
                              className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            {(req.status === 'pending' || req.isWaitlisted) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await onUpdateRequestStatus(req.id, 'rejected');
                                  if (ok) showFeedback(isAr ? 'تم رفض الطلب.' : 'Request declined.');
                                }}
                                title={isAr ? 'رفض' : 'Decline'}
                                className="p-2 rounded-lg bg-slate-600 hover:bg-red-600 text-white cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                        {activeRole === 'member' && req.canCancel && (
                          <button
                            type="button"
                            onClick={async () => {
                              const confirmed = window.confirm(isAr ? 'هل تريد إلغاء طلب التسجيل في هذا النشاط؟' : 'Cancel your registration for this activity?');
                              if (!confirmed) return;
                              const ok = await onCancelActivityRegistration(req.activityId);
                              if (ok) showFeedback(isAr ? 'تم إلغاء طلب التسجيل.' : 'Registration cancelled.');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-500/10 text-xs font-semibold"
                          >
                            {isAr ? 'إلغاء التسجيل' : 'Cancel'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {activeRole !== 'member' && <div className="mt-5 rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'طلبات التسجيل في الفعاليات' : 'Event Registration Requests'}</h3>
                <span className="text-xs text-slate-500 tabular-nums">{eventRequests.length}</span>
              </div>
              {eventRequests.length === 0 ? <p className="py-6 text-center text-sm text-slate-500 dark:text-sky-100/70">{isAr ? 'لا توجد طلبات تسجيل في الفعاليات.' : 'No event registration requests.'}</p> : (
                <div className="space-y-3">{eventRequests.map((req) => <div key={req.id} className="rounded-xl erth-glass-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0"><div className="font-bold text-sm text-[#073568] dark:text-white">{isAr ? req.applicantName.ar : req.applicantName.en}</div><div className="text-xs text-slate-500 dark:text-sky-100/65">{isAr ? 'نوع التسجيل: فعالية' : 'Registration type: Event'} · {isAr ? req.eventTitle.ar : req.eventTitle.en} · {new Date(req.registeredAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}</div><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-sky-100/60">{req.phone && <span>{isAr ? 'الهاتف:' : 'Phone:'} {req.phone}</span>}{req.email && <span>{isAr ? 'البريد:' : 'Email:'} {req.email}</span>}</div></div>
                  <div className="flex items-center gap-2">{renderStatusBadge(req.status)}{canManageEvents && req.status === 'pending' && <><button type="button" onClick={async () => { const ok = await onUpdateEventRequestStatus(req.id, 'approved'); if (ok) showFeedback(isAr ? 'تم قبول التسجيل في الفعالية.' : 'Event registration approved.'); }} className="p-2 rounded-lg bg-emerald-600 text-white" title={isAr ? 'قبول' : 'Approve'}><Check className="w-4 h-4"/></button><button type="button" onClick={async () => { const ok = await onUpdateEventRequestStatus(req.id, 'rejected'); if (ok) showFeedback(isAr ? 'تم رفض التسجيل في الفعالية.' : 'Event registration declined.'); }} className="p-2 rounded-lg bg-slate-600 text-white" title={isAr ? 'رفض' : 'Decline'}><X className="w-4 h-4"/></button></>}</div>
                </div>)}</div>
              )}
            </div>
            }
{activeRole === 'member' && (
            <div className="mt-5 rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'تسجيلاتي في الفعاليات' : 'My Event Registrations'}</h3>
                <span className="text-xs text-slate-500 tabular-nums">{myEventRegistrations.length}</span>
              </div>
              {myEventRegistrations.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-sky-100/70">{isAr ? 'لم تسجل في أي فعالية بعد.' : 'You have not registered for any events yet.'}</p>
              ) : (
                <div className="space-y-3">
                  {myEventRegistrations.map((registration) => (
                    <div key={registration.id} className="rounded-xl erth-glass-subtle p-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-[#073568] dark:text-white">{isAr ? registration.eventTitle.ar : registration.eventTitle.en}</div>
                        <div className="text-xs text-slate-500 dark:text-sky-100/65 mt-1">{new Date(registration.registeredAt).toLocaleString(isAr ? 'ar-DZ' : 'en-GB')}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-bold ${registration.status === 'pending' ? 'text-amber-700 dark:text-amber-300' : registration.status === 'rejected' ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}`}>{registration.status === 'pending' ? (isAr ? 'بانتظار موافقة المنظم' : 'Awaiting organizer approval') : registration.status === 'rejected' ? (isAr ? 'تم رفض التسجيل' : 'Registration declined') : registration.status === 'attended' ? (isAr ? 'تم الحضور' : 'Attended') : (isAr ? 'تم قبول التسجيل' : 'Registration approved')}</span>
                        {(registration.status === 'registered' || registration.status === 'pending') && (
                          <button type="button" onClick={async () => {
                            const confirmed = window.confirm(isAr ? 'هل تريد إلغاء تسجيلك في هذه الفعالية؟' : 'Cancel your registration for this event?');
                            if (!confirmed) return;
                            const ok = await onCancelEventRegistration(registration.eventId);
                            if (ok) showFeedback(isAr ? 'تم إلغاء التسجيل.' : 'Registration cancelled.');
                          }} className="px-2.5 py-1.5 rounded-lg border border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-500/10 text-xs font-semibold">
                            {isAr ? 'إلغاء التسجيل' : 'Cancel'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
            </>
          )}

          {sidebarTab === 'events' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة الفعاليات' : 'Manage Events'}</h3>
                {activeRole === 'admin' && <button type="button" onClick={() => { setEditingEventId(null); setNewTitle(''); setNewDesc(''); setEventLocation(''); setEventAgeGroup(''); setEventCategory('عام'); setEventStart(''); setEventEnd(''); setEventCapacity('100'); setEventImage(undefined); setImageAspectRatio('16:9'); setImageFocus('center'); setModalMode('event'); }} className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-4 h-4" /><span>{isAr ? 'إضافة فعالية' : 'Add Event'}</span>
                </button>}
              </div>
              {managedEvents.length === 0 ? (
                <div className="py-10 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75">{isAr ? 'لا توجد فعاليات بعد. أضف أول فعالية من هنا.' : 'No events yet. Create the first event here.'}</div>
              ) : (
                <div className="space-y-3">
                  {managedEvents.map((evt) => (
                    <div key={evt.id} className="rounded-xl erth-glass-subtle p-4 flex flex-col md:flex-row md:items-center gap-3">
                      {evt.image ? <SafeImage src={evt.image} alt={evt.title.ar} className="w-20 h-16 rounded-lg object-cover" /> : null}
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-[#073568] dark:text-white">{isAr ? evt.title.ar : evt.title.en}</div>
                        <div className="text-xs text-slate-500 dark:text-sky-100/65">{evt.startsAt ? new Date(evt.startsAt).toLocaleString(isAr ? 'ar-DZ' : 'en-GB') : '—'} · {isAr ? evt.location.ar : evt.location.en}</div>
                        <div className="text-xs mt-1 text-slate-500 dark:text-sky-100/65">{isAr ? 'السعة' : 'Capacity'}: {evt.capacity ?? '—'} · {isAr ? 'الحالة' : 'Status'}: {evt.status === 'completed' || evt.status === 'cancelled' || (evt.endsAt && new Date(evt.endsAt).getTime() < Date.now()) ? (isAr ? 'منتهية' : 'Ended') : evt.startsAt && new Date(evt.startsAt).getTime() > Date.now() ? (isAr ? 'قريباً' : 'Coming soon') : (isAr ? 'متوفر' : 'Available')}</div>
                      </div>
                      {activeRole === 'admin' && <button type="button" onClick={() => {
                        const toLocalInput = (value?: string) => {
                          if (!value) return '';
                          const date = new Date(value);
                          const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
                          return local.toISOString().slice(0, 16);
                        };
                        setEditingEventId(evt.id);
                        setNewTitle(evt.title.ar);
                        setNewDesc(evt.description.ar);
                        setEventLocation(evt.location.ar); setEventAgeGroup(evt.ageGroup?.ar || '');
                        setEventCategory(evt.category.ar || 'عام');
                        setEventStart(toLocalInput(evt.startsAt));
                        setEventEnd(toLocalInput(evt.endsAt));
                        setEventCapacity(String(evt.capacity ?? 100));
                        setEventImage(undefined);
                        setModalMode('event');
                      }} className="px-3 py-2 rounded-lg bg-sky-700 text-white text-xs font-bold cursor-pointer">{isAr ? 'تعديل' : 'Edit'}</button>}
                      {evt.status !== 'published' ? <button type="button" onClick={async () => { const ok = await onUpdateEventStatus(evt.id, 'published'); if (ok) showFeedback(isAr ? 'تم نشر الفعالية.' : 'Event published.'); }} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">{isAr ? 'نشر' : 'Publish'}</button> : <button type="button" onClick={async () => { const ok = await onUpdateEventStatus(evt.id, 'cancelled'); if (ok) showFeedback(isAr ? 'تم إلغاء الفعالية.' : 'Event cancelled.'); }} className="px-3 py-2 rounded-lg bg-slate-600 text-white text-xs font-bold cursor-pointer">{isAr ? 'إلغاء الفعالية' : 'Cancel event'}</button>}{activeRole === 'admin' && <><button type="button" onClick={async () => { const ok = await onUpdateEventStatus(evt.id, 'completed'); if (ok) showFeedback(isAr ? 'تم إنهاء الفعالية.' : 'Event marked ended.'); }} className="px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold">{isAr ? 'إنهاء' : 'End'}</button><button type="button" onClick={async () => { if (!window.confirm(isAr ? 'حذف الفعالية نهائياً؟' : 'Delete this event?')) return; try { await onDeleteEvent(evt.id); showFeedback(isAr ? 'تم حذف الفعالية.' : 'Event deleted.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold">{isAr ? 'حذف' : 'Delete'}</button></>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'activities' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'الأنشطة الحالية والمسندة' : 'Club Activities'}
                </h3>
                {canSubmitActivities && (
                  <button
                    type="button"
                    onClick={() => { setEditingActivityId(null); setSelectedActivitySupervisorId(''); setActivityContentType('activity'); setNewTitle(''); setNewDesc(''); setActivityLocation(''); setActivityAgeGroup(''); setActivityCapacity('40'); setActivityImage(undefined); setActivityStart(new Date().toISOString().slice(0,10)); setActivityEnd(new Date(Date.now()+30*86400000).toISOString().slice(0,10)); setModalMode('activity'); }}
                    className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إضافة نشاط' : 'Add Activity'}</span>
                  </button>
                )}
              </div>

              {pendingActivities.length > 0 && (
                <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                  <div className="font-bold text-sm text-amber-700 dark:text-amber-200">{isAr ? 'طلبات أنشطة بانتظار المراجعة' : 'Activities awaiting review'} ({pendingActivities.length})</div>
                  {pendingActivities.map(({ id, activity }) => (
                    <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/15 pt-3">
                      <div className="min-w-0"><div className="font-semibold text-sm">{isAr ? activity.title.ar : activity.title.en}</div><span className="text-[10px] text-orange-700 dark:text-orange-300">{activity.contentType === 'initiative' ? (isAr ? 'مبادرة' : 'Initiative') : (isAr ? 'نشاط' : 'Activity')}</span><div className="text-xs text-slate-500">{isAr ? activity.description.ar : activity.description.en}</div></div>
                      <div className="flex gap-2"><button type="button" onClick={async () => { try { await onReviewActivity(id, 'published'); showFeedback(isAr ? 'تم نشر النشاط.' : 'Activity published.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isAr ? 'نشر' : 'Publish'}</button><button type="button" onClick={async () => { try { await onReviewActivity(id, 'rejected'); showFeedback(isAr ? 'تم رفض طلب النشاط.' : 'Activity rejected.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">{isAr ? 'رفض' : 'Reject'}</button></div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(activeRole === 'admin' || activeRole === 'supervisor' ? managedActivities : activities).map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl erth-glass-subtle erth-3d-card p-4 flex items-center gap-4"
                  >
                    <SafeImage
                      src={act.image}
                      alt={isAr ? act.title.ar : act.title.en}
                      className="w-20 h-16 rounded-lg object-cover shrink-0 erth-3d-frame"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-[#073568] dark:text-white truncate">{isAr ? act.title.ar : act.title.en}</div><span className="inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-700 dark:text-orange-300">{act.contentType === 'initiative' ? (isAr ? 'مبادرة' : 'Initiative') : (isAr ? 'نشاط' : 'Activity')}</span>
                      <div className="text-xs text-slate-500 dark:text-sky-100/65 mt-0.5 tabular-nums">{act.dateRange} · {act.participantsCount}/{act.capacity}</div>
                      <div className="text-xs mt-1 font-semibold">{activeRole === 'admin' ? ({ draft: isAr ? 'مسودة' : 'Draft', pending: isAr ? 'قيد المراجعة' : 'Pending review', published: isAr ? 'منشور' : 'Published', rejected: isAr ? 'مرفوض' : 'Rejected', cancelled: isAr ? 'ملغى' : 'Cancelled', completed: isAr ? 'منتهٍ' : 'Completed' }[act.workflowStatus || 'published']) : (act.status === 'upcoming' ? (isAr ? 'قريباً' : 'Coming soon') : act.status === 'closed' ? (isAr ? 'منتهٍ' : 'Ended') : (isAr ? 'متوفر' : 'Available'))}</div>
                    </div>
                    {activeRole === 'admin' && <div className="flex flex-col gap-1 shrink-0"><button type="button" onClick={() => { setEditingActivityId(act.id); setSelectedActivitySupervisorId(act.supervisorId || ''); setActivityContentType(act.contentType || 'activity'); setNewTitle(act.title.ar); setNewDesc(act.description.ar); setNewCategory(act.category); setActivityLocation(act.location.ar); setActivityAgeGroup(act.ageGroup?.ar || ''); setActivityCapacity(String(act.capacity || 40)); const dates = act.dateRange.split(' - '); setActivityStart(dates[0] || new Date().toISOString().slice(0,10)); setActivityEnd(dates[1] || dates[0] || new Date().toISOString().slice(0,10)); setActivityImage(undefined); setImageAspectRatio('16:9'); setImageFocus('center'); setModalMode('activity'); }} className="text-xs text-sky-700 font-bold">{isAr ? 'تعديل' : 'Edit'}</button><button type="button" onClick={async () => { if (!window.confirm(isAr ? 'حذف هذا النشاط نهائياً؟' : 'Delete this activity?')) return; try { await onDeleteActivity(act.id); showFeedback(isAr ? 'تم حذف النشاط.' : 'Activity deleted.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="text-xs text-rose-600 font-bold">{isAr ? 'حذف' : 'Delete'}</button></div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {sidebarTab === 'committees' && activeRole !== 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div>
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'طلبات الانضمام إلى اللجان' : 'Committee Applications'}</h3>
                <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-1">{isAr ? 'يمكن للعضو المعتمد اختيار لجنة وإرسال دوافعه. تصبح العضوية فعالة بعد موافقة الإدارة.' : 'Approved members may apply to a committee. Membership becomes active only after management approval.'}</p>
              </div>
              {committees.filter((item) => item.isActive).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد لجان متاحة حالياً.' : 'No committees are currently accepting applications.'}</p>
              ) : committees.filter((item) => item.isActive).map((committee) => {
                const application = myCommitteeApplications.find((item) => item.committeeId === committee.id);
                const isCommitteeMember = myCommitteeIds.includes(committee.id);
                const motivation = committeeMotivation[committee.id] || '';
                return <article key={committee.id} className="rounded-xl erth-glass-subtle p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="font-bold text-[#073568] dark:text-white">{committee.name}</h4><p className="text-xs text-slate-500 mt-1">{committee.description || (isAr ? 'لجنة من لجان نادي إرث' : 'An ERTH Club committee')}</p></div>
                    {application && <span className={`text-xs font-bold ${application.status === 'pending' ? 'text-amber-600' : application.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'}`}>{application.status === 'pending' ? (isAr ? 'قيد المراجعة' : 'Pending') : application.status === 'approved' ? (isAr ? 'تم القبول' : 'Approved') : (isAr ? 'مرفوض' : 'Rejected')}</span>}
                  </div>
                  {isCommitteeMember || application?.status === 'approved' ? <p className="text-sm text-emerald-700 dark:text-emerald-300">{isAr ? 'أنت عضو في هذه اللجنة.' : 'You are a member of this committee.'}</p> : application?.status === 'pending' ? <p className="text-sm text-slate-600 dark:text-sky-100/80">{isAr ? 'تم استلام طلبك، وهو بانتظار قرار الإدارة.' : 'Your application has been received and is awaiting management review.'}</p> : <>
                    {application?.adminNotes && <p className="text-xs text-rose-600 dark:text-rose-300">{application.adminNotes}</p>}
                    <label className="block text-xs font-bold">{isAr ? 'لماذا ترغب في الانضمام إلى هذه اللجنة؟' : 'Why would you like to join this committee?'}
                      <textarea value={motivation} onChange={(e) => setCommitteeMotivation((current) => ({ ...current, [committee.id]: e.target.value }))} rows={3} maxLength={2000} className="mt-2 w-full rounded-xl border border-sky-900/15 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" placeholder={isAr ? 'اكتب دوافعك وخبراتك ومساهمتك المقترحة...' : 'Describe your motivation, experience and intended contribution...'} />
                    </label>
                    <div className="flex justify-between items-center gap-3"><span className="text-xs text-slate-500">{motivation.trim().length}/2000</span><button type="button" disabled={committeeSubmittingId === committee.id || motivation.trim().length < 20} onClick={async () => { setCommitteeSubmittingId(committee.id); try { await onRequestCommitteeMembership(committee.id, motivation); setCommitteeMotivation((current) => ({ ...current, [committee.id]: '' })); showFeedback(isAr ? 'تم إرسال طلب الانضمام إلى اللجنة.' : 'Committee application submitted.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } finally { setCommitteeSubmittingId(''); } }} className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold disabled:opacity-50">{committeeSubmittingId === committee.id ? (isAr ? 'جارٍ الإرسال…' : 'Submitting…') : (isAr ? 'إرسال طلب الانضمام' : 'Apply to committee')}</button></div>
                  </>}
                </article>;
              })}
            </div>
          )}

          {sidebarTab === 'committees' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-6">
              <div>
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة اللجان' : 'Committee Management'}</h3>
                <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-1">{isAr ? 'إنشاء اللجان وتحديثها وإدارة أعضائها. جميع التغييرات تخضع لصلاحيات قاعدة البيانات.' : 'Create committees and manage their members. Database policies authorize every change.'}</p>
              </div>
              {committeeApplications.some((item) => item.status === 'pending') && <div className="rounded-xl border border-amber-500/25 p-4 space-y-3">
                <div className="font-bold text-sm text-[#073568] dark:text-white">{isAr ? 'طلبات الانضمام المعلقة' : 'Pending committee applications'} <span className="text-amber-600">({committeeApplications.filter((item) => item.status === 'pending').length})</span></div>
                {committeeApplications.filter((item) => item.status === 'pending').map((application) => <article key={application.id} className="rounded-lg erth-glass-subtle p-3">
                  <div className="flex flex-wrap justify-between gap-2"><div className="font-bold text-sm">{application.fullName} · {application.committeeName}</div><span className="text-xs text-slate-500">{new Date(application.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB')}</span></div>
                  <p className="text-sm text-slate-600 dark:text-sky-100/80 mt-2 whitespace-pre-wrap">{application.motivation}</p>
                  <div className="flex gap-2 mt-3"><button type="button" onClick={async () => { try { await onReviewCommitteeApplication(application.id, 'approved'); showFeedback(isAr ? 'تم قبول طلب اللجنة وإضافة العضو.' : 'Committee application approved and member added.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isAr ? 'قبول الطلب' : 'Approve'}</button><button type="button" onClick={async () => { try { await onReviewCommitteeApplication(application.id, 'rejected'); showFeedback(isAr ? 'تم رفض طلب اللجنة.' : 'Committee application rejected.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg bg-slate-600 text-white text-xs font-bold">{isAr ? 'رفض' : 'Reject'}</button></div>
                </article>)}
              </div>}
              <form className="grid grid-cols-1 md:grid-cols-2 gap-3" onSubmit={async (e) => { e.preventDefault(); if (!committeeName.trim()) return; setSavingCommittee(true); try { await onCreateCommittee(committeeName, committeeDescription); setCommitteeName(''); setCommitteeDescription(''); showFeedback(isAr ? 'تم إنشاء اللجنة.' : 'Committee created.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } finally { setSavingCommittee(false); } }}>
                <label className="text-xs font-bold">{isAr ? 'اسم اللجنة' : 'Committee name'}<input required value={committeeName} onChange={(e) => setCommitteeName(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm" /></label>
                <label className="text-xs font-bold">{isAr ? 'الوصف' : 'Description'}<input value={committeeDescription} onChange={(e) => setCommitteeDescription(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm" /></label>
                <div className="md:col-span-2"><button disabled={savingCommittee || !committeeName.trim()} className="h-10 px-5 rounded-xl erth-btn-vibrant text-xs font-bold disabled:opacity-50">{savingCommittee ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'إنشاء لجنة' : 'Create committee')}</button></div>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end border-t border-sky-900/10 dark:border-sky-300/20 pt-5">
                <label className="text-xs font-bold">{isAr ? 'اللجنة' : 'Committee'}<select value={committeeId} onChange={(e) => setCommitteeId(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm"><option value="">{isAr ? 'اختر اللجنة' : 'Select committee'}</option>{committees.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                <label className="text-xs font-bold">{isAr ? 'العضو المعتمد' : 'Approved member'}<select value={committeeProfileId} onChange={(e) => setCommitteeProfileId(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm"><option value="">{isAr ? 'اختر العضو' : 'Select member'}</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name.ar || m.email}</option>)}</select></label>
                <label className="text-xs font-bold">{isAr ? 'صفة العضو' : 'Committee role'}<select value={committeeRole} onChange={(e) => setCommitteeRole(e.target.value as 'member' | 'head')} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm"><option value="member">{isAr ? 'عضو' : 'Member'}</option><option value="head">{isAr ? 'رئيس اللجنة' : 'Committee head'}</option></select></label>
                <div className="md:col-span-3"><button type="button" disabled={!committeeId || !committeeProfileId || savingCommittee} onClick={async () => { setSavingCommittee(true); try { await onAddCommitteeMember(committeeId, committeeProfileId, committeeRole); setCommitteeProfileId(''); showFeedback(isAr ? 'تمت إضافة العضو إلى اللجنة.' : 'Member added to committee.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } finally { setSavingCommittee(false); } }} className="h-10 px-5 rounded-xl erth-btn-vibrant text-xs font-bold disabled:opacity-50">{isAr ? 'إضافة عضو للجنة' : 'Add member'}</button></div>
              </div>
              <div className="space-y-3">
                {committees.length === 0 && <p className="text-sm text-slate-500 text-center py-5">{isAr ? 'لا توجد لجان مسجلة بعد. أنشئ أول لجنة من النموذج أعلاه.' : 'No committees yet. Create the first one above.'}</p>}
                {committees.map((committee) => <div key={committee.id} className="rounded-xl border border-sky-900/10 dark:border-sky-300/20 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-bold text-[#073568] dark:text-white">{committee.name} <span className="text-xs font-normal text-slate-500">· {committee.activeMemberCount} {isAr ? 'أعضاء' : 'members'}</span></div><p className="text-xs text-slate-500 mt-1">{committee.description || '—'}</p></div><button type="button" onClick={async () => { const next = !committee.isActive; try { await onUpdateCommittee(committee.id, { name: committee.name, description: committee.description || '', isActive: next }); showFeedback(isAr ? 'تم تحديث حالة اللجنة.' : 'Committee status updated.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg border border-sky-900/20 dark:border-sky-300/20 text-xs font-bold">{committee.isActive ? (isAr ? 'تعطيل اللجنة' : 'Deactivate') : (isAr ? 'تفعيل اللجنة' : 'Activate')}</button></div>
                  {committeeMembers.filter((m) => m.committeeId === committee.id).map((m) => <div key={m.id} className="flex items-center justify-between gap-3 border-t border-sky-900/10 dark:border-sky-300/15 pt-2"><div className="text-sm"><span className="font-semibold">{m.profileName}</span><span className="text-xs text-slate-500"> · {m.role}</span></div><button type="button" onClick={async () => { if (!window.confirm(isAr ? 'هل تريد إنهاء عضوية هذا العضو في اللجنة؟' : 'End this committee membership?')) return; try { await onRemoveCommitteeMember(m.id); showFeedback(isAr ? 'تم إنهاء عضوية اللجنة مع حفظ السجل.' : 'Committee membership ended and retained.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="text-xs text-rose-600 dark:text-rose-300 font-bold">{isAr ? 'إزالة من اللجنة' : 'Remove'}</button></div>)}
                </div>)}
              </div>
              <p className="text-xs text-slate-500 dark:text-sky-100/65">{isAr ? 'لا يؤدي تعطيل اللجنة إلى حذفها أو حذف سجل أعضائها. إنهاء العضوية يحفظ تاريخها في قاعدة البيانات.' : 'Deactivating a committee does not delete it or its membership history. Ending membership preserves its record.'}</p>
            </div>
          )}

          {sidebarTab === 'permissions' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div>
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة المسؤوليات والتكليفات' : 'Responsibilities & Assignments'}</h3>
                <p className="text-xs text-slate-500 dark:text-sky-100/70 mt-1">{isAr ? 'تُحفظ التكليفات في قاعدة البيانات، ويُسجّل إنهاؤها دون حذف سجلها.' : 'Assignments are stored in the database; ending an assignment preserves its history.'}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50">{isAr ? 'العضو المعتمد' : 'Approved member'}
                  <select value={selectedResponsibilityProfile} onChange={(e) => setSelectedResponsibilityProfile(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm">
                    <option value="">{isAr ? 'اختر العضو' : 'Select member'}</option>
                    {members.map((member) => <option key={member.id} value={member.id}>{member.name.ar || member.email} {member.email ? `— ${member.email}` : ''}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50">{isAr ? 'المسؤولية' : 'Responsibility'}
                  <select value={selectedResponsibilityId} onChange={(e) => setSelectedResponsibilityId(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm">
                    <option value="">{isAr ? 'اختر المسؤولية' : 'Select responsibility'}</option>
                    {responsibilities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <button type="button" disabled={!selectedResponsibilityProfile || !selectedResponsibilityId || savingResponsibility} onClick={async () => { setSavingResponsibility(true); try { await onAssignResponsibility(selectedResponsibilityProfile, selectedResponsibilityId); setSelectedResponsibilityProfile(''); setSelectedResponsibilityId(''); showFeedback(isAr ? 'تم إسناد المسؤولية بنجاح.' : 'Responsibility assigned.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } finally { setSavingResponsibility(false); } }} className="h-11 px-5 rounded-xl erth-btn-vibrant text-xs font-bold disabled:opacity-50">{savingResponsibility ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'إسناد المسؤولية' : 'Assign')}</button>
              </div>
              <div className="rounded-xl border border-sky-900/10 dark:border-sky-300/20 overflow-hidden">
                <div className="px-4 py-3 border-b border-sky-900/10 dark:border-sky-300/20 font-bold text-sm">{isAr ? 'التكليفات السارية' : 'Active assignments'}</div>
                {responsibilityAssignments.filter((assignment) => assignment.responsibilityIsActive !== false && (!assignment.endsAt || new Date(assignment.endsAt).getTime() > Date.now())).length === 0 ? <p className="p-6 text-center text-sm text-slate-500">{isAr ? 'لا توجد تكليفات سارية حالياً، أو لا تملك صلاحية عرضها.' : 'No active assignments are currently visible, or you do not have permission to view them.'}</p> : responsibilityAssignments.filter((assignment) => assignment.responsibilityIsActive !== false && (!assignment.endsAt || new Date(assignment.endsAt).getTime() > Date.now())).map((assignment) => (
                  <div key={assignment.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b last:border-0 border-sky-900/10 dark:border-sky-300/15">
                    <div><div className="font-bold text-sm text-[#073568] dark:text-white">{assignment.profileName} · {assignment.responsibilityName}</div><div className="text-xs text-slate-500 mt-1">{assignment.permissions.join(' · ') || (isAr ? 'دون صلاحيات إضافية مباشرة' : 'No direct permissions')}</div></div>
                    <button type="button" onClick={async () => { if (!window.confirm(isAr ? 'هل تريد إنهاء هذا التكليف؟ سيبقى محفوظاً في السجل.' : 'End this assignment? Its history will be preserved.')) return; try { await onEndResponsibilityAssignment(assignment.id); showFeedback(isAr ? 'تم إنهاء التكليف.' : 'Assignment ended.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold">{isAr ? 'إنهاء التكليف' : 'End assignment'}</button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-sky-100/65">{isAr ? 'تُطبّق قاعدة البيانات صلاحية manage_governance على الإسناد والإنهاء؛ ظهور الشاشة وحده لا يمنح صلاحية.' : 'The database enforces manage_governance for assigning and ending responsibilities; viewing this screen does not grant access.'}</p>
            </div>
          )}

          {((sidebarTab === 'members' && activeRole === 'admin') || (sidebarTab === 'participants' && activeRole !== 'member')) && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'قائمة الأعضاء والمشاركين' : 'Members & Participants'}
                </h3>
                {activeRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setModalMode('member')}
                    className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{isAr ? 'اعتماد طلب عضوية' : 'Approve Membership'}</span>
                  </button>
                )}
              </div>

              <div className="mb-4 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_190px] gap-3">
                <label className="relative block">
                  <span className="sr-only">{isAr ? 'البحث عن عضو' : 'Search members'}</span>
                  <input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder={isAr ? 'ابحث بالاسم أو البريد أو الهاتف أو رقم العضوية…' : 'Search name, email, phone or membership number…'} className="w-full h-11 rounded-xl px-4 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" />
                </label>
                {activeRole === 'admin' && <select value={memberStatusFilter} onChange={(event) => setMemberStatusFilter(event.target.value as 'all' | 'active' | 'inactive' | 'suspended')} aria-label={isAr ? 'تصفية حالة العضوية' : 'Filter membership status'} className="h-11 rounded-xl px-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm"><option value="all">{isAr ? 'كل الحالات' : 'All statuses'}</option><option value="active">{isAr ? 'العضويات الفعالة' : 'Active memberships'}</option><option value="inactive">{isAr ? 'غير النشطة' : 'Inactive memberships'}</option><option value="suspended">{isAr ? 'العضويات الموقوفة' : 'Suspended memberships'}</option></select>}
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-slate-500 dark:text-sky-100/65"><span>{isAr ? 'النتائج:' : 'Results:'} <strong className="text-[#F28C28]">{filteredMembers.length}</strong></span><span>·</span><span>{isAr ? 'الإجمالي:' : 'Total:'} {members.length}</span></div>

              {members.length === 0 ? (
                <div className="py-10 rounded-xl border border-dashed border-sky-900/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75">
                  {isAr
                    ? 'لا يوجد أعضاء مسجلون حالياً.'
                    : 'No registered members yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-start">
                    <thead>
                      <tr className="border-b border-sky-900/10 dark:border-sky-300/18 text-xs text-slate-500 dark:text-sky-200/75">
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'اللجنة' : 'Committee'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الدور' : 'Role'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'تاريخ الانضمام' : 'Joined'}</th>
                        {activeRole === 'admin' && <th className="py-2.5 px-3 text-start">{isAr ? 'حالة العضوية' : 'Membership'}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-900/10 dark:divide-sky-300/18">
                      {filteredMembers.length === 0 ? <tr><td colSpan={activeRole === 'admin' ? 5 : 4} className="py-10 text-center text-sm text-slate-500">{isAr ? 'لا توجد نتائج تطابق البحث أو التصفية.' : 'No members match this search or filter.'}</td></tr> : filteredMembers.map((m, idx) => (
                        <tr key={m.id}>
                          <td className="py-3 px-3 flex items-center gap-2.5">
                            <AvatarIllustration
                              name={isAr ? m.name.ar : m.name.en}
                              gender={m.gender}
                              variant={idx}
                              size="sm"
                            />
                            <div>
                              <div className="font-bold text-[#08203a] dark:text-white">
                                {isAr ? m.name.ar : m.name.en}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-sky-100/65 font-mono">{m.email}</div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-sky-50/85">
                            {isAr ? m.committee.ar : m.committee.en}
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#f97316] dark:text-[#fb923c]">
                            {m.role === 'admin'
                              ? isAr
                                ? 'مدير الموقع'
                                : 'Admin'
                              : m.role === 'supervisor'
                                ? isAr
                                  ? 'مشرف نشاط'
                                  : 'Supervisor'
                                : isAr
                                  ? 'عضو'
                                  : 'Member'}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                            {m.joinedDate}
                          </td>
                          {activeRole === 'admin' && <td className="py-3 px-3"><div className="flex flex-wrap items-center gap-2"><span className={m.status === 'suspended' ? 'text-rose-600 text-xs font-bold' : 'text-emerald-600 text-xs font-bold'}>{m.status === 'suspended' ? (isAr ? 'موقوفة' : 'Suspended') : (isAr ? 'فعالة' : 'Active')}</span><button type="button" onClick={async () => { const next = m.status === 'suspended' ? 'approved' : 'suspended'; if (!window.confirm(isAr ? (next === 'suspended' ? 'نزع عضوية هذا العضو؟ سيُمنع من الدخول حتى إرجاعها.' : 'إرجاع عضوية هذا العضو؟') : (next === 'suspended' ? 'Suspend this membership? Sign-in will be blocked until restored.' : 'Restore this membership?'))) return; try { await onSetMembershipStatus(m.id, next); showFeedback(isAr ? 'تم تحديث حالة العضوية.' : 'Membership status updated.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-2.5 py-1.5 rounded-lg border border-sky-500/30 text-xs font-bold">{m.status === 'suspended' ? (isAr ? 'إرجاع العضوية' : 'Restore') : (isAr ? 'نزع العضوية' : 'Suspend')}</button><button type="button" disabled={m.status === 'suspended'} title={isAr ? 'إلغاء رمز QR الحالي' : 'Revoke current QR token'} onClick={async () => { if (!window.confirm(isAr ? 'إلغاء رمز QR الحالي لهذا العضو؟ لن يعمل الرابط القديم، ويمكن إصدار رمز جديد عند فتح البطاقة مجددًا.' : 'Revoke this member’s current QR token? The old link will stop working; a new token can be issued when the member opens the card again.')) return; try { const { error } = await supabase.rpc('admin_revoke_membership_card_token', { p_profile_id: m.id, p_note: 'Admin revoked membership card QR token' }); if (error) throw error; showFeedback(isAr ? 'تم إلغاء رمز QR وتسجيل الإجراء.' : 'QR token revoked and action audited.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-2.5 py-1.5 rounded-lg border border-rose-500/30 text-xs font-bold text-rose-600 disabled:opacity-40">{isAr ? 'إلغاء QR' : 'Revoke QR'}</button></div></td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'profile' && activeRole !== 'member' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إعدادات الحساب' : 'Account Settings'}</h3><p className="text-xs text-slate-500 mt-1">{isAr ? 'حدّث صورتك واسمك ورقم هاتفك وبريدك الإلكتروني.' : 'Update your photo, name, phone number and email address.'}</p></div>
              <div className="flex flex-wrap items-center gap-4 rounded-xl erth-glass-subtle p-4">
                {memberProfile?.avatarUrl ? <img src={memberProfile.avatarUrl} alt={isAr ? 'الصورة الشخصية' : 'Profile photo'} className="w-20 h-20 rounded-full object-cover border-2 border-[#D99A43]" /> : <div className="w-20 h-20 rounded-full bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center"><User className="w-8 h-8 text-sky-700 dark:text-sky-200" /></div>}
                <label className="inline-flex items-center gap-2 rounded-lg border border-sky-900/20 dark:border-sky-300/20 px-4 py-2 text-xs font-bold cursor-pointer"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarUploading} className="sr-only" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; setAvatarUploading(true); try { await onUpdateMyAvatar(file); showFeedback(isAr ? 'تم تحديث الصورة الشخصية.' : 'Profile photo updated.'); } catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر تحديث الصورة.' : 'Could not update photo.')); } finally { setAvatarUploading(false); event.target.value = ''; } }} />{avatarUploading ? (isAr ? 'جارٍ رفع الصورة…' : 'Uploading…') : (isAr ? 'تغيير الصورة الشخصية' : 'Change profile photo')}</label>
              </div>
              <form onSubmit={async (event) => { event.preventDefault(); setProfileSaving(true); try { await onUpdateMyProfile({ fullName: profileNameDraft, phone: profilePhoneDraft }); showFeedback(isAr ? 'تم حفظ بيانات الحساب.' : 'Account details saved.'); } catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر حفظ البيانات.' : 'Could not save details.')); } finally { setProfileSaving(false); } }} className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl erth-glass-subtle p-4">
                <label className="text-xs font-bold">{isAr ? 'الاسم الكامل' : 'Full name'}<input required minLength={2} maxLength={120} value={profileNameDraft} onChange={(e) => setProfileNameDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" /></label>
                <label className="text-xs font-bold">{isAr ? 'رقم الهاتف' : 'Phone number'}<input required type="tel" value={profilePhoneDraft} onChange={(e) => setProfilePhoneDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" /></label>
                <button disabled={profileSaving} className="sm:col-span-2 justify-self-start rounded-lg bg-[#073568] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{profileSaving ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : (isAr ? 'حفظ البيانات' : 'Save details')}</button>
              </form>
              <form onSubmit={async (event) => { event.preventDefault(); const nextEmail = profileEmailDraft.trim().toLowerCase(); if (!nextEmail || nextEmail === userEmail.trim().toLowerCase()) { showFeedback(isAr ? 'أدخل بريداً إلكترونياً جديداً.' : 'Enter a different email address.'); return; } setEmailSaving(true); try { await onUpdateMyEmail(nextEmail); showFeedback(isAr ? 'أرسلنا رابط تأكيد إلى البريد الجديد. سيظل بريدك الحالي فعالاً حتى تؤكد التغيير.' : 'A confirmation link was sent to the new email. Your current email remains active until confirmed.'); } catch (error) { showFeedback(error instanceof Error ? error.message : (isAr ? 'تعذر طلب تغيير البريد.' : 'Could not request the email change.')); } finally { setEmailSaving(false); } }} className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 rounded-xl erth-glass-subtle p-4">
                <label className="text-xs font-bold">{isAr ? 'البريد الإلكتروني' : 'Email address'}<input required type="email" maxLength={254} value={profileEmailDraft} onChange={(e) => setProfileEmailDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 p-3 text-sm" /><span className="block mt-1 text-[11px] font-normal text-slate-500">{isAr ? 'يتطلب التغيير تأكيد الرابط المرسل إلى البريد الجديد.' : 'Confirm the link sent to the new address to complete the change.'}</span></label>
                <button disabled={emailSaving || !profileEmailDraft.trim()} className="self-end rounded-lg border border-[#D99A43]/70 px-5 py-2.5 text-sm font-bold text-[#073568] dark:text-[#F5B45F] disabled:opacity-60">{emailSaving ? (isAr ? 'جارٍ الإرسال…' : 'Sending…') : (isAr ? 'طلب تغيير البريد' : 'Change email')}</button>
              </form>
            </div>
          )}

          {sidebarTab === 'membershipCards' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'سجل بطاقات العضوية' : 'Membership Card Registry'}</h3><p className="text-xs text-slate-500 mt-1">{isAr ? 'حالة البطاقة ورمز التحقق وتاريخ الإصدار والإلغاء.' : 'Card status, verification token, issue and revocation dates.'}</p></div>
                <button type="button" onClick={async () => { setMembershipCardsLoading(true); try { const { data, error } = await supabase.rpc('admin_list_membership_cards'); if (error) throw error; setMembershipCards(Array.isArray(data) ? data : []); } catch (error) { showFeedback(error instanceof Error ? error.message : String(error)); } finally { setMembershipCardsLoading(false); } }} className="rounded-lg bg-[#073568] px-4 py-2 text-xs font-bold text-white">{isAr ? 'تحديث السجل' : 'Refresh registry'}</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={membershipCardsSearch} onChange={e => setMembershipCardsSearch(e.target.value)} placeholder={isAr ? 'ابحث بالاسم أو رقم العضوية…' : 'Search by name or membership number…'} className="h-10 rounded-lg px-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" />
                <select value={membershipCardsFilter} onChange={e => setMembershipCardsFilter(e.target.value as typeof membershipCardsFilter)} className="h-10 rounded-lg px-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm"><option value="all">{isAr ? 'كل الحالات' : 'All statuses'}</option><option value="active">{isAr ? 'بطاقات فعالة' : 'Active cards'}</option><option value="suspended">{isAr ? 'عضويات موقوفة' : 'Suspended memberships'}</option><option value="revoked">{isAr ? 'رموز ملغاة' : 'Revoked tokens'}</option><option value="expired">{isAr ? 'بطاقات منتهية' : 'Expired cards'}</option><option value="not_issued">{isAr ? 'لم تصدر لها بطاقة' : 'Not issued'}</option></select>
              </div>
              <div className="text-xs text-slate-500">{isAr ? 'عدد السجلات:' : 'Records:'} {membershipCards.length}</div>
              {membershipCardsLoading ? <div className="py-8 text-center text-sm text-slate-500">{isAr ? 'جارٍ تحميل السجل…' : 'Loading registry…'}</div> : (() => {
                const q = membershipCardsSearch.trim().toLocaleLowerCase();
                const rows = membershipCards.filter(card => { const status = card.membership_status === 'suspended' ? 'suspended' : card.token_revoked_at ? 'revoked' : !card.token_issued_at ? 'not_issued' : card.token_expires_at && new Date(card.token_expires_at).getTime() <= Date.now() ? 'expired' : card.membership_status === 'approved' ? 'active' : 'expired'; const matches = !q || `${card.full_name} ${card.membership_number || ''}`.toLocaleLowerCase().includes(q); return matches && (membershipCardsFilter === 'all' || status === membershipCardsFilter); });
                return <div className="overflow-x-auto rounded-xl border border-sky-900/10 dark:border-sky-300/15"><table className="w-full min-w-[760px] text-sm text-start"><thead className="bg-sky-900/5 dark:bg-sky-300/10"><tr><th className="p-3 text-start">{isAr ? 'العضو' : 'Member'}</th><th className="p-3 text-start">{isAr ? 'حالة العضوية' : 'Membership'}</th><th className="p-3 text-start">{isAr ? 'حالة البطاقة' : 'Card status'}</th><th className="p-3 text-start">{isAr ? 'تاريخ الإصدار' : 'Issued'}</th><th className="p-3 text-start">{isAr ? 'تاريخ الانتهاء' : 'Expires'}</th><th className="p-3 text-start">{isAr ? 'آخر إجراء' : 'Last action'}</th><th className="p-3 text-start">{isAr ? 'الإجراء' : 'Action'}</th></tr></thead><tbody className="divide-y divide-sky-900/10 dark:divide-sky-300/15">{rows.length ? rows.map(card => { const active = card.membership_status === 'approved' && !!card.token_issued_at && !card.token_revoked_at && !!card.token_expires_at && new Date(card.token_expires_at).getTime() > Date.now(); const cardLabel = card.membership_status === 'suspended' ? (isAr ? 'موقوفة' : 'Suspended') : card.token_revoked_at ? (isAr ? 'ملغاة' : 'Revoked') : !card.token_issued_at ? (isAr ? 'لم تصدر' : 'Not issued') : active ? (isAr ? 'سارية' : 'Valid') : (isAr ? 'منتهية' : 'Expired'); return <tr key={card.profile_id}><td className="p-3"><div className="font-bold">{card.full_name}</div><div className="text-xs text-slate-500">{card.membership_number || '—'}</div></td><td className="p-3">{card.membership_status === 'approved' ? (isAr ? 'معتمدة' : 'Approved') : card.membership_status === 'suspended' ? (isAr ? 'موقوفة' : 'Suspended') : card.membership_status}</td><td className="p-3"><span className={active ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>{cardLabel}</span></td><td className="p-3 text-xs">{card.token_issued_at ? new Date(card.token_issued_at).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB') : '—'}</td><td className="p-3 text-xs">{card.token_expires_at ? new Date(card.token_expires_at).toLocaleDateString(isAr ? 'ar-DZ' : 'en-GB') : '—'}</td><td className="p-3 text-xs">{card.last_action_at ? `${new Date(card.last_action_at).toLocaleString(isAr ? 'ar-DZ' : 'en-GB')}${card.last_note ? ` · ${card.last_note}` : ''}` : '—'}</td><td className="p-3">{active ? <button type="button" onClick={async () => { if (!window.confirm(isAr ? 'إلغاء رمز هذه البطاقة؟' : 'Revoke this card token?')) return; try { const { error } = await supabase.rpc('admin_revoke_membership_card_token', { p_profile_id: card.profile_id, p_note: 'Revoked from membership card registry' }); if (error) throw error; const { data, error: reloadError } = await supabase.rpc('admin_list_membership_cards'); if (reloadError) throw reloadError; setMembershipCards(Array.isArray(data) ? data : []); showFeedback(isAr ? 'تم إلغاء البطاقة وتسجيل العملية.' : 'Card revoked and action recorded.'); } catch (error) { showFeedback(error instanceof Error ? error.message : String(error)); } }} className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-bold text-rose-600">{isAr ? 'إلغاء' : 'Revoke'}</button> : <span className="text-xs text-slate-400">—</span>}</td></tr>; }) : <tr><td colSpan={7} className="p-8 text-center text-sm text-slate-500">{isAr ? 'لا توجد بطاقات تطابق البحث.' : 'No cards match this filter.'}</td></tr>}</tbody></table></div>;
              })()}
            </div>
          )}

          {sidebarTab === 'organizerManagement' && activeRole === 'admin' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-4">
              <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة منظمي النشاط' : 'Manage Activity Organizers'}</h3>
              <input value={organizerSearch} onChange={(event) => setOrganizerSearch(event.target.value)} placeholder={isAr ? 'ابحث عن منظم بالاسم…' : 'Search organizer by name…'} className="w-full h-11 rounded-xl px-4 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" />
              <div className="text-xs text-slate-500">{isAr ? 'عدد السجلات:' : 'Records:'} {filteredOrganizerAssignments.length} / {organizerAssignments.length}</div>
              {organizerAssignments.length === 0 ? <p className="text-sm text-slate-500 text-center py-6">{isAr ? 'لا يوجد منظمو نشاط في السجل.' : 'No organizer assignments found.'}</p> : filteredOrganizerAssignments.map((a) => {
                const active = a.responsibilityIsActive !== false && (!a.endsAt || new Date(a.endsAt).getTime() > Date.now());
                const organizerResponsibility = responsibilities.find((r) => r.code === 'activity_organizer');
                const membershipSuspended = a.membershipStatus === 'suspended';
                return <article key={a.id} className="rounded-xl erth-glass-subtle p-4 flex flex-wrap items-center justify-between gap-3"><div><div className="font-bold">{a.profileName}</div><div className="text-xs text-slate-500">{active ? (isAr ? 'منظم نشاط معتمد' : 'Active organizer') : (a.responsibilityIsActive === false ? (isAr ? 'المسؤولية معطلة' : 'Responsibility disabled') : (isAr ? 'تم نزع التنظيم' : 'Organizer access ended'))} · <span className={membershipSuspended ? 'text-rose-600 font-bold' : a.membershipStatus === 'approved' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>{membershipSuspended ? (isAr ? 'العضوية موقوفة' : 'Membership suspended') : a.membershipStatus === 'approved' ? (isAr ? 'العضوية فعالة' : 'Membership active') : (isAr ? 'حالة العضوية غير معتمدة' : 'Membership not approved')}</span></div></div><div className="flex flex-nowrap items-center gap-2 shrink-0">{active ? <button type="button" onClick={async () => { if (!window.confirm(isAr ? 'نزع صلاحية تنظيم الأنشطة من هذا الحساب؟' : 'Remove organizer access from this account?')) return; try { await onEndResponsibilityAssignment(a.id); showFeedback(isAr ? 'تم نزع صلاحية التنظيم.' : 'Organizer access removed.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="whitespace-nowrap px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold">{isAr ? 'نزع التنظيم' : 'Remove organizer role'}</button> : <button type="button" disabled={!organizerResponsibility || organizerResponsibility.isActive === false || a.responsibilityIsActive === false || a.membershipStatus !== 'approved'} onClick={async () => { try { await onAssignResponsibility(a.profileId, organizerResponsibility!.id); showFeedback(isAr ? 'تم إرجاع صلاحية التنظيم.' : 'Organizer access restored.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">{isAr ? 'إرجاع التنظيم' : 'Restore organizer role'}</button>}<button type="button" onClick={async () => { const next = membershipSuspended ? 'approved' : 'suspended'; if (!window.confirm(isAr ? (membershipSuspended ? 'إرجاع عضوية هذا المنظم؟' : 'إيقاف عضوية هذا المنظم ومنعه من الدخول؟') : (membershipSuspended ? 'Restore this organizer membership?' : 'Suspend this organizer membership and block sign-in?'))) return; try { await onSetMembershipStatus(a.profileId, next); showFeedback(isAr ? 'تم تحديث عضوية المنظم.' : 'Organizer membership updated.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className={`px-3 py-2 rounded-lg text-white text-xs font-bold ${membershipSuspended ? 'bg-emerald-600' : 'bg-amber-600'}`}>{membershipSuspended ? (isAr ? 'إرجاع العضوية' : 'Restore membership') : (isAr ? 'إيقاف العضوية' : 'Suspend membership')}</button></div></article>;
              })}
              {organizerAssignments.length > 0 && filteredOrganizerAssignments.length === 0 && <p className="py-5 text-center text-sm text-slate-500">{isAr ? 'لا توجد نتائج تطابق البحث.' : 'No organizers match this search.'}</p>}
            </div>
          )}

          {sidebarTab === 'news' && (
            <div className="rounded-2xl erth-glass erth-generative-surface p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">
                  {isAr ? 'الإعلانات والأخبار' : 'News & Announcements'}
                </h3>
                {canSubmitContent && (
                  <button
                    type="button"
                    onClick={() => { setEditingNewsId(null); setNewTitle(''); setNewDesc(''); setNewsLocation(''); setNewsDate(new Date().toISOString().slice(0,10)); setNewsImage(undefined); setModalMode('news'); }}
                    className="px-4 py-2 rounded-lg erth-btn-vibrant text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? (userPermissions.includes('manage_content') || activeRole === 'admin' ? 'نشر خبر جديد' : 'إرسال محتوى للمراجعة') : (userPermissions.includes('manage_content') || activeRole === 'admin' ? 'Publish News' : 'Submit content for review')}</span>
                  </button>
                )}
              </div>
              {userPermissions.includes('submit_content') && myNewsSubmissions.length > 0 && (
                <div className="mb-6 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 space-y-3">
                  <div className="font-bold text-sm text-[#073568] dark:text-sky-100">{isAr ? 'مساهماتي وحالة المراجعة' : 'My submissions & review status'}</div>
                  {myNewsSubmissions.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg bg-white/50 dark:bg-slate-900/30 p-3">
                      <div className="min-w-0"><div className="font-semibold text-sm text-[#073568] dark:text-white">{item.title}</div><div className="text-xs text-slate-500 mt-1">{new Date(item.createdAt).toLocaleDateString(isAr ? 'ar-DZ' : 'en-US')}</div>{item.reviewNotes && <div className="text-xs text-rose-600 mt-1">{isAr ? 'ملاحظة المراجع: ' : 'Reviewer note: '}{item.reviewNotes}</div>}</div>
                      <span className={`text-xs font-bold rounded-full px-3 py-1 self-start ${item.status === 'published' ? 'bg-emerald-500/10 text-emerald-700' : item.status === 'rejected' ? 'bg-rose-500/10 text-rose-700' : 'bg-amber-500/10 text-amber-700'}`}>{item.status === 'published' ? (isAr ? 'منشور' : 'Published') : item.status === 'rejected' ? (isAr ? 'مرفوض - يمكنك إعادة الإرسال' : 'Rejected — you may resubmit') : item.status === 'pending' ? (isAr ? 'قيد المراجعة' : 'Pending review') : (isAr ? 'مسودة' : 'Draft')}</span>
                    </div>
                  ))}
                </div>
              )}
              {canReviewContent && pendingNews.length > 0 && (
                <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                  <div className="font-bold text-sm text-amber-700 dark:text-amber-200">{isAr ? 'المحتوى بانتظار المراجعة' : 'Content awaiting review'} ({pendingNews.length})</div>
                  {pendingNews.map(({ id, article }) => (
                    <div key={id} className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/15 pt-3">
                      <div className="min-w-0"><div className="font-semibold text-sm">{isAr ? article.title.ar : article.title.en}</div><div className="text-xs text-slate-500">{isAr ? article.summary.ar : article.summary.en}</div></div>
                      <div className="flex gap-2"><button type="button" onClick={async () => { try { await onReviewNews(id, 'published'); showFeedback(isAr ? 'تم نشر الخبر.' : 'News published.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">{isAr ? 'نشر' : 'Publish'}</button><button type="button" onClick={async () => { try { await onReviewNews(id, 'rejected'); showFeedback(isAr ? 'تم رفض الخبر.' : 'News rejected.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">{isAr ? 'رفض' : 'Reject'}</button></div>
                    </div>
                  ))}
                </div>
              )}
              {news.length === 0 ? (
                <div className="py-10 rounded-xl border border-dashed border-[#073568]/20 dark:border-sky-300/25 text-center text-sm text-slate-500 dark:text-sky-100/75">
                  {isAr
                    ? 'لا توجد أخبار أو إعلانات منشورة حالياً.'
                    : 'No news or announcements published yet.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {news.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl erth-glass-subtle p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={item.image}
                          alt={isAr ? item.title.ar : item.title.en}
                          className="w-16 h-12 rounded-lg object-cover shrink-0"
                        />
                        <div>
                          <div className="font-bold text-sm text-[#073568] dark:text-white">
                            {isAr ? item.title.ar : item.title.en}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-sky-100/65 tabular-nums">
                            {isAr ? item.categoryLabel.ar : item.categoryLabel.en} · {isAr ? item.date.ar : item.date.en}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button type="button" onClick={() => onNavigate('news')} className="text-xs font-bold text-[#073568] dark:text-[#38bdf8]">{isAr ? 'عرض' : 'Open'}</button>
                        {activeRole === 'admin' && <><button type="button" onClick={() => { setEditingNewsId(item.id); setNewTitle(item.title.ar); setNewDesc(item.summary.ar); setNewsLocation(item.location?.ar || ''); setNewsDate(item.publishedDate || new Date().toISOString().slice(0,10)); setNewsImage(undefined); setModalMode('news'); }} className="text-xs font-bold text-sky-700">{isAr ? 'تعديل' : 'Edit'}</button><button type="button" onClick={async () => { if (!window.confirm(isAr ? 'حذف هذا الخبر نهائياً؟' : 'Delete this news item?')) return; try { await onDeleteNews(item.id); showFeedback(isAr ? 'تم حذف الخبر.' : 'News deleted.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } }} className="text-xs font-bold text-rose-600">{isAr ? 'حذف' : 'Delete'}</button></>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {sidebarTab === 'homepage' && activeRole === 'admin' && (
            <form onSubmit={async (event) => {
              event.preventDefault(); setHomepageSaving(true);
              try { await onSaveHomepageSettings(homepageDraft); showFeedback(isAr ? 'تم حفظ محتوى الصفحة الرئيسية ونشره للزوار.' : 'Homepage content saved and published.'); }
              catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
              finally { setHomepageSaving(false); }
            }} className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'تحرير محتوى الصفحة الرئيسية' : 'Edit Homepage Content'}</h3><p className="text-sm text-slate-600 dark:text-sky-100/75 mt-1">{isAr ? 'التعديلات تحفظ في قاعدة البيانات وتظهر لجميع زوار الموقع.' : 'Changes are stored in the database and shown to all visitors.'}</p></div>
              {(['ar','en'] as const).map((lang) => <div key={lang} className="grid sm:grid-cols-2 gap-3">
                <label className="text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'العنوان بالعربية' : 'Title in English'}<input required value={homepageDraft.hero_title[lang]} onChange={(e) => setHomepageDraft((v) => ({...v,hero_title:{...v.hero_title,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الوصف بالعربية' : 'Subtitle in English'}<textarea rows={2} value={homepageDraft.hero_subtitle[lang]} onChange={(e) => setHomepageDraft((v) => ({...v,hero_subtitle:{...v.hero_subtitle,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
              </div>)}
              {(['ar','en'] as const).map((lang) => <label key={`about-${lang}`} className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'نبذة عن النادي بالعربية' : 'About the club in English'}<textarea rows={2} value={homepageDraft.about_text[lang]} onChange={(e) => setHomepageDraft((v) => ({...v,about_text:{...v.about_text,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>)}
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-xs font-bold text-[#073568] dark:text-sky-100">{isAr ? 'رابط صورة الواجهة (اختياري)' : 'Hero image URL (optional)'}<input type="url" value={homepageDraft.hero_image_url} onChange={(e) => setHomepageDraft((v) => ({...v,hero_image_url:e.target.value}))} placeholder="https://..." className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="text-xs font-bold text-[#073568] dark:text-sky-100">{isAr ? 'أو ارفع صورة من جهازك (JPG / PNG / WEBP، حتى 5MB)' : 'Or upload an image (JPG / PNG / WEBP, up to 5MB)'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={homepageImageUploading} onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; setHomepageImageUploading(true); try { const url = await onUploadHomepageImage(file); setHomepageDraft((v) => ({...v,hero_image_url:url})); showFeedback(isAr ? 'تم رفع الصورة. احفظ التعديلات لنشرها.' : 'Image uploaded. Save changes to publish it.'); } catch (error) { window.alert(error instanceof Error ? error.message : String(error)); } finally { setHomepageImageUploading(false); event.target.value = ''; } }} className="mt-1 block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#073568] file:px-3 file:py-2 file:text-white" /></label>
                {(['ar','en'] as const).map((lang) => <label key={`cta-${lang}`} className="text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'نص الزر بالعربية' : 'Button label in English'}<input value={homepageDraft.primary_cta_label[lang]} onChange={(e) => setHomepageDraft((v) => ({...v,primary_cta_label:{...v.primary_cta_label,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>)}
              </div>
              {homepageDraft.hero_image_url && <div className="rounded-xl overflow-hidden border border-slate-300/50 dark:border-sky-300/20"><img src={homepageDraft.hero_image_url} alt={isAr ? 'معاينة صورة الواجهة' : 'Hero image preview'} className="w-full max-h-56 object-cover" /></div>}
              <div className="flex flex-wrap gap-4 text-sm text-[#073568] dark:text-sky-100">{([['show_activities',isAr?'إظهار الأنشطة':'Show activities'],['show_news',isAr?'إظهار الأخبار':'Show news'],['show_events',isAr?'إظهار الفعاليات':'Show events']] as const).map(([key,label]) => <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={homepageDraft[key]} onChange={(e) => setHomepageDraft((v) => ({...v,[key]:e.target.checked}))} />{label}</label>)}</div>
              <button disabled={homepageSaving || homepageImageUploading} className="px-6 py-3 rounded-xl erth-btn-vibrant font-bold text-sm disabled:opacity-60">{homepageSaving ? (isAr?'جارٍ الحفظ...':'Saving...') : (isAr?'حفظ ونشر التعديلات':'Save & Publish Changes')}</button>
            </form>
          )}

          {sidebarTab === 'about' && activeRole === 'admin' && (
            <form onSubmit={async (event) => {
              event.preventDefault(); setAboutSaving(true);
              try { await onSaveAboutPageSettings(aboutDraft); showFeedback(isAr ? 'تم حفظ صفحة عن النادي ونشر التعديلات.' : 'About page saved and published.'); }
              catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
              finally { setAboutSaving(false); }
            }} className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'تحرير صفحة عن النادي' : 'Edit About Page'}</h3><p className="text-sm text-slate-600 dark:text-sky-100/75 mt-1">{isAr ? 'عدّل الرؤية والرسالة والأهداف والنبذة التاريخية والاقتباس باللغتين.' : 'Edit the vision, mission, objectives, history and quote in both languages.'}</p></div>
              {(['ar','en'] as const).map((lang) => <div key={lang} className="space-y-3 rounded-xl border border-slate-300/50 dark:border-sky-300/20 p-4">
                <h4 className="font-bold text-sm text-[#F28C28]">{lang === 'ar' ? 'المحتوى العربي' : 'English Content'}</h4>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الرؤية' : 'Vision'}<textarea required rows={2} value={aboutDraft.vision[lang]} onChange={(e) => setAboutDraft((v) => ({...v,vision:{...v.vision,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الرسالة' : 'Mission'}<textarea required rows={2} value={aboutDraft.mission[lang]} onChange={(e) => setAboutDraft((v) => ({...v,mission:{...v.mission,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'النبذة التاريخية' : 'Historical overview'}<textarea required rows={4} value={aboutDraft.history[lang]} onChange={(e) => setAboutDraft((v) => ({...v,history:{...v.history,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الاقتباس' : 'Quote'}<textarea required rows={2} value={aboutDraft.quote[lang]} onChange={(e) => setAboutDraft((v) => ({...v,quote:{...v.quote,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الأهداف (هدف في كل سطر)' : 'Objectives (one per line)'}<textarea required rows={5} value={aboutDraft.objectives[lang].join('\n')} onChange={(e) => setAboutDraft((v) => ({...v,objectives:{...v.objectives,[lang]:e.target.value.split('\n').map((x) => x.trim()).filter(Boolean)}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
              </div>)}
              <button disabled={aboutSaving} className="px-6 py-3 rounded-xl erth-btn-vibrant font-bold text-sm disabled:opacity-60">{aboutSaving ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'حفظ ونشر صفحة عن النادي' : 'Save & Publish About Page')}</button>
            </form>
          )}

          {sidebarTab === 'gallery' && activeRole === 'admin' && (
            <form onSubmit={async (event) => {
              event.preventDefault(); setGallerySaving(true);
              try { await onSaveAboutPageSettings(aboutDraft); showFeedback(isAr ? 'تم حفظ معرض الصور ونشره.' : 'Gallery saved and published.'); }
              catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
              finally { setGallerySaving(false); }
            }} className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة معرض الصور' : 'Manage Photo Gallery'}</h3><p className="text-sm text-slate-600 dark:text-sky-100/75 mt-1">{isAr ? 'أضف صوراً وعناوين باللغتين. الصور المنشورة تظهر في صفحة عن النادي. الحد الأقصى 24 صورة، وحجم الصورة 5 ميغابايت.' : 'Add images and bilingual captions. Published images appear on the About page. Up to 24 images, 5 MB each.'}</p></div>
              <div className="space-y-4">
                {aboutDraft.gallery.map((item, index) => (
                  <div key={index} className="rounded-xl border border-slate-300/50 dark:border-sky-300/20 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3"><strong className="text-sm">{isAr ? `الصورة ${index + 1}` : `Image ${index + 1}`}</strong><button type="button" onClick={() => setAboutDraft(v => ({...v, gallery:v.gallery.filter((_, i) => i !== index)}))} className="text-xs font-bold text-rose-600">{isAr ? 'حذف' : 'Remove'}</button></div>
                    <label className="block text-xs font-bold">{isAr ? 'رابط الصورة' : 'Image URL'}<input required type="url" value={item.src} onChange={e => setAboutDraft(v => ({...v, gallery:v.gallery.map((x,i) => i === index ? {...x,src:e.target.value} : x)}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                    <label className="block text-xs font-bold">{isAr ? 'رفع صورة من الجهاز' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={galleryUploadingIndex === index} onChange={async e => { const file=e.target.files?.[0]; if(!file)return; setGalleryUploadingIndex(index); try { const url=await onUploadGalleryImage(file); setAboutDraft(v => ({...v,gallery:v.gallery.map((x,i)=>i===index?{...x,src:url}:x)})); showFeedback(isAr?'تم رفع الصورة. احفظ المعرض لنشرها.':'Image uploaded. Save the gallery to publish it.'); } catch(error) { window.alert(error instanceof Error?error.message:String(error)); } finally { setGalleryUploadingIndex(null); e.target.value=''; } }} className="mt-1 block w-full text-xs" /></label>
                    {item.src && <img src={item.src} alt="" className="w-full max-h-40 object-cover rounded-lg" />}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="text-xs font-bold">{isAr ? 'العنوان بالعربية' : 'Arabic caption'}<input required value={item.ar} onChange={e => setAboutDraft(v => ({...v,gallery:v.gallery.map((x,i)=>i===index?{...x,ar:e.target.value}:x)}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                      <label className="text-xs font-bold">{isAr ? 'العنوان بالإنجليزية' : 'English caption'}<input required value={item.en} onChange={e => setAboutDraft(v => ({...v,gallery:v.gallery.map((x,i)=>i===index?{...x,en:e.target.value}:x)}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3"><button type="button" disabled={aboutDraft.gallery.length >= 24} onClick={() => setAboutDraft(v => ({...v,gallery:[...v.gallery,{src:'',ar:'',en:''}]}))} className="px-4 py-2 rounded-xl border border-[#F28C28]/50 text-sm font-bold disabled:opacity-50">{isAr ? 'إضافة صورة' : 'Add image'}</button><button disabled={gallerySaving || galleryUploadingIndex !== null} className="px-6 py-3 rounded-xl erth-btn-vibrant font-bold text-sm disabled:opacity-60">{gallerySaving ? (isAr?'جارٍ الحفظ...':'Saving...') : (isAr?'حفظ ونشر المعرض':'Save & Publish Gallery')}</button></div>
              {aboutDraft.gallery.length === 0 && <p className="text-xs text-slate-500">{isAr ? 'لا توجد صور مخصصة حالياً؛ سيستمر عرض المعرض الافتراضي.' : 'No custom images yet; the default gallery remains visible.'}</p>}
            </form>
          )}

          {sidebarTab === 'contact' && activeRole === 'admin' && (
            <form onSubmit={async (event) => {
              event.preventDefault(); setContactSaving(true);
              try { await onSaveContactPageSettings(contactDraft); showFeedback(isAr ? 'تم حفظ بيانات التواصل ونشرها.' : 'Contact details saved and published.'); }
              catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
              finally { setContactSaving(false); }
            }} className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة بيانات التواصل' : 'Manage Contact Details'}</h3><p className="text-sm text-slate-600 dark:text-sky-100/75 mt-1">{isAr ? 'تظهر البيانات المحفوظة مباشرة في صفحة تواصل معنا.' : 'Saved details appear on the Contact page.'}</p></div>
              {(['ar','en'] as const).map((lang) => <div key={lang} className="rounded-xl border border-slate-300/50 dark:border-sky-300/20 p-4 space-y-3"><h4 className="font-bold text-sm text-[#F28C28]">{lang === 'ar' ? 'البيانات بالعربية' : 'English Details'}</h4>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'العنوان' : 'Address'}<input required value={contactDraft.location[lang]} onChange={(e) => setContactDraft((v) => ({...v,location:{...v.location,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'ساعات العمل' : 'Working hours'}<input required value={contactDraft.hours[lang]} onChange={(e) => setContactDraft((v) => ({...v,hours:{...v.hours,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-100">{lang === 'ar' ? 'الشعار التعريفي' : 'Tagline'}<input required value={contactDraft.tagline[lang]} onChange={(e) => setContactDraft((v) => ({...v,tagline:{...v.tagline,[lang]:e.target.value}}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
              </div>)}
              <div className="grid sm:grid-cols-2 gap-3"><label className="text-xs font-bold text-[#073568] dark:text-sky-100">{isAr ? 'رقم الهاتف' : 'Phone number'}<input required value={contactDraft.phone} onChange={(e) => setContactDraft((v) => ({...v,phone:e.target.value}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label><label className="text-xs font-bold text-[#073568] dark:text-sky-100">{isAr ? 'البريد الإلكتروني' : 'Email address'}<input required type="email" value={contactDraft.email} onChange={(e) => setContactDraft((v) => ({...v,email:e.target.value}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label></div>
              <button disabled={contactSaving} className="px-6 py-3 rounded-xl erth-btn-vibrant font-bold text-sm disabled:opacity-60">{contactSaving ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'حفظ ونشر بيانات التواصل' : 'Save & Publish Contact Details')}</button>
            </form>
          )}

          {sidebarTab === 'social' && activeRole === 'admin' && (
            <form onSubmit={async (event) => {
              event.preventDefault(); setSocialSaving(true);
              try { await onSaveSocialLinksSettings(socialDraft); showFeedback(isAr ? 'تم حفظ روابط التواصل ونشرها.' : 'Social links saved and published.'); }
              catch (error) { window.alert(error instanceof Error ? error.message : String(error)); }
              finally { setSocialSaving(false); }
            }} className="rounded-2xl erth-glass erth-generative-surface p-6 space-y-5">
              <div><h3 className="font-display font-bold text-lg text-[#073568] dark:text-white">{isAr ? 'إدارة روابط التواصل الاجتماعي' : 'Manage Social Media Links'}</h3><p className="text-sm text-slate-600 dark:text-sky-100/75 mt-1">{isAr ? 'أدخل الروابط الرسمية فقط. اترك الحقل فارغاً لإخفاء الأيقونة من التذييل.' : 'Enter official profile URLs only. Leave a field blank to hide its footer icon.'}</p></div>
              {([['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['x', 'X']] as const).map(([key, label]) => (
                <label key={key} className="block text-xs font-bold text-[#073568] dark:text-sky-100">{label}<input type="url" inputMode="url" placeholder="https://..." value={socialDraft[key]} onChange={(e) => setSocialDraft((v) => ({...v, [key]: e.target.value}))} className="mt-1 w-full rounded-xl p-3 bg-white/80 dark:bg-[#031934]/60 border border-slate-300/60 dark:border-sky-300/20 text-sm" /></label>
              ))}
              <button disabled={socialSaving} className="px-6 py-3 rounded-xl erth-btn-vibrant font-bold text-sm disabled:opacity-60">{socialSaving ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'حفظ ونشر الروابط' : 'Save & Publish Links')}</button>
            </form>
          )}


        </div>
      </div>

      {/* Quick Action Modal (Publish News / Add Activity / Add Member) */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#031934]/78 backdrop-blur-md">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl erth-glass erth-generative-surface p-6">
            <div className="flex items-center justify-between border-b border-[#073568]/12 dark:border-sky-300/18 pb-3 mb-4">
              <h3 className="font-display font-bold text-base text-[#073568] dark:text-white">
                {modalMode === 'news'
                  ? isAr
                    ? 'نشر خبر / إعلان جديد'
                    : 'Publish News / Announcement'
                  : modalMode === 'activity'
                    ? isAr
                      ? 'إضافة نشاط جديد'
                      : 'Add New Activity'
                    : modalMode === 'event'
                      ? editingEventId ? (isAr ? 'تعديل الفعالية' : 'Edit Event') : (isAr ? 'إضافة فعالية جديدة' : 'Create New Event')
                      : isAr
                        ? 'اعتماد طلب عضوية'
                        : 'Approve Membership Request'}
              </h3>
              <button
                type="button"
                onClick={() => { setModalMode(null); setEditingEventId(null); setEditingNewsId(null); setEditingActivityId(null); setNewsImage(undefined); setActivityImage(undefined); setEventImage(undefined); }}
                className="p-1 rounded-lg hover:bg-[#073568]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                  {modalMode === 'member'
                    ? isAr
                      ? 'اسم صاحب الطلب'
                      : 'Applicant Name'
                    : isAr
                      ? 'العنوان'
                      : 'Title'}
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                />
              </div>

              {modalMode === 'activity' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">{isAr ? 'نوع المحتوى' : 'Content type'}</label>
                    <select value={activityContentType} onChange={(e) => setActivityContentType(e.target.value as 'activity' | 'initiative')} disabled={Boolean(editingActivityId)} className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm">
                      <option value="activity">{isAr ? 'نشاط عادي' : 'Activity'}</option>
                      <option value="initiative">{isAr ? 'مبادرة' : 'Initiative'}</option>
                    </select>
                    {editingActivityId && <p className="text-[11px] text-slate-500 mt-1">{isAr ? 'نوع المحتوى ثابت بعد إنشاء السجل للحفاظ على تصنيفه.' : 'Content type is fixed after creation to preserve its classification.'}</p>}
                  </div>
                  <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                    {isAr ? 'المجال' : 'Category'}
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ActivityCategoryId)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 dark:[&>option]:bg-[#041d38] dark:[&>option]:text-white text-sm text-[#073568] dark:text-white focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.name.ar : c.name.en}
                      </option>
                    ))}
                  </select>
                  </div>
                </div>
              )}

              {modalMode === 'member' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                      {isAr ? 'البريد الإلكتروني' : 'Email'}
                    </label>
                    <input
                      type="email"
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white placeholder:text-slate-400 dark:placeholder:text-sky-100/45 focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-sky-100/70">{isAr ? 'سيتم اعتماد طلب العضوية المعلّق المرتبط بهذا البريد. لا يتم إنشاء حساب جديد أو منح صلاحيات إدارية من هذه الشاشة.' : 'This approves the pending membership application for this email. It does not create an account or grant administrative permissions.'}</p>
                </>
              ) : (modalMode === 'news' || modalMode === 'activity' ? null : (
                <div>
                  <label className="block text-xs font-bold text-[#073568] dark:text-sky-50 mb-1.5">
                    {isAr ? 'التفاصيل' : 'Description'}
                  </label>
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white focus:outline-none focus:border-[#F28C28] dark:focus:border-[#F28C28] transition-colors"
                  />
                </div>
              ))}

              {(modalMode === 'news' || modalMode === 'activity') && (
                <div className="space-y-3">
                  {modalMode === 'activity' && <>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'الفئة العمرية' : 'Age group'}</label><input required value={activityAgeGroup} onChange={(e) => setActivityAgeGroup(e.target.value)} placeholder={isAr ? 'مثال: 12 إلى 18 سنة' : 'e.g. 12 to 18 years'} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'المكان' : 'Location'}</label><input required value={activityLocation} onChange={(e) => setActivityLocation(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'عدد المقاعد' : 'Capacity'}</label><input required type="number" min="1" max="10000" value={activityCapacity} onChange={(e) => setActivityCapacity(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                    {activeRole === 'admin' ? <div><label className="block text-xs font-bold mb-1">{isAr ? 'منظم النشاط' : 'Activity organizer'}</label><select required value={selectedActivitySupervisorId} onChange={(e) => setSelectedActivitySupervisorId(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60"><option value="">{isAr ? 'اختر منظم النشاط' : 'Choose organizer'}</option>{responsibilityAssignments.filter((a) => a.responsibilityCode === 'activity_organizer' && a.membershipStatus === 'approved' && (!a.endsAt || new Date(a.endsAt).getTime() > Date.now())).map((a) => <option key={a.profileId} value={a.profileId}>{a.profileName}</option>)}</select>{!responsibilityAssignments.some((a) => a.responsibilityCode === 'activity_organizer' && a.membershipStatus === 'approved' && (!a.endsAt || new Date(a.endsAt).getTime() > Date.now())) && <p className="text-xs text-amber-600 mt-1">{isAr ? 'لا يوجد منظم نشاط معيّن بعد. عيّن مسؤولية منظم نشاط أولاً.' : 'No activity organizer assigned yet. Assign the Activity Organizer responsibility first.'}</p>}</div> : <div><label className="block text-xs font-bold mb-1">{isAr ? 'المشرف (من حسابك)' : 'Supervisor (from your account)'}</label><input readOnly value={userFullName || userEmail} className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#031934]/60 opacity-80" /></div>}
                    <div className="grid grid-cols-2 gap-3"><label className="text-xs font-bold">{isAr ? 'تاريخ البداية' : 'Start date'}<input required type="date" value={activityStart} onChange={(e) => setActivityStart(e.target.value)} className="mt-1 w-full h-10 px-2 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></label><label className="text-xs font-bold">{isAr ? 'تاريخ النهاية' : 'End date'}<input required type="date" min={activityStart} value={activityEnd} onChange={(e) => setActivityEnd(e.target.value)} className="mt-1 w-full h-10 px-2 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></label></div>
                  </>}
                  {modalMode === 'news' && <>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'الموضوع' : 'Subject / content'}</label><textarea required rows={4} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="w-full p-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'المكان' : 'Location'}</label><input required value={newsLocation} onChange={(e) => setNewsLocation(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'تاريخ الخبر' : 'News date'}</label><input required type="date" value={newsDate} onChange={(e) => setNewsDate(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                  </>}
                  <div><label className="block text-xs font-bold mb-1">{isAr ? 'صورة من جهازك (اختياري، لا تُنشأ صورة تلقائيًا)' : 'Choose image from your device (optional; no automatic image)'}</label><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => modalMode === 'news' ? setNewsImage(e.target.files?.[0]) : setActivityImage(e.target.files?.[0])} className="block w-full text-xs text-slate-600 dark:text-sky-100" /></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="block text-xs font-bold">{isAr ? 'أبعاد عرض الصورة' : 'Display image ratio'}<select value={imageAspectRatio} onChange={(e) => setImageAspectRatio(e.target.value as '16:9' | '4:3' | '1:1')} className="mt-1 w-full h-10 rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 px-3"><option value="16:9">16:9 · {isAr ? 'عريض (موصى به)' : 'Wide (recommended)'}</option><option value="4:3">4:3 · {isAr ? 'أفقي' : 'Landscape'}</option><option value="1:1">1:1 · {isAr ? 'مربع' : 'Square'}</option></select></label><label className="block text-xs font-bold">{isAr ? 'موضع القص' : 'Crop focus'}<select value={imageFocus} onChange={(e) => setImageFocus(e.target.value as 'center' | 'top' | 'bottom')} className="mt-1 w-full h-10 rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 px-3"><option value="center">{isAr ? 'الوسط' : 'Center'}</option><option value="top">{isAr ? 'الأعلى' : 'Top'}</option><option value="bottom">{isAr ? 'الأسفل' : 'Bottom'}</option></select></label></div>
                  <p className="text-[11px] text-slate-500">{isAr ? 'سيتم قص الصورة وتحسين حجمها تلقائيًا وفق الأبعاد وموضع القص اللذين اخترتهما.' : 'The image will be cropped and optimized to the selected ratio and focal position before upload.'}</p>
                </div>
              )}

              {modalMode === 'event' && (
                <div className="space-y-3">
                  <div><label className="block text-xs font-bold mb-1">{isAr ? 'المكان' : 'Location'}</label><input required value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white" /></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'تاريخ ووقت البداية' : 'Start date & time'}</label><input required type="datetime-local" value={eventStart} onChange={(e) => setEventStart(e.target.value)} className="w-full h-10 px-2 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-xs text-[#073568] dark:text-white" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'تاريخ ووقت النهاية (اختياري)' : 'End date & time (optional)'}</label><input type="datetime-local" value={eventEnd} onChange={(e) => setEventEnd(e.target.value)} className="w-full h-10 px-2 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-xs text-[#073568] dark:text-white" /></div>
                  </div>
                  <div><label className="block text-xs font-bold mb-1">{isAr ? 'الفئة العمرية' : 'Age group'}</label><input required value={eventAgeGroup} onChange={(e) => setEventAgeGroup(e.target.value)} placeholder={isAr ? 'مثال: 12 إلى 18 سنة' : 'e.g. 12 to 18 years'} className="w-full h-10 px-3 rounded-xl bg-white/80 dark:bg-[#031934]/60" /></div>
                  <div><label className="block text-xs font-bold mb-1">{isAr ? 'المشرف (من حسابك)' : 'Supervisor (from your account)'}</label><input readOnly value={userFullName || userEmail} className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#031934]/60 opacity-80" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'التصنيف' : 'Category'}</label><input value={eventCategory} onChange={(e) => setEventCategory(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white" /></div>
                    <div><label className="block text-xs font-bold mb-1">{isAr ? 'السعة' : 'Capacity'}</label><input type="number" min="1" max="10000" value={eventCapacity} onChange={(e) => setEventCapacity(e.target.value)} className="w-full h-10 px-3 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 bg-white/80 dark:bg-[#031934]/60 text-sm text-[#073568] dark:text-white" /></div>
                  </div>
                  <div><label className="block text-xs font-bold mb-1">{isAr ? 'اختر صورة الفعالية من جهازك (اختياري، لا تُنشأ صورة تلقائيًا)' : 'Choose event image from your device (optional; no automatic image)'}</label><input type="file" accept="image/jpeg,image/png,image/webp" required={!editingEventId} onChange={(e) => setEventImage(e.target.files?.[0])} className="block w-full text-xs text-slate-600 dark:text-sky-100" /></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label className="block text-xs font-bold">{isAr ? 'أبعاد عرض الصورة' : 'Display image ratio'}<select value={imageAspectRatio} onChange={(e) => setImageAspectRatio(e.target.value as '16:9' | '4:3' | '1:1')} className="mt-1 w-full h-10 rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 px-3"><option value="16:9">16:9 · {isAr ? 'عريض (موصى به)' : 'Wide (recommended)'}</option><option value="4:3">4:3 · {isAr ? 'أفقي' : 'Landscape'}</option><option value="1:1">1:1 · {isAr ? 'مربع' : 'Square'}</option></select></label><label className="block text-xs font-bold">{isAr ? 'موضع القص' : 'Crop focus'}<select value={imageFocus} onChange={(e) => setImageFocus(e.target.value as 'center' | 'top' | 'bottom')} className="mt-1 w-full h-10 rounded-lg border border-slate-300/60 dark:border-sky-300/20 bg-white/80 dark:bg-[#031934]/60 px-3"><option value="center">{isAr ? 'الوسط' : 'Center'}</option><option value="top">{isAr ? 'الأعلى' : 'Top'}</option><option value="bottom">{isAr ? 'الأسفل' : 'Bottom'}</option></select></label></div>
                  <p className="text-[11px] text-slate-500">{isAr ? 'سيتم قص الصورة وتحسين حجمها تلقائيًا وفق الأبعاد وموضع القص اللذين اخترتهما.' : 'The image will be cropped and optimized to the selected ratio and focal position before upload.'}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setModalMode(null); setEditingEventId(null); setEditingNewsId(null); setEditingActivityId(null); setNewsImage(undefined); setActivityImage(undefined); setEventImage(undefined); }}
                  className="px-4 py-2 rounded-xl border border-[#073568]/15 dark:border-sky-300/25 text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl erth-btn-vibrant text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
