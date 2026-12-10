// Sample data ONLY for building the UI before the backend exists.
// All records here are SYNTHETIC FRONTEND MOCKS.
// Per AGENTS.md rule 9 ("information is verified and dated"), real verified data requires
// populated rows in data/templates/*.csv with genuine source citations.
// Until real data is imported, all mock items carry status: 'unverified' so the UI
// displays authentic provenance warnings and the Admin verification queue works.
import type {
  Announcement,
  Building,
  ClassRep,
  Course,
  Department,
  Faculty,
  Lecturer,
  TimetableEntry,
} from '../api/types';

const now = new Date().toISOString();
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const unverifiedMock = { status: 'unverified' as const, source: 'UI Mock Fixture (Pending Official CSV Import)' };
const unverifiedHod = { status: 'unverified' as const, source: 'Sample HOD Noticeboard (Unverified)' };
const unverifiedSug = { status: 'unverified' as const, source: 'Sample SUG Circular (Unverified)' };
const unverifiedNoticeboard = { status: 'unverified' as const, source: 'Sample Noticeboard (Unverified)' };
const unverifiedSabiSurvey = { status: 'unverified' as const, source: 'Field photo survey (Sabi EXIF GPS)' };
const unverifiedOsm = { status: 'unverified' as const, source: 'OpenStreetMap (ODbL, unverified)' };

const SOC_ID = '00000000-0000-4000-8000-000000000001';
const SESE_ID = '00000000-0000-4000-8000-000000000002';
const SAAT_ID = '00000000-0000-4000-8000-000000000003';
const SEMS_ID = '00000000-0000-4000-8000-000000000004';
const SET_ID = '00000000-0000-4000-8000-000000000005';
const SLIT_ID = '00000000-0000-4000-8000-000000000006';
const SPS_ID = '00000000-0000-4000-8000-000000000007';
const SLS_ID = '00000000-0000-4000-8000-000000000008';
const SBMS_ID = '00000000-0000-4000-8000-000000000009';
const SIMME_ID = '00000000-0000-4000-8000-000000000010';

export const faculties: Faculty[] = [
  {
    id: SAAT_ID,
    name: 'School of Agriculture & Agricultural Technology',
    short_name: 'SAAT',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SBMS_ID,
    name: 'School of Basic Medical Sciences',
    short_name: 'SBMS',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SOC_ID,
    name: 'School of Computing',
    short_name: 'SOC',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SESE_ID,
    name: 'School of Electrical and Systems Engineering',
    short_name: 'SESE',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SIMME_ID,
    name: 'School of Infrastructural, Minerals and Manufacturing Engineering',
    short_name: 'SIMME',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SEMS_ID,
    name: 'School of Earth & Mineral Sciences',
    short_name: 'SEMS',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SET_ID,
    name: 'School of Environmental Technology',
    short_name: 'SET',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SLIT_ID,
    name: 'School of Logistics & Innovation Technology',
    short_name: 'SLIT',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SLS_ID,
    name: 'School of Life Sciences',
    short_name: 'SLS',
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: SPS_ID,
    name: 'School of Physical Sciences',
    short_name: 'SPS',
    verification: unverifiedMock,
    updated_at: now,
  },
];

type DeptSeed = {
  id: string;
  faculty_id: string;
  short_name: string;
  name: string;
  hod_name: string;
  office_location: string;
};

const CSC_ID = '00000000-0000-4000-8000-000000000011';
const SEN_ID = '00000000-0000-4000-8000-000000000012';
const CYS_ID = '00000000-0000-4000-8000-000000000013';
const EEE_ID = '00000000-0000-4000-8000-000000000021';
const MEE_ID = '00000000-0000-4000-8000-000000000022';
const FST_ID = '00000000-0000-4000-8000-000000000031';
const AGY_ID = '00000000-0000-4000-8000-000000000041';

