import type { UniversitySector } from '../types/jomorder';

export interface UniversityVerificationCandidate {
  officialName: string;
  shortName: string;
  sector: UniversitySector;
  logoUrl: string;
  logoIsOfficial: boolean;
  sourceUrl: string;
  summary: string;
  pickupSpots: string[];
}

export interface UniversityRecommendation {
  officialName: string;
  shortName: string;
  sector: UniversitySector;
  alreadyExists: boolean;
  matchedExistingName?: string;
  matchReason: 'exact' | 'prefix' | 'substring' | 'fuzzy';
  score: number;
}

export interface UniversityVerificationResponse {
  status: 'verified' | 'already_exists' | 'not_malaysian_university' | 'not_found';
  matchedExistingName?: string;
  candidate?: UniversityVerificationCandidate;
  suggestions?: UniversityRecommendation[];
  reason?: string;
}

export interface KnownUniversityEntry {
  searchTitle: string;
  officialName: string;
  shortName: string;
  zhName?: string;
  directLogoUrl?: string;
  knownLogoFile?: string;
  officialDomain?: string;
  sector: UniversitySector;
  aliases: string[];
}

export const MALAYSIAN_UNIVERSITY_REGISTRY: KnownUniversityEntry[] = [
  // Preset Public Universities
  {
    searchTitle: 'University of Malaya',
    officialName: 'Universiti Malaya (UM)',
    shortName: 'UM',
    zhName: '马来亚大学',
    sector: 'public',
    aliases: ['um', 'universiti malaya', 'university of malaya', '马大', '马来亚大学'],
  },
  {
    searchTitle: 'Universiti Teknologi MARA',
    officialName: 'Universiti Teknologi MARA (UiTM)',
    shortName: 'UiTM',
    zhName: '玛拉工艺大学',
    sector: 'public',
    aliases: ['uitm', 'mara', 'universiti teknologi mara', '玛拉工艺大学'],
  },
  {
    searchTitle: 'Universiti Sains Malaysia',
    officialName: 'Universiti Sains Malaysia (USM)',
    shortName: 'USM',
    zhName: '马来西亚理科大学',
    sector: 'public',
    aliases: ['usm', 'universiti sains malaysia', '理大', '理科大学', '马来西亚理科大学'],
  },
  {
    searchTitle: 'National University of Malaysia',
    officialName: 'Universiti Kebangsaan Malaysia (UKM)',
    shortName: 'UKM',
    zhName: '马来西亚国民大学',
    sector: 'public',
    aliases: ['ukm', 'universiti kebangsaan malaysia', 'national university of malaysia', '国大', '国民大学'],
  },
  {
    searchTitle: 'Universiti Putra Malaysia',
    officialName: 'Universiti Putra Malaysia (UPM)',
    shortName: 'UPM',
    zhName: '马来西亚博特拉大学',
    sector: 'public',
    aliases: ['upm', 'universiti putra malaysia', '博大', '博特拉大学'],
  },
  {
    searchTitle: 'Universiti Teknologi Malaysia',
    officialName: 'Universiti Teknologi Malaysia (UTM)',
    shortName: 'UTM',
    zhName: '马来西亚工艺大学',
    sector: 'public',
    aliases: ['utm', 'universiti teknologi malaysia', '工大', '工艺大学'],
  },
  {
    searchTitle: 'Universiti Utara Malaysia',
    officialName: 'Universiti Utara Malaysia (UUM)',
    shortName: 'UUM',
    zhName: '马来西亚北方大学',
    sector: 'public',
    aliases: ['uum', 'universiti utara malaysia', '北大', '北方大学'],
  },
  {
    searchTitle: 'International Islamic University Malaysia',
    officialName: 'International Islamic University Malaysia (IIUM)',
    shortName: 'IIUM',
    zhName: '马来西亚国际伊斯兰大学',
    sector: 'public',
    aliases: ['iium', 'uiam', 'international islamic university malaysia', '国际伊斯兰大学'],
  },
  {
    searchTitle: 'Universiti Malaysia Sabah',
    officialName: 'Universiti Malaysia Sabah (UMS)',
    shortName: 'UMS',
    zhName: '马来西亚沙巴大学',
    sector: 'public',
    aliases: ['ums', 'universiti malaysia sabah', '沙大', '沙巴大学'],
  },
  {
    searchTitle: 'Sultan Idris Education University',
    officialName: 'Universiti Pendidikan Sultan Idris (UPSI)',
    shortName: 'UPSI',
    zhName: '苏丹依德理斯教育大学',
    sector: 'public',
    aliases: ['upsi', 'sultan idris', 'universiti pendidikan sultan idris', '依大', '苏丹依德理斯教育大学'],
  },

  // Preset Private Universities
  {
    searchTitle: 'Universiti Tunku Abdul Rahman',
    officialName: 'Universiti Tunku Abdul Rahman (UTAR)',
    shortName: 'UTAR',
    zhName: '拉曼大学（优大）',
    sector: 'private',
    aliases: ['utar', 'universiti tunku abdul rahman', '拉曼大学', '优大'],
  },
  {
    searchTitle: 'Sunway University',
    officialName: 'Sunway University',
    shortName: 'Sunway',
    zhName: '双威大学',
    sector: 'private',
    aliases: ['sunway', 'sunway university', '双威', '双威大学'],
  },
  {
    searchTitle: "Taylor's University",
    officialName: "Taylor's University",
    shortName: "Taylor's",
    zhName: '泰莱大学',
    sector: 'private',
    aliases: ['taylors', 'taylor', "taylor's university", '泰莱', '泰莱大学'],
  },
  {
    searchTitle: 'Multimedia University',
    officialName: 'Multimedia University (MMU)',
    shortName: 'MMU',
    zhName: '多媒体大学',
    sector: 'private',
    aliases: ['mmu', 'multimedia university', '多媒体大学'],
  },
  {
    searchTitle: 'Tunku Abdul Rahman University of Management and Technology',
    officialName: 'Tunku Abdul Rahman University (TAR UMT)',
    shortName: 'TAR UMT',
    zhName: '拉曼理工大学',
    sector: 'private',
    aliases: ['tarumt', 'tar umt', 'tarc', 'taruc', '拉曼理工大学', '拉曼学院'],
  },
  {
    searchTitle: 'UCSI University',
    officialName: 'UCSI University',
    shortName: 'UCSI',
    zhName: '思特雅大学',
    sector: 'private',
    aliases: ['ucsi', 'ucsi university', '思特雅', '思特雅大学'],
  },
  {
    searchTitle: 'Universiti Teknologi Petronas',
    officialName: 'Universiti Teknologi PETRONAS (UTP)',
    shortName: 'UTP',
    zhName: '国油科技大学',
    sector: 'private',
    aliases: ['utp', 'petronas', 'universiti teknologi petronas', '国油大学', '国油科技大学'],
  },
  {
    searchTitle: 'Xiamen University Malaysia',
    officialName: 'Xiamen University Malaysia (XMUM)',
    shortName: 'XMUM',
    zhName: '厦门大学马来西亚分校',
    sector: 'private',
    aliases: ['xmum', 'xiamen', 'xiamen university malaysia', '厦大', '厦门大学', '马来西亚厦门大学'],
  },

  // Expandable Public Universities (IPTA)
  {
    searchTitle: 'Universiti Malaysia Sarawak',
    officialName: 'Universiti Malaysia Sarawak (UNIMAS)',
    shortName: 'UNIMAS',
    zhName: '马来西亚砂拉越大学',
    knownLogoFile: 'Universiti Malaysia Sarawak logo.svg',
    officialDomain: 'unimas.my',
    sector: 'public',
    aliases: ['unimas', 'universiti malaysia sarawak', '砂大', '砂拉越大学'],
  },
  {
    searchTitle: 'Universiti Malaysia Pahang Al-Sultan Abdullah',
    officialName: 'Universiti Malaysia Pahang Al-Sultan Abdullah (UMPSA)',
    shortName: 'UMPSA',
    zhName: '马来西亚彭亨阿都拉大学',
    knownLogoFile: 'Emblem of Universiti Malaysia Pahang.png',
    officialDomain: 'umpsa.edu.my',
    sector: 'public',
    aliases: ['umpsa', 'ump', 'universiti malaysia pahang', '彭大', '彭亨大学'],
  },
  {
    searchTitle: 'Universiti Tun Hussein Onn Malaysia',
    officialName: 'Universiti Tun Hussein Onn Malaysia (UTHM)',
    shortName: 'UTHM',
    zhName: '马来西亚敦胡先翁大学',
    officialDomain: 'uthm.edu.my',
    sector: 'public',
    aliases: ['uthm', 'tun hussein onn', '敦胡先翁大学'],
  },
  {
    searchTitle: 'Universiti Teknikal Malaysia Melaka',
    officialName: 'Universiti Teknikal Malaysia Melaka (UTeM)',
    shortName: 'UTeM',
    zhName: '马来西亚马六甲技术大学',
    knownLogoFile: 'Universiti Teknikal Malaysia Melaka logo.png',
    officialDomain: 'utem.edu.my',
    sector: 'public',
    aliases: ['utem', 'teknikal malaysia melaka', '马六甲技术大学'],
  },
  {
    searchTitle: 'Universiti Malaysia Perlis',
    officialName: 'Universiti Malaysia Perlis (UniMAP)',
    shortName: 'UniMAP',
    zhName: '马来西亚玻璃市大学',
    knownLogoFile: 'Logo of Universiti Malaysia Perlis.png',
    officialDomain: 'unimap.edu.my',
    sector: 'public',
    aliases: ['unimap', 'universiti malaysia perlis', '玻璃市大学', '玻大'],
  },
  {
    searchTitle: 'Universiti Sains Islam Malaysia',
    officialName: 'Universiti Sains Islam Malaysia (USIM)',
    shortName: 'USIM',
    zhName: '马来西亚伊斯兰理科大学',
    knownLogoFile: 'Universiti Sains Islam Malaysia logo.png',
    officialDomain: 'usim.edu.my',
    sector: 'public',
    aliases: ['usim', 'sains islam malaysia', '伊斯兰理科大学'],
  },
  {
    searchTitle: 'Universiti Sultan Zainal Abidin',
    officialName: 'Universiti Sultan Zainal Abidin (UniSZA)',
    shortName: 'UniSZA',
    zhName: '苏丹再纳阿比丁大学',
    knownLogoFile: 'Logo left-1024x385.png',
    officialDomain: 'unisza.edu.my',
    sector: 'public',
    aliases: ['unisza', 'sultan zainal abidin', '苏丹再纳阿比丁大学'],
  },
  {
    searchTitle: 'Universiti Malaysia Kelantan',
    officialName: 'Universiti Malaysia Kelantan (UMK)',
    shortName: 'UMK',
    zhName: '马来西亚吉兰丹大学',
    knownLogoFile: 'Logo Universiti Malaysia Kelantan.png',
    officialDomain: 'umk.edu.my',
    sector: 'public',
    aliases: ['umk', 'universiti malaysia kelantan', '吉兰丹大学', '丹大'],
  },
  {
    searchTitle: 'Universiti Malaysia Terengganu',
    officialName: 'Universiti Malaysia Terengganu (UMT)',
    shortName: 'UMT',
    zhName: '马来西亚登嘉楼大学',
    knownLogoFile: 'Logo Rasmi UMT.png',
    officialDomain: 'umt.edu.my',
    sector: 'public',
    aliases: ['umt', 'universiti malaysia terengganu', '登嘉楼大学', '登大'],
  },
  {
    searchTitle: 'National Defence University of Malaysia',
    officialName: 'Universiti Pertahanan Nasional Malaysia (UPNM)',
    shortName: 'UPNM',
    zhName: '马来西亚国防大学',
    knownLogoFile: 'Universiti Pertahanan Nasional Malaysia logo.png',
    officialDomain: 'upnm.edu.my',
    sector: 'public',
    aliases: ['upnm', 'defence university', 'pertahanan nasional', '国防大学'],
  },

  // Expandable Private Universities, University Colleges & Branch Campuses (IPTS)
  {
    searchTitle: 'Asia Pacific University of Technology & Innovation',
    officialName: 'Asia Pacific University of Technology & Innovation (APU)',
    shortName: 'APU',
    zhName: '亚太科技大学',
    knownLogoFile: 'AsiaPacificUniversityOfTechnology&Innovation.svg',
    officialDomain: 'apu.edu.my',
    sector: 'private',
    aliases: ['apu', 'apiit', 'asia pacific university', '亚太科技大学', '亚太'],
  },
  {
    searchTitle: 'Universiti Kuala Lumpur',
    officialName: 'Universiti Kuala Lumpur (UniKL)',
    shortName: 'UniKL',
    zhName: '吉隆坡大学',
    knownLogoFile: 'UniKL_seal.svg',
    officialDomain: 'unikl.edu.my',
    sector: 'private',
    aliases: ['unikl', 'uni kl', 'universiti kuala lumpur', '吉隆坡大学'],
  },
  {
    searchTitle: 'Universiti Tenaga Nasional',
    officialName: 'Universiti Tenaga Nasional (UNITEN)',
    shortName: 'UNITEN',
    zhName: '国家能源大学',
    knownLogoFile: 'Universiti Tenaga Nasional Logo.png',
    officialDomain: 'uniten.edu.my',
    sector: 'private',
    aliases: ['uniten', 'tenaga nasional', '国能大学', '国家能源大学'],
  },
  {
    searchTitle: 'Southern University College',
    officialName: 'Southern University College (SUC)',
    shortName: 'SUC',
    zhName: '南方大学学院',
    directLogoUrl: 'https://www.southern.edu.my/wp-content/uploads/2022/02/SUC-logo.png',
    officialDomain: 'southern.edu.my',
    sector: 'private',
    aliases: ['南方', '南方大学', '南方学院', '南方大学学院', 'southern', 'suc', 'southern university', 'southern college', 'southern university college'],
  },
  {
    searchTitle: 'New Era University College',
    officialName: 'New Era University College (NEUC)',
    shortName: 'NEUC',
    zhName: '新纪元大学学院',
    directLogoUrl: 'https://www.newera.edu.my/assets/images/neuc-logo-kpt.png',
    officialDomain: 'newera.edu.my',
    sector: 'private',
    aliases: ['新纪元', '新纪元大学', '新纪元学院', '新纪元大学学院', 'new era', 'neuc', 'new era university college'],
  },
  {
    searchTitle: 'Han Chiang University College of Communication',
    officialName: 'Han Chiang University College of Communication (HCUC)',
    shortName: 'HCUC',
    zhName: '韩江传媒大学学院',
    directLogoUrl: 'https://static.wixstatic.com/media/274939_33773e0331884b86866947a832d06c10~mv2.png/v1/fill/w_285,h_102,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo_Full-Colour-.png',
    officialDomain: 'hcu.edu.my',
    sector: 'private',
    aliases: ['韩江', '韩江大学', '韩江学院', '韩江传媒大学学院', 'han chiang', 'hcuc'],
  },
  {
    searchTitle: 'INTI International University',
    officialName: 'INTI International University',
    shortName: 'INTI',
    zhName: '英迪国际大学',
    knownLogoFile: 'Inti IU logo new.png',
    officialDomain: 'newinti.edu.my',
    sector: 'private',
    aliases: ['inti', 'inti university', 'inti international', '英迪', '英迪大学', '英迪国际大学'],
  },
  {
    searchTitle: 'International Medical University',
    officialName: 'IMU University',
    shortName: 'IMU',
    zhName: '国际医药大学',
    knownLogoFile: 'IMU University Malaysia.png',
    officialDomain: 'imu.edu.my',
    sector: 'private',
    aliases: ['imu', 'international medical university', '国际医药大学'],
  },
  {
    searchTitle: 'Management and Science University',
    officialName: 'Management & Science University (MSU)',
    shortName: 'MSU',
    zhName: '管理与科学大学',
    knownLogoFile: 'MSU Malaysia Logo.svg',
    officialDomain: 'msu.edu.my',
    sector: 'private',
    aliases: ['msu', 'management and science university', '管理与科学大学'],
  },
  {
    searchTitle: 'SEGi University',
    officialName: 'SEGi University',
    shortName: 'SEGi',
    zhName: '世纪大学',
    officialDomain: 'segi.edu.my',
    sector: 'private',
    aliases: ['segi', 'segi university', '世纪', '世纪大学'],
  },
  {
    searchTitle: 'HELP University',
    officialName: 'HELP University',
    shortName: 'HELP',
    zhName: '精英大学',
    knownLogoFile: 'HELP University Logo.png',
    officialDomain: 'help.edu.my',
    sector: 'private',
    aliases: ['help', 'help university', '精英', '精英大学'],
  },
  {
    searchTitle: 'MAHSA University',
    officialName: 'MAHSA University',
    shortName: 'MAHSA',
    zhName: '玛莎大学',
    officialDomain: 'mahsa.edu.my',
    sector: 'private',
    aliases: ['mahsa', 'mahsa university', '玛莎', '玛莎大学'],
  },
  {
    searchTitle: 'Limkokwing University of Creative Technology',
    officialName: 'Limkokwing University of Creative Technology',
    shortName: 'Limkokwing',
    zhName: '林国荣创意科技大学',
    knownLogoFile: 'Limkokwing Large Banner Logo.jpg',
    officialDomain: 'limkokwing.net',
    sector: 'private',
    aliases: ['limkokwing', 'luct', '林国荣', '林国荣大学', '林国荣创意科技大学'],
  },
  {
    searchTitle: 'Monash University Malaysia',
    officialName: 'Monash University Malaysia',
    shortName: 'Monash MY',
    zhName: '莫纳什大学马来西亚分校',
    officialDomain: 'monash.edu.my',
    sector: 'private',
    aliases: ['monash', 'monash malaysia', '莫纳什', '蒙纳士'],
  },
  {
    searchTitle: 'University of Nottingham Malaysia',
    officialName: 'University of Nottingham Malaysia',
    shortName: 'Nottingham MY',
    zhName: '诺丁汉大学马来西亚分校',
    officialDomain: 'nottingham.edu.my',
    sector: 'private',
    aliases: ['nottingham', 'unm', 'nottingham malaysia', '诺丁汉', '诺丁汉大学'],
  },
  {
    searchTitle: 'Heriot-Watt University Malaysia',
    officialName: 'Heriot-Watt University Malaysia',
    shortName: 'Heriot-Watt MY',
    zhName: '赫瑞瓦特大学马来西亚分校',
    officialDomain: 'hw.ac.uk',
    sector: 'private',
    aliases: ['heriot-watt', 'heriot watt', 'hwum', '赫瑞瓦特'],
  },
  {
    searchTitle: 'Curtin University Malaysia',
    officialName: 'Curtin University Malaysia',
    shortName: 'Curtin MY',
    zhName: '科廷大学马来西亚分校',
    knownLogoFile: 'Curtin-Malaysia-Logo.png',
    officialDomain: 'curtin.edu.my',
    sector: 'private',
    aliases: ['curtin', 'curtin malaysia', '科廷', '科廷大学'],
  },
  {
    searchTitle: 'Swinburne University of Technology Sarawak Campus',
    officialName: 'Swinburne University of Technology Sarawak',
    shortName: 'Swinburne MY',
    zhName: '斯威本科技大学砂拉越分校',
    officialDomain: 'swinburne.edu.my',
    sector: 'private',
    aliases: ['swinburne', 'swinburne sarawak', '斯威本'],
  },
  {
    searchTitle: 'University of Southampton Malaysia',
    officialName: 'University of Southampton Malaysia',
    shortName: 'Southampton MY',
    zhName: '南安普顿大学马来西亚分校',
    officialDomain: 'southampton.ac.uk',
    sector: 'private',
    aliases: ['southampton', 'uosm', '南安普顿'],
  },
  {
    searchTitle: 'University of Reading Malaysia',
    officialName: 'University of Reading Malaysia',
    shortName: 'Reading MY',
    zhName: '雷丁大学马来西亚分校',
    officialDomain: 'reading.edu.my',
    sector: 'private',
    aliases: ['reading', 'uorm', '雷丁', '雷丁大学'],
  },
  {
    searchTitle: 'Newcastle University Medicine Malaysia',
    officialName: 'Newcastle University Medicine Malaysia (NUMed)',
    shortName: 'NUMed',
    zhName: '纽卡斯尔大学马来西亚医学院',
    officialDomain: 'ncl.ac.uk',
    sector: 'private',
    aliases: ['numed', 'newcastle', '纽卡斯尔'],
  },
  {
    searchTitle: 'UOW Malaysia',
    officialName: 'UOW Malaysia',
    shortName: 'UOW MY',
    zhName: '伍伦贡大学伯乐学院',
    officialDomain: 'uow.edu.my',
    sector: 'private',
    aliases: ['uow', 'kdu', 'uow malaysia', '伯乐', '伍伦贡'],
  },
  {
    searchTitle: 'Wawasan Open University',
    officialName: 'Wawasan Open University (WOU)',
    shortName: 'WOU',
    zhName: '宏愿开放大学',
    officialDomain: 'wou.edu.my',
    sector: 'private',
    aliases: ['wou', 'wawasan', '宏愿', '宏愿开放大学'],
  },
  {
    searchTitle: 'Open University Malaysia',
    officialName: 'Open University Malaysia (OUM)',
    shortName: 'OUM',
    zhName: '马来西亚开放大学',
    knownLogoFile: 'Open University Malaysia logo.svg',
    officialDomain: 'oum.edu.my',
    sector: 'private',
    aliases: ['oum', 'open university malaysia', '开放大学'],
  },
  {
    searchTitle: 'UNITAR International University',
    officialName: 'UNITAR International University',
    shortName: 'UNITAR',
    zhName: '敦阿都拉萨大学',
    officialDomain: 'unitar.my',
    sector: 'private',
    aliases: ['unitar', 'unitar international'],
  },
  {
    searchTitle: 'AIMST University',
    officialName: 'AIMST University',
    shortName: 'AIMST',
    zhName: '亚洲医药及科艺大学',
    knownLogoFile: 'AIMST University (logo).png',
    officialDomain: 'aimst.edu.my',
    sector: 'private',
    aliases: ['aimst', 'aimst university'],
  },
  {
    searchTitle: 'Quest International University',
    officialName: 'Quest International University (QIU)',
    shortName: 'QIU',
    zhName: '霹雳 Quest 国际大学',
    officialDomain: 'qiu.edu.my',
    sector: 'private',
    aliases: ['qiu', 'quest', 'quest international university'],
  },
  {
    searchTitle: 'Nilai University',
    officialName: 'Nilai University',
    shortName: 'Nilai',
    zhName: '汝来大学',
    officialDomain: 'nilai.edu.my',
    sector: 'private',
    aliases: ['nilai', 'nilai university', '汝来大学'],
  },
  {
    searchTitle: 'University of Cyberjaya',
    officialName: 'University of Cyberjaya (UoC)',
    shortName: 'UoC',
    zhName: '赛城大学',
    knownLogoFile: 'UoC Logo.png',
    officialDomain: 'cyberjaya.edu.my',
    sector: 'private',
    aliases: ['uoc', 'cyberjaya', 'university of cyberjaya', '赛城大学'],
  },
  {
    searchTitle: 'Lincoln University College',
    officialName: 'Lincoln University College',
    shortName: 'Lincoln',
    zhName: '林肯大学学院',
    officialDomain: 'lincoln.edu.my',
    sector: 'private',
    aliases: ['lincoln', 'luc', '林肯大学'],
  },
  {
    searchTitle: 'Albukhary International University',
    officialName: 'Albukhary International University (AIU)',
    shortName: 'AIU',
    zhName: '阿布卡里国际大学',
    officialDomain: 'aiu.edu.my',
    sector: 'private',
    aliases: ['aiu', 'albukhary'],
  },
  {
    searchTitle: 'Universiti Poly-Tech Malaysia',
    officialName: 'Universiti Poly-Tech Malaysia (UPTM)',
    shortName: 'UPTM',
    zhName: '马来西亚理工大学学院',
    officialDomain: 'uptm.edu.my',
    sector: 'private',
    aliases: ['uptm', 'kuptm', 'poly-tech malaysia'],
  },
  {
    searchTitle: 'Infrastructure University Kuala Lumpur',
    officialName: 'Infrastructure University Kuala Lumpur (IUKL)',
    shortName: 'IUKL',
    zhName: '吉隆坡建设大学',
    officialDomain: 'iukl.edu.my',
    sector: 'private',
    aliases: ['iukl', 'infrastructure university', '吉隆坡建设大学', '建设大学'],
  },
];

