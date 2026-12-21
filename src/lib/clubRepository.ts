import { supabase } from './supabase';
import { isValidEmailAddress } from './validation';
import type {
  ClubActivity, ClubEvent, ClubMemberRecord, ContactSubmission,
  EnrollmentRequest, NewsArticle, RequestStatus, ActivityCategoryId, MembershipApplication, OrganizerApplication, AdminContactSubmission, ClubResponsibility, ResponsibilityAssignment, ClubCommittee, CommitteeMemberAssignment, CommitteeApplication, ActivityCertificateData, PendingActivityReview, PendingNewsReview, UserEventRegistration, EventEnrollmentRequest, HomepageSettings, AboutPageSettings, ContactPageSettings, SocialLinksSettings,
} from '../types';

export const DEFAULT_HOMEPAGE_SETTINGS: HomepageSettings = {
  hero_title: { ar: 'نادي إرث', en: 'ERTH Club' },
  hero_subtitle: { ar: 'نصنع الأثر ونبني المستقبل', en: 'Creating impact, building the future' },
  about_text: { ar: 'نادي شبابي يجمع المبادرات والأنشطة الهادفة لخدمة المجتمع.', en: 'A youth club bringing together meaningful initiatives and activities for the community.' },
  hero_image_url: '',
  primary_cta_label: { ar: 'اكتشف أنشطتنا', en: 'Explore activities' },
  show_activities: true, show_news: true, show_events: true,
};


export const DEFAULT_SOCIAL_LINKS_SETTINGS: SocialLinksSettings = { facebook: '', instagram: '', youtube: '', x: '' };
const normalizeSocialLinksSettings = (value: any): SocialLinksSettings => ({
  facebook: typeof value?.facebook === 'string' ? value.facebook : '',
  instagram: typeof value?.instagram === 'string' ? value.instagram : '',
  youtube: typeof value?.youtube === 'string' ? value.youtube : '',
  x: typeof value?.x === 'string' ? value.x : '',
});

export const DEFAULT_CONTACT_PAGE_SETTINGS: ContactPageSettings = {
  location: { ar: 'دار الشباب مراكب قدور سوق أهراس', en: 'Dar El Chebab Marakeb Kaddour, Souk Ahras' },
  hours: { ar: 'متوفر 24 ساعة', en: 'Available 24 Hours' },
  phone: '+213654050761', email: 'info@erth-club.org',
  tagline: { ar: 'نصنع الحاضر... ونترك إرث المستقبل', en: 'Shaping the Present... Leaving Future Legacy' },
};
const normalizeContactPageSettings = (value: any): ContactPageSettings => ({
  ...DEFAULT_CONTACT_PAGE_SETTINGS, ...(value || {}),
  location: { ...DEFAULT_CONTACT_PAGE_SETTINGS.location, ...(value?.location || {}) },
  hours: { ...DEFAULT_CONTACT_PAGE_SETTINGS.hours, ...(value?.hours || {}) },
  tagline: { ...DEFAULT_CONTACT_PAGE_SETTINGS.tagline, ...(value?.tagline || {}) },
});

export const DEFAULT_ABOUT_PAGE_SETTINGS: AboutPageSettings = {
  gallery: [],
  vision: { ar: 'أن نكون منارة شبابية رائدة في صناعة جيل مبدع وقادر على المساهمة في بناء مجتمع أكثر تميزاً.', en: 'To be a leading youth beacon shaping a creative generation capable of building a thriving society.' },
  mission: { ar: 'تمكين الشباب وتطوير مهاراتهم من خلال برامج ومبادرات نوعية في مجالات الإبداع والثقافة والابتكار.', en: 'Empowering youth and developing their capabilities through quality initiatives in creativity, culture, and innovation.' },
  objectives: { ar: ['تنمية مهارات الشباب ورفع قدراتهم.','إتاحة فرص الإبداع والتميز.','بناء شبكة علاقات وشراكات مجتمعية.','المساهمة في خدمة المجتمع.'], en: ['Develop youth skills and leadership capacity.','Provide opportunities for creativity and excellence.','Build meaningful community networks and partnerships.','Contribute actively to community service.'] },
  history: { ar: 'تأسس نادي إرث في عام 2026م، كمنصة شبابية تهدف إلى صقل المواهب وتنمية القدرات، وتعزيز قيم الإبداع والتواصل والبناء. ومنذ انطلاقته، سعى النادي إلى تقديم برامج نوعية ومبادرات مبتكرة أسهمت في تأهيل الشباب وتمكينهم ليكونوا عناصر فاعلة في مجتمعهم.', en: 'Erth Club was founded in 2026 as a youth platform dedicated to cultivating talent, strengthening skills, and fostering creativity, connection, and purposeful action across the community.' },
  quote: { ar: '«من فكرة صغيرة .. بدأ الحلم، ليصبح واقعاً يصنع الفرق»', en: '"From a small idea .. the dream began, becoming a reality that makes a difference"' },
};

const normalizeAboutPageSettings = (value: any): AboutPageSettings => ({
  ...DEFAULT_ABOUT_PAGE_SETTINGS, ...(value || {}),
  gallery: Array.isArray(value?.gallery) ? value.gallery.filter((item: any) => item && typeof item.src === 'string' && typeof item.ar === 'string' && typeof item.en === 'string').slice(0, 24) : [],
  vision: { ...DEFAULT_ABOUT_PAGE_SETTINGS.vision, ...(value?.vision || {}) },
  mission: { ...DEFAULT_ABOUT_PAGE_SETTINGS.mission, ...(value?.mission || {}) },
  objectives: { ...DEFAULT_ABOUT_PAGE_SETTINGS.objectives, ...(value?.objectives || {}) },
  history: { ...DEFAULT_ABOUT_PAGE_SETTINGS.history, ...(value?.history || {}) },
  quote: { ...DEFAULT_ABOUT_PAGE_SETTINGS.quote, ...(value?.quote || {}) },
});

const normalizeHomepageSettings = (value: any): HomepageSettings => ({
  ...DEFAULT_HOMEPAGE_SETTINGS, ...(value || {}),
  hero_title: { ...DEFAULT_HOMEPAGE_SETTINGS.hero_title, ...(value?.hero_title || {}) },
  hero_subtitle: { ...DEFAULT_HOMEPAGE_SETTINGS.hero_subtitle, ...(value?.hero_subtitle || {}) },
  about_text: { ...DEFAULT_HOMEPAGE_SETTINGS.about_text, ...(value?.about_text || {}) },
  primary_cta_label: { ...DEFAULT_HOMEPAGE_SETTINGS.primary_cta_label, ...(value?.primary_cta_label || {}) },
});

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

function assertNonnegativeCapacity(value: number | null | undefined): void {
  if (value != null && (!Number.isSafeInteger(value) || value < 0)) {
    throw new Error('السعة يجب أن تكون عدداً صحيحاً غير سالب.');
  }
}

function assertDateRange(start: string | null | undefined, end: string | null | undefined): void {
  const startTime = start ? new Date(start).getTime() : null;
  const endTime = end ? new Date(end).getTime() : null;
  if (start && startTime !== null && !Number.isFinite(startTime)) {
    throw new Error('تاريخ بداية النشاط أو الفعالية غير صالح.');
  }
  if (end && endTime !== null && !Number.isFinite(endTime)) {
    throw new Error('تاريخ نهاية النشاط أو الفعالية غير صالح.');
  }
  if (startTime !== null && endTime !== null && endTime < startTime) {
    throw new Error('تاريخ النهاية يجب أن يكون بعد تاريخ البداية أو مساويًا له.');
  }
}

// PostgREST relations can be inferred as either a single object or an array
// depending on the generated relationship metadata. Normalize both safely.
const relationOne = <T,>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? value[0] ?? null : value ?? null;
const assertActiveApprovedOrganizer = async (profileId: string): Promise<void> => {
  const now = new Date().toISOString();
  const { data, error } = await supabase.from('profile_responsibilities')
    .select('id,responsibilities!inner(code,is_active),profiles!profile_responsibilities_profile_id_fkey!inner(membership_status)')
    .eq('profile_id', profileId)
    .or(`ends_at.is.null,ends_at.gt.${now}`)
    .eq('responsibilities.code', 'activity_organizer')
    .eq('responsibilities.is_active', true)
    .eq('profiles.membership_status', 'approved')
    .limit(1)
    .maybeSingle();
  fail(error);
  if (!data) throw new Error('يجب اختيار منظم نشاط لديه عضوية معتمدة ومسؤولية تنظيم فعّالة.');
};
const bilingual = (value: string | null | undefined, fallback = '') => {
  const text = value?.trim() || fallback;
  return { ar: text, en: text };
};
const categoryOf = (value: string | null | undefined): ActivityCategoryId => {
  const allowed: ActivityCategoryId[] = ['volunteer', 'art', 'cultural', 'sports', 'tech', 'environmental', 'media', 'social', 'scouting'];
  return allowed.includes(value as ActivityCategoryId) ? value as ActivityCategoryId : 'social';
};
const dateOnly = (value?: string | null) => value ? new Date(value).toISOString().slice(0, 10) : '';
const dateLabel = (value?: string | null) => value
  ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(value))
  : '';