const DEPT_SEEDS: DeptSeed[] = [
  // SOC — School of Computing (6 departments)
  {
    id: CSC_ID,
    faculty_id: SOC_ID,
    short_name: 'CSC',
    name: 'Computer Science',
    hod_name: 'Prof. A. Adewale',
    office_location: 'SOC Building, Room 204',
  },
  {
    id: SEN_ID,
    faculty_id: SOC_ID,
    short_name: 'SEN',
    name: 'Software Engineering',
    hod_name: 'Dr. O. O. Obe',
    office_location: 'SOC Building, Room 108',
  },
  {
    id: CYS_ID,
    faculty_id: SOC_ID,
    short_name: 'CYS',
    name: 'Cyber Security',
    hod_name: 'Dr. B. K. Alese',
    office_location: 'SOC Annex, Room 14',
  },
  {
    id: '00000000-0000-4000-8000-000000000014',
    faculty_id: SOC_ID,
    short_name: 'IFS',
    name: 'Information Systems',
    hod_name: 'Dr. A. F. Thompson',
    office_location: 'SOC Building, Room 215',
  },
  {
    id: '00000000-0000-4000-8000-000000000015',
    faculty_id: SOC_ID,
    short_name: 'IFT',
    name: 'Information Technology',
    hod_name: 'Dr. O. M. Olanrewaju',
    office_location: 'SOC Building, Room 118',
  },
  // SESE — School of Electrical and Systems Engineering (5 departments)
  {
    id: EEE_ID,
    faculty_id: SESE_ID,
    short_name: 'EEE',
    name: 'Electrical and Electronics Engineering',
    hod_name: 'Engr. Prof. A. Ponnle',
    office_location: 'SESE Complex, Block B Room 12',
  },
  {
    id: '00000000-0000-4000-8000-000000000025',
    faculty_id: SESE_ID,
    short_name: 'CPE',
    name: 'Computer Engineering',
    hod_name: 'Engr. Dr. E. O. Ogunti',
    office_location: 'SESE Complex, Computer Engineering Wing Rm 202',
  },
  {
    id: '00000000-0000-4000-8000-000000000029',
    faculty_id: SESE_ID,
    short_name: 'ICE',
    name: 'Information and Communication Engineering',
    hod_name: 'Engr. Dr. F. M. Dahunsi',
    office_location: 'SESE Complex, ICE Wing Rm 105',
  },
  {
    id: '00000000-0000-4000-8000-000000000120',
    faculty_id: SESE_ID,
    short_name: 'MCE',
    name: 'Mechatronics Engineering',
    hod_name: 'Engr. Dr. O. M. Ikumapayi',
    office_location: 'SESE Complex, Mechatronics Wing Rm 102',
  },
  {
    id: '00000000-0000-4000-8000-000000000121',
    faculty_id: SESE_ID,
    short_name: 'BME',
    name: 'Biomedical Engineering',
    hod_name: 'Engr. Dr. A. O. Oluwafemi',
    office_location: 'SESE Complex, Biomedical Wing Rm 201',
  },

  // SIMME — School of Infrastructural, Minerals and Manufacturing Engineering (7 departments)
  {
    id: '00000000-0000-4000-8000-000000000024',
    faculty_id: SIMME_ID,
    short_name: 'AGE',
    name: 'Agricultural Engineering',
    hod_name: 'Engr. Prof. A. S. Ogunlowo',
    office_location: 'SIMME Complex, AGE Block Room 08',
  },
  {
    id: '00000000-0000-4000-8000-000000000122',
    faculty_id: SIMME_ID,
    short_name: 'CEE',
    name: 'Chemical Engineering',
    hod_name: 'Engr. Prof. O. A. Olaleye',
    office_location: 'SIMME Complex, Chemical Wing Rm 106',
  },
  {
    id: '00000000-0000-4000-8000-000000000023',
    faculty_id: SIMME_ID,
    short_name: 'CVE',
    name: 'Civil Engineering',
    hod_name: 'Engr. Prof. C. Arum',
    office_location: 'SIMME Complex, Civil Wing Room 101',
  },
  {
    id: '00000000-0000-4000-8000-000000000028',
    faculty_id: SIMME_ID,
    short_name: 'IPE',
    name: 'Industrial and Production Engineering',
    hod_name: 'Engr. Prof. P. K. Oke',
    office_location: 'SIMME Complex, Block C Room 19',
  },
  {
    id: MEE_ID,
    faculty_id: SIMME_ID,
    short_name: 'MEE',
    name: 'Mechanical Engineering',
    hod_name: 'Engr. Prof. T. Akintunde',
    office_location: 'SIMME Complex, Block A Room 04',
  },
  {
    id: '00000000-0000-4000-8000-000000000027',
    faculty_id: SIMME_ID,
    short_name: 'MNE',
    name: 'Mining Engineering',
    hod_name: 'Engr. Prof. B. M. Olaleye',
    office_location: 'SIMME Complex, Mining Block Room 05',
  },
  {
    id: '00000000-0000-4000-8000-000000000026',
    faculty_id: SIMME_ID,
    short_name: 'MME',
    name: 'Metallurgical and Materials Engineering',
    hod_name: 'Engr. Prof. J. A. Omotoyinbo',
    office_location: 'SIMME Complex, MME Wing Room 14',
  },

  // SAAT — School of Agriculture & Agricultural Technology (9 departments)
  {
    id: FST_ID,
    faculty_id: SAAT_ID,
    short_name: 'FST',
    name: 'Food Science & Technology',
    hod_name: 'Prof. T. N. Fagbemi',
    office_location: 'SAAT Main Block, Room 210',
  },
  {
    id: '00000000-0000-4000-8000-000000000032',
    faculty_id: SAAT_ID,
    short_name: 'AEC',
    name: 'Agricultural Extension & Communication Technology',
    hod_name: 'Prof. S. D. Yomi Alfred',
    office_location: 'SAAT Block A, Room 104',
  },
  {
    id: '00000000-0000-4000-8000-000000000033',
    faculty_id: SAAT_ID,
    short_name: 'ARE',
    name: 'Agricultural & Resource Economics',
    hod_name: 'Prof. J. A. Folayan',
    office_location: 'SAAT Block A, Room 208',
  },
  {
    id: '00000000-0000-4000-8000-000000000034',
    faculty_id: SAAT_ID,
    short_name: 'APH',
    name: 'Animal Production & Health',
    hod_name: 'Prof. C. A. Chineke',
    office_location: 'SAAT Block B, Room 112',
  },
  {
    id: '00000000-0000-4000-8000-000000000035',
    faculty_id: SAAT_ID,
    short_name: 'CSP',
    name: 'Crop, Soil & Pest Management',
    hod_name: 'Prof. S. O. Agele',
    office_location: 'SAAT Block C, Room 101',
  },
  {
    id: '00000000-0000-4000-8000-000000000036',
    faculty_id: SAAT_ID,
    short_name: 'EWM',
    name: 'Ecotourism & Wildlife Management',
    hod_name: 'Prof. B. N. Ejidike',
    office_location: 'SAAT Annex, Room 15',
  },
  {
    id: '00000000-0000-4000-8000-000000000037',
    faculty_id: SAAT_ID,
    short_name: 'FAT',
    name: 'Fisheries & Aquaculture Technology',
    hod_name: 'Prof. O. T. Adebayo',
    office_location: 'SAAT Fisheries Wing, Room 07',
  },
  {
    id: '00000000-0000-4000-8000-000000000038',
    faculty_id: SAAT_ID,
    short_name: 'FWT',
    name: 'Forestry & Wood Technology',
    hod_name: 'Prof. S. O. Akindele',
    office_location: 'SAAT Forestry Block, Room 12',
  },
  {
    id: '00000000-0000-4000-8000-000000000039',
    faculty_id: SAAT_ID,
    short_name: 'NTD',
    name: 'Nutrition & Dietetics',
    hod_name: 'Dr. O. S. Ijarotimi',
    office_location: 'SAAT Main Block, Room 218',
  },

  // SEMS — School of Earth & Mineral Sciences (5 departments)
  {
    id: AGY_ID,
    faculty_id: SEMS_ID,
    short_name: 'AGY',
    name: 'Applied Geology',
    hod_name: 'Prof. J. A. Adekoya',
    office_location: 'SEMS Building, Ground Floor Rm 09',
  },
  {
    id: '00000000-0000-4000-8000-000000000042',
    faculty_id: SEMS_ID,
    short_name: 'AGP',
    name: 'Applied Geophysics',
    hod_name: 'Prof. M. O. Olorunfemi',
    office_location: 'SEMS Building, 1st Floor Rm 104',
  },
  {
    id: '00000000-0000-4000-8000-000000000043',
    faculty_id: SEMS_ID,
    short_name: 'MCS',
    name: 'Meteorology & Climate Science',
    hod_name: 'Prof. E. C. Okogbue',
    office_location: 'SEMS Building, 2nd Floor Rm 202',
  },
  {
    id: '00000000-0000-4000-8000-000000000044',
    faculty_id: SEMS_ID,
    short_name: 'MST',
    name: 'Marine Science & Technology',
    hod_name: 'Prof. Y. C. Akegbejo-Samsons',
    office_location: 'SEMS Building, 1st Floor Rm 112',
  },
  {
    id: '00000000-0000-4000-8000-000000000045',
    faculty_id: SEMS_ID,
    short_name: 'RSG',
    name: 'Remote Sensing & Geoscience Information System',
    hod_name: 'Dr. A. Y. B. Anifowose',
    office_location: 'SEMS Annex, GIS Lab Rm 06',
  },

  // SET — School of Environmental Technology (9 departments)
  {
    id: '00000000-0000-4000-8000-000000000051',
    faculty_id: SET_ID,
    short_name: 'ARC',
    name: 'Architecture',
    hod_name: 'Prof. G. F. Fadairo',
    office_location: 'SET Complex, Studio Block Rm 101',
  },
  {
    id: '00000000-0000-4000-8000-000000000052',
    faculty_id: SET_ID,
    short_name: 'BDG',
    name: 'Building',
    hod_name: 'Prof. D. R. Ogunsemi',
    office_location: 'SET Complex, Block B Rm 108',
  },
  {
    id: '00000000-0000-4000-8000-000000000053',
    faculty_id: SET_ID,
    short_name: 'ESM',
    name: 'Estate Management',
    hod_name: 'Prof. N. B. Bello',
    office_location: 'SET Complex, Block A Rm 204',
  },
  {
    id: '00000000-0000-4000-8000-000000000054',
    faculty_id: SET_ID,
    short_name: 'IDD',
    name: 'Industrial Design',
    hod_name: 'Prof. T. L. Akinbogun',
    office_location: 'SET Design Wing, Rm 12',
  },
  {
    id: '00000000-0000-4000-8000-000000000055',
    faculty_id: SET_ID,
    short_name: 'QSV',
    name: 'Quantity Surveying',
    hod_name: 'Prof. I. O. Aje',
    office_location: 'SET Complex, Block B Rm 210',
  },
  {
    id: '00000000-0000-4000-8000-000000000056',
    faculty_id: SET_ID,
    short_name: 'SVG',
    name: 'Surveying & Geoinformatics',
    hod_name: 'Prof. J. O. Tata',
    office_location: 'SET Geomatics Wing, Rm 05',
  },
  {
    id: '00000000-0000-4000-8000-000000000057',
    faculty_id: SET_ID,
    short_name: 'URP',
    name: 'Urban & Regional Planning',
    hod_name: 'Prof. J. A. B. Olujimi',
    office_location: 'SET Complex, Block C Rm 114',
  },
  {
    id: '00000000-0000-4000-8000-000000000058',
    faculty_id: SET_ID,
    short_name: 'TDT',
    name: 'Textile Design Technology',
    hod_name: 'Dr. E. B. Oladumiye',
    office_location: 'SET Design Wing, Textile Studio Rm 08',
  },
  {
    id: '00000000-0000-4000-8000-000000000059',
    faculty_id: SET_ID,
    short_name: 'EVM',
    name: 'Environmental Management Technology',
    hod_name: 'Dr. O. O. Olanrewaju',
    office_location: 'SET Complex, Block C Rm 205',
  },

  // SLIT — School of Logistics & Innovation Technology (8 departments)
  {
    id: '00000000-0000-4000-8000-000000000061',
    faculty_id: SLIT_ID,
    short_name: 'PMT',
    name: 'Project Management Technology',
    hod_name: 'Prof. A. F. Lawal',
    office_location: 'SLIT Building (Obakekere), Rm 102',
  },
  {
    id: '00000000-0000-4000-8000-000000000062',
    faculty_id: SLIT_ID,
    short_name: 'LTT',
    name: 'Logistics & Transport Technology',
    hod_name: 'Prof. E. F. Ogunbodede',
    office_location: 'SLIT Building (Obakekere), Rm 109',
  },
  {
    id: '00000000-0000-4000-8000-000000000063',
    faculty_id: SLIT_ID,
    short_name: 'ENT',
    name: 'Entrepreneurship Management Technology',
    hod_name: 'Dr. M. O. Afolabi',
    office_location: 'SLIT Building (Obakekere), Rm 201',
  },
  {
    id: '00000000-0000-4000-8000-000000000064',
    faculty_id: SLIT_ID,
    short_name: 'BIT',
    name: 'Business Information Technology',
    hod_name: 'Dr. A. O. Orimogunje',
    office_location: 'SLIT Building (Obakekere), Rm 206',
  },
  {
    id: '00000000-0000-4000-8000-000000000065',
    faculty_id: SLIT_ID,
    short_name: 'BMT',
    name: 'Business Management Technology',
    hod_name: 'Dr. O. A. Olowa',
    office_location: 'SLIT Building (Obakekere), Rm 204',
  },
  {
    id: '00000000-0000-4000-8000-000000000066',
    faculty_id: SLIT_ID,
    short_name: 'SIMT',
    name: 'Securities & Investment Management Technology',
    hod_name: 'Dr. R. A. Ajisafe',
    office_location: 'SLIT Building (Obakekere), Rm 215',
  },
  {
    id: '00000000-0000-4000-8000-000000000067',
    faculty_id: SLIT_ID,
    short_name: 'PRM',
    name: 'Procurement Management Technology',
    hod_name: 'Dr. O. O. Olasanmi',
    office_location: 'SLIT Building (Obakekere), Rm 212',
  },
  {
    id: '00000000-0000-4000-8000-000000000068',
    faculty_id: SLIT_ID,
    short_name: 'FIN',
    name: 'Financial Technology (FinTech)',
    hod_name: 'Dr. T. O. Asaolu',
    office_location: 'SLIT Building (Obakekere), Rm 218',
  },

  // SPS — School of Physical Sciences (7 departments)
  {
    id: '00000000-0000-4000-8000-000000000071',
    faculty_id: SPS_ID,
    short_name: 'CHM',
    name: 'Chemistry',
    hod_name: 'Prof. A. A. Oshodi',
    office_location: 'SPS Science Block, Chemistry Wing Rm 101',
  },
  {
    id: '00000000-0000-4000-8000-000000000072',
    faculty_id: SPS_ID,
    short_name: 'MTS',
    name: 'Mathematics',
    hod_name: 'Prof. O. K. Koriko',
    office_location: 'SPS Science Block, Maths Wing Rm 204',
  },
  {
    id: '00000000-0000-4000-8000-000000000073',
    faculty_id: SPS_ID,
    short_name: 'PHY',
    name: 'Physics (Electronics)',
    hod_name: 'Prof. I. A. Fuwape',
    office_location: 'SPS Science Block, Physics Wing Rm 110',
  },
  {
    id: '00000000-0000-4000-8000-000000000077',
    faculty_id: SPS_ID,
    short_name: 'PHY',
    name: 'Physics (Energy)',
    hod_name: 'Prof. I. A. Fuwape',
    office_location: 'SPS Science Block, Physics Wing Rm 112',
  },
  {
    id: '00000000-0000-4000-8000-000000000074',
    faculty_id: SPS_ID,
    short_name: 'STA',
    name: 'Statistics',
    hod_name: 'Dr. R. A. Adeleke',
    office_location: 'SPS Science Block, Stats Wing Rm 212',
  },
  {
    id: '00000000-0000-4000-8000-000000000075',
    faculty_id: SPS_ID,
    short_name: 'LIS',
    name: 'Library & Information Science',
    hod_name: 'Dr. S. O. Fabunmi',
    office_location: 'SPS / Albert Ilemobade Library Annex, Rm 104',
  },
  {
    id: '00000000-0000-4000-8000-000000000076',
    faculty_id: SPS_ID,
    short_name: 'EDT',
    name: 'Educational Technology',
    hod_name: 'Dr. O. Okere',
    office_location: 'SPS Science Block, EdTech Wing Rm 108',
  },

  // SLS — School of Life Sciences (4 departments)
  {
    id: '00000000-0000-4000-8000-000000000081',
    faculty_id: SLS_ID,
    short_name: 'BCH',
    name: 'Biochemistry',
    hod_name: 'Prof. G. Oboh',
    office_location: 'SLS Complex, Biochemistry Wing Rm 105',
  },
  {
    id: '00000000-0000-4000-8000-000000000082',
    faculty_id: SLS_ID,
    short_name: 'BIO',
    name: 'Biology',
    hod_name: 'Prof. C. O. Adedire',
    office_location: 'SLS Complex, Biology Wing Rm 102',
  },
  {
    id: '00000000-0000-4000-8000-000000000083',
    faculty_id: SLS_ID,
    short_name: 'BTH',
    name: 'Biotechnology',
    hod_name: 'Dr. T. T. Adebolu',
    office_location: 'SLS Complex, Biotech Lab Rm 208',
  },
  {
    id: '00000000-0000-4000-8000-000000000084',
    faculty_id: SLS_ID,
    short_name: 'MCB',
    name: 'Microbiology',
    hod_name: 'Prof. M. K. Oladunmoye',
    office_location: 'SLS Complex, Microbiology Wing Rm 201',
  },
  // SBMS — School of Basic Medical Sciences (6 departments)
  {
    id: '00000000-0000-4000-8000-000000000091',
    faculty_id: SBMS_ID,
    short_name: 'ANA',
    name: 'Human Anatomy',
    hod_name: 'Dr. O. M. Olanrewaju',
    office_location: 'SBMS Complex (Ibule / Obanla Annex), Rm 101',
  },
  {
    id: '00000000-0000-4000-8000-000000000092',
    faculty_id: SBMS_ID,
    short_name: 'PHS',
    name: 'Physiology',
    hod_name: 'Prof. A. O. Soladoye',
    office_location: 'SBMS Complex, Rm 108',
  },
  {
    id: '00000000-0000-4000-8000-000000000093',
    faculty_id: SBMS_ID,
    short_name: 'MLS',
    name: 'Medical Laboratory Science',
    hod_name: 'Dr. A. K. Oladele',
    office_location: 'SBMS Complex, Rm 204',
  },
  {
    id: '00000000-0000-4000-8000-000000000094',
    faculty_id: SBMS_ID,
    short_name: 'MBBS',
    name: 'Medicine and Surgery',
    hod_name: 'Prof. A. O. Komolafe',
    office_location: 'SBMS Complex, Clinical Sciences Wing Rm 210',
  },
  {
    id: '00000000-0000-4000-8000-000000000095',
    faculty_id: SBMS_ID,
    short_name: 'BIM',
    name: 'Biomedical Technology',
    hod_name: 'Dr. B. O. Ademola',
    office_location: 'SBMS Complex, Rm 214',
  },
  {
    id: '00000000-0000-4000-8000-000000000096',
    faculty_id: SBMS_ID,
    short_name: 'NSC',
    name: 'Nursing Science',
    hod_name: 'Dr. F. A. Okanlawon',
    office_location: 'SBMS Complex, Nursing Wing Rm 112',
  },
];