const MALAYSIA_GEO_SIGNALS = [
  'malaysia',
  'malaysian',
  'kuala lumpur',
  'selangor',
  'putrajaya',
  'cyberjaya',
  'subang jaya',
  'shah alam',
  'petaling jaya',
  'penang',
  'pulau pinang',
  'johor',
  'skudai',
  'johor bahru',
  'perak',
  'kampar',
  'ipoh',
  'seri iskandar',
  'sarawak',
  'kuching',
  'miri',
  'samarahan',
  'sabah',
  'kota kinabalu',
  'pahang',
  'kuantan',
  'pekan',
  'kedah',
  'sintok',
  'alor setar',
  'kelantan',
  'kota bharu',
  'terengganu',
  'kuala nerus',
  'melaka',
  'malacca',
  'negeri sembilan',
  'nilai',
  'perlis',
  'arau',
  'tanjong malim',
  'tanjung malim',
  'bangsar',
  'semenyih',
  'sepang',
  'dengkil',
  'cheras',
  'bangi',
  'serdang',
  'kajang',
  'sungai long',
  'batu pahat',
  'parit raja',
  'iskandar puteri',
  '马来西亚',
  '吉隆坡',
  '雪兰莪',
  '柔佛',
  '新山',
  '士古来',
  '槟城',
  '霹雳',
  '怡保',
  '砂拉越',
  '古晋',
  '沙巴',
  '亚庇',
  '马六甲',
  '彭亨',
  '森美兰',
  '汝来',
  '吉打',
  '登嘉楼',
  '吉兰丹',
  '玻璃市',
  '赛城',
  '梳邦',
  '莎阿南',
  '八打灵',
  '加影',
];

