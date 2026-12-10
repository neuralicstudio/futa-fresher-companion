import type { Verification } from '../../api/types';

export type PhotoCategory = 'all' | 'lecture' | 'faculty' | 'walkway' | 'landmark';

export interface SabiPhotoShot {
  id: string;
  label: string;
  originalFile: string;
  thumbSrc: string;
  fullSrc: string;
  lat: number;
  lng: number;
  bearing: number | null;
  capturedAt: string;
}

export interface SabiGeoPlace {
  id: string;
  name: string;
  shortLabel: string;
  category: Exclude<PhotoCategory, 'all'>;
  zone: string;
  description: string;
  /** Plain-English visual clue to spot at this location. */
  landmarkTip: string;
  lat: number;
  lng: number;
  /** Primary compass direction the main photo looks toward (degrees, 0=N). */
  bearing: number | null;
  capturedAt: string;
  verification: Verification;
  /** Neighboring place IDs connected by visible walkways or immediate proximity. */
  connectedIds: string[];
  shots: SabiPhotoShot[];
}

const SABI_VERIFICATION: Verification = {
  status: 'unverified',
  source: 'Field photo survey (Sabi, EXIF GPS)',
};

const CAMPUS_VERIFICATION: Verification = {
  status: 'unverified',
  source: 'UI Mock Fixture (Pending Official CSV Import)',
};

const shot = (
  slug: string,
  label: string,
  originalFile: string,
  lat: number,
  lng: number,
  bearing: number | null,
  capturedAt: string,
): SabiPhotoShot => ({
  id: slug,
  label,
  originalFile,
  thumbSrc: `/images/sabi/thumb/${slug}.webp`,
  fullSrc: `/images/sabi/full/${slug}.webp`,
  lat,
  lng,
  bearing,
  capturedAt,
});