export const departments: Department[] = DEPT_SEEDS.map((d) => ({
  ...d,
  verification: unverifiedMock,
  updated_at: now,
}));

// Generate 100L foundational courses + intro course for every department so no department hub is empty
export const courses: Course[] = [
  {
    id: '00000000-0000-4000-8000-000000000401',
    department_id: CSC_ID,
    code: 'CSC 101',
    title: 'Introduction to Computer Science',
    units: 3,
    level: 100,
    semester: 1,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000402',
    department_id: CSC_ID,
    code: 'MTS 101',
    title: 'Introductory Mathematics I (Algebra & Trig)',
    units: 3,
    level: 100,
    semester: 1,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000403',
    department_id: CSC_ID,
    code: 'CSC 102',
    title: 'Introduction to Problem Solving & Python',
    units: 3,
    level: 100,
    semester: 2,
    verification: unverifiedHod,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000404',
    department_id: CSC_ID,
    code: 'CSC 201',
    title: 'Computer Programming I (Object-Oriented)',
    units: 3,
    level: 200,
    semester: 1,
    verification: unverifiedMock,
    updated_at: now,
  },
  ...DEPT_SEEDS.filter((d) => d.id !== CSC_ID).flatMap((d, idx) => {
    const seqA = String(410 + idx * 2).padStart(4, '0');
    const seqB = String(411 + idx * 2).padStart(4, '0');
    return [
      {
        id: `00000000-0000-4000-8000-00000000${seqA}`,
        department_id: d.id,
        code: `${d.short_name} 101`,
        title: `Introduction to ${d.name}`,
        units: 3,
        level: 100,
        semester: 1 as const,
        verification: unverifiedMock,
        updated_at: now,
      },
      {
        id: `00000000-0000-4000-8000-00000000${seqB}`,
        department_id: d.id,
        code: 'MTS 101',
        title: 'Introductory Mathematics I (Algebra & Trig)',
        units: 3,
        level: 100,
        semester: 1 as const,
        verification: unverifiedMock,
        updated_at: now,
      },
    ];
  }),
];