const HIGHER_ED_SIGNALS = [
  'university',
  'universiti',
  'college',
  'kolej',
  'institute of',
  'institut',
  'polytechnic',
  'politeknik',
  'higher education',
  'pengajian tinggi',
  'campus',
  'kampus',
  '大学',
  '学院',
  '高等学府',
];

const SKIP_IMAGE_PATTERN =
  /commons[\s_-]logo|wiki|ambox|flag[\s_-]of|padlock|question[\s_-]book|crystal|portal|map|locator|symbol|oojs|edit[\s_-]ltr|campus\d*|building|cmglee|red[\s_-]pog|star[\s_-]empty|increase|decrease|nuvola|gnome|folder|disambig|speaker|sound|audio|unbalanced[\s_-]scales|graduation[\s_-]hat/i;

const PRIORITY_LOGO_PATTERN =
  /logo|crest|arms|coat|seal|emblem|lambang|jata|insignia|badge|wordmark/i;

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}

function normalizeCompact(text: string): string {
  return text.toLowerCase().replace(/[\s\-_.'()（）·&]/g, '');
}

export function buildFallbackUniversityLogoDataUrl(shortName: string, sector: UniversitySector): string {
  const clean = shortName.trim().slice(0, 10) || 'UNI';
  const primary = sector === 'public' ? '#047857' : '#4338ca';
  const accent = sector === 'public' ? '#f59e0b' : '#38bdf8';
  const fontSize = clean.length > 6 ? 15 : clean.length > 4 ? 18 : 22;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="22" fill="#ffffff"/><path d="M22 18h76v46c0 24-18 39-38 45-20-6-38-21-38-45V18z" fill="${primary}"/><path d="M28 24h64v40c0 20-15 33-32 38-17-5-32-18-32-38V24z" fill="none" stroke="${accent}" stroke-width="3.5"/><text x="60" y="69" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="${fontSize}" fill="#ffffff">${clean.replace(/[<>&"]/g, '')}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function deriveUniversityShortName(officialName: string): string {
  const parenMatch = officialName.match(/\(([^)]+)\)/);
  if (parenMatch && parenMatch[1].trim().length <= 14) {
    return parenMatch[1].trim();
  }
  const cleaned = officialName
    .replace(/\b(University|Universiti|College|Kolej|of|and|Malaysia|International|Technology)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned && cleaned.length <= 14) return cleaned;
  const words = officialName.split(/\s+/).filter((w) => /^[A-Z]/.test(w));
  if (words.length >= 2 && words.length <= 6) {
    return words.map((w) => w[0]).join('');
  }
  return officialName.slice(0, 14).trim();
}

export function matchExistingCampusName(
  query: string,
  existingCampuses: readonly string[]
): string | null {
  const norm = query.trim().toLowerCase();
  if (!norm) return null;
  const normCompact = normalizeCompact(query);

  for (const campus of existingCampuses) {
    const lower = campus.toLowerCase();
    if (lower === norm) return campus;
    const paren = lower.match(/\(([^)]+)\)/)?.[1];
    if (paren && paren === norm) return campus;
    const base = lower.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (base === norm) return campus;
  }

  for (const entry of MALAYSIAN_UNIVERSITY_REGISTRY) {
    const queryMatchesEntry = [
      entry.officialName,
      entry.shortName,
      ...(entry.zhName ? [entry.zhName] : []),
      ...entry.aliases,
    ].some((cand) => cand.toLowerCase() === norm || normalizeCompact(cand) === normCompact);

    if (!queryMatchesEntry) continue;

    for (const campus of existingCampuses) {
      const campusLower = campus.toLowerCase();
      const campusCompact = normalizeCompact(campus);
      if (
        campusLower === entry.officialName.toLowerCase() ||
        campusCompact === normalizeCompact(entry.officialName) ||
        campusLower === entry.shortName.toLowerCase() ||
        entry.aliases.some((a) => normalizeCompact(a) === campusCompact)
      ) {
        return campus;
      }
    }
  }
  return null;
}

function findRegistryMatchForCampus(
  entry: KnownUniversityEntry,
  existingCampuses: readonly string[]
): string | null {
  return (
    matchExistingCampusName(entry.officialName, existingCampuses) ??
    matchExistingCampusName(entry.shortName, existingCampuses) ??
    null
  );
}

/**
 * Live fuzzy & multi-language recommendation matcher across Malaysian universities.
 * Supports abbreviations (unikl, suc, apu), partial names (unik, south), typos (unilk), and Chinese names (南方, 新纪元, 厦大).
 */
export function recommendMalaysianUniversities(
  rawQuery: string,
  existingCampuses: readonly string[] = [],
  limit = 6
): UniversityRecommendation[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const qLower = trimmed.toLowerCase();
  const qCompact = normalizeCompact(trimmed);
  const qTokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
  const isAscii = /^[\x00-\x7F]+$/.test(qCompact);

  const scored: UniversityRecommendation[] = [];

  for (const entry of MALAYSIAN_UNIVERSITY_REGISTRY) {
    // Do not recommend universities that are already published on the site
    if (findRegistryMatchForCampus(entry, existingCampuses)) {
      continue;
    }

    const searchPool = [
      entry.officialName,
      entry.shortName,
      ...(entry.zhName ? [entry.zhName] : []),
      ...entry.aliases,
    ];

    let bestScore = 0;
    let bestReason: UniversityRecommendation['matchReason'] = 'fuzzy';

    for (const candidate of searchPool) {
      const cLower = candidate.toLowerCase();
      const cCompact = normalizeCompact(candidate);
      if (!cCompact) continue;

      if (cLower === qLower || cCompact === qCompact) {
        bestScore = Math.max(bestScore, 100);
        bestReason = 'exact';
      } else if (cLower.startsWith(qLower) || cCompact.startsWith(qCompact)) {
        bestScore = Math.max(bestScore, 88);
        if (bestReason !== 'exact') bestReason = 'prefix';
      } else if (
        cLower.includes(qLower) ||
        cCompact.includes(qCompact) ||
        (qCompact.length >= 3 && qCompact.includes(cCompact) && cCompact.length >= 2)
      ) {
        const ratioBoost = Math.round(
          (Math.min(qCompact.length, cCompact.length) / Math.max(qCompact.length, cCompact.length)) * 12
        );
        const sc = 70 + ratioBoost;
        if (sc > bestScore) {
          bestScore = sc;
          bestReason = 'substring';
        }
      } else if (
        qTokens.length >= 2 &&
        qTokens.every((tok) => cLower.includes(tok) || cCompact.includes(normalizeCompact(tok)))
      ) {
        if (65 > bestScore) {
          bestScore = 65;
          bestReason = 'substring';
        }
      } else if (isAscii && qCompact.length >= 3 && cCompact.length >= 3) {
        const dist = levenshtein(qCompact, cCompact);
        const maxDist = qCompact.length >= 6 ? 2 : 1;
        if (dist <= maxDist) {
          const sc = 56 - dist * 10;
          if (sc > bestScore) {
            bestScore = sc;
            bestReason = 'fuzzy';
          }
        }
      }
    }

    if (bestScore > 0) {
      scored.push({
        officialName: entry.officialName,
        shortName: entry.shortName,
        sector: entry.sector,
        alreadyExists: false,
        matchReason: bestReason,
        score: bestScore,
      });
    }
  }

  return scored
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.officialName.localeCompare(b.officialName);
    })
    .slice(0, limit);
}

export function detectMalaysianUniversityAndSector(
  title: string,
  extract: string,
  categories: string[] = []
): { isMalaysianUni: boolean; sector: UniversitySector } {
  const combined = `${title} ${extract} ${categories.join(' ')}`.toLowerCase();
  const hasMalaysia = MALAYSIA_GEO_SIGNALS.some((kw) => combined.includes(kw));
  const hasHigherEd = HIGHER_ED_SIGNALS.some((kw) => combined.includes(kw));

  const isPublic =
    /\b(public university|public research university|universiti awam|ipta|national university|government[- ]funded|ministry of higher education)\b/i.test(
      combined
    ) ||
    /公立大学|政府大学/.test(combined) ||
    /\buniversiti (malaya|kebangsaan|putra|sains|teknologi malaysia|teknologi mara|utara|malaysia \w+|pendidikan sultan idris|tun hussein onn|teknikal malaysia|sains islam|sultan zainal abidin|pertahanan)\b/i.test(
      combined
    );

  const isPrivate =
    /\b(private university|private college|private university college|universiti swasta|ipts|branch campus|offshore campus)\b/i.test(
      combined
    ) || /私立大学|私立学院|民办/.test(combined);

  const sector: UniversitySector = isPublic && !isPrivate ? 'public' : 'private';

  return {
    isMalaysianUni: hasMalaysia && hasHigherEd,
    sector,
  };
}

interface WikiPageResult {
  host: string;
  title: string;
  englishTitle?: string;
  extract: string;
  categories: string[];
  images: string[];
  extlinks: string[];
  thumbnailUrl?: string;
  fullUrl: string;
}

async function fetchWikiPageByTitle(
  host: string,
  exactTitle: string,
  useCorsOrigin: boolean,
  customHeaders?: Record<string, string>
): Promise<WikiPageResult | null> {
  const originParam = useCorsOrigin ? '&origin=*' : '';
  const langLinksParam = host === 'zh.wikipedia.org' ? '|langlinks&lllang=en' : '';
  const pageUrl = `https://${host}/w/api.php?action=query&titles=${encodeURIComponent(
    exactTitle
  )}&redirects=1&prop=extracts|categories|images|pageimages|info|extlinks${langLinksParam}&exintro=1&explaintext=1&cllimit=20&imlimit=25&ellimit=20&pithumbsize=400&inprop=url&format=json${originParam}`;
  try {
    const pageRes = await fetch(pageUrl, customHeaders ? { headers: customHeaders } : undefined);
    if (!pageRes.ok) return null;
    const pageJson = (await pageRes.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            missing?: string;
            title?: string;
            extract?: string;
            fullurl?: string;
            categories?: Array<{ title: string }>;
            images?: Array<{ title: string }>;
            extlinks?: Array<{ '*'?: string }>;
            thumbnail?: { source?: string };
            langlinks?: Array<{ lang: string; '*'?: string }>;
          }
        >;
      };
    };
    const page = Object.values(pageJson.query?.pages ?? {})[0];
    if (!page || !page.title || page.missing !== undefined) return null;

    return {
      host,
      title: page.title,
      englishTitle: page.langlinks?.[0]?.['*'],
      extract: page.extract ?? '',
      categories: (page.categories ?? []).map((c) => c.title),
      images: (page.images ?? []).map((i) => i.title),
      extlinks: (page.extlinks ?? []).map((l) => l['*'] ?? '').filter(Boolean),
      thumbnailUrl: page.thumbnail?.source,
      fullUrl:
        page.fullurl ??
        `https://${host}/wiki/${encodeURIComponent(page.title.replace(/\s+/g, '_'))}`,
    };
  } catch {
    return null;
  }
}