const timeLabel = (value?: string | null) => value
  ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
  : '';
const registrationStatus = (status: string): RequestStatus => {
  if (status === 'registered' || status === 'attended') return 'approved';
  if (status === 'pending' || status === 'waitlisted') return 'pending';
  return 'rejected';
};

function mapActivity(row: any, count = 0): ClubActivity {
  const start = row.starts_at ? dateOnly(row.starts_at) : '';
  const end = row.ends_at ? dateOnly(row.ends_at) : start;
  const status = row.status === 'completed' || row.status === 'cancelled' || (row.ends_at && new Date(row.ends_at).getTime() < Date.now()) ? 'closed'
    : row.starts_at && new Date(row.starts_at).getTime() > Date.now() ? 'upcoming' : 'active';
  return {
    id: row.id,
    contentType: row.content_type === 'initiative' ? 'initiative' : 'activity',
    workflowStatus: row.status,
    category: categoryOf(row.category),
    title: bilingual(row.title),
    description: bilingual(row.description),
    schedule: bilingual([timeLabel(row.starts_at), timeLabel(row.ends_at)].filter(Boolean).join(' – ') || 'حسب البرنامج المعلن'),
    dateRange: start ? `${start}${end && end !== start ? ` - ${end}` : ''}` : 'يحدد لاحقاً',
    ageGroup: row.age_group ? bilingual(row.age_group) : undefined,
    supervisor: bilingual(row.supervisor_name, 'نادي إرث'),
    supervisorId: row.supervisor_id || undefined,
    participantsCount: count,
    capacity: row.capacity ?? 100,
    image: row.cover_image_url || '',
    gallery: [],
    location: bilingual(row.location, 'نادي إرث'),
    status,
  };
}

function mapNews(row: any): NewsArticle {
  const body = String(row.content || row.excerpt || '').split(/\n\s*\n/).filter(Boolean).map((part) => bilingual(part));
  const category = ['competitions', 'gallery', 'achievements', 'general'].includes(row.category) ? row.category : 'general';
  return {
    id: row.id,
    category: category as NewsArticle['category'],
    categoryLabel: bilingual(row.category || 'general'),
    title: bilingual(row.title),
    summary: bilingual(row.excerpt || row.content),
    body,
    quote: bilingual(''),
    date: bilingual(dateLabel(row.news_date || row.published_at || row.created_at)),
    publishedDate: row.news_date ? dateOnly(row.news_date) : undefined,
    author: bilingual('نادي إرث'),
    location: row.location ? bilingual(row.location) : undefined,
    image: row.cover_image_url || '',
    gallery: [],
  };
}

function mapEvent(row: any, count = 0): ClubEvent {
  const start = row.starts_at ? new Date(row.starts_at) : null;
  const month = start ? new Intl.DateTimeFormat('en-GB', { month: 'long' }).format(start) : '';
  return {
    id: row.id,
    title: bilingual(row.title),
    description: bilingual(row.description),
    day: start ? String(start.getDate()).padStart(2, '0') : '—',
    month: bilingual(month),
    year: start ? String(start.getFullYear()) : '',
    location: bilingual(row.location, 'نادي إرث'),
    time: bilingual(timeLabel(row.starts_at)),
    image: row.cover_image_url || '',
    seatsLeft: Math.max(0, (row.capacity ?? 100) - count),
    category: bilingual(row.category || 'عام'),
    startsAt: row.starts_at || undefined,
    endsAt: row.ends_at || undefined,
    status: row.status,
    capacity: row.capacity ?? undefined,
    ageGroup: row.age_group ? bilingual(row.age_group) : undefined,
    supervisor: row.supervisor_name ? bilingual(row.supervisor_name) : undefined,
  };
}

function mapEventRegistration(row: any): EventEnrollmentRequest {
  const status: RequestStatus = row.status === 'registered' || row.status === 'attended' ? 'approved'
    : row.status === 'pending' ? 'pending' : 'rejected';
  return {
    id: row.id,
    eventId: row.event_id,
    eventTitle: bilingual(row.events?.title || 'فعالية النادي'),
    applicantName: bilingual(row.full_name || row.profiles?.full_name || row.email || 'عضو النادي'),
    email: row.email || undefined,
    phone: row.phone || row.profiles?.phone || undefined,
    registeredAt: row.registered_at,
    status,
  };
}

function mapActivityRegistration(row: any): EnrollmentRequest {
  const profileName = row.profiles?.full_name || row.applicant_name || row.applicant_email || 'مشارك';
  const activityTitle = row.activities?.title || 'نشاط النادي';
  return {
    id: row.id,
    applicantName: bilingual(profileName),
    activityId: row.activity_id,
    activityTitle: bilingual(activityTitle),
    date: dateOnly(row.registered_at),
    status: registrationStatus(row.status),
    canCancel: row.status === 'pending' || row.status === 'waitlisted' || row.status === 'registered',
    isWaitlisted: row.status === 'waitlisted',
    isAttended: row.status === 'attended',
    gender: row.applicant_gender === 'female' ? 'female' : 'male',
    age: row.applicant_age || undefined,
    email: row.applicant_email || undefined,
    phone: row.profiles?.phone || row.applicant_phone || undefined,
    avatarDataUrl: row.profiles?.avatar_url || undefined,
    educationStage: row.education_stage || undefined,
    interests: row.interests || undefined,
    notes: row.notes ? bilingual(row.notes) : undefined,
  };
}

async function permissionsForCurrentUser(): Promise<string[]> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  fail(userError);
  if (!userData.user) return [];

  const [{ data: profile, error: profileError }, { data: assignments, error: assignmentsError }] = await Promise.all([
    supabase.from('profiles').select('membership_status').eq('id', userData.user.id).maybeSingle(),
    supabase.from('profile_responsibilities')
      .select('responsibilities(code,permissions,is_active)')
      .eq('profile_id', userData.user.id)
      .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
      .eq('responsibilities.is_active', true),
  ]);
  fail(profileError);
  fail(assignmentsError);
  if (!profile || profile.membership_status === 'suspended' || profile.membership_status === 'rejected') return [];

  const activeAssignments = assignments ?? [];
  const isPendingDirector = profile.membership_status === 'pending'
    && activeAssignments.some((item: any) => item.responsibilities?.code === 'club_director');
  if (profile.membership_status !== 'approved' && !isPendingDirector) return [];
  return activeAssignments.flatMap((item: any) => item.responsibilities?.permissions ?? []);
}

async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  fail(error);
  if (!data.user) throw new Error('يرجى تسجيل الدخول أولاً.');
  return data.user.id;
}