export const lecturers: Lecturer[] = [
  {
    id: '00000000-0000-4000-8000-000000000501',
    department_id: CSC_ID,
    full_name: 'T. Ogunleye',
    title: 'Dr.',
    rank: 'Senior Lecturer',
    email: 't.ogunleye@futa.edu.ng',
    office_location: 'SOC Block B, Rm 112 · Mon/Wed 10–12',
    specialization: 'Algorithms & Distributed Systems',
    verification: unverifiedHod,
    updated_at: now,
  },
  ...DEPT_SEEDS.map((d, idx) => {
    const seq = String(502 + idx).padStart(4, '0');
    const slug = d.short_name.toLowerCase();
    return {
      id: `00000000-0000-4000-8000-00000000${seq}`,
      department_id: d.id,
      full_name: d.hod_name.replace(/^(Engr\.\s*)?(Prof\.|Dr\.)\s*/i, ''),
      title: d.hod_name.match(/^(Engr\.\s*)?(Prof\.|Dr\.)/i)?.[0] ?? 'Prof.',
      rank: 'Head of Department (HOD)',
      email: `hod.${slug}@futa.edu.ng`,
      office_location: `${d.office_location} · Tue/Thu 10–1`,
      specialization: `${d.name} Research & Academic Advising`,
      verification: unverifiedMock,
      updated_at: now,
    };
  }),
];