async function fetchWikiPageDetails(
  host: string,
  titleOrQuery: string,
  useCorsOrigin: boolean,
  customHeaders?: Record<string, string>
): Promise<WikiPageResult | null> {
  const originParam = useCorsOrigin ? '&origin=*' : '';
  const searchUrl = `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    titleOrQuery
  )}&srlimit=4&format=json${originParam}`;

  try {
    const searchRes = await fetch(searchUrl, customHeaders ? { headers: customHeaders } : undefined);
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as {
      query?: { search?: Array<{ title: string }> };
    };
    const topHits = searchJson.query?.search ?? [];
    if (topHits.length === 0) return null;

    for (const hit of topHits) {
      const page = await fetchWikiPageByTitle(host, hit.title, useCorsOrigin, customHeaders);
      if (page) return page;
    }
  } catch {
    return null;
  }
  return null;
}

async function resolveWikiImageUrl(
  preferredHosts: string[],
  fileTitles: string[],
  useCorsOrigin: boolean,
  customHeaders?: Record<string, string>
): Promise<string | null> {
  const originParam = useCorsOrigin ? '&origin=*' : '';
  const candidates = fileTitles
    .filter((t) => {
      if (SKIP_IMAGE_PATTERN.test(t)) return false;
      if (/\.(svg|png|webp|gif)$/i.test(t)) return true;
      // Only allow .jpg/.jpeg when explicitly named as a logo/crest/seal
      return /\.(jpe?g)$/i.test(t) && PRIORITY_LOGO_PATTERN.test(t);
    })
    .sort((a, b) => {
      const aPri = PRIORITY_LOGO_PATTERN.test(a) ? 0 : 1;
      const bPri = PRIORITY_LOGO_PATTERN.test(b) ? 0 : 1;
      return aPri - bPri;
    });

  for (const rawTitle of candidates.slice(0, 6)) {
    const normalizedFile = rawTitle.replace(/^(File|Fail|Archivo):/i, 'File:');
    for (const host of preferredHosts) {
      const infoUrl = `https://${host}/w/api.php?action=query&titles=${encodeURIComponent(
        normalizedFile
      )}&prop=imageinfo&iiprop=url&format=json${originParam}`;
      try {
        const res = await fetch(infoUrl, customHeaders ? { headers: customHeaders } : undefined);
        if (!res.ok) continue;
        const json = (await res.json()) as {
          query?: {
            pages?: Record<string, { imageinfo?: Array<{ url?: string }> }>;
          };
        };
        const page = Object.values(json.query?.pages ?? {})[0];
        const url = page?.imageinfo?.[0]?.url;
        if (url) return url;
      } catch {
        // Continue trying next host
      }
    }
  }
  return null;
}