export const SABI_PLACES: SabiGeoPlace[] = [
  {
    id: 'lt-1',
    name: 'LT 1 (Lecture Theatre 1)',
    shortLabel: 'LT 1',
    category: 'lecture',
    zone: 'North Academic Core',
    description: 'Large tiered lecture theatre west of ETF, commonly used for 100L general classes.',
    landmarkTip: 'Look for the wide sloped roof theatre just west of ETF.',
    lat: 7.302594,
    lng: 5.134703,
    bearing: 167.1,
    capturedAt: '2026-11-18T11:42:39+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['etf', 'walkway-north-1k'],
    shots: [
      shot('lt-1', 'Front entrance', 'LT 1.JPG', 7.302594, 5.134703, 167.1, '2026-11-18T11:42:39+01:00'),
      shot('lt-1-2', 'East approach', 'LT 1_.JPG', 7.302306, 5.135189, 296.3, '2026-11-18T11:44:14+01:00'),
    ],
  },
  {
    id: 'etf',
    name: 'ETF Lecture Theatre',
    shortLabel: 'ETF',
    category: 'lecture',
    zone: 'North Academic Core',
    description: 'Major Education Trust Fund lecture complex near SIMME and SAAT.',
    landmarkTip: 'Large brick lecture hall beside the SIMME & SAAT road.',
    lat: 7.302486,
    lng: 5.135972,
    bearing: 239.5,
    capturedAt: '2026-11-18T11:46:05+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['lt-1', 'simme', 'saat', 'senate'],
    shots: [
      shot('etf-2', 'Main front', 'ETF.JPG', 7.302486, 5.135972, 239.5, '2026-11-18T11:46:05+01:00'),
      shot('etf-3', 'Facade detail', 'ETF_.JPG', 7.302486, 5.135972, 241.8, '2026-11-18T11:46:11+01:00'),
      shot('etf', 'Walkway view', 'ETF..JPG', 7.302528, 5.135928, 235.1, '2026-11-18T11:48:31+01:00'),
      shot('etf-back', 'Back side (toward LT 1)', 'ETF BACK.JPG', 7.302317, 5.135225, 76.4, '2026-11-18T11:44:34+01:00'),
    ],
  },
  {
    id: 'simme',
    name: 'SIMME Building',
    shortLabel: 'SIMME',
    category: 'faculty',
    zone: 'North Engineering Ridge',
    description: 'School of Infrastructural, Minerals and Manufacturing Engineering, north of ETF.',
    landmarkTip: 'Multi-wing engineering block uphill right behind ETF.',
    lat: 7.303014,
    lng: 5.136061,
    bearing: 29.5,
    capturedAt: '2026-11-18T11:47:15+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['etf', 'senate'],
    shots: [
      shot('simme', 'SIMME front', 'SIMME.JPG', 7.303014, 5.136061, 29.5, '2026-11-18T11:47:15+01:00'),
    ],
  },
  {
    id: 'saat',
    name: 'SAAT Complex',
    shortLabel: 'SAAT',
    category: 'faculty',
    zone: 'SAAT & Student Affairs',
    description: 'School of Agriculture and Agricultural Technology main complex.',
    landmarkTip: 'Long faculty frontage facing the tarred Obanla road.',
    lat: 7.301439,
    lng: 5.135868,
    bearing: 292.5,
    capturedAt: '2026-11-18T11:50:58+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['etf', 'saat-student-affairs-way', 'main-gate'],
    shots: [
      shot('saat', 'Main complex', 'SAAT.JPG', 7.301383, 5.135872, 292.5, '2026-11-18T11:50:58+01:00'),
      shot('saat-2', 'West approach', 'SAAT_.JPG', 7.301494, 5.135864, 270.9, '2026-11-18T11:50:40+01:00'),
    ],
  },
  {
    id: 'saat-student-affairs-way',
    name: 'Student Affairs / SAAT Way',
    shortLabel: 'SAAT Way',
    category: 'walkway',
    zone: 'SAAT & Student Affairs',
    description: 'Connecting walkway near SAAT leading toward Student Affairs and North Gate road.',
    landmarkTip: 'Tarred junction beside SAAT where campus shuttles pass.',
    lat: 7.301239,
    lng: 5.136108,
    bearing: 108.1,
    capturedAt: '2026-11-18T11:51:47+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['saat', 'main-gate', 'old-set-2in1'],
    shots: [
      shot(
        'nearby-saat-student-affair-way',
        'Student Affairs way',
        'NEARBY SAAT_ STUDENT AFFAIR WAY.JPG',
        7.301239,
        5.136108,
        108.1,
        '2026-11-18T11:51:47+01:00',
      ),
    ],
  },
  {
    id: 'walkway-north-1k',
    name: 'North Walkway to 1K Cap',
    shortLabel: 'Walkway N',
    category: 'walkway',
    zone: 'Central Spine',
    description: 'Pedestrian spine linking LT 1 and SLS down toward the 1K Cap lecture corridor.',
    landmarkTip: 'Straight shaded pedestrian path heading south toward SLS.',
    lat: 7.301436,
    lng: 5.134445,
    bearing: 193.5,
    capturedAt: '2026-11-18T12:40:09+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['lt-1', 'sls-3in1'],
    shots: [
      shot('walkway-to-1k-cap', 'Looking south to 1K Cap', 'WALKWAY TO 1K CAP.JPG', 7.301675, 5.134511, 193.5, '2026-11-18T12:40:09+01:00'),
      shot('walkway', 'Northward path view', 'WALKWAY.JPG', 7.301197, 5.134378, 11.5, '2026-11-18T12:39:51+01:00'),
    ],
  },
  {
    id: 'sls-3in1',
    name: '3-in-1 (SLS)',
    shortLabel: 'SLS 3-in-1',
    category: 'lecture',
    zone: 'SLS Corridor',
    description: 'School of Life Sciences 3-in-1 lecture block and surrounding junction.',
    landmarkTip: 'Three joined lecture halls along the central footpath.',
    lat: 7.300689,
    lng: 5.134242,
    bearing: 350.3,
    capturedAt: '2026-11-18T12:38:35+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['walkway-north-1k', 'central-brick-walkway'],
    shots: [
      shot('3-in-1-sls', 'SLS 3-in-1 building', '3 IN 1 SLS.JPG', 7.300689, 5.134242, 350.3, '2026-11-18T12:38:35+01:00'),
      shot('nearby-sls-3in1', 'Nearby approach', 'NEARBY SLS 3IN1.JPG', 7.300514, 5.134175, 12.4, '2026-11-18T12:38:16+01:00'),
    ],
  },
  {
    id: 'central-brick-walkway',
    name: 'Central Brick Walkway (near SLS)',
    shortLabel: 'Brick Path',
    category: 'walkway',
    zone: 'Central Spine',
    description: 'Paved interlocking walkway through the green belt between Obakekere halls and SLS.',
    landmarkTip: 'Interlocking brick footpath cutting through the green belt.',
    lat: 7.299633,
    lng: 5.134108,
    bearing: 357.9,
    capturedAt: '2026-11-18T12:36:56+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['sls-3in1', 'walkway-to-1k-fbn'],
    shots: [
      shot('img-0308', 'Brick pedestrian walkway', 'IMG_0308.JPG', 7.299633, 5.134108, 357.9, '2026-11-18T12:36:56+01:00'),
    ],
  },
  {
    id: 'walkway-to-1k-fbn',
    name: 'Walkway to 1K, FBN & 3-in-1',
    shortLabel: '1K/FBN Way',
    category: 'walkway',
    zone: 'Obakekere Junction',
    description: 'Central footpath junction branching to FBN, Old 1K Cap, SAAT Annex, and 3-in-1.',
    landmarkTip: 'Fork in the paved walkway leading toward FBN and SAAT Annex.',
    lat: 7.299142,
    lng: 5.134525,
    bearing: 10.6,
    capturedAt: '2026-11-18T12:36:30+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['central-brick-walkway', 'saat-annex', 'nearby-saat-gns'],
    shots: [
      shot('walkway-to-1k-fbn-3in1', 'Junction walkway', 'WALKWAY TO 1K,FBN, 3IN1.JPG', 7.299142, 5.134525, 10.6, '2026-11-18T12:36:30+01:00'),
    ],
  },
  {
    id: 'saat-annex',
    name: 'SAAT Annex',
    shortLabel: 'SAAT Annex',
    category: 'faculty',
    zone: 'Obakekere Core',
    description: 'SAAT Annex classrooms and offices beside GNS Building.',
    landmarkTip: 'Two-wing annex block facing the open lawn beside GNS.',
    lat: 7.298986,
    lng: 5.133531,
    bearing: 21.1,
    capturedAt: '2026-11-18T11:59:40+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['walkway-to-1k-fbn', 'gns-building', 'nearby-saat-gns'],
    shots: [
      shot('saat-annex', 'SAAT Annex front', 'SAAT ANNEX.JPG', 7.298986, 5.133531, 21.1, '2026-11-18T11:59:40+01:00'),
    ],
  },
  {
    id: 'gns-building',
    name: 'GNS Building',
    shortLabel: 'GNS',
    category: 'lecture',
    zone: 'Obakekere Core',
    description: 'General Studies (GNS) building west of SAAT Annex and north of FBN.',
    landmarkTip: 'Stand-alone GNS building just west of SAAT Annex.',
    lat: 7.299108,
    lng: 5.132956,
    bearing: 6.1,
    capturedAt: '2026-11-18T12:00:48+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['saat-annex', 'junction-1k-3in1'],
    shots: [
      shot('gns-building', 'GNS Building front', 'GNS BUILDING.JPG', 7.299108, 5.132956, 6.1, '2026-11-18T12:00:48+01:00'),
    ],
  },
  {
    id: 'junction-1k-3in1',
    name: '1K Cap & 3-in-1 Plaza',
    shortLabel: '1K–3in1 Plaza',
    category: 'walkway',
    zone: 'Obakekere Core',
    description: 'Open forecourt connecting GNS, FBN / Old 1K Cap, and the 3-in-1 lecture complex.',
    landmarkTip: 'Wide open concrete plaza between Old 1K Cap and 3-in-1 A/B/C.',
    lat: 7.298522,
    lng: 5.132844,
    bearing: 221.4,
    capturedAt: '2026-11-18T12:17:16+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['gns-building', 'fbn-old-1k', 'three-in-one'],
    shots: [
      shot('1k-cap-3in1-a-b-c', 'Plaza view to 3-in-1 A/B/C', '1K CAP-3IN1 A,B,C.JPG', 7.298522, 5.132844, 221.4, '2026-11-18T12:17:16+01:00'),
    ],
  },
  {
    id: 'fbn-old-1k',
    name: 'FBN & Old 1K Cap',
    shortLabel: 'FBN / Old 1K',
    category: 'lecture',
    zone: 'Obakekere Core',
    description: 'FBN Hall and the adjacent Old 1,000-Capacity lecture auditorium.',
    landmarkTip: 'Twin large lecture halls right beside the 1K plaza.',
    lat: 7.298160,
    lng: 5.132815,
    bearing: 156.8,
    capturedAt: '2026-11-18T12:02:31+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['junction-1k-3in1', 'three-in-one'],
    shots: [
      shot('fbn', 'FBN Hall', 'FBN.JPG', 7.298169, 5.132814, 156.8, '2026-11-18T12:02:31+01:00'),
      shot('old-1k-cap', 'Old 1K Cap', 'OLD 1K CAP.JPG', 7.29815, 5.132817, 207.7, '2026-11-18T12:02:36+01:00'),
    ],
  },
  {
    id: 'three-in-one',
    name: '3-in-1 Complex (A, B, C)',
    shortLabel: '3-in-1 A/B/C',
    category: 'lecture',
    zone: 'Obakekere Core',
    description: 'Cluster of lecture halls A, B, and C between Old 1K Cap and New 1K Cap.',
    landmarkTip: 'Three side-by-side lecture halls labeled A, B, and C.',
    lat: 7.298186,
    lng: 5.132285,
    bearing: 190.9,
    capturedAt: '2026-11-18T12:03:57+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['fbn-old-1k', 'junction-1k-3in1', 'new-1k-cap'],
    shots: [
      shot('3-in-1', 'Main 3-in-1 view', '3 IN 1.JPG', 7.298322, 5.132417, 190.9, '2026-11-18T12:03:57+01:00'),
      shot('side-view-3in1-a', 'Side view (3-in-1 A)', 'SIDE VIEW 3IN1 A.JPG', 7.298186, 5.132608, 228.3, '2026-11-18T12:03:13+01:00'),
      shot('3in1-a', '3-in-1 Hall A', '3IN1_A.JPG', 7.297994, 5.132128, 166.5, '2026-11-18T12:05:32+01:00'),
      shot('3in1b', '3-in-1 Hall B', '3IN1B.JPG', 7.298319, 5.132072, 200.1, '2026-11-18T12:04:52+01:00'),
      shot('3in1b-2', '3-in-1 Hall B (east side)', '3IN1B_.JPG', 7.298294, 5.132342, 232.8, '2026-11-18T12:04:23+01:00'),
      shot('3in1-c', '3-in-1 Hall C', '3IN1 C.JPG', 7.298003, 5.132147, 170.0, '2026-11-18T12:05:40+01:00'),
    ],
  },
  {
    id: 'new-1k-cap',
    name: 'New 1K Cap',
    shortLabel: 'New 1K',
    category: 'lecture',
    zone: 'West Science Wing',
    description: 'New 1,000-Capacity lecture auditorium right next to SPS.',
    landmarkTip: 'Modern high-roof 1,000-seat hall directly beside SPS.',
    lat: 7.298120,
    lng: 5.131730,
    bearing: 184.2,
    capturedAt: '2026-11-18T12:07:04+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['three-in-one', 'sps', 'sps-sbms-way'],
    shots: [
      shot('new-1k-cap', 'Main facade', 'NEW 1K CAP.JPG', 7.298153, 5.131778, 184.2, '2026-11-18T12:07:04+01:00'),
      shot('new-1kcap', 'Side angle', 'NEW 1KCAP.JPG', 7.298086, 5.131681, 174.3, '2026-11-18T12:06:46+01:00'),
    ],
  },
  {
    id: 'sps',
    name: 'SPS (Physical Sciences)',
    shortLabel: 'SPS',
    category: 'faculty',
    zone: 'West Science Wing',
    description: 'School of Physical Sciences complex beside New 1K Cap.',
    landmarkTip: 'Yellow/cream Physical Sciences block west of New 1K Cap.',
    lat: 7.298194,
    lng: 5.131656,
    bearing: 268.2,
    capturedAt: '2026-11-18T12:07:29+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['new-1k-cap', 'sps-sbms-way', 'sbms'],
    shots: [
      shot('sps', 'SPS complex', 'SPS.JPG', 7.298194, 5.131656, 268.2, '2026-11-18T12:07:29+01:00'),
    ],
  },
  {
    id: 'sps-sbms-way',
    name: 'SPS & SBMS Way',
    shortLabel: 'SPS/SBMS Way',
    category: 'walkway',
    zone: 'West Science Wing',
    description: 'Approach road linking SPS, New 1K Cap, 3-in-1 A&B, and the path down to SBMS.',
    landmarkTip: 'Paved road sloping south past SPS toward SBMS.',
    lat: 7.298639,
    lng: 5.131501,
    bearing: 214.9,
    capturedAt: '2026-11-18T12:14:09+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['sps', 'new-1k-cap', 'sbms'],
    shots: [
      shot('sps-way', 'SPS Way', 'SPS WAY.JPG', 7.298631, 5.131508, 214.9, '2026-11-18T12:14:09+01:00'),
      shot('sps-sbms-way', 'SPS & SBMS Way', 'SPS & SBMS WAY .JPG', 7.298658, 5.131481, 216.1, '2026-11-18T12:15:02+01:00'),
      shot('new-1k-cap-3in1-a-b', 'View toward New 1K & 3-in-1 A&B', 'NEW 1K CAP, 3IN1 A&B.JPG', 7.298628, 5.131514, 142.1, '2026-11-18T12:14:22+01:00'),
    ],
  },
  {
    id: 'sbms',
    name: 'SBMS (Basic Medical Sciences)',
    shortLabel: 'SBMS',
    category: 'faculty',
    zone: 'Southwest Medical Wing',
    description: 'School of Basic Medical Sciences building at the southwest end of the survey.',
    landmarkTip: 'Large medical sciences block at the far southwest end of SPS Way.',
    lat: 7.297241,
    lng: 5.131287,
    bearing: 296.9,
    capturedAt: '2026-11-18T12:11:08+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['sps', 'sps-sbms-way'],
    shots: [
      shot('sbms-3', 'Main building', 'SBMS.JPG', 7.297128, 5.131272, 296.9, '2026-11-18T12:11:08+01:00'),
      shot('sbms-4', 'Front facade', 'SBMS_.JPG', 7.297128, 5.131272, 299.8, '2026-11-18T12:11:06+01:00'),
      shot('sbms', 'East approach', 'SBMS-.JPG', 7.297347, 5.131297, 276.7, '2026-11-18T12:10:23+01:00'),
      shot('sbms-2', 'Wide approach', 'SBMS...JPG', 7.297361, 5.131308, 254.3, '2026-11-18T12:10:12+01:00'),
    ],
  },
  {
    id: 'nearby-saat-gns',
    name: 'Nearby SAAT Annex & GNS Junction',
    shortLabel: 'SAAT/SLIT Way',
    category: 'walkway',
    zone: 'Obakekere Junction',
    description: 'Crossroads connecting SAAT Annex, GNS Building, and the approach toward SLIT.',
    landmarkTip: 'Open crossroads between SAAT Annex and the SLIT walkway.',
    lat: 7.298459,
    lng: 5.134139,
    bearing: 47.2,
    capturedAt: '2026-11-18T12:21:33+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['saat-annex', 'walkway-to-1k-fbn', 'slit-main'],
    shots: [
      shot('nearby-saat-annex', 'Looking toward SAAT Annex', 'NEARBY SAAT ANNEX.JPG', 7.298469, 5.134183, 47.2, '2026-11-18T12:21:33+01:00'),
      shot('near-by-gns-building', 'Looking toward GNS', 'NEAR BY GNS BUILDING.JPG', 7.298436, 5.134203, 35.8, '2026-11-18T12:21:45+01:00'),
      shot('slit-nearby', 'Looking SE toward SLIT', 'SLIT NEARBY.JPG', 7.298472, 5.134031, 143.3, '2026-11-18T12:20:48+01:00'),
    ],
  },
  {
    id: 'slit-main',
    name: 'SLIT (Logistics & Innovation Tech)',
    shortLabel: 'SLIT',
    category: 'faculty',
    zone: 'Obakekere East',
    description: 'School of Logistics and Innovation Technology main block west of SEMS.',
    landmarkTip: 'Two-story Logistics & Innovation Tech block just west of SEMS.',
    lat: 7.298312,
    lng: 5.134870,
    bearing: 199.6,
    capturedAt: '2026-11-18T12:23:54+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['nearby-saat-gns', 'sems', 'slit-south'],
    shots: [
      shot('slit-2', 'Main facade', 'SLIT.JPG', 7.298397, 5.134903, 199.6, '2026-11-18T12:23:54+01:00'),
      shot('slit', 'West wing', 'SLIT..JPG', 7.298228, 5.134836, 182.2, '2026-11-18T12:23:30+01:00'),
    ],
  },
  {
    id: 'slit-south',
    name: 'SLIT South Wing & Nearby',
    shortLabel: 'SLIT South',
    category: 'faculty',
    zone: 'Southeast Corridor',
    description: 'Southern SLIT buildings and nearby walkway south of SEMS.',
    landmarkTip: 'Southern SLIT block along the shaded walkway below SEMS.',
    lat: 7.297404,
    lng: 5.135616,
    bearing: 219.7,
    capturedAt: '2026-11-18T12:31:09+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['slit-main', 'nearby-sems'],
    shots: [
      shot('slit-3', 'South block', 'SLIT_.JPG', 7.297422, 5.1356, 219.7, '2026-11-18T12:31:09+01:00'),
      shot('slitt', 'Side perspective', 'SLITT.JPG', 7.297436, 5.1356, 239.5, '2026-11-18T12:31:15+01:00'),
      shot('nearby-slit', 'Nearby walkway', 'NEARBY SLIT.JPG', 7.297353, 5.135647, 198.4, '2026-11-18T12:31:41+01:00'),
    ],
  },
  {
    id: 'sems',
    name: 'SEMS & 2-in-1 A&B',
    shortLabel: 'SEMS',
    category: 'faculty',
    zone: 'Southeast Academic Zone',
    description: 'School of Earth & Mineral Sciences and the neighboring 2-in-1 A&B lecture halls.',
    landmarkTip: 'Distinctive arched SEMS facade beside the 2-in-1 A&B halls.',
    lat: 7.298550,
    lng: 5.135648,
    bearing: 164.5,
    capturedAt: '2026-11-18T12:25:49+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['slit-main', 'old-set-2in1', 'nearby-sems'],
    shots: [
      shot('sems', 'SEMS front', 'SEMS.JPG', 7.298714, 5.135894, 164.5, '2026-11-18T12:25:49+01:00'),
      shot('sems-2', 'West corner', 'SEMS_.JPG', 7.298611, 5.135672, 121.9, '2026-11-18T12:25:17+01:00'),
      shot('sems-slide-view', 'Side view from SLIT', 'SEMS SLIDE VIEW.JPG', 7.298442, 5.135314, 96.7, '2026-11-18T12:24:36+01:00'),
      shot('sems-side', 'South flank', 'SEMS SIDE .JPG', 7.298203, 5.135514, 154.9, '2026-11-18T12:29:38+01:00'),
      shot('2-in-1-a-b', '2-in-1 A&B next to SEMS', '2 IN 1 A&B.JPG', 7.298725, 5.135908, 116.1, '2026-11-18T12:26:02+01:00'),
    ],
  },
  {
    id: 'nearby-sems',
    name: 'Nearby SEMS Walkway',
    shortLabel: 'Near SEMS',
    category: 'walkway',
    zone: 'Southeast Corridor',
    description: 'Walkway running south from SEMS toward SLIT South Wing.',
    landmarkTip: 'Walkway heading south between SEMS and SLIT South.',
    lat: 7.297834,
    lng: 5.135542,
    bearing: 218.2,
    capturedAt: '2026-11-18T12:30:15+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['sems', 'slit-south'],
    shots: [
      shot('nearby-sems', 'Looking SW from SEMS', 'NEARBY SEMS.JPG', 7.297881, 5.135539, 218.2, '2026-11-18T12:30:15+01:00'),
      shot('near-by-sems', 'Further down walkway', 'NEAR BY SEMS.JPG', 7.297786, 5.135544, 232.9, '2026-11-18T12:30:28+01:00'),
    ],
  },
  {
    id: 'old-set-2in1',
    name: 'Old SET & 2-in-1 Hall',
    shortLabel: 'Old SET / 2in1',
    category: 'lecture',
    zone: 'Southeast Academic Zone',
    description: 'Old School of Environmental Technology block and 2-in-1 hall east of SEMS.',
    landmarkTip: 'Old SET complex and 2-in-1 lecture hall right off the main road.',
    lat: 7.298889,
    lng: 5.136383,
    bearing: 6.1,
    capturedAt: '2026-11-18T12:27:36+01:00',
    verification: SABI_VERIFICATION,
    connectedIds: ['sems', 'saat-student-affairs-way'],
    shots: [
      shot('old-set', 'Old SET main view', 'OLD SET.JPG', 7.298886, 5.136386, 6.1, '2026-11-18T12:27:36+01:00'),
      shot('old-set-2', 'Old SET angle', 'OLD SET_.JPG', 7.298892, 5.136372, 2.3, '2026-11-18T12:27:28+01:00'),
      shot('2-in-1', '2-in-1 Hall facing south', '2 IN 1 .JPG', 7.298889, 5.136392, 161.8, '2026-11-18T12:27:42+01:00'),
    ],
  },
  {
    id: 'main-gate',
    name: 'FUTA Main Gate (North Gate)',
    shortLabel: 'North Gate',
    category: 'landmark',
    zone: 'North Gate Entrance',
    description: 'Primary pedestrian archway and campus shuttle stop into Obanla.',
    landmarkTip: 'Walk through the right pedestrian arch; campus shuttles park here.',
    lat: 7.3011,
    lng: 5.1366,
    bearing: 295,
    capturedAt: '2026-10-13T10:00:00+01:00',
    verification: CAMPUS_VERIFICATION,
    connectedIds: ['saat-student-affairs-way', 'saat', 'senate'],
    shots: [
      {
        id: 'gate-hero',
        label: 'North Gate entrance',
        originalFile: 'gate.webp',
        thumbSrc: '/images/campus/gate.webp',
        fullSrc: '/images/campus/gate.webp',
        lat: 7.3011,
        lng: 5.1366,
        bearing: 295,
        capturedAt: '2026-10-13T10:00:00+01:00',
      },
    ],
  },
  {
    id: 'senate',
    name: 'FUTA Senate Building',
    shortLabel: 'Senate',
    category: 'landmark',
    zone: 'Obanla Core',
    description: 'Central administration complex housing Registry, Student Affairs & Clearance.',
    landmarkTip: 'Cream 3-story administrative block with maroon pillars.',
    lat: 7.3028,
    lng: 5.1374,
    bearing: 260,
    capturedAt: '2026-10-13T10:00:00+01:00',
    verification: CAMPUS_VERIFICATION,
    connectedIds: ['main-gate', 'etf', 'simme'],
    shots: [
      {
        id: 'senate-hero',
        label: 'Senate front facade',
        originalFile: 'senate.webp',
        thumbSrc: '/images/campus/senate.webp',
        fullSrc: '/images/campus/senate.webp',
        lat: 7.3028,
        lng: 5.1374,
        bearing: 260,
        capturedAt: '2026-10-13T10:00:00+01:00',
      },
    ],
  },
];

