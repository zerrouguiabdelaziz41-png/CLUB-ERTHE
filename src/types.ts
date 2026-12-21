export type PageId =
  | 'home'
  | 'about'
  | 'activities'
  | 'news'
  | 'events'
  | 'membership'
  | 'contact'
  | 'account';

export type AccountRole = 'member' | 'supervisor' | 'admin';

export type Language = 'ar' | 'en';

export type ThemeMode = 'dark' | 'light';

export type ActivityCategoryId =
  | 'volunteer'
  | 'art'
  | 'cultural'
  | 'sports'
  | 'tech'
  | 'environmental'
  | 'media'
  | 'social'
  | 'scouting';

export type NewsCategoryId =
  | 'all'
  | 'competitions'
  | 'gallery'
  | 'achievements'
  | 'general';

export type RequestStatus = 'approved' | 'pending' | 'rejected';

export interface BilingualText {
  ar: string;
  en: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: BilingualText;
  titlePart1: BilingualText;
  titleHighlight: BilingualText;
  subtitle: BilingualText;
  image: string;
}

export interface ActivityCategory {
  id: ActivityCategoryId;
  name: BilingualText;
  description: BilingualText;
  accentColor: string;
}

export interface ClubActivity {
  id: string;
  contentType?: 'activity' | 'initiative';
  workflowStatus?: 'draft' | 'pending' | 'published' | 'rejected' | 'cancelled' | 'completed';
  category: ActivityCategoryId;
  title: BilingualText;
  tagline?: BilingualText;
  description: BilingualText;
  schedule: BilingualText;
  dateRange: string;
  ageGroup?: BilingualText;
  supervisor: BilingualText;
  supervisorId?: string;
  participantsCount: number;
  capacity: number;
  image: string;
  gallery?: string[];
  iconName?:
    | 'book'
    | 'users'
    | 'message'
    | 'brain'
    | 'heart'
    | 'leaf'
    | 'camera'
    | 'compass'
    | 'palette'
    | 'trophy'
    | 'laptop'
    | 'handshake'
    | 'shield'
    | 'brush'
    | 'sparkles'
    | 'feather'
    | 'activity'
    | 'bike'
    | 'award'
    | 'code'
    | 'cpu'
    | 'recycle'
    | 'sprout'
    | 'globe'
    | 'mic'
    | 'video'
    | 'megaphone'
    | 'tent'
    | 'flag';
  location: BilingualText;
  status: 'active' | 'upcoming' | 'closed';
}

export interface PendingActivityReview {
  id: string;
  activity: ClubActivity;
  createdAt: string;
}

export interface PendingNewsReview {
  id: string;
  article: NewsArticle;
  createdAt: string;
}

export interface ClubEvent {
  id: string;
  title: BilingualText;
  description: BilingualText;
  day: string;
  month: BilingualText;
  year: string;
  location: BilingualText;
  time: BilingualText;
  image: string;
  seatsLeft: number;
  category: BilingualText;
  startsAt?: string;
  endsAt?: string;
  status?: 'draft' | 'pending' | 'published' | 'cancelled' | 'completed';
  capacity?: number;
  ageGroup?: BilingualText;
  supervisor?: BilingualText;
}

export interface NewsArticle {
  id: string;
  category: Exclude<NewsCategoryId, 'all'>;
  categoryLabel: BilingualText;
  title: BilingualText;
  summary: BilingualText;
  body: BilingualText[];
  quote: BilingualText;
  date: BilingualText;
  author: BilingualText;
  location?: BilingualText;
  publishedDate?: string;
  image: string;
  gallery: string[];
}

export interface BoardMember {
  id: string;
  name: BilingualText;
  role: BilingualText;
  gender: 'male' | 'female';
  bio: BilingualText;
}

export interface EventEnrollmentRequest {
  id: string;
  eventId: string;
  eventTitle: BilingualText;
  applicantName: BilingualText;
  email?: string;
  phone?: string;
  registeredAt: string;
  status: RequestStatus;
}

export interface UserEventRegistration {
  id: string;
  eventId: string;
  eventTitle: BilingualText;
  registeredAt: string;
  status: 'pending' | 'registered' | 'attended' | 'rejected';
}

export interface ActivityCertificateData {
  certificateNumber: string;
  issuedAt: string;
  recipientName: string;
  activityTitle: string;
  activityDate?: string;
}

export interface EnrollmentRequest {
  id: string;
  applicantName: BilingualText;
  activityId: string;
  activityTitle: BilingualText;
  date: string;
  status: RequestStatus;
  canCancel?: boolean;
  isWaitlisted?: boolean;
  isAttended?: boolean;
  gender: 'male' | 'female';
  age?: string;
  phone?: string;
  email?: string;
  educationStage?: string;
  interests?: string;
  avatarDataUrl?: string;
  notes?: BilingualText;
}

export interface ClubMemberRecord {
  id: string;
  name: BilingualText;
  email: string;
  role: AccountRole;
  committee: BilingualText;
  joinedDate: string;
  membershipNumber?: string;
  status: 'active' | 'inactive' | 'suspended';
  gender: 'male' | 'female';
  age?: string;
  phone?: string;
  bio?: string;
  avatarDataUrl?: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submittedAt: string;
}


export interface MembershipApplication {
  id: string;
  profileId: string;
  fullName: string;
  email: string;
  phone?: string;
  age?: string;
  gender?: string;
  committee?: string;
  motivation: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface OrganizerApplication {
  id: string;
  profileId: string;
  fullName: string;
  phone?: string;
  motivation: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AdminContactSubmission extends ContactSubmission {
  status: 'new' | 'in_progress' | 'resolved';
}

export interface ClubResponsibility {
  id: string;
  code: string;
  name: string;
  description?: string;
  permissions: string[];
  isActive: boolean;
}

export interface ResponsibilityAssignment {
  id: string;
  profileId: string;
  profileName: string;
  responsibilityId: string;
  responsibilityName: string;
  responsibilityCode: string;
  permissions: string[];
  assignedAt: string;
  endsAt?: string;
  responsibilityIsActive?: boolean;
  membershipStatus?: 'approved' | 'suspended';
}


export interface ClubCommittee {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  activeMemberCount: number;
}

export interface CommitteeApplication {
  id: string;
  committeeId: string;
  committeeName: string;
  profileId: string;
  fullName: string;
  motivation: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt: string;
}

export interface CommitteeMemberAssignment {
  id: string;
  committeeId: string;
  committeeName: string;
  profileId: string;
  profileName: string;
  role: string;
  joinedAt: string;
}

export interface HomepageSettings {
  hero_title: { ar: string; en: string };
  hero_subtitle: { ar: string; en: string };
  about_text: { ar: string; en: string };
  hero_image_url: string;
  primary_cta_label: { ar: string; en: string };
  show_activities: boolean;
  show_news: boolean;
  show_events: boolean;
}


export interface AboutGalleryImage {
  src: string;
  ar: string;
  en: string;
}

export interface AboutPageSettings {
  gallery: AboutGalleryImage[];
  vision: { ar: string; en: string };
  mission: { ar: string; en: string };
  objectives: { ar: string[]; en: string[] };
  history: { ar: string; en: string };
  quote: { ar: string; en: string };
}


export interface ContactPageSettings {
  location: { ar: string; en: string };
  hours: { ar: string; en: string };
  phone: string;
  email: string;
  tagline: { ar: string; en: string };
}


export interface SocialLinksSettings {
  facebook: string;
  instagram: string;
  youtube: string;
  x: string;
}
