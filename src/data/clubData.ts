import {
  ActivityCategory,
  BoardMember,
  ClubActivity,
  ClubEvent,
  ClubMemberRecord,
  EnrollmentRequest,
  HeroSlide,
  NewsArticle,
} from '../types';

export const ERTH_LOGO_PATH = '/assets/aistudio/Glossy___ERTH_Club_Logo_Overlay_4a9e7a0a.png';

export const IMAGES = {
  heroSunset: '/erth-images/erth_hero_sunset_1797087206831.jpg',
  campEvent: '/erth-images/erth_camp_event_1797087206843.jpg',
  clubBuilding: '/erth-images/erth_club_building_1797087207137.jpg',
  techAward: '/erth-images/erth_tech_award_1797087207249.jpg',
  workshopSeminar: '/erth-images/erth_workshop_seminar_1797087208712.jpg',
  outdoorTeam: '/erth-images/erth_outdoor_team_1797087207879.jpg',
  readingCircle: '/erth-images/erth_reading_circle_1797104171616.jpg',
  readingDiscussion: '/erth-images/erth_reading_discussion_1797104171743.jpg',
  readingSolo: '/erth-images/erth_reading_solo_1797104172608.jpg',
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    eyebrow: { ar: 'نادي إرث الشبابي', en: 'Erth Youth Club' },
    titlePart1: { ar: 'معاً.. نبدع', en: 'Together.. We Create' },
    titleHighlight: { ar: 'ونصنع الأثر', en: '& Shape Impact' },
    subtitle: {
      ar: 'مجتمع شبابي حيوي يطلق الطاقات ويصنع الفرص ويخدم المجتمع.',
      en: 'A vibrant youth community unlocking potential, creating opportunities, and serving society.',
    },
    image: IMAGES.heroSunset,
  },
  {
    id: 'slide-2',
    eyebrow: { ar: 'مساحة تصنع الفرق', en: 'A Space That Makes a Difference' },
    titlePart1: { ar: 'شغف.. قيادة', en: 'Passion.. Leadership' },
    titleHighlight: { ar: 'وبناء مستدام', en: '& Lasting Legacy' },
    subtitle: {
      ar: 'برامج ثقافية وتقنية وتطوعية متكاملة تصقل المهارات وتبني جيلاً مبدعاً.',
      en: 'Integrated cultural, technical, and volunteer programs designed to elevate youth capabilities.',
    },
    image: IMAGES.outdoorTeam,
  },
  {
    id: 'slide-3',
    eyebrow: { ar: 'مبادرات وإنجازات', en: 'Initiatives & Achievements' },
    titlePart1: { ar: 'من الفكرة', en: 'From an Idea' },
    titleHighlight: { ar: 'إلى الريادة', en: 'To Excellence' },
    subtitle: {
      ar: 'نحتضن المواهب الشابة في بيئة محفزة للابتكار والعمل الجماعي.',
      en: 'Nurturing young talents in an environment built for innovation and teamwork.',
    },
    image: IMAGES.techAward,
  },
];

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  {
    id: 'volunteer',
    name: { ar: 'تطوعية', en: 'Volunteer' },
    description: {
      ar: 'مبادرات ميدانية لخدمة المجتمع وتعزيز التكافل الاجتماعي.',
      en: 'Field initiatives serving the community and fostering civic solidarity.',
    },
    accentColor: '#fb7185',
  },
  {
    id: 'art',
    name: { ar: 'فنية', en: 'Arts' },
    description: {
      ar: 'ورش الرسم والخط العربي والتصميم الجرافيكي والمسرح الشبابي.',
      en: 'Workshops in fine arts, Arabic calligraphy, design, and youth theater.',
    },
    accentColor: '#f472b6',
  },
  {
    id: 'cultural',
    name: { ar: 'ثقافية', en: 'Cultural' },
    description: {
      ar: 'من خلال الثقافة نصنع جيلاً أكثر وعياً وإبداعاً.',
      en: 'Through culture, we cultivate a more conscious and creative generation.',
    },
    accentColor: '#f97316',
  },
  {
    id: 'sports',
    name: { ar: 'رياضية', en: 'Sports' },
    description: {
      ar: 'بطولات جماعية ومسارات اللياقة والرحلات الجبلية والأنشطة البدنية.',
      en: 'Team tournaments, fitness tracks, mountain hikes, and athletic leagues.',
    },
    accentColor: '#38bdf8',
  },
  {
    id: 'tech',
    name: { ar: 'تقنية', en: 'Technology' },
    description: {
      ar: 'معسكرات البرمجة والذكاء الاصطناعي والابتكار التقني والهاكاثونات.',
      en: 'Coding bootcamps, AI labs, digital innovation, and youth hackathons.',
    },
    accentColor: '#60a5fa',
  },
  {
    id: 'environmental',
    name: { ar: 'بيئية', en: 'Environmental' },
    description: {
      ar: 'حملات التشجير والاستدامة وإعادة التدوير وحماية الطبيعة.',
      en: 'Reforestation drives, sustainability campaigns, and conservation projects.',
    },
    accentColor: '#4ade80',
  },
  {
    id: 'media',
    name: { ar: 'إعلامية', en: 'Media' },
    description: {
      ar: 'التصوير الفوتوغرافي وصناعة المحتوى والبودكاست والإخراج الرقمي.',
      en: 'Photography, digital storytelling, podcasting, and video production.',
    },
    accentColor: '#fb923c',
  },
  {
    id: 'social',
    name: { ar: 'اجتماعية', en: 'Social' },
    description: {
      ar: 'لقاءات التعارف وبناء العلاقات المجتمعية وتنمية المهارات الحياتية.',
      en: 'Community gatherings, networking forums, and interpersonal skill-building.',
    },
    accentColor: '#c084fc',
  },
  {
    id: 'scouting',
    name: { ar: 'كشفية', en: 'Scouting' },
    description: {
      ar: 'المخيمات الكشفية والاعتماد على النفس والمغامرات المنظمة.',
      en: 'Outdoor scouting camps, self-reliance expeditions, and team navigation.',
    },
    accentColor: '#38bdf8',
  },
];

export const INITIAL_ACTIVITIES: ClubActivity[] = [];

export const CLUB_EVENTS: ClubEvent[] = [];

export const INITIAL_NEWS: NewsArticle[] = [];

export const BOARD_MEMBERS: BoardMember[] = [];

export const INITIAL_REQUESTS: EnrollmentRequest[] = [];

export const INITIAL_MEMBERS_LIST: ClubMemberRecord[] = [];

export const CLUB_CONTACT_INFO = {
  location: { ar: 'دار الشباب مراكب قدور سوق أهراس', en: 'Dar El Chebab Marakeb Kaddour, Souk Ahras' },
  hours: { ar: 'متوفر 24 ساعة', en: 'Available 24 Hours' },
  phone: '+213654050761',
  email: 'info@erth-club.org',
};