export const clubRepository = {
  async assertAnyPermission(required: string[]) {
    const permissions = await permissionsForCurrentUser();
    if (!required.some((permission) => permissions.includes(permission))) {
      throw new Error('ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.');
    }
  },

  async saveSocialLinksSettings(settings: SocialLinksSettings) {
    const permissions = await permissionsForCurrentUser();
    if (!permissions.includes('manage_content')) throw new Error('ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.');
    for (const url of Object.values(settings)) {
      if (url && (!/^https:\/\//i.test(url) || !URL.canParse(url))) throw new Error('يجب أن تكون روابط التواصل بصيغة HTTPS صحيحة.');
    }
    const userId = await getCurrentUserId();
    const { error } = await supabase.from('site_settings').upsert({ key: 'social_links', value: settings, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    fail(error);
    return settings;
  },

  async saveContactPageSettings(settings: ContactPageSettings) {
    const permissions = await permissionsForCurrentUser();
    if (!permissions.includes('manage_content')) throw new Error('ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.');
    const userId = await getCurrentUserId();
    const { error } = await supabase.from('site_settings').upsert({ key: 'contact_page', value: settings, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    fail(error);
    return settings;
  },

  async saveAboutPageSettings(settings: AboutPageSettings) {
    if (!Array.isArray(settings.gallery) || settings.gallery.length > 24) throw new Error('يسمح بإضافة 24 صورة كحد أقصى إلى المعرض.');
    for (const item of settings.gallery) {
      if (!item.src || !/^https:\/\//i.test(item.src) || !URL.canParse(item.src)) throw new Error('تحقق من روابط صور المعرض.');
      if (!item.ar.trim() || !item.en.trim()) throw new Error('أدخل عنوان الصورة بالعربية والإنجليزية.');
    }
    const permissions = await permissionsForCurrentUser();
    if (!permissions.includes('manage_content')) throw new Error('ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.');
    const userId = await getCurrentUserId();
    const { error } = await supabase.from('site_settings').upsert({ key: 'about_page', value: settings, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    fail(error);
    return settings;
  },

  async saveHomepageSettings(settings: HomepageSettings) {
    const permissions = await permissionsForCurrentUser();
    if (!permissions.includes('manage_content')) throw new Error('ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.');
    const { data: userData, error: userError } = await supabase.auth.getUser();
    fail(userError);
    const { error } = await supabase.from('site_settings').upsert({
      key: 'homepage', value: settings, updated_by: userData.user?.id ?? null, updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });
    fail(error);
    return settings;
  },

  async loadPublic() {
    const [activityResult, newsResult, eventResult, homepageResult, aboutResult, contactResult, socialResult] = await Promise.all([
      supabase.from('activities').select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').eq('status', 'published').order('created_at', { ascending: false }),
      supabase.from('news').select('id,title,excerpt,content,cover_image_url,status,created_by,published_at,created_at,updated_at,category,location,news_date').eq('status', 'published').order('published_at', { ascending: false }),
      supabase.from('events').select('*').eq('status', 'published').order('starts_at', { ascending: true }),
      supabase.from('site_settings').select('value').eq('key', 'homepage').maybeSingle(),
      supabase.from('site_settings').select('value').eq('key', 'about_page').maybeSingle(),
      supabase.from('site_settings').select('value').eq('key', 'contact_page').maybeSingle(),
      supabase.from('site_settings').select('value').eq('key', 'social_links').maybeSingle(),
    ]);
    fail(activityResult.error); fail(newsResult.error); fail(eventResult.error); fail(homepageResult.error); fail(aboutResult.error); fail(contactResult.error); fail(socialResult.error);
    const activityIds = (activityResult.data ?? []).map((row: any) => row.id);
    const eventIds = (eventResult.data ?? []).map((row: any) => row.id);
    const { data: counts, error: countError } = await supabase.rpc('get_public_registration_counts', {
      p_activity_ids: activityIds,
      p_event_ids: eventIds,
    });
    fail(countError);
    const activityCounts = new Map<string, number>();
    const eventCounts = new Map<string, number>();
    (counts ?? []).forEach((item: any) => {
      (item.kind === 'activity' ? activityCounts : eventCounts).set(item.entity_id, Number(item.registration_count));
    });
    return {
      activities: (activityResult.data ?? []).map((row: any) => mapActivity(row, activityCounts.get(row.id) ?? 0)),
      news: (newsResult.data ?? []).map(mapNews),
      events: (eventResult.data ?? []).map((row: any) => mapEvent(row, eventCounts.get(row.id) ?? 0)),
      homepage: normalizeHomepageSettings(homepageResult.data?.value),
      aboutPage: normalizeAboutPageSettings(aboutResult.data?.value),
      contactPage: normalizeContactPageSettings(contactResult.data?.value),
      socialLinks: normalizeSocialLinksSettings(socialResult.data?.value),
    };
  },

  async loadMyNewsSubmissions() {
    const { data, error } = await supabase.rpc('get_my_news_submissions');
    fail(error);
    return (data ?? []).map((row: any) => ({
      id: row.id, title: row.title, status: row.status,
      createdAt: row.created_at, reviewNotes: row.review_notes || '',
    }));
  },

  async loadStaff() {
    const currentPermissions = await permissionsForCurrentUser();
    const currentUserId = await getCurrentUserId();
    const canReviewActivities = currentPermissions.includes('manage_activities') || currentPermissions.includes('review_activities');
    const canReviewNews = currentPermissions.includes('manage_content') || currentPermissions.includes('review_content');
    const canReviewOrganizers = currentPermissions.includes('manage_governance');
    const [registrationResult, eventRegistrationResult, profileResult, membershipResult, applicationResult, contactResult, eventResult, responsibilityResult, assignmentResult, committeeResult, committeeMemberResult, committeeApplicationResult, pendingActivityResult, pendingNewsResult, organizerApplicationResult, managedActivityResult] = await Promise.all([
      supabase.from('activity_registrations')
        .select('id,activity_id,profile_id,status,registered_at,applicant_name,applicant_phone,applicant_age,applicant_gender,applicant_email,education_stage,interests,notes,activities(title),profiles(full_name,phone,avatar_url)')
        .neq('status', 'cancelled')
        .order('registered_at', { ascending: false }),
      supabase.from('event_registrations')
        .select('id,event_id,profile_id,status,registered_at,full_name,phone,email,events(title),profiles(full_name,phone)')
        .neq('status', 'cancelled')
        .order('registered_at', { ascending: false }),
      supabase.from('profiles')
        .select('id,full_name,phone,bio,avatar_url,membership_status,membership_number,created_at')
        .in('membership_status', ['approved', 'suspended'])
        .order('created_at', { ascending: false }),
      supabase.from('membership_requests')
        .select('profile_id,applicant_email,applicant_age,applicant_gender,applicant_committee,created_at')
        .order('created_at', { ascending: false }),
      supabase.from('membership_requests')
        .select('id,profile_id,motivation,status,created_at,applicant_email,applicant_phone,applicant_age,applicant_gender,applicant_committee,profiles:profiles!membership_requests_profile_id_fkey(full_name,phone,avatar_url)')
        .order('created_at', { ascending: false }),
      supabase.from('contact_submissions')
        .select('id,profile_id,name,email,subject,message,status,created_at')
        .order('created_at', { ascending: false }),
      supabase.from('events').select('*').order('starts_at', { ascending: true }),
      supabase.from('responsibilities').select('id,code,name,description,permissions,is_active').eq('is_active', true).order('name'),
      supabase.from('profile_responsibilities').select('id,profile_id,responsibility_id,assigned_at,ends_at,profiles:profiles!profile_responsibilities_profile_id_fkey(full_name,membership_status),responsibilities(id,code,name,permissions,is_active)').order('assigned_at', { ascending: false }),
      supabase.from('committees').select('id,name,description,is_active').order('created_at', { ascending: true }),
      supabase.from('committee_members').select('id,committee_id,profile_id,committee_role,joined_at,committees(name),profiles(full_name,phone,avatar_url)').is('left_at', null).order('joined_at', { ascending: false }),
      canReviewOrganizers ? supabase.from('committee_applications').select('id,committee_id,profile_id,motivation,status,admin_notes,created_at,profiles:profiles!committee_applications_profile_id_fkey(full_name),committees(name)').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canReviewActivities ? supabase.from('activities').select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').eq('status', 'pending').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canReviewNews ? supabase.from('news').select('id,title,excerpt,content,cover_image_url,status,created_by,published_at,created_at,updated_at,category,location,news_date').eq('status', 'pending').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canReviewOrganizers ? supabase.from('organizer_requests').select('id,profile_id,motivation,status,created_at,profiles:profiles!organizer_requests_profile_id_fkey(full_name,phone)').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      canReviewActivities
        ? supabase.from('activities').select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').order('created_at', { ascending: false })
        : currentPermissions.includes('submit_activity')
          ? supabase.from('activities').select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').eq('supervisor_id', currentUserId).order('created_at', { ascending: false })
          : Promise.resolve({ data: [], error: null }),
    ]);
    fail(registrationResult.error);
    fail(eventRegistrationResult.error);
    fail(profileResult.error);
    fail(membershipResult.error);
    fail(applicationResult.error);
    fail(contactResult.error);
    fail(eventResult.error);
    fail(responsibilityResult.error);
    fail(assignmentResult.error);
    fail(committeeResult.error);
    fail(committeeMemberResult.error);
    if (canReviewOrganizers) fail(committeeApplicationResult.error);
    if (canReviewActivities) fail(pendingActivityResult.error);
    if (canReviewActivities || currentPermissions.includes('submit_activity')) fail(managedActivityResult.error);
    if (canReviewNews) fail(pendingNewsResult.error);
    if (canReviewOrganizers) fail(organizerApplicationResult.error);
    // RLS may legitimately return an empty member list for users without member-management access.
    // Actual query failures are surfaced above instead of being disguised as an empty list.
    const membershipRows = membershipResult.data ?? [];
    const latestApplication = new Map<string, any>();
    membershipRows.forEach((row: any) => { if (!latestApplication.has(row.profile_id)) latestApplication.set(row.profile_id, row); });
    // Membership administration must include every approved/suspended account,
    // including users who also hold the activity-organizer responsibility.
    // Keep the organizer label for clarity, but do not exclude them from membership controls.
    const activeOrganizerIds = new Set((assignmentResult.data ?? [])
      .filter((row: any) => row.responsibilities?.code === 'activity_organizer'
        && row.responsibilities?.is_active
        && (!row.ends_at || new Date(row.ends_at).getTime() > Date.now()))
      .map((row: any) => row.profile_id));
    const members: ClubMemberRecord[] = (profileResult.data ?? []).map((row: any) => {
      const application = latestApplication.get(row.id);
      const email = application?.applicant_email || '';
      return {
        id: row.id,
        name: bilingual(row.full_name),
        email,
        role: activeOrganizerIds.has(row.id) ? 'supervisor' : 'member',
        committee: bilingual(relationOne((committeeMemberResult.data ?? []).find((assignment: any) => assignment.profile_id === row.id)?.committees)?.name || application?.applicant_committee || 'لم تُسند لجنة بعد'),
        joinedDate: dateOnly(row.created_at),
        membershipNumber: row.membership_number || undefined,
        status: row.membership_status === 'suspended' ? 'suspended' : 'active',
        gender: application?.applicant_gender === 'female' ? 'female' : 'male',
        age: application?.applicant_age || undefined,
        phone: row.phone || undefined,
        bio: row.bio || undefined,
        avatarDataUrl: row.avatar_url || undefined,
      };
    });
    const applications: MembershipApplication[] = (applicationResult.data ?? []).map((row: any) => ({
      id: row.id, profileId: row.profile_id, fullName: row.profiles?.full_name || 'عضو جديد',
      email: row.applicant_email || '', phone: row.applicant_phone || undefined,
      age: row.applicant_age || undefined, gender: row.applicant_gender || undefined,
      committee: row.applicant_committee || undefined, motivation: row.motivation || '',
      status: row.status, createdAt: row.created_at,
    }));
    const organizerApplications: OrganizerApplication[] = (organizerApplicationResult.data ?? []).map((row: any) => ({
      id: row.id, profileId: row.profile_id, fullName: row.profiles?.full_name || 'عضو جديد',
      phone: row.profiles?.phone || undefined, motivation: row.motivation || '',
      status: row.status, createdAt: row.created_at,
    }));
    const contacts: AdminContactSubmission[] = (contactResult.data ?? []).map((row: any) => ({
      id: row.id, name: row.name, email: row.email, subject: row.subject, message: row.message,
      submittedAt: row.created_at, status: row.status,
    }));
    const responsibilities: ClubResponsibility[] = (responsibilityResult.data ?? []).map((row: any) => ({
      id: row.id, code: row.code, name: row.name, description: row.description || undefined,
      permissions: row.permissions || [], isActive: Boolean(row.is_active),
    }));
    const responsibilityAssignments: ResponsibilityAssignment[] = (assignmentResult.data ?? []).map((row: any) => ({
      id: row.id, profileId: row.profile_id, profileName: row.profiles?.full_name || 'حساب غير مكتمل',
      responsibilityId: row.responsibility_id, responsibilityName: row.responsibilities?.name || 'مسؤولية غير متاحة',
      responsibilityCode: row.responsibilities?.code || '', permissions: row.responsibilities?.permissions || [],
      assignedAt: row.assigned_at, endsAt: row.ends_at || undefined, responsibilityIsActive: row.responsibilities?.is_active !== false, membershipStatus: row.profiles?.membership_status || undefined,
    }));
    const committeeMembers: CommitteeMemberAssignment[] = (committeeMemberResult.data ?? []).map((row: any) => ({
      id: row.id, committeeId: row.committee_id, committeeName: relationOne(row.committees)?.name || 'لجنة غير معروفة',
      profileId: row.profile_id, profileName: row.profiles?.full_name || 'حساب غير مكتمل',
      role: row.committee_role, joinedAt: row.joined_at,
    }));
    const committees: ClubCommittee[] = (committeeResult.data ?? []).map((row: any) => ({
      id: row.id, name: row.name, description: row.description || undefined, isActive: Boolean(row.is_active),
      activeMemberCount: committeeMembers.filter((item) => item.committeeId === row.id).length,
    }));
    const committeeApplications: CommitteeApplication[] = (committeeApplicationResult.data ?? []).map((row: any) => ({
      id: row.id, committeeId: row.committee_id, committeeName: relationOne(row.committees)?.name || 'لجنة غير معروفة',
      profileId: row.profile_id, fullName: row.profiles?.full_name || 'عضو النادي',
      motivation: row.motivation, status: row.status, adminNotes: row.admin_notes || undefined, createdAt: row.created_at,
    }));
    return {
      requests: (registrationResult.data ?? []).map(mapActivityRegistration),
      eventRequests: (eventRegistrationResult.data ?? []).map(mapEventRegistration),
      members, applications, organizerApplications, committeeApplications, contacts, responsibilities, responsibilityAssignments, committees, committeeMembers,
      events: (eventResult.data ?? []).map((row: any) => mapEvent(row)),
      managedActivities: (managedActivityResult.data ?? []).map((row: any) => mapActivity(row)),
      pendingActivities: (pendingActivityResult.error ? [] : pendingActivityResult.data ?? []).map((row: any): PendingActivityReview => ({ id: row.id, activity: mapActivity(row), createdAt: row.created_at })),
      pendingNews: (pendingNewsResult.error ? [] : pendingNewsResult.data ?? []).map((row: any): PendingNewsReview => ({ id: row.id, article: mapNews(row), createdAt: row.created_at })),
    };
  },

  async loadGovernance() {
    const [responsibilityResult, assignmentResult, committeeResult, committeeMemberResult] = await Promise.all([
      supabase.from('responsibilities').select('id,code,name,description,permissions,is_active').eq('is_active', true).order('name'),
      supabase.from('profile_responsibilities')
        .select('id,profile_id,responsibility_id,assigned_at,ends_at,profiles:profiles!profile_responsibilities_profile_id_fkey(full_name,membership_status),responsibilities(id,code,name,permissions,is_active)')
        .order('assigned_at', { ascending: false }),
      supabase.from('committees').select('id,name,description,is_active').order('created_at', { ascending: true }),
      supabase.from('committee_members')
        .select('id,committee_id,profile_id,committee_role,joined_at,committees(name),profiles(full_name,phone,avatar_url)')
        .is('left_at', null).order('joined_at', { ascending: false }),
    ]);
    fail(responsibilityResult.error);
    fail(assignmentResult.error);
    fail(committeeResult.error);
    fail(committeeMemberResult.error);

    const responsibilities: ClubResponsibility[] = (responsibilityResult.data ?? []).map((row: any) => ({
      id: row.id, code: row.code, name: row.name, description: row.description || undefined,
      permissions: row.permissions || [], isActive: Boolean(row.is_active),
    }));
    const responsibilityAssignments: ResponsibilityAssignment[] = (assignmentResult.data ?? []).map((row: any) => ({
      id: row.id, profileId: row.profile_id, profileName: row.profiles?.full_name || 'حساب غير مكتمل',
      responsibilityId: row.responsibility_id, responsibilityName: row.responsibilities?.name || 'مسؤولية غير متاحة',
      responsibilityCode: row.responsibilities?.code || '', permissions: row.responsibilities?.permissions || [],
      assignedAt: row.assigned_at, endsAt: row.ends_at || undefined, responsibilityIsActive: row.responsibilities?.is_active !== false, membershipStatus: row.profiles?.membership_status || undefined,
    }));
    const committeeMembers: CommitteeMemberAssignment[] = (committeeMemberResult.data ?? []).map((row: any) => ({
      id: row.id, committeeId: row.committee_id, committeeName: relationOne(row.committees)?.name || 'لجنة غير معروفة',
      profileId: row.profile_id, profileName: row.profiles?.full_name || 'حساب غير مكتمل',
      role: row.committee_role, joinedAt: row.joined_at,
    }));
    const committees: ClubCommittee[] = (committeeResult.data ?? []).map((row: any) => ({
      id: row.id, name: row.name, description: row.description || undefined, isActive: Boolean(row.is_active),
      activeMemberCount: committeeMembers.filter((item) => item.committeeId === row.id).length,
    }));
    return { responsibilities, responsibilityAssignments, committees, committeeMembers };
  },

  async loadAvailableCommittees(): Promise<ClubCommittee[]> {
    const { data, error } = await supabase.from('committees').select('id,name,description,is_active').eq('is_active', true).order('name');
    fail(error);
    return (data ?? []).map((row: any) => ({ id: row.id, name: row.name, description: row.description || undefined, isActive: true, activeMemberCount: 0 }));
  },

  async loadMyCommitteeApplications(): Promise<CommitteeApplication[]> {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('committee_applications')
      .select('id,committee_id,profile_id,motivation,status,admin_notes,created_at,committees(name),profiles:profiles!committee_applications_profile_id_fkey(full_name)')
      .eq('profile_id', userId).order('created_at', { ascending: false });
    fail(error);
    return (data ?? []).map((row: any) => ({
      id: row.id, committeeId: row.committee_id, committeeName: relationOne(row.committees)?.name || 'لجنة غير معروفة',
      profileId: row.profile_id, fullName: row.profiles?.full_name || '', motivation: row.motivation,
      status: row.status, adminNotes: row.admin_notes || undefined, createdAt: row.created_at,
    }));
  },

  async loadMyCommitteeMemberships(): Promise<string[]> {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('committee_members').select('committee_id')
      .eq('profile_id', userId).is('left_at', null);
    fail(error);
    return [...new Set<string>((data ?? []).map((row: any) => String(row.committee_id)))];
  },

  async requestCommitteeMembership(committeeId: string, motivation: string): Promise<void> {
    const clean = motivation.trim();
    if (clean.length < 20 || clean.length > 2000) throw new Error('يجب أن تتراوح دوافع طلب اللجنة بين 20 و2000 حرف.');
    const { error } = await supabase.rpc('request_committee_membership', { p_committee_id: committeeId, p_motivation: clean });
    fail(error);
  },

  async reviewCommitteeApplication(id: string, status: 'approved' | 'rejected', adminNotes = ''): Promise<void> {
    const { error } = await supabase.rpc('review_committee_application', { p_request_id: id, p_status: status, p_admin_notes: adminNotes.trim() || null });
    fail(error);
  },

  async loadMyRegistrations() {
    const userId = await getCurrentUserId();
    const [activities, events] = await Promise.all([
      supabase.from('activity_registrations')
        .select('id,activity_id,profile_id,status,registered_at,applicant_name,applicant_phone,applicant_age,applicant_gender,applicant_email,education_stage,interests,notes,activities(title),profiles(full_name,phone,avatar_url)')
        .eq('profile_id', userId)
        .neq('status', 'cancelled')
        .order('registered_at', { ascending: false }),
      supabase.from('event_registrations')
        .select('id,event_id,status,registered_at,events(title)')
        .eq('profile_id', userId)
        .in('status', ['pending', 'registered', 'attended', 'rejected'])
        .order('registered_at', { ascending: false }),
    ]);
    fail(activities.error); fail(events.error);
    return {
      activityIds: [...new Set((activities.data ?? []).filter((row: any) => ['pending', 'waitlisted', 'registered', 'attended'].includes(row.status)).map((row: any) => row.activity_id))] as string[],
      eventIds: [...new Set((events.data ?? []).filter((row: any) => ['pending', 'registered', 'attended'].includes(row.status)).map((row: any) => row.event_id))] as string[],
      eventRegistrations: (events.data ?? []).map((row: any): UserEventRegistration => ({
        id: row.id, eventId: row.event_id, eventTitle: bilingual(row.events?.title || 'فعالية النادي'),
        registeredAt: row.registered_at, status: row.status,
      })),
      requests: (activities.data ?? []).map(mapActivityRegistration),
    };
  },

  async createCommittee(name: string, description: string) {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('committees')
      .insert({ name: name.trim(), description: description.trim() || null, created_by: userId, is_active: true })
      .select('id').single();
    fail(error);
    if (!data) throw new Error('تعذر إنشاء اللجنة أو لم تُرجع قاعدة البيانات معرّفها.');
    return data.id as string;
  },

  async updateCommittee(id: string, values: { name: string; description: string; isActive: boolean }) {
    const { data, error } = await supabase.from('committees').update({
      name: values.name.trim(), description: values.description.trim() || null, is_active: values.isActive,
    }).eq('id', id).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('لم يتم تحديث اللجنة. ربما لم تعد موجودة أو لا تملك صلاحية تعديلها.');
  },

  async addCommitteeMember(committeeId: string, profileId: string, role: string) {
    // Fail early with a useful message; the database trigger repeats these checks
    // atomically so direct API calls cannot bypass the membership/committee rules.
    const [{ data: target, error: targetError }, { data: committee, error: committeeError }] = await Promise.all([
      supabase.from('profiles').select('membership_status').eq('id', profileId).maybeSingle(),
      supabase.from('committees').select('is_active').eq('id', committeeId).maybeSingle(),
    ]);
    fail(targetError); fail(committeeError);
    if (!target || target.membership_status !== 'approved') {
      throw new Error('يجب أن تكون عضوية الحساب معتمدة قبل إضافته إلى لجنة.');
    }
    if (!committee || !committee.is_active) {
      throw new Error('لا يمكن إضافة أعضاء إلى لجنة غير موجودة أو غير نشطة.');
    }
    // Database CHECK constraint accepts only canonical values: head/member.
    // Normalize at the repository boundary to protect inserts from localized UI labels.
    const committeeRole = role === 'head' ? 'head' : 'member';
    const { data: existing, error: existingError } = await supabase.from('committee_members')
      .select('id').eq('committee_id', committeeId).eq('profile_id', profileId).is('left_at', null).maybeSingle();
    fail(existingError);
    if (existing) throw new Error('هذا العضو منضم إلى اللجنة بالفعل.');
    const { error } = await supabase.from('committee_members').insert({
      committee_id: committeeId, profile_id: profileId, committee_role: committeeRole,
    });
    fail(error);
  },

  async removeCommitteeMember(assignmentId: string) {
    const { data, error } = await supabase.from('committee_members').update({ left_at: new Date().toISOString() })
      .eq('id', assignmentId).is('left_at', null).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر إنهاء عضوية اللجنة؛ ربما أُنهيت مسبقاً أو لا تملك الصلاحية.');
  },

  async assignResponsibility(profileId: string, responsibilityId: string) {
    const userId = await getCurrentUserId();
    const [{ data: target, error: targetError }, { data: responsibility, error: responsibilityError }] = await Promise.all([
      supabase.from('profiles').select('membership_status').eq('id', profileId).maybeSingle(),
      supabase.from('responsibilities').select('code,is_active').eq('id', responsibilityId).maybeSingle(),
    ]);
    fail(targetError); fail(responsibilityError);
    if (!target || !responsibility || !responsibility.is_active) throw new Error('الحساب أو المسؤولية غير موجودة أو غير مفعّلة.');
    if (target.membership_status !== 'approved' && !(target.membership_status === 'pending' && responsibility.code === 'club_director')) {
      throw new Error('لا يمكن إسناد مسؤولية إلا لحساب ذي عضوية معتمدة. يُستثنى مدير النادي عند تهيئة الإدارة الأولية.');
    }
    const { data: existing, error: existingError } = await supabase.from('profile_responsibilities')
      .select('id').eq('profile_id', profileId).eq('responsibility_id', responsibilityId).or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`).maybeSingle();
    fail(existingError);
    if (existing) throw new Error('هذه المسؤولية مسندة لهذا العضو بالفعل.');
    const { data, error } = await supabase.from('profile_responsibilities')
      .insert({ profile_id: profileId, responsibility_id: responsibilityId, assigned_by: userId })
      .select('id').single();
    fail(error);
    if (!data) throw new Error('تعذر إسناد المسؤولية أو لم تُرجع قاعدة البيانات معرّف التكليف.');
    return data.id as string;
  },

  async endResponsibilityAssignment(assignmentId: string) {
    const { data, error } = await supabase.from('profile_responsibilities')
      .update({ ends_at: new Date().toISOString() }).eq('id', assignmentId).or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`)
      .select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر إنهاء التكليف؛ ربما أُنهي مسبقاً أو لا تملك الصلاحية.');
  },

  async reviewActivity(id: string, status: 'published' | 'rejected') {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('activities').update({ status, reviewed_by: userId, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', id).eq('status', 'pending').select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('لم يعد طلب النشاط معلقاً أو لا تملك صلاحية مراجعته.');
  },

  async reviewNews(id: string, status: 'published' | 'rejected') {
    const userId = await getCurrentUserId();
    const now = new Date().toISOString();
    const { data, error } = await supabase.from('news').update({ status, reviewed_by: userId, reviewed_at: now, published_at: status === 'published' ? now : null, updated_at: now }).eq('id', id).eq('status', 'pending').select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('لم يعد الخبر معلقاً أو لا تملك صلاحية مراجعته.');
  },

  async createActivity(draft: Omit<ClubActivity, 'id' | 'participantsCount'>) {
    const userId = await getCurrentUserId();
    const permissions = await permissionsForCurrentUser();
    const canManageActivities = permissions.includes('manage_activities');
    if (canManageActivities && !draft.supervisorId) {
      throw new Error('يجب اختيار منظم نشاط معيّن قبل حفظ النشاط.');
    }
    const assignedSupervisorId = canManageActivities ? draft.supervisorId! : userId;
    if (canManageActivities && draft.supervisorId) {
      await assertActiveApprovedOrganizer(draft.supervisorId);
    }
    const rawDates = draft.dateRange.split(' - ');
    const start = rawDates[0]?.replace(/\//g, '-');
    const end = (rawDates[1] || rawDates[0])?.replace(/\//g, '-');
    assertNonnegativeCapacity(draft.capacity);
    assertDateRange(start ? `${start}T09:00:00` : null, end ? `${end}T17:00:00` : null);
    const { data, error } = await supabase.from('activities').insert({
      title: draft.title.ar,
      description: draft.description.ar,
      content_type: draft.contentType === 'initiative' ? 'initiative' : 'activity',
      category: draft.category,
      location: draft.location.ar,
      starts_at: start && /^\d{4}-\d{2}-\d{2}$/.test(start) ? new Date(`${start}T09:00:00`).toISOString() : null,
      ends_at: end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? new Date(`${end}T17:00:00`).toISOString() : null,
      cover_image_url: draft.image || null,
      capacity: draft.capacity,
      age_group: draft.ageGroup?.ar || null,
      supervisor_name: draft.supervisor.ar || null,
      supervisor_id: assignedSupervisorId,
      status: 'pending',
      created_by: userId,
    }).select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').single();
    fail(error);
    if (!data) throw new Error('لم تُرجع قاعدة البيانات النشاط الذي تم إنشاؤه.');
    return { activity: mapActivity(data, 0), published: data.status === 'published' };
  },

  async updateActivity(id: string, draft: Omit<ClubActivity, 'id' | 'participantsCount'> & { image?: string }) {
    if (draft.supervisorId) {
      const permissions = await permissionsForCurrentUser();
      if (!permissions.includes('manage_activities')) throw new Error('تغيير منظم النشاط يتطلب صلاحية إدارة الأنشطة.');
      await assertActiveApprovedOrganizer(draft.supervisorId);
    }
    const rawDates = draft.dateRange.split(' - ');
    const start = rawDates[0]?.replace(/\//g, '-');
    const end = (rawDates[1] || rawDates[0])?.replace(/\//g, '-');
    assertNonnegativeCapacity(draft.capacity);
    assertDateRange(start ? `${start}T09:00:00` : null, end ? `${end}T17:00:00` : null);
    const { data, error } = await supabase.from('activities').update({
      title: draft.title.ar, description: draft.description.ar, content_type: draft.contentType === 'initiative' ? 'initiative' : 'activity', category: draft.category,
      location: draft.location.ar,
      starts_at: start && /^\d{4}-\d{2}-\d{2}$/.test(start) ? new Date(`${start}T09:00:00`).toISOString() : null,
      ends_at: end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? new Date(`${end}T17:00:00`).toISOString() : null,
      capacity: draft.capacity, age_group: draft.ageGroup?.ar || null, supervisor_name: draft.supervisor.ar || null,
      ...(draft.supervisorId ? { supervisor_id: draft.supervisorId } : {}),
      ...(draft.image ? { cover_image_url: draft.image } : {}), updated_at: new Date().toISOString(),
    }).eq('id', id).select('id,title,description,location,starts_at,ends_at,cover_image_url,status,created_by,created_at,updated_at,category,capacity,age_group,supervisor_name,supervisor_id,content_type').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر تعديل النشاط؛ تحقق من وجوده وصلاحياتك.');
    return mapActivity(data, 0);
  },

  async deleteActivity(id: string) {
    const { count, error: countError } = await supabase.from('activity_registrations').select('id', { count: 'exact', head: true }).eq('activity_id', id);
    fail(countError);
    if ((count ?? 0) > 0) throw new Error('لا يمكن حذف نشاط لديه تسجيلات؛ غيّر حالته إلى منتهٍ أو ملغى للحفاظ على سجل المشاركين.');
    const { data, error } = await supabase.from('activities').delete().eq('id', id).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر حذف النشاط؛ ربما لا تملك الصلاحية أو أنه غير موجود.');
  },

  async uploadClubImage(file: File, folder: 'news' | 'activities' | 'events' | 'homepage' | 'gallery' = 'events') {
    const userId = await getCurrentUserId();
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) throw new Error('صيغة الصورة يجب أن تكون JPG أو PNG أو WEBP.');
    if (file.size > 5 * 1024 * 1024) throw new Error('حجم الصورة يتجاوز الحد المسموح (5 ميغابايت).');
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${userId}/${folder}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from('club-media').upload(path, file, {
      cacheControl: '3600', contentType: file.type, upsert: false,
    });
    fail(error);
    const { data } = supabase.storage.from('club-media').getPublicUrl(path);
    return data.publicUrl;
  },

  async createEvent(draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; image?: string }) {
    const userId = await getCurrentUserId();
    const permissions = await permissionsForCurrentUser();
    if (!permissions.includes('manage_activities')) {
      throw new Error('إنشاء الفعاليات يتطلب صلاحية إدارة الأنشطة. يمكنك طلب منحك هذه الصلاحية من مدير النادي.');
    }
    if (!draft.startsAt || !Number.isFinite(new Date(draft.startsAt).getTime())) throw new Error('تاريخ بداية الفعالية مطلوب ويجب أن يكون صالحاً.');
    assertNonnegativeCapacity(draft.capacity);
    assertDateRange(draft.startsAt, draft.endsAt);
    const { data, error } = await supabase.from('events').insert({
      title: draft.title.trim(), description: draft.description.trim(), category: draft.category.trim() || 'عام',
      location: draft.location.trim(), starts_at: new Date(draft.startsAt).toISOString(),
      ends_at: draft.endsAt ? new Date(draft.endsAt).toISOString() : null,
      capacity: draft.capacity, age_group: draft.ageGroup || null, supervisor_name: draft.supervisor || null, cover_image_url: draft.image || null,
      status: 'published', created_by: userId,
    }).select('*').single();
    fail(error);
    return mapEvent(data, 0);
  },

  async updateEvent(id: string, draft: { title: string; description: string; category: string; location: string; startsAt: string; endsAt?: string; capacity: number; ageGroup?: string; supervisor?: string; image?: string }) {
    if (!draft.startsAt || !Number.isFinite(new Date(draft.startsAt).getTime())) throw new Error('تاريخ بداية الفعالية مطلوب ويجب أن يكون صالحاً.');
    assertNonnegativeCapacity(draft.capacity);
    assertDateRange(draft.startsAt, draft.endsAt);
    const { data, error } = await supabase.from('events').update({
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category.trim() || 'عام',
      location: draft.location.trim(),
      starts_at: new Date(draft.startsAt).toISOString(),
      ends_at: draft.endsAt ? new Date(draft.endsAt).toISOString() : null,
      capacity: draft.capacity, age_group: draft.ageGroup || null, supervisor_name: draft.supervisor || null,
      ...(draft.image ? { cover_image_url: draft.image } : {}),
      updated_at: new Date().toISOString(),
    }).eq('id', id).select('*').single();
    fail(error);
    return mapEvent(data, 0);
  },

  async updateEventStatus(id: string, status: 'published' | 'cancelled' | 'completed' | 'draft') {
    const { data, error } = await supabase.from('events')
      .update({ status, updated_at: new Date().toISOString() }).eq('id', id)
      .select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('لم يتم تحديث الفعالية. تحقق من وجودها وصلاحياتك.');
  },

  async deleteEvent(id: string) {
    const { count, error: countError } = await supabase.from('event_registrations').select('id', { count: 'exact', head: true }).eq('event_id', id);
    fail(countError);
    if ((count ?? 0) > 0) throw new Error('لا يمكن حذف فعالية لديها تسجيلات؛ ألغها أو أنهها للحفاظ على سجل المشاركين.');
    const { data, error } = await supabase.from('events').delete().eq('id', id).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر حذف الفعالية؛ تحقق من وجودها وصلاحياتك.');
  },

  async updateNews(id: string, draft: Omit<NewsArticle, 'id'> & { image?: string }) {
    const content = draft.body.map((part) => part.ar).join('\n\n') || draft.summary.ar;
    const { data, error } = await supabase.from('news').update({
      title: draft.title.ar, excerpt: draft.summary.ar, content, category: draft.category, location: draft.location?.ar || null, news_date: draft.publishedDate || null,
      ...(draft.image ? { cover_image_url: draft.image } : {}), updated_at: new Date().toISOString(),
    }).eq('id', id).select('id,title,excerpt,content,cover_image_url,status,created_by,published_at,created_at,updated_at,category,location,news_date').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر تعديل الخبر؛ تحقق من وجوده وصلاحياتك.');
    return mapNews(data);
  },

  async deleteNews(id: string) {
    const { data, error } = await supabase.from('news').delete().eq('id', id).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('تعذر حذف الخبر؛ ربما لا تملك الصلاحية أو أنه غير موجود.');
  },

  async createNews(draft: Omit<NewsArticle, 'id'>) {
    const userId = await getCurrentUserId();
    const permissions = await permissionsForCurrentUser();
    const canManage = permissions.includes('manage_content');
    const canSubmit = permissions.includes('submit_content');
    if (!canManage && !canSubmit) throw new Error('ليس لديك صلاحية إرسال المحتوى أو نشره.');
    const published = canManage;
    const content = draft.body.map((part) => part.ar).join('\n\n') || draft.summary.ar;
    const { data, error } = await supabase.from('news').insert({
      title: draft.title.ar,
      excerpt: draft.summary.ar,
      content,
      cover_image_url: draft.image || null,
      category: draft.category,
      status: published ? 'published' : 'pending',
      published_at: published ? new Date().toISOString() : null,
      news_date: draft.publishedDate || null,
      location: draft.location?.ar || null,
      created_by: userId,
    }).select('id,title,excerpt,content,cover_image_url,status,created_by,published_at,created_at,updated_at,category,location,news_date').single();
    fail(error);
    if (!data) throw new Error('لم تُرجع قاعدة البيانات الخبر الذي تم إنشاؤه.');
    return { article: mapNews(data), published: data.status === 'published' };
  },

  async createEnrollment(activity: ClubActivity, details: {
    fullName?: string; age?: string; phone?: string; email?: string; gender?: 'male' | 'female';
    educationStage?: string; interests?: string; notes?: string; avatarDataUrl?: string;
  }): Promise<EnrollmentRequest | null> {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    fail(authError);
    const userId = authData.user?.id;
    if (!userId) {
      const { data: guestRegistrationId, error: guestError } = await supabase.rpc('register_guest_for_activity', {
        p_activity_id: activity.id, p_full_name: details.fullName?.trim() || '',
        p_phone: details.phone?.trim() || '', p_email: details.email?.trim() || '',
        p_age: details.age || null, p_gender: details.gender || null,
        p_education_stage: details.educationStage || null, p_interests: details.interests || null,
        p_notes: details.notes || null,
      });
      fail(guestError);
      return { id: String(guestRegistrationId), applicantName: bilingual(details.fullName || 'مشارك'),
        activityId: activity.id, activityTitle: activity.title, date: new Date().toISOString().slice(0,10),
        status: 'pending', gender: details.gender === 'female' ? 'female' : 'male', age: details.age,
        email: details.email, phone: details.phone };
    }

    // Commit the authoritative registration first. Profile/photo updates are secondary and
    // must never turn a successful registration into a reported registration failure.
    const { error } = await supabase.rpc('register_for_activity', {
      p_activity_id: activity.id,
      p_applicant_age: details.age ?? null,
      p_applicant_gender: details.gender ?? null,
      p_applicant_email: details.email ?? null,
      p_education_stage: details.educationStage ?? null,
      p_interests: details.interests ?? null,
      p_notes: details.notes ?? null,
    });
    fail(error);

    try {
      let avatarUrl: string | undefined;
      if (details.avatarDataUrl) {
        const match = details.avatarDataUrl.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
        if (!match) throw new Error('صورة الملف الشخصي غير صالحة.');
        const mimeType = match[1] === 'png' ? 'image/png' : match[1] === 'webp' ? 'image/webp' : 'image/jpeg';
        const binary = atob(match[2]);
        const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
          const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
        const path = `${userId}/avatars/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('club-media').upload(path, new Blob([bytes], { type: mimeType }), {
          cacheControl: '3600', contentType: mimeType, upsert: false,
        });
        fail(uploadError);
        avatarUrl = supabase.storage.from('club-media').getPublicUrl(path).data.publicUrl;
      }
      const profileUpdate: Record<string, string | null> = {};
      if (details.fullName?.trim()) profileUpdate.full_name = details.fullName.trim();
      if (details.phone?.trim()) profileUpdate.phone = details.phone.trim();
      if (avatarUrl) profileUpdate.avatar_url = avatarUrl;
      if (Object.keys(profileUpdate).length) {
        const { error: profileError } = await supabase.from('profiles').update(profileUpdate).eq('id', userId);
        fail(profileError);
      }
    } catch (profileError) {
      // Registration is already committed; leave profile enrichment for a later edit.
      console.warn('Activity registration succeeded, but profile details could not be updated.', profileError);
    }

    try {
      const { data: row, error: rowError } = await supabase.from('activity_registrations')
        .select('id,activity_id,profile_id,status,registered_at,applicant_name,applicant_phone,applicant_age,applicant_gender,applicant_email,education_stage,interests,notes,activities(title),profiles(full_name,phone,avatar_url)')
        .eq('activity_id', activity.id).eq('profile_id', userId).maybeSingle();
      fail(rowError);
      return row ? mapActivityRegistration(row) : null;
    } catch (readError) {
      console.warn('Activity registration succeeded, but its confirmation details could not be reloaded.', readError);
      return null;
    }
  },

  async issueActivityCertificate(registrationId: string): Promise<ActivityCertificateData> {
    const { data, error } = await supabase.rpc('issue_activity_certificate', { p_registration_id: registrationId });
    fail(error);
    if (!data || typeof data !== 'object') throw new Error('تعذر إصدار الشهادة.');
    return {
      certificateNumber: String((data as any).certificate_number || ''),
      issuedAt: String((data as any).issued_at || new Date().toISOString()),
      recipientName: String((data as any).recipient_name || ''),
      activityTitle: String((data as any).activity_title || ''),
      activityDate: (data as any).activity_date ? String((data as any).activity_date) : undefined,
    };
  },

  async updateRequestStatus(id: string, status: RequestStatus) {
    const { error } = await supabase.rpc('review_activity_registration', {
      p_registration_id: id,
      p_status: status === 'approved' ? 'approved' : 'rejected',
    });
    fail(error);
  },

  async updateEventRequestStatus(id: string, status: RequestStatus) {
    const { error } = await supabase.rpc('review_event_registration', {
      p_registration_id: id,
      p_status: status === 'approved' ? 'approved' : 'rejected',
    });
    fail(error);
  },

  async createMember(draft: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'>) {
    // An account cannot be manufactured from a browser client. This action approves an existing
    // membership application that belongs to an already registered Auth user.
    const { data: request, error: requestError } = await supabase.from('membership_requests')
      .select('id,profile_id,applicant_email')
      .ilike('applicant_email', draft.email.trim())
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    fail(requestError);
    if (!request) throw new Error('لا يوجد طلب عضوية معلّق بهذا البريد. يجب على صاحب الحساب إرسال طلب عضوية أولاً.');
    const { error: reviewError } = await supabase.rpc('review_membership_request', {
      p_request_id: request.id,
      p_status: 'approved',
    });
    fail(reviewError);
    const { data: profile, error: profileError } = await supabase.from('profiles')
      .select('id,full_name,phone,bio,avatar_url,created_at')
      .eq('id', request.profile_id).single();
    fail(profileError);
    if (!profile) throw new Error('تم اعتماد الطلب لكن تعذر تحميل ملف العضو.');
    return {
      id: profile.id,
      name: bilingual(profile.full_name),
      email: request.applicant_email || draft.email,
      role: 'member' as const,
      committee: bilingual(draft.committee.ar),
      joinedDate: dateOnly(profile.created_at),
      status: 'active' as const,
      gender: draft.gender,
      age: draft.age,
      phone: profile.phone || undefined,
      bio: profile.bio || undefined,
      avatarDataUrl: profile.avatar_url || undefined,
    };
  },

  async updateMyProfile(values: { fullName: string; phone: string }): Promise<void> {
    const userId = await getCurrentUserId();
    const fullName = values.fullName.trim();
    const phone = values.phone.trim();
    if (fullName.length < 2 || fullName.length > 120) throw new Error('يرجى إدخال اسم صحيح (2 إلى 120 حرفاً).');
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 8 || digits.length > 15) throw new Error('يرجى إدخال رقم هاتف صحيح.');
    // The database has a unique index over normalized phone digits. Check other
    // profiles first so a collision is reported as a useful validation message,
    // while allowing the current account to retain its own number.
    const { data: otherProfiles, error: phoneLookupError } = await supabase
      .from('profiles').select('id,phone').not('phone', 'is', null).neq('id', userId);
    fail(phoneLookupError);
    const normalizedPhone = digits;
    const phoneAlreadyUsed = (otherProfiles ?? []).some((profile: any) =>
      String(profile.phone || '').replace(/[^0-9]/g, '') === normalizedPhone
    );
    if (phoneAlreadyUsed) throw new Error('رقم الهاتف مستخدم في حساب آخر. أدخل رقماً خاصاً بهذا الحساب.');
    const { error } = await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', userId);
    fail(error);
  },

  async updateMyEmail(email: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    if (!isValidEmailAddress(normalized)) {
      throw new Error('يرجى إدخال بريد إلكتروني صحيح لا يتجاوز 254 حرفًا.');
    }
    const { error } = await supabase.auth.updateUser({ email: normalized });
    fail(error);
  },

  async updateMyAvatar(file: File): Promise<string> {
    const userId = await getCurrentUserId();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('اختر صورة JPG أو PNG أو WEBP.');
    if (file.size > 5 * 1024 * 1024) throw new Error('يجب ألا يتجاوز حجم الصورة 5 ميغابايت.');
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${userId}/avatars/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('club-media').upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false });
    fail(uploadError);
    const avatarUrl = supabase.storage.from('club-media').getPublicUrl(path).data.publicUrl;
    const { error: profileError } = await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId);
    fail(profileError);
    return avatarUrl;
  },

  async createMembershipApplication(draft: Omit<ClubMemberRecord, 'id' | 'joinedDate' | 'status'>) {
    const userId = await getCurrentUserId();
    const { data: existing, error: existingError } = await supabase.from('membership_requests')
      .select('id').eq('profile_id', userId).eq('status', 'pending').limit(1).maybeSingle();
    fail(existingError);
    if (existing) throw new Error('لديك طلب عضوية قيد المراجعة بالفعل.');

    let avatarUrl: string | undefined;
    if (draft.avatarDataUrl) {
      const match = draft.avatarDataUrl.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) throw new Error('صورة الملف الشخصي غير صالحة.');
      const mimeType = match[1] === 'png' ? 'image/png' : match[1] === 'webp' ? 'image/webp' : 'image/jpeg';
      const binary = atob(match[2]);
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const path = `${userId}/avatars/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('club-media').upload(path, new Blob([bytes], { type: mimeType }), {
        cacheControl: '3600', contentType: mimeType, upsert: false,
      });
      fail(uploadError);
      avatarUrl = supabase.storage.from('club-media').getPublicUrl(path).data.publicUrl;
    }

    const { error: profileError } = await supabase.from('profiles').update({
      full_name: draft.name.ar,
      phone: draft.phone || null,
      bio: draft.bio || null,
      interests: draft.committee.ar ? [draft.committee.ar] : [],
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
    }).eq('id', userId);
    fail(profileError);
    const motivation = (draft.bio?.trim() || 'أرغب في الانضمام إلى نادي إرث والمساهمة في أنشطته وبرامجه المجتمعية.').slice(0, 2000);
    const { error } = await supabase.from('membership_requests').insert({
      profile_id: userId,
      motivation: motivation.length >= 20 ? motivation : `${motivation} وأرغب في المشاركة الفعالة.`,
      applicant_email: draft.email.trim().toLowerCase(),
      applicant_phone: draft.phone || null,
      applicant_age: draft.age || null,
      applicant_gender: draft.gender,
      applicant_committee: draft.committee.ar,
      applicant_bio: draft.bio || null,
      status: 'pending',
    });
    fail(error);
  },

  async setMembershipStatus(profileId: string, status: 'approved' | 'suspended') {
    const { error } = await supabase.rpc('set_member_membership_status', {
      p_profile_id: profileId,
      p_status: status,
    });
    fail(error);
  },

  async reviewMembershipApplication(id: string, status: 'approved' | 'rejected') {
    const { error } = await supabase.rpc('review_membership_request', { p_request_id: id, p_status: status });
    fail(error);
  },

  async loadMyOrganizerApplication(): Promise<OrganizerApplication | null> {
    const userId = await getCurrentUserId();
    const { data, error } = await supabase.from('organizer_requests')
      .select('id,profile_id,motivation,status,created_at,profiles:profiles!organizer_requests_profile_id_fkey(full_name,phone)')
      .eq('profile_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    fail(error);
    if (!data) return null;
    return { id: data.id, profileId: data.profile_id, fullName: (data as any).profiles?.full_name || '', phone: (data as any).profiles?.phone || undefined, motivation: data.motivation, status: data.status, createdAt: data.created_at };
  },

  async createOrganizerApplication(motivation: string): Promise<OrganizerApplication> {
    const userId = await getCurrentUserId();
    const cleanMotivation = motivation.trim();
    if (cleanMotivation.length < 20) throw new Error('يرجى كتابة سبب طلب لا يقل عن 20 حرفاً.');
    if (cleanMotivation.length > 2000) throw new Error('يجب ألا يتجاوز سبب الطلب 2000 حرف.');
    const { data, error } = await supabase.from('organizer_requests').insert({
      profile_id: userId, motivation: cleanMotivation, status: 'pending',
    }).select('id,profile_id,motivation,status,created_at,profiles:profiles!organizer_requests_profile_id_fkey(full_name,phone)').single();
    if (error?.code === '23505') throw new Error('لديك طلب انضمام إلى منظمي الأنشطة قيد المراجعة بالفعل.');
    fail(error);
    if (!data) throw new Error('لم تُرجع قاعدة البيانات طلب منظم النشاط بعد إنشائه.');
    const applicantProfile = relationOne((data as any).profiles);
    return { id: data.id, profileId: data.profile_id, fullName: applicantProfile?.full_name || '', phone: applicantProfile?.phone || undefined, motivation: data.motivation, status: data.status, createdAt: data.created_at };
  },

  async reviewOrganizerApplication(id: string, status: 'approved' | 'rejected') {
    const { error } = await supabase.rpc('review_organizer_request', { p_request_id: id, p_status: status });
    fail(error);
  },

  async updateContactStatus(id: string, status: 'new' | 'in_progress' | 'resolved') {
    const { data, error } = await supabase.from('contact_submissions').update({ status })
      .eq('id', id).select('id').maybeSingle();
    fail(error);
    if (!data) throw new Error('لم يتم تحديث الرسالة. ربما لم تعد موجودة أو لا تملك صلاحية تعديلها.');
  },

  async createContact(submission: Omit<ContactSubmission, 'id' | 'submittedAt'>) {
    const { data: userData } = await supabase.auth.getUser();
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const { error } = await supabase.from('contact_submissions').insert({
      id,
      profile_id: userData.user?.id ?? null,
      name: submission.name,
      email: submission.email,
      subject: submission.subject,
      message: submission.message,
      created_at: createdAt,
    });
    fail(error);
    // Public visitors have INSERT-only access by design, so don't request a returned row.
    return { ...submission, id, submittedAt: createdAt };
  },

  async registerEvent(eventId: string) {
    const { error } = await supabase.rpc('register_for_event', { p_event_id: eventId });
    fail(error);
  },

  async cancelEventRegistration(eventId: string) {
    const { error } = await supabase.rpc('cancel_event_registration', { p_event_id: eventId });
    fail(error);
  },

  async cancelActivityRegistration(activityId: string) {
    const { error } = await supabase.rpc('cancel_activity_registration', { p_activity_id: activityId });
    fail(error);
  },
};