export const classReps: ClassRep[] = [
  {
    id: '00000000-0000-4000-8000-000000000601',
    department_id: CSC_ID,
    level: 100,
    full_name: 'Adebayo Tobi',
    contact: '+234 803 000 1122',
    verification: unverifiedHod,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000602',
    department_id: CSC_ID,
    level: 200,
    full_name: 'Chidinma Okafor',
    contact: null,
    verification: unverifiedNoticeboard,
    updated_at: now,
  },
  ...DEPT_SEEDS.filter((d) => d.id !== CSC_ID).map((d, idx) => {
    const seq = String(603 + idx).padStart(4, '0');
    return {
      id: `00000000-0000-4000-8000-00000000${seq}`,
      department_id: d.id,
      level: 100,
      full_name: `${d.short_name} 100L Course Rep`,
      // Per NDPR, contact is null until verified consent is recorded in the backend.
      contact: null,
      verification: unverifiedNoticeboard,
      updated_at: now,
    };
  }),
];

export const buildings: Building[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'FUTA Main Gate (North Gate)',
    type: 'gate',
    description:
      'Primary dual-carriageway entrance with right-hand pedestrian arch & campus shuttle stop.',
    lat: 7.3011,
    lng: 5.1366,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'FUTA Senate Building',
    type: 'admin',
    description:
      'Three-story cream tiered administrative complex housing Registry, Student Affairs & Clearance.',
    lat: 7.3028,
    lng: 5.1374,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'ETF Lecture Theatre',
    type: 'lecture_hall',
    description: 'Large capacity fresher lecture venue near SUB Roundabout & Obakekere.',
    lat: 7.302486,
    lng: 5.135972,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    name: 'Computer Resource Centre (CRC)',
    type: 'admin',
    description: '100L ICT biometric capture, portal registration & CBT centre behind Library.',
    lat: 7.3035,
    lng: 5.1379,
    verification: unverifiedMock,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'School of Computing (SOC) Building',
    type: 'faculty',
    description: 'Home to CSC, SEN, CYS, IFS and IFT near T.I. Francis Auditorium (Obanla).',
    lat: 7.3049,
    lng: 5.1386,
    verification: unverifiedHod,
    updated_at: now,
  },
  // Gates (2 added -> 3 total)
  {
    id: '00000000-0000-4000-8000-000000000106',
    name: 'FUTA South Gate',
    type: 'gate',
    description:
      'Southern campus entrance along Akure–Ilesha expressway serving Obakekere, Health Centre & Akindeko Hall.',
    lat: 7.293098,
    lng: 5.149719,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    name: 'FUTA West Gate',
    type: 'gate',
    description:
      'Western campus access gate near New Female/Male Hostels and academic corridors.',
    lat: 7.294086,
    lng: 5.136387,
    verification: unverifiedOsm,
    updated_at: now,
  },
  // Lecture Halls & Auditoriums (13 added -> 14 total)
  {
    id: '00000000-0000-4000-8000-000000000108',
    name: 'LT 1 (Lecture Theatre 1)',
    type: 'lecture_hall',
    description:
      'Large tiered lecture theatre west of ETF, commonly used for 100L general classes.',
    lat: 7.302594,
    lng: 5.134703,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000109',
    name: 'LT 2 (Lecture Theatre 2)',
    type: 'lecture_hall',
    description:
      'Tiered general lecture theatre immediately adjacent to LT 1 in the north academic core.',
    lat: 7.30255,
    lng: 5.134615,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000110',
    name: 'New 1,000-Capacity Auditorium (New 1K Cap)',
    type: 'lecture_hall',
    description:
      'Modern high-roof 1,000-seat auditorium directly beside the School of Physical Sciences (SPS).',
    lat: 7.29812,
    lng: 5.13173,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000111',
    name: 'Old 1,000-Capacity Auditorium & FBN Hall',
    type: 'lecture_hall',
    description:
      'Twin large 100L lecture halls beside the 1K Cap & 3-in-1 central plaza.',
    lat: 7.29816,
    lng: 5.132815,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000112',
    name: '3-in-1 Complex (Halls A, B, C)',
    type: 'lecture_hall',
    description:
      'Cluster of three side-by-side lecture halls labeled A, B, and C between Old 1K Cap and New 1K Cap.',
    lat: 7.298186,
    lng: 5.132285,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000113',
    name: '3-in-1 (SLS)',
    type: 'lecture_hall',
    description:
      'School of Life Sciences 3-in-1 lecture block along the central brick footpath.',
    lat: 7.300689,
    lng: 5.134242,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000114',
    name: '2-in-1 Lecture Theatre (A & B)',
    type: 'lecture_hall',
    description:
      'Paired lecture halls A & B in the SEMS and Old SET academic corridor.',
    lat: 7.298113,
    lng: 5.136567,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000115',
    name: 'GNS Building',
    type: 'lecture_hall',
    description:
      'General Studies (GNS) lecture building west of SAAT Annex and north of FBN.',
    lat: 7.299108,
    lng: 5.132956,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000116',
    name: 'T.I. Francis Auditorium',
    type: 'lecture_hall',
    description:
      'Major campus auditorium used for orientations, matriculation briefings, and large 100L classes.',
    lat: 7.301342,
    lng: 5.138073,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000117',
    name: 'Hilltop Auditorium',
    type: 'lecture_hall',
    description:
      'Large lecture auditorium on the Obanla ridge near the sports complex and Albert Ilemobade Library.',
    lat: 7.305347,
    lng: 5.136158,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000118',
    name: 'Bukar Ibrahim Lecture Theatre',
    type: 'lecture_hall',
    description:
      'Dedicated lecture theatre east of SEMS Phase 1 beside the 2-in-1 corridor.',
    lat: 7.298038,
    lng: 5.136172,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000119',
    name: 'CCE Lecture Hall',
    type: 'lecture_hall',
    description:
      'Center for Continuing Education lecture hall north of SIMME and east of Library.',
    lat: 7.304434,
    lng: 5.135629,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000120',
    name: 'First Bank Lecture Theatre',
    type: 'lecture_hall',
    description:
      'First Bank sponsored lecture theatre (FBN Hall) near Old 1K Cap and 3-in-1 plaza.',
    lat: 7.297894,
    lng: 5.132969,
    verification: unverifiedOsm,
    updated_at: now,
  },
  // All 10 Schools + Key Annexes (11 added -> 12 total)
  {
    id: '00000000-0000-4000-8000-000000000121',
    name: 'School of Electrical & Systems Engineering (SESE)',
    type: 'faculty',
    description:
      'SESE engineering building west of SPS on the western academic flank.',
    lat: 7.298913,
    lng: 5.130747,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000122',
    name: 'School of Infrastructural, Minerals & Manufacturing Engineering (SIMME)',
    type: 'faculty',
    description:
      'Multi-wing engineering complex uphill north of ETF Lecture Theatre.',
    lat: 7.303014,
    lng: 5.136061,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000123',
    name: 'School of Agriculture & Agricultural Technology (SAAT Complex)',
    type: 'faculty',
    description:
      'Main SAAT faculty complex facing the tarred Obanla road south of ETF.',
    lat: 7.301439,
    lng: 5.135868,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000124',
    name: 'SAAT Annex',
    type: 'faculty',
    description:
      'SAAT Annex classrooms and offices beside GNS Building and the 1K Cap plaza.',
    lat: 7.298986,
    lng: 5.133531,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000125',
    name: 'School of Earth & Mineral Sciences (SEMS)',
    type: 'faculty',
    description:
      'Arched SEMS faculty building beside the 2-in-1 A&B lecture halls.',
    lat: 7.29855,
    lng: 5.135648,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000126',
    name: 'School of Environmental Technology (SET Phase 2)',
    type: 'faculty',
    description:
      'Newer SET Phase 2 studios and departmental offices east of Old SET.',
    lat: 7.299682,
    lng: 5.137071,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000127',
    name: 'Old SET Building',
    type: 'faculty',
    description:
      'Original School of Environmental Technology block right off the main road east of SEMS.',
    lat: 7.298889,
    lng: 5.136383,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000128',
    name: 'School of Logistics & Innovation Technology (SLIT)',
    type: 'faculty',
    description:
      'Two-story SLIT main block west of SEMS and south of SAAT Annex.',
    lat: 7.298312,
    lng: 5.13487,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000129',
    name: 'School of Life Sciences (SLS)',
    type: 'faculty',
    description:
      'SLS faculty block housing Biology, Biochemistry, Microbiology, and Biotechnology.',
    lat: 7.301986,
    lng: 5.133965,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000130',
    name: 'School of Physical Sciences (SPS)',
    type: 'faculty',
    description:
      'Physical Sciences faculty complex directly west of New 1,000-Capacity Auditorium.',
    lat: 7.298194,
    lng: 5.131656,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000131',
    name: 'School of Basic Medical Sciences (SBMS / College of Health Sciences)',
    type: 'faculty',
    description:
      'Medical sciences complex at the southwest end of SPS Way.',
    lat: 7.297241,
    lng: 5.131287,
    verification: unverifiedSabiSurvey,
    updated_at: now,
  },
  // Library, Admin & ICT (5 added -> 7 total)
  {
    id: '00000000-0000-4000-8000-000000000132',
    name: 'Albert Ilemobade Library',
    type: 'library',
    description:
      'Main university library with reading halls, e-library wing, and 100L library card registration desk.',
    lat: 7.304011,
    lng: 5.134428,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000133',
    name: 'Old Senate Building',
    type: 'admin',
    description:
      'Historic administrative block adjacent to the New Senate Building.',
    lat: 7.302446,
    lng: 5.138988,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000134',
    name: 'Student Affairs Building',
    type: 'admin',
    description:
      'Handles hostel allocation clearance, student welfare, ID cards, and NYSC mobilization.',
    lat: 7.300916,
    lng: 5.138306,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000135',
    name: 'Postgraduate School',
    type: 'admin',
    description:
      'School of Postgraduate Studies administrative block near SLIT and CESRA.',
    lat: 7.298959,
    lng: 5.13499,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000136',
    name: "Students' Union Building (SUB)",
    type: 'admin',
    description:
      'SUG headquarters, student union offices, shuttle fare noticeboard, and campus hub.',
    lat: 7.304302,
    lng: 5.139534,
    verification: unverifiedOsm,
    updated_at: now,
  },
  // Hostels (6 added)
  {
    id: '00000000-0000-4000-8000-000000000137',
    name: 'Abiola Hall',
    type: 'hostel',
    description:
      'M.K.O. Abiola undergraduate hall of residence (Blocks 1–3) on the eastern hostel strip.',
    lat: 7.304122,
    lng: 5.142284,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000138',
    name: 'Akindeko Hall',
    type: 'hostel',
    description:
      'Undergraduate hall of residence at Obakekere near South Gate and the Health Centre.',
    lat: 7.294943,
    lng: 5.148301,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000139',
    name: 'Jibowu Hall & Annexes',
    type: 'hostel',
    description:
      'Female undergraduate hall and Annexes 1–3 adjacent to Abiola Hall.',
    lat: 7.304682,
    lng: 5.141979,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000140',
    name: 'Adeniyi Hostel',
    type: 'hostel',
    description:
      'Prof. Peter Adeniyi Male Hostel south of Abiola Hall along the eastern hostel road.',
    lat: 7.301936,
    lng: 5.143128,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000141',
    name: 'Jadesola Hostel',
    type: 'hostel',
    description:
      'Prof. Jadesola Female Hostel opposite Adeniyi Hostel on the eastern residential zone.',
    lat: 7.301978,
    lng: 5.14392,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000142',
    name: 'FUTASCOOP Hostel',
    type: 'hostel',
    description:
      'FUTASCOOP student residential hostel complex south of Adeniyi & Jadesola halls.',
    lat: 7.300936,
    lng: 5.143297,
    verification: unverifiedOsm,
    updated_at: now,
  },
  // Health, Sports, Food & Worship (7 added)
  {
    id: '00000000-0000-4000-8000-000000000143',
    name: 'University Health Centre (FUTA Clinic)',
    type: 'health',
    description:
      'Campus medical clinic near South Gate & Obakekere for 100L medical screening and outpatient care.',
    lat: 7.295761,
    lng: 5.149381,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000144',
    name: 'FUTA Main Sports Pitch',
    type: 'sports',
    description:
      'Main university stadium pitch and spectator stand north of the Senate and Library road.',
    lat: 7.305452,
    lng: 5.1372,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000145',
    name: 'Indoor Sports Hall & Gym',
    type: 'sports',
    description:
      'University sports complex indoor hall, gym, and basketball/tennis courts.',
    lat: 7.305616,
    lng: 5.138291,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000146',
    name: 'FUTA Central Mosque',
    type: 'worship',
    description:
      'Main campus mosque in the northern religious zone past Albert Ilemobade Library.',
    lat: 7.30762,
    lng: 5.133219,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000147',
    name: 'The Chapel of Faith',
    type: 'worship',
    description:
      'Interdenominational university Protestant chapel north of SOC and Library.',
    lat: 7.306046,
    lng: 5.133642,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000148',
    name: 'St. Albert Catholic Church',
    type: 'worship',
    description:
      'Catholic chaplaincy church in the northern religious area near Chapel of Faith.',
    lat: 7.306431,
    lng: 5.134534,
    verification: unverifiedOsm,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000149',
    name: 'Obanla / SUB Cafeteria & Food Court',
    type: 'food',
    description:
      'Cluster of campus eateries and cafeterias around the Students’ Union Building & Obanla.',
    lat: 7.304327,
    lng: 5.139483,
    verification: unverifiedOsm,
    updated_at: now,
  },
];