export async function verifyMalaysianUniversityCore(
  rawQuery: string,
  existingCampuses: readonly string[],
  options: { useCorsOrigin: boolean; headers?: Record<string, string> }
): Promise<UniversityVerificationResponse> {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) {
    return {
      status: 'not_found',
      reason: 'Please enter a Malaysian university name or abbreviation.',
    };
  }

  const recommendations = recommendMalaysianUniversities(trimmed, existingCampuses, 6);
  const topRecommendation = recommendations[0];

  const existingMatch = matchExistingCampusName(trimmed, existingCampuses);
  if (existingMatch) {
    return {
      status: 'already_exists',
      matchedExistingName: existingMatch,
      suggestions: recommendations,
    };
  }

  // Also check registry aliases for already-published schools (e.g. searching "南方" or "um")
  const qLower = trimmed.toLowerCase();
  const qCompact = normalizeCompact(trimmed);
  const directRegistryEntry =
    MALAYSIAN_UNIVERSITY_REGISTRY.find((entry) =>
      [entry.officialName, entry.shortName, ...(entry.zhName ? [entry.zhName] : []), ...entry.aliases].some(
        (cand) => cand.toLowerCase() === qLower || normalizeCompact(cand) === qCompact
      )
    ) ?? null;

  if (directRegistryEntry) {
    const existingViaAlias = findRegistryMatchForCampus(directRegistryEntry, existingCampuses);
    if (existingViaAlias) {
      return {
        status: 'already_exists',
        matchedExistingName: existingViaAlias,
        suggestions: recommendations,
      };
    }
  }

  // If our fuzzy matcher found an exact/prefix/strong registry hit, resolve that KnownUniversityEntry
  const registryEntry =
    directRegistryEntry ??
    (topRecommendation && topRecommendation.score >= 85
      ? MALAYSIAN_UNIVERSITY_REGISTRY.find((u) => u.officialName === topRecommendation.officialName) ?? null
      : null);

  const containsCjk = /[\u4e00-\u9fff]/.test(trimmed);
  const wikiHosts = containsCjk
    ? ['en.wikipedia.org', 'zh.wikipedia.org', 'ms.wikipedia.org']
    : ['en.wikipedia.org', 'ms.wikipedia.org'];

  let matchedPage: WikiPageResult | null = null;
  let detectedSector: UniversitySector = registryEntry?.sector ?? 'private';

  // Fast path: if we already know the exact Wikipedia page title from the Malaysian registry, fetch it directly
  if (registryEntry) {
    matchedPage = await fetchWikiPageByTitle(
      'en.wikipedia.org',
      registryEntry.searchTitle,
      options.useCorsOrigin,
      options.headers
    );
  }

  if (!matchedPage) {
    const searchCandidates = registryEntry
      ? [registryEntry.searchTitle]
      : containsCjk
        ? [trimmed, `${trimmed} 马来西亚`]
        : [trimmed, `${trimmed} university Malaysia`, `${trimmed} Malaysia`];

    for (const host of wikiHosts) {
      const queriesForHost =
        registryEntry && host !== 'en.wikipedia.org' && registryEntry.zhName
          ? [registryEntry.zhName, registryEntry.searchTitle]
          : searchCandidates;

      for (const q of queriesForHost) {
        const page = await fetchWikiPageDetails(host, q, options.useCorsOrigin, options.headers);
        if (!page) continue;

        const check = detectMalaysianUniversityAndSector(page.title, page.extract, page.categories);
        if (check.isMalaysianUni || registryEntry) {
          matchedPage = page;
          detectedSector = registryEntry?.sector ?? check.sector;
          break;
        }
        if (!matchedPage) {
          matchedPage = page;
        }
      }
      if (
        matchedPage &&
        (registryEntry ||
          detectMalaysianUniversityAndSector(
            matchedPage.title,
            matchedPage.extract,
            matchedPage.categories
          ).isMalaysianUni)
      ) {
        break;
      }
    }
  }

  // Resilient path: if Wikipedia is unreachable/rate-limited in browser, known Malaysian registry institutions still verify cleanly
  if (!matchedPage && registryEntry) {
    const fallbackLogoUrl = registryEntry.directLogoUrl
      ? registryEntry.directLogoUrl
      : registryEntry.knownLogoFile
        ? `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(registryEntry.knownLogoFile)}`
        : registryEntry.officialDomain
          ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(registryEntry.officialDomain)}&sz=128`
          : buildFallbackUniversityLogoDataUrl(registryEntry.shortName, registryEntry.sector);

    return {
      status: 'verified',
      candidate: {
        officialName: registryEntry.officialName,
        shortName: registryEntry.shortName,
        sector: registryEntry.sector,
        logoUrl: fallbackLogoUrl,
        logoIsOfficial: Boolean(
          registryEntry.directLogoUrl || registryEntry.knownLogoFile || registryEntry.officialDomain
        ),
        sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(
          registryEntry.searchTitle.replace(/\s+/g, '_')
        )}`,
        summary: `${registryEntry.officialName} is a verified ${
          registryEntry.sector === 'public' ? 'public' : 'private'
        } higher-education institution in Malaysia.`,
        pickupSpots: [
          `${registryEntry.shortName} Main Foyer`,
          `${registryEntry.shortName} Student Hub`,
          `${registryEntry.shortName} Library Entrance`,
        ],
      },
      suggestions: recommendations.filter((r) => r.officialName !== registryEntry.officialName),
    };
  }

  if (!matchedPage) {
    return {
      status: 'not_found',
      reason: `No university matching "${trimmed}" was found in Malaysia.`,
      suggestions: recommendations,
    };
  }

  const finalCheck = detectMalaysianUniversityAndSector(
    matchedPage.title,
    matchedPage.extract,
    matchedPage.categories
  );

  if (!registryEntry && !finalCheck.isMalaysianUni) {
    return {
      status: 'not_malaysian_university',
      reason: `"${matchedPage.title}" does not appear to be a recognized university or college in Malaysia.`,
      suggestions: recommendations,
    };
  }

  const officialName =
    registryEntry?.officialName ?? matchedPage.englishTitle ?? matchedPage.title;
  const existingAfterResolve = matchExistingCampusName(officialName, existingCampuses);
  if (existingAfterResolve) {
    return {
      status: 'already_exists',
      matchedExistingName: existingAfterResolve,
      suggestions: recommendations,
    };
  }

  const shortName = registryEntry?.shortName ?? deriveUniversityShortName(officialName);
  const wikiLogoUrl = registryEntry?.directLogoUrl
    ? null
    : await resolveWikiImageUrl(
        [matchedPage.host, 'commons.wikimedia.org', 'en.wikipedia.org'],
        matchedPage.images,
        options.useCorsOrigin,
        options.headers
      );

  // If Wikipedia didn't host a logo file, try the official .edu.my/.my site favicon icon
  let domainIconUrl: string | null = null;
  if (!registryEntry?.directLogoUrl && !wikiLogoUrl) {
    const eduLink = matchedPage.extlinks.find((url) =>
      /^https?:\/\/[^/]+\.(edu\.my|my)(\/|$)/i.test(url)
    );
    const domainToUse =
      registryEntry?.officialDomain ??
      (() => {
        if (!eduLink) return undefined;
        try {
          return new URL(eduLink).hostname;
        } catch {
          return undefined;
        }
      })();
    if (domainToUse) {
      domainIconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainToUse)}&sz=128`;
    }
  }

  const resolvedLogoUrl =
    registryEntry?.directLogoUrl ??
    wikiLogoUrl ??
    (matchedPage.thumbnailUrl &&
    !SKIP_IMAGE_PATTERN.test(matchedPage.thumbnailUrl) &&
    PRIORITY_LOGO_PATTERN.test(matchedPage.thumbnailUrl)
      ? matchedPage.thumbnailUrl
      : null) ??
    (registryEntry?.knownLogoFile
      ? `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(registryEntry.knownLogoFile)}`
      : null) ??
    domainIconUrl;

  const logoIsOfficial = Boolean(resolvedLogoUrl);
  const logoUrl = resolvedLogoUrl ?? buildFallbackUniversityLogoDataUrl(shortName, detectedSector);

  const summary =
    matchedPage.extract.split(/(?<=[.。])\s*/).slice(0, 2).join(' ').slice(0, 240) ||
    `${officialName} (Malaysia)`;

  const pickupSpots = [
    `${shortName} Main Foyer`,
    `${shortName} Student Hub`,
    `${shortName} Library Entrance`,
  ];

  return {
    status: 'verified',
    candidate: {
      officialName,
      shortName,
      sector: detectedSector,
      logoUrl,
      logoIsOfficial,
      sourceUrl: matchedPage.fullUrl,
      summary,
      pickupSpots,
    },
    suggestions: recommendations.filter((r) => r.officialName !== officialName),
  };
}

export async function verifyAndFetchMalaysianUniversity(
  query: string,
  existingCampuses: readonly string[]
): Promise<UniversityVerificationResponse> {
  try {
    const res = await fetch('/api/verify-university', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, existingCampuses }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as UniversityVerificationResponse;
    }
  } catch {
    // Fall back to direct browser Wikipedia/Wikimedia CORS lookup
  }

  return verifyMalaysianUniversityCore(query, existingCampuses, { useCorsOrigin: true });
}
