import type { SubscriptionPlan, UniversitySector } from '../types/jomorder';

export const MALAYSIAN_UNIVERSITIES = [
  // Public Universities (Universiti Awam / IPTA)
  'Universiti Malaya (UM)',
  'Universiti Teknologi MARA (UiTM)',
  'Universiti Sains Malaysia (USM)',
  'Universiti Kebangsaan Malaysia (UKM)',
  'Universiti Putra Malaysia (UPM)',
  'Universiti Teknologi Malaysia (UTM)',
  'Universiti Utara Malaysia (UUM)',
  'International Islamic University Malaysia (IIUM)',
  'Universiti Malaysia Sabah (UMS)',
  'Universiti Pendidikan Sultan Idris (UPSI)',
  // Private Universities (Universiti Swasta / IPTS)
  'Universiti Tunku Abdul Rahman (UTAR)',
  'Sunway University',
  'Monash University Malaysia',
  "Taylor's University",
  'Multimedia University (MMU)',
  'Tunku Abdul Rahman University (TAR UMT)',
  'UCSI University',
  'Universiti Teknologi PETRONAS (UTP)',
  'Xiamen University Malaysia (XMUM)',
] as const;

export const UNIVERSITY_SECTOR_MAP: Record<string, UniversitySector> = {
  'Universiti Malaya (UM)': 'public',
  'Universiti Teknologi MARA (UiTM)': 'public',
  'Universiti Sains Malaysia (USM)': 'public',
  'Universiti Kebangsaan Malaysia (UKM)': 'public',
  'Universiti Putra Malaysia (UPM)': 'public',
  'Universiti Teknologi Malaysia (UTM)': 'public',
  'Universiti Utara Malaysia (UUM)': 'public',
  'International Islamic University Malaysia (IIUM)': 'public',
  'Universiti Malaysia Sabah (UMS)': 'public',
  'Universiti Pendidikan Sultan Idris (UPSI)': 'public',
  'Universiti Tunku Abdul Rahman (UTAR)': 'private',
  'Sunway University': 'private',
  'Monash University Malaysia': 'private',
  "Taylor's University": 'private',
  'Multimedia University (MMU)': 'private',
  'Tunku Abdul Rahman University (TAR UMT)': 'private',
  'UCSI University': 'private',
  'Universiti Teknologi PETRONAS (UTP)': 'private',
  'Xiamen University Malaysia (XMUM)': 'private',
};

export const CAMPUS_DEFAULT_PICKUP_SPOTS: Record<string, string[]> = {
  'Universiti Malaya (UM)': [
    '7th College Block B Foyer',
    'UM Central Library Steps',
    'KK5 Main Gate',
  ],
  'Universiti Teknologi MARA (UiTM)': [
    'UiTM Main Gate Pop-Up Booth',
    'Kolej Mawar Gazebo',
    'Perpustakaan Tun Abdul Razak',
  ],
  'Universiti Tunku Abdul Rahman (UTAR)': [
    'UTAR KB Block Lobby',
    'KA Block Bus Stop Bench',
    'Sungai Long Main Guardhouse',
  ],
  'Sunway University': [
    'Sunway University Foyer',
    'Sunway Geo Walkway',
    'BRT SunU-Monash Station',
  ],
  'Monash University Malaysia': [
    'Monash Campus Walk Canopy',
    'Monash Building 2 Foyer',
    'BRT SunU-Monash Walkway',
  ],
  "Taylor's University": [
    "Taylor's Lakeside Commercial Block",
    'Syopz Mall Atrium Booth',
    'Lakeside Main Gate',
  ],
  'Universiti Sains Malaysia (USM)': [
    'USM Dewan Tuanku Syed Putra Foyer',
    'Desasiswa Aman Damai Gate',
    'USM Padang Kawad Booth',
  ],
  'Universiti Kebangsaan Malaysia (UKM)': [
    'UKM Pusanika Atrium',
    'Perpustakaan Tun Seri Lanang Steps',
    'Kolej Pendeta Zaaba Foyer',
  ],
  'Universiti Putra Malaysia (UPM)': [
    'UPM Dewan Putra 2 Walkway',
    'Perpustakaan Sultan Abdul Samad',
    'Kolej Canselor Gazebo',
  ],
  'Universiti Teknologi Malaysia (UTM)': [
    'UTM Arked Meranti',
    'Perpustakaan Sultanah Zanariah',
    'Kolej Tun Dr Ismail Gate',
  ],
  'Universiti Utara Malaysia (UUM)': [
    'UUM Varsity Mall Foyer',
    'Perpustakaan Sultanah Bahiyah',
    'Inasis Petronas Drop-off',
  ],
  'International Islamic University Malaysia (IIUM)': [
    'IIUM Cultural Centre Foyer',
    'Dar al-Hikmah Library Steps',
    'Mahallah Ali Gate',
  ],
  'Universiti Malaysia Sabah (UMS)': [
    'UMS Dewan Canselor Foyer',
    'Anjung Siswa Student Hub',
    'Kolej Kediaman E Gate',
  ],
  'Universiti Pendidikan Sultan Idris (UPSI)': [
    'UPSI Panggung Percubaan Foyer',
    'Perpustakaan Tuanku Bainun',
    'Kampus Sultan Azlan Shah Gate',
  ],
  'Multimedia University (MMU)': [
    'MMU Cyberjaya Learning Point',
    'FCM Atrium Booth',
    'Starbee Student Hub',
  ],
  'Tunku Abdul Rahman University (TAR UMT)': [
    'TAR UMT Red Bricks Cafeteria',
    'Dewan Tunku Abdul Rahman Foyer',
    'Block K Walkway Booth',
  ],
  'UCSI University': [
    'UCSI Block G Concourse',
    'UCSI Block A Student Lounge',
    'South Wing Drop-Off Booth',
  ],
  'Universiti Teknologi PETRONAS (UTP)': [
    'UTP Chancellor Hall Foyer',
    'UTP Information Resource Centre',
    'Village 5 Cafe Entrance',
  ],
  'Xiamen University Malaysia (XMUM)': [
    'XMUM B1 Student Activity Centre',
    'Main Library Plaza',
    'D6 Dormitory Walkway',
  ],
};

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Starter Campus Tier',
    price_rm: 0,
    billing_period: 'free',
    perks: [
      'Direct DuitNow QR self-pickup storefront',
      'Order number queue handover pass',
      'Up to 8 active menu items',
      'WhatsApp & Telegram share text',
    ],
  },
  {
    id: 'pro_monthly',
    name: 'Pro Creator Monthly',
    price_rm: 12,
    billing_period: 'monthly',
    perks: [
      'AI Smart Receipt OCR Auto-Verify (99.2% match)',
      'Dynamic Queue ETA Optimization engine',
      'Unlimited products & CSV order export',
      'Multi-channel TikTok / XHS & Printable Tent Card',
    ],
  },
  {
    id: 'pro_annual',
    name: 'Pro Creator Annual (Save 30%)',
    price_rm: 99,
    billing_period: 'annual',
    perks: [
      'Everything in Pro Creator Monthly',
      'Verified Pro Merchant storefront badge',
      'Weekly peak-hour revenue analytics',
      'Priority campus directory placement',
    ],
  },
];