export const timetableEntries: TimetableEntry[] = [
  {
    id: '00000000-0000-4000-8000-000000000701',
    department_id: CSC_ID,
    level: 100,
    semester: 1,
    course_id: '00000000-0000-4000-8000-000000000401',
    day_of_week: 1,
    start_time: '08:00',
    end_time: '10:00',
    venue_building_id: '00000000-0000-4000-8000-000000000102',
    venue_note: 'ETF Lecture Theatre · Obakekere',
    verification: unverifiedHod,
    updated_at: now,
  },
  {
    id: '00000000-0000-4000-8000-000000000702',
    department_id: CSC_ID,
    level: 100,
    semester: 1,
    course_id: '00000000-0000-4000-8000-000000000402',
    day_of_week: 3,
    start_time: '10:00',
    end_time: '12:00',
    venue_building_id: '00000000-0000-4000-8000-000000000102',
    venue_note: 'Hilltop Auditorium · Obanla',
    verification: unverifiedMock,
    updated_at: now,
  },
  ...DEPT_SEEDS.filter((d) => d.id !== CSC_ID).map((d, idx) => {
    const seq = String(703 + idx).padStart(4, '0');
    const courseSeq = String(410 + idx * 2).padStart(4, '0');
    return {
      id: `00000000-0000-4000-8000-00000000${seq}`,
      department_id: d.id,
      level: 100,
      semester: 1 as const,
      course_id: `00000000-0000-4000-8000-00000000${courseSeq}`,
      day_of_week: ((idx % 5) + 1) as 1 | 2 | 3 | 4 | 5,
      start_time: '09:00',
      end_time: '11:00',
      venue_building_id: '00000000-0000-4000-8000-000000000102',
      venue_note: 'ETF Lecture Theatre · Obakekere',
      verification: unverifiedHod,
      updated_at: now,
    };
  }),
];