const KEYWORD_ALIASES: [string, string][] = [
  ['clearance', 'senate'],
  ['registry', 'senate'],
  ['senate', 'senate'],
  ['north gate', 'main-gate'],
  ['main gate', 'main-gate'],
  ['gate', 'main-gate'],
  ['etf', 'etf'],
  ['lt 1', 'lt-1'],
  ['lt1', 'lt-1'],
  ['gns', 'gns-building'],
  ['slit', 'slit-main'],
  ['sems', 'sems'],
  ['sbms', 'sbms'],
  ['sps', 'sps'],
  ['saat annex', 'saat-annex'],
  ['saat', 'saat'],
  ['simme', 'simme'],
  ['sls', 'sls-3in1'],
  ['3-in-1', 'three-in-one'],
  ['3in1', 'three-in-one'],
  ['new 1k', 'new-1k-cap'],
  ['old 1k', 'fbn-old-1k'],
  ['fbn', 'fbn-old-1k'],
  ['1k', 'new-1k-cap'],
  ['set', 'old-set-2in1'],
];

/**
 * Resolve a URL ?to= or ?from= parameter (ID, short label, venue note, or school code)
 * to a matching SabiGeoPlace.
 */
export function resolvePlaceQuery(
  query: string,
  places: SabiGeoPlace[] = SABI_PLACES,
): SabiGeoPlace | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  const exact = places.find(
    (p) => p.id.toLowerCase() === q || p.shortLabel.toLowerCase() === q,
  );
  if (exact) return exact;

  for (const [needle, targetId] of KEYWORD_ALIASES) {
    if (q.includes(needle)) {
      const hit = places.find((p) => p.id === targetId);
      if (hit) return hit;
    }
  }

  return (
    places.find(
      (p) =>
        p.name.toLowerCase().includes(q) || p.shortLabel.toLowerCase().includes(q),
    ) ?? null
  );
}