export const announcements: Announcement[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    title: '100L Clearance, Medical & CRC Biometric Screening Schedule',
    body: 'Newly admitted 100L and Direct Entry freshers should complete Academic Affairs clearance at the Senate Building, medical screening at the University Health Centre, and biometric capture at the Computer Resource Centre (CRC) between 8:30 AM and 3:00 PM with admission letter and O-Level printouts.',
    scope: 'university',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(2),
    verification: unverifiedMock,
    updated_at: hoursAgo(2),
  },
  {
    id: '00000000-0000-4000-8000-000000000204',
    title: 'First Semester Course Registration & Add/Drop Portal Window',
    body: 'Complete First Semester course registration on the student portal within the 15–24 credit unit limit before the Add/Drop window closes, then print your course form for your Level Adviser and HOD sign-off.',
    scope: 'university',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(5),
    verification: unverifiedMock,
    updated_at: hoursAgo(5),
  },
  {
    id: '00000000-0000-4000-8000-000000000203',
    title: 'CSC 101 Practical Grouping & Lab Manual Collection',
    body: 'Computer Science 100L students should check their practical group allocation pasted at SOC Building Room 204 noticeboard.',
    scope: 'department',
    department_id: CSC_ID,
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(12),
    verification: unverifiedHod,
    updated_at: hoursAgo(12),
  },
  {
    id: '00000000-0000-4000-8000-000000000205',
    title: 'Official Campus Shuttle Routes, Stops & Regulated Fares',
    body: 'Campus shuttles operate from South Gate and North Gate to Senate Building, Albert Ilemobade Library, ETF, and Obakekere. Check the SUG regulated fare chart at main bus stops before boarding and report overcharging at the SUB.',
    scope: 'sug',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(24),
    verification: unverifiedSug,
    updated_at: hoursAgo(24),
  },
  {
    id: '00000000-0000-4000-8000-000000000206',
    title: 'Albert Ilemobade Library Card Activation & Orientation',
    body: '100L students can visit the Albert Ilemobade Library registration desk behind CRC for library card capture, e-resource portal activation, and a briefing on reading room study hours.',
    scope: 'university',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(48),
    verification: unverifiedMock,
    updated_at: hoursAgo(48),
  },
  {
    id: '00000000-0000-4000-8000-000000000207',
    title: 'Hostel Allocation, Hall Check-in & Campus Safety Advisory',
    body: 'Freshers assigned to Abiola, Akindeko, Jibowu, Adeniyi, or Jadesola halls must complete Student Affairs clearance before hall check-in. Verify accommodation receipts only through official portal channels and save campus security contacts.',
    scope: 'sug',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(72),
    verification: unverifiedSug,
    updated_at: hoursAgo(72),
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    title: 'SESE, SIMME & SOC Orientation Briefing at T.I. Francis Auditorium',
    body: 'Dean of Students and Faculty Officers will address all 100L Engineering and Computing freshers on course registration, CGPA calculation, and laboratory safety.',
    scope: 'university',
    author_id: '00000000-0000-4000-8000-000000000301',
    published_at: hoursAgo(96),
    verification: unverifiedSug,
    updated_at: hoursAgo(96),
  },
];
