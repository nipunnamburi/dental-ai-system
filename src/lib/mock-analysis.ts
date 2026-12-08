import { analyzeRadiographLive } from '@/lib/api-client';
import type {
  AnalysisResult,
  AnalyzedScanRecord,
  FdiNumber,
  ImplantFinding,
  ImpactedToothFinding,
  MissingToothFinding,
  NormalizedPoint,
  ScanCase,
  StructuralAnomaly,
  SupernumeraryFinding,
  ToothConditionClass,
  ToothSegmentation,
} from '@/types/radiograph';

/**
 * Generates an anatomical crown-to-root polygon in the 1000x500 panoramic viewBox space.
 */
function makeToothPolygon(
  cx: number,
  cy: number,
  width: number,
  height: number,
  arch: 'upper' | 'lower',
  tiltDeg = 0
): NormalizedPoint[] {
  const hw = width / 2;
  const hh = height / 2;
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Upper teeth have wider crown at bottom (+hh) and tapered root at top (-hh).
  // Lower teeth have wider crown at top (-hh) and tapered root at bottom (+hh).
  const raw: NormalizedPoint[] =
    arch === 'upper'
      ? [
          [-hw * 0.45, -hh],
          [hw * 0.45, -hh],
          [hw * 0.85, -hh * 0.25],
          [hw, hh * 0.45],
          [hw * 0.78, hh],
          [-hw * 0.78, hh],
          [-hw, hh * 0.45],
          [-hw * 0.85, -hh * 0.25],
        ]
      : [
          [-hw * 0.78, -hh],
          [hw * 0.78, -hh],
          [hw, -hh * 0.45],
          [hw * 0.85, hh * 0.25],
          [hw * 0.45, hh],
          [-hw * 0.45, hh],
          [-hw * 0.85, hh * 0.25],
          [-hw, -hh * 0.45],
        ];

  return raw.map(([dx, dy]) => [
    Math.round(cx + dx * cos - dy * sin),
    Math.round(cy + dx * sin + dy * cos),
  ]);
}

function computeConditionCounts(
  teeth: ToothSegmentation[],
  implants: ImplantFinding[]
): Record<ToothConditionClass, number> {
  const counts: Record<ToothConditionClass, number> = {
    normal: 0,
    cavity_involved: 0,
    impacted: 0,
    filling: 0,
  };
  for (const t of teeth) {
    counts[t.condition] += 1;
  }
  for (const imp of implants) {
    counts[imp.condition] += 1;
  }
  return counts;
}

const FDI_NAMES: Record<FdiNumber, string> = {
  '18': 'Maxillary Right 3rd Molar',
  '17': 'Maxillary Right 2nd Molar',
  '16': 'Maxillary Right 1st Molar',
  '15': 'Maxillary Right 2nd Premolar',
  '14': 'Maxillary Right 1st Premolar',
  '13': 'Maxillary Right Canine',
  '12': 'Maxillary Right Lateral Incisor',
  '11': 'Maxillary Right Central Incisor',
  '21': 'Maxillary Left Central Incisor',
  '22': 'Maxillary Left Lateral Incisor',
  '23': 'Maxillary Left Canine',
  '24': 'Maxillary Left 1st Premolar',
  '25': 'Maxillary Left 2nd Premolar',
  '26': 'Maxillary Left 1st Molar',
  '27': 'Maxillary Left 2nd Molar',
  '28': 'Maxillary Left 3rd Molar',
  '31': 'Mandibular Left Central Incisor',
  '32': 'Mandibular Left Lateral Incisor',
  '33': 'Mandibular Left Canine',
  '34': 'Mandibular Left 1st Premolar',
  '35': 'Mandibular Left 2nd Premolar',
  '36': 'Mandibular Left 1st Molar',
  '37': 'Mandibular Left 2nd Molar',
  '38': 'Mandibular Left 3rd Molar',
  '41': 'Mandibular Right Central Incisor',
  '42': 'Mandibular Right Lateral Incisor',
  '43': 'Mandibular Right Canine',
  '44': 'Mandibular Right 1st Premolar',
  '45': 'Mandibular Right 2nd Premolar',
  '46': 'Mandibular Right 1st Molar',
  '47': 'Mandibular Right 2nd Molar',
  '48': 'Mandibular Right 3rd Molar',
};

function makeTooth(
  fdi: FdiNumber,
  cx: number,
  cy: number,
  w: number,
  h: number,
  arch: 'upper' | 'lower',
  condition: ToothConditionClass,
  confidence: number,
  tiltDeg = 0,
  notes?: string
): ToothSegmentation {
  return {
    id: `tooth-${fdi}`,
    fdi,
    label: FDI_NAMES[fdi],
    condition,
    confidence,
    polygon: makeToothPolygon(cx, cy, w, h, arch, tiltDeg),
    centroid: [cx, cy],
    badgePosition: [cx, arch === 'upper' ? cy - h * 0.68 : cy + h * 0.68],
    notes,
  };
}

// ============================================================================
// CASE 1: John H. Miller — Multi-Implant + Peri-implantitis + Impacted + Mesiodens
// ============================================================================
const case1Teeth: ToothSegmentation[] = [
  makeTooth('17', 274, 218, 36, 74, 'upper', 'normal', 0.97, -6),
  makeTooth('14', 336, 224, 28, 76, 'upper', 'filling', 0.94, -4, 'Radiopaque coronal restoration'),
  makeTooth('13', 388, 228, 26, 82, 'upper', 'normal', 0.96, -2),
  makeTooth('12', 418, 232, 22, 74, 'upper', 'normal', 0.95, 0),
  makeTooth('11', 450, 234, 24, 78, 'upper', 'cavity_involved', 0.91, 2, 'Distoproximal radiolucency'),
  makeTooth('21', 536, 234, 24, 78, 'upper', 'normal', 0.96, -2),
  makeTooth('22', 566, 232, 22, 74, 'upper', 'normal', 0.95, 0),
  makeTooth('23', 596, 228, 26, 82, 'upper', 'cavity_involved', 0.89, 3, 'Mesial cervical caries'),
  makeTooth('24', 626, 224, 26, 74, 'upper', 'normal', 0.94, 4),
  makeTooth('27', 782, 222, 36, 74, 'upper', 'filling', 0.95, 6, 'Occlusal amalgam/composite'),
  // Lower arch
  makeTooth('48', 228, 326, 36, 66, 'lower', 'impacted', 0.94, 34, 'Mesioangular third molar impaction'),
  makeTooth('45', 376, 336, 26, 76, 'lower', 'normal', 0.96, 2),
  makeTooth('44', 406, 338, 25, 76, 'lower', 'normal', 0.97, 1),
  makeTooth('43', 432, 342, 23, 80, 'lower', 'normal', 0.95, 0),
  makeTooth('42', 462, 344, 19, 72, 'lower', 'normal', 0.94, 0),
  makeTooth('41', 488, 344, 18, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('31', 514, 344, 18, 72, 'lower', 'normal', 0.96, 0),
  makeTooth('32', 540, 344, 19, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('33', 568, 342, 23, 80, 'lower', 'normal', 0.96, 0),
  makeTooth('35', 602, 336, 25, 76, 'lower', 'normal', 0.94, -2),
  makeTooth('37', 696, 330, 38, 78, 'lower', 'filling', 0.96, -8, 'Class I occlusal restoration'),
  makeTooth('38', 802, 344, 34, 64, 'lower', 'impacted', 0.93, -24, 'Impacted left mandibular 3rd molar'),
];

const case1Anomalies: StructuralAnomaly[] = [
  {
    id: 'anom-1',
    type: 'peri_implantitis',
    label: 'Peri-implantitis Alert',
    severity: 'critical',
    affectedFdi: '46',
    measurementMm: 3.8,
    region: [310, 295, 52, 86],
    description:
      'Circumferential crater-like radiolucency around coronal 3 threads of Implant #46 consistent with active peri-implantitis.',
  },
  {
    id: 'anom-2',
    type: 'crestal_bone_loss',
    label: 'Crestal Bone Loss (3mm)',
    severity: 'warning',
    affectedFdi: '16',
    measurementMm: 3.0,
    region: [285, 182, 48, 82],
    description:
      'Vertical crestal bone resorption (~3.0 mm) observed along the mesial aspect of Implant #16.',
  },
  {
    id: 'anom-3',
    type: 'periapical_bone_loss',
    label: 'Periapical Bone Loss',
    severity: 'warning',
    affectedFdi: '11',
    measurementMm: 2.4,
    region: [435, 182, 34, 42],
    description:
      'Early periapical radiolucent widening adjacent to #11 apex and midline supernumerary bud.',
  },
];

const case1Implants: ImplantFinding[] = [
  {
    id: 'imp-26',
    fdi: '26',
    label: 'Implant #26',
    condition: 'normal',
    statusLabel: 'Normal',
    severity: 'normal',
    confidence: 0.97,
    polygon: makeToothPolygon(742, 218, 28, 76, 'upper', 4),
    centroid: [742, 218],
    badgePosition: [742, 162],
    anomalies: [],
  },
  {
    id: 'imp-34',
    fdi: '34',
    label: 'Implant #34',
    condition: 'filling',
    statusLabel: 'Normal',
    severity: 'normal',
    confidence: 0.95,
    polygon: makeToothPolygon(638, 336, 26, 76, 'lower', -2),
    centroid: [638, 336],
    badgePosition: [638, 392],
    anomalies: [],
  },
  {
    id: 'imp-46',
    fdi: '46',
    label: 'Implant #46',
    condition: 'cavity_involved',
    statusLabel: 'Peri-implantitis Alert',
    severity: 'critical',
    confidence: 0.92,
    polygon: makeToothPolygon(336, 334, 30, 76, 'lower', 4),
    centroid: [336, 334],
    badgePosition: [336, 390],
    anomalies: [case1Anomalies[0]],
  },
  {
    id: 'imp-16',
    fdi: '16',
    label: 'Implant #16',
    condition: 'impacted',
    statusLabel: 'Crestal Bone Loss (3mm)',
    severity: 'warning',
    confidence: 0.91,
    polygon: makeToothPolygon(308, 222, 28, 74, 'upper', -4),
    centroid: [308, 222],
    badgePosition: [308, 168],
    anomalies: [case1Anomalies[1]],
  },
];

const case1Missing: MissingToothFinding[] = [
  { fdi: '15', label: 'Maxillary Right 2nd Premolar', regionCenter: [362, 225], notes: 'Edentulous span adjacent to #14' },
  { fdi: '25', label: 'Maxillary Left 2nd Premolar', regionCenter: [684, 225], notes: 'Healed edentulous ridge' },
  { fdi: '36', label: 'Mandibular Left 1st Molar', regionCenter: [666, 332], notes: 'Mesial drift of #37 noted' },
  { fdi: '47', label: 'Mandibular Right 2nd Molar', regionCenter: [285, 334], notes: 'Post-extraction alveolar remodeling' },
];

const case1Impacted: ImpactedToothFinding[] = [
  {
    fdi: '48',
    classification: 'Mesioangular',
    centroid: [228, 326],
    severity: 'warning',
    notes: 'Partial bony impaction tilted mesially toward edentulous #47 site',
  },
  {
    fdi: '38',
    classification: 'Horizontal',
    centroid: [802, 344],
    severity: 'critical',
    notes: 'Deeply impacted within left mandibular ramus proximity',
  },
];

const case1Supernumerary: SupernumeraryFinding[] = [
  {
    id: 'sup-1',
    name: 'Mesiodens',
    regionLabel: 'Premaxillary Midline (11–21)',
    polygon: makeToothPolygon(494, 194, 22, 46, 'upper', 8),
    centroid: [494, 194],
    confidence: 0.90,
    notes: 'Conical supernumerary tooth structure located superiorly between #11 and #21 roots.',
  },
];

// ============================================================================
// CASE 2: Elena R. Vance — Retained Root + Restorations + Edentulous Sites
// ============================================================================
const case2Teeth: ToothSegmentation[] = [
  makeTooth('17', 228, 212, 36, 74, 'upper', 'normal', 0.96, -8),
  makeTooth('16', 274, 216, 36, 74, 'upper', 'normal', 0.97, -5),
  makeTooth('15', 310, 218, 26, 74, 'upper', 'normal', 0.95, -2),
  makeTooth('14', 340, 220, 26, 74, 'upper', 'normal', 0.96, -2),
  makeTooth('13', 370, 220, 25, 80, 'upper', 'normal', 0.96, 0),
  makeTooth('12', 404, 222, 22, 72, 'upper', 'normal', 0.95, 0),
  makeTooth('11', 436, 224, 24, 76, 'upper', 'cavity_involved', 0.90, 0, 'Mesial incisal caries'),
  makeTooth('21', 534, 224, 24, 76, 'upper', 'normal', 0.96, 0),
  makeTooth('22', 562, 222, 22, 72, 'upper', 'normal', 0.95, 0),
  makeTooth('23', 590, 220, 25, 80, 'upper', 'normal', 0.96, 2),
  makeTooth('26', 662, 218, 30, 74, 'upper', 'filling', 0.94, 4, 'Full coverage coronal restoration'),
  makeTooth('28', 754, 218, 36, 74, 'upper', 'impacted', 0.89, 10, 'Supraerupted / malposed terminal molar'),
  // Lower arch
  makeTooth('48', 238, 316, 38, 70, 'lower', 'impacted', 0.93, 24, 'Mesially tilted third molar'),
  makeTooth('47', 288, 326, 38, 76, 'lower', 'normal', 0.97, 8),
  makeTooth('46', 332, 330, 36, 76, 'lower', 'normal', 0.96, 4),
  makeTooth('45', 370, 344, 22, 54, 'lower', 'cavity_involved', 0.95, 2, 'Grossly carious retained root with periapical lesion'),
  makeTooth('44', 402, 336, 24, 76, 'lower', 'normal', 0.96, 0),
  makeTooth('43', 430, 338, 23, 80, 'lower', 'normal', 0.96, 0),
  makeTooth('42', 456, 340, 19, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('41', 480, 340, 18, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('31', 506, 340, 18, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('32', 530, 340, 19, 72, 'lower', 'normal', 0.95, 0),
  makeTooth('33', 558, 338, 23, 80, 'lower', 'normal', 0.96, 0),
  makeTooth('34', 588, 336, 24, 76, 'lower', 'normal', 0.96, -2),
  makeTooth('35', 622, 334, 25, 76, 'lower', 'normal', 0.95, -2),
  makeTooth('36', 662, 332, 38, 76, 'lower', 'filling', 0.95, -4, 'MO composite restoration'),
  makeTooth('37', 710, 330, 38, 76, 'lower', 'normal', 0.96, -8),
  makeTooth('38', 782, 344, 38, 66, 'lower', 'impacted', 0.94, -36, 'Mesioangular impaction against #37 distal root'),
];

const case2Anomalies: StructuralAnomaly[] = [
  {
    id: 'anom-c2-1',
    type: 'periapical_bone_loss',
    label: 'Periapical Bone Loss (4.2mm)',
    severity: 'critical',
    affectedFdi: '45',
    measurementMm: 4.2,
    region: [348, 346, 44, 52],
    description:
      'Well-defined periapical radiolucency (4.2 mm) beneath retained root #45 indicating chronic apical periodontitis.',
  },
  {
    id: 'anom-c2-2',
    type: 'crestal_bone_loss',
    label: 'Crestal Bone Loss (2.2mm)',
    severity: 'warning',
    affectedFdi: '25',
    measurementMm: 2.2,
    region: [614, 195, 42, 60],
    description:
      'Localized horizontal crestal bone reduction at edentulous #25 ridge prior to prosthetic loading.',
  },
];

const case2Implants: ImplantFinding[] = [
  {
    id: 'imp-c2-25',
    fdi: '25',
    label: 'Implant #25',
    condition: 'normal',
    statusLabel: 'Crestal Bone Loss (2.2mm)',
    severity: 'warning',
    confidence: 0.91,
    polygon: makeToothPolygon(634, 218, 24, 68, 'upper', 2),
    centroid: [634, 218],
    badgePosition: [634, 166],
    anomalies: [case2Anomalies[1]],
  },
];

// ============================================================================
// CASE 3: Marcus T. Chen — Bilateral Mandibular Third Molar Impaction
// ============================================================================
const case3Teeth: ToothSegmentation[] = [
  makeTooth('18', 222, 180, 30, 56, 'upper', 'impacted', 0.92, -16, 'Unerupted maxillary right 3rd molar'),
  makeTooth('17', 248, 224, 34, 72, 'upper', 'normal', 0.96, -6),
  makeTooth('16', 288, 226, 36, 74, 'upper', 'filling', 0.95, -4, 'Occlusal composite'),
  makeTooth('15', 322, 228, 26, 74, 'upper', 'normal', 0.96, -2),
  makeTooth('14', 352, 230, 26, 74, 'upper', 'normal', 0.97, -1),
  makeTooth('13', 382, 230, 25, 80, 'upper', 'normal', 0.97, 0),
  makeTooth('12', 412, 232, 22, 72, 'upper', 'normal', 0.96, 0),
  makeTooth('11', 446, 234, 25, 78, 'upper', 'normal', 0.98, 0),
  makeTooth('21', 518, 234, 25, 78, 'upper', 'normal', 0.98, 0),
  makeTooth('22', 554, 232, 22, 72, 'upper', 'normal', 0.96, 0),
  makeTooth('23', 588, 230, 25, 80, 'upper', 'normal', 0.97, 0),
  makeTooth('24', 622, 228, 26, 74, 'upper', 'normal', 0.97, 2),
  makeTooth('25', 656, 226, 26, 74, 'upper', 'normal', 0.96, 3),
  makeTooth('26', 696, 224, 36, 74, 'upper', 'filling', 0.94, 5, 'Disto-occlusal filling'),
  makeTooth('27', 744, 222, 34, 72, 'upper', 'normal', 0.96, 6),
  makeTooth('28', 788, 188, 30, 56, 'upper', 'impacted', 0.91, 18, 'Unerupted maxillary left 3rd molar'),
  // Lower arch
  makeTooth('48', 186, 340, 34, 62, 'lower', 'impacted', 0.96, 72, 'Horizontal impaction near inferior alveolar canal'),
  makeTooth('47', 232, 380, 36, 66, 'lower', 'impacted', 0.93, 46, 'Deeply impacted second molar'),
  makeTooth('46', 284, 336, 38, 76, 'lower', 'filling', 0.95, 6, 'Occlusal restoration'),
  makeTooth('45', 324, 340, 25, 76, 'lower', 'normal', 0.97, 2),
  makeTooth('44', 358, 342, 25, 76, 'lower', 'normal', 0.97, 1),
  makeTooth('43', 392, 344, 23, 80, 'lower', 'normal', 0.97, 0),
  makeTooth('42', 426, 346, 19, 72, 'lower', 'normal', 0.96, 0),
  makeTooth('41', 456, 346, 18, 72, 'lower', 'normal', 0.96, 0),
  makeTooth('31', 494, 346, 18, 72, 'lower', 'normal', 0.96, 0),
  makeTooth('32', 524, 346, 19, 72, 'lower', 'normal', 0.96, 0),
  makeTooth('33', 558, 344, 23, 80, 'lower', 'normal', 0.97, 0),
  makeTooth('34', 596, 342, 25, 76, 'lower', 'normal', 0.97, -1),
  makeTooth('35', 636, 340, 26, 76, 'lower', 'normal', 0.96, -2),
  makeTooth('36', 694, 338, 38, 78, 'lower', 'filling', 0.95, -4, 'Buccal pit restoration'),
  makeTooth('37', 762, 356, 36, 72, 'lower', 'cavity_involved', 0.91, 14, 'Distal cervical caries from #38 impaction'),
  makeTooth('38', 832, 342, 36, 68, 'lower', 'impacted', 0.97, -58, 'Mesioangular impaction pressing against #37'),
];

const case3Anomalies: StructuralAnomaly[] = [
  {
    id: 'anom-c3-1',
    type: 'root_resorption',
    label: 'External Root Resorption Risk (#37)',
    severity: 'warning',
    affectedFdi: '37',
    measurementMm: 1.8,
    region: [740, 332, 68, 64],
    description:
      'Crown of mesioangular #38 contacting distal root surface of #37 with localized cervical caries.',
  },
];

// ============================================================================
// Seeded Initial Cases
// ============================================================================
export const INITIAL_SCAN_RECORDS: AnalyzedScanRecord[] = [
  {
    scan: {
      id: 'scan-opg-20260412',
      scanCode: 'OPG-20260412',
      modality: 'OPG',
      imageUrl: '/scans/opg-case-1.jpg',
      imageWidth: 2041,
      imageHeight: 1024,
      patient: {
        id: 'PM10349',
        name: 'John H. Miller',
        dob: '14/05/1978',
        age: 47,
        sex: 'M',
        clinicalIndication: 'Implant follow-up & posterior mandibular pain',
      },
      scanDate: '12/04/2026',
      clinician: 'Dr. A. Patel',
    },
    analysis: {
      scanId: 'scan-opg-20260412',
      modelVersion: 'DentSeg-OPG v2.4 (YOLO11-Seg)',
      inferenceTimeMs: 312,
      overallRisk: 'High',
      summaryNotes:
        'Active peri-implantitis detected around Implant #46 with 3.8mm crater defect and 3.0mm crestal bone loss at Implant #16. Premaxillary mesiodens and bilateral impacted third molars (#48, #38) require surgical consultation.',
      teeth: case1Teeth,
      missingTeeth: case1Missing,
      impactedTeeth: case1Impacted,
      supernumerary: case1Supernumerary,
      implants: case1Implants,
      structuralAnomalies: case1Anomalies,
      conditionCounts: computeConditionCounts(case1Teeth, case1Implants),
    },
  },
  {
    scan: {
      id: 'scan-opg-20260328',
      scanCode: 'OPG-20260328',
      modality: 'OPG',
      imageUrl: '/scans/opg-case-2.jpg',
      imageWidth: 2041,
      imageHeight: 1024,
      patient: {
        id: 'PM10812',
        name: 'Elena R. Vance',
        dob: '22/09/1984',
        age: 41,
        sex: 'F',
        clinicalIndication: 'Right mandibular swelling & restorative workup',
      },
      scanDate: '28/03/2026',
      clinician: 'Dr. A. Patel',
    },
    analysis: {
      scanId: 'scan-opg-20260328',
      modelVersion: 'DentSeg-OPG v2.4 (YOLO11-Seg)',
      inferenceTimeMs: 284,
      overallRisk: 'Moderate',
      summaryNotes:
        'Grossly carious retained root #45 associated with a 4.2mm periapical radiolucency. Edentulous #25 implant site shows 2.2mm crestal bone remodeling; #38 and #48 demonstrate mesioangular impaction.',
      teeth: case2Teeth,
      missingTeeth: [
        { fdi: '18', label: 'Maxillary Right 3rd Molar', regionCenter: [195, 205], notes: 'Absent' },
        { fdi: '24', label: 'Maxillary Left 1st Premolar', regionCenter: [614, 220], notes: 'Historical extraction' },
        { fdi: '27', label: 'Maxillary Left 2nd Molar', regionCenter: [708, 218], notes: 'Edentulous posterior span' },
      ],
      impactedTeeth: [
        { fdi: '48', classification: 'Mesioangular', centroid: [238, 316], severity: 'warning', notes: 'Mesial inclination toward #47' },
        { fdi: '38', classification: 'Mesioangular', centroid: [782, 344], severity: 'critical', notes: 'Impacted against distal surface of #37' },
      ],
      supernumerary: [],
      implants: case2Implants,
      structuralAnomalies: case2Anomalies,
      conditionCounts: computeConditionCounts(case2Teeth, case2Implants),
    },
  },
  {
    scan: {
      id: 'scan-opg-20260214',
      scanCode: 'OPG-20260214',
      modality: 'OPG',
      imageUrl: '/scans/opg-case-3.jpg',
      imageWidth: 1850,
      imageHeight: 1024,
      patient: {
        id: 'PM11204',
        name: 'Marcus T. Chen',
        dob: '03/11/2001',
        age: 24,
        sex: 'M',
        clinicalIndication: 'Pre-extraction third molar impaction assessment',
      },
      scanDate: '14/02/2026',
      clinician: 'Dr. A. Patel',
    },
    analysis: {
      scanId: 'scan-opg-20260214',
      modelVersion: 'DentSeg-OPG v2.4 (YOLO11-Seg)',
      inferenceTimeMs: 268,
      overallRisk: 'Moderate',
      summaryNotes:
        'Full permanent dentition with bilateral severely impacted mandibular third molars (#48 horizontal, #38 mesioangular) and impacted #47. Distal cervical caries noted on #37 adjacent to #38 crown.',
      teeth: case3Teeth,
      missingTeeth: [],
      impactedTeeth: [
        { fdi: '18', classification: 'Vertical', centroid: [222, 180], severity: 'warning', notes: 'Unerupted maxillary third molar' },
        { fdi: '28', classification: 'Vertical', centroid: [788, 188], severity: 'warning', notes: 'Unerupted maxillary third molar' },
        { fdi: '48', classification: 'Horizontal', centroid: [186, 340], severity: 'critical', notes: 'Horizontal impaction superior to #47' },
        { fdi: '47', classification: 'Mesioangular', centroid: [232, 380], severity: 'critical', notes: 'Deep bony impaction' },
        { fdi: '38', classification: 'Mesioangular', centroid: [832, 342], severity: 'critical', notes: 'Contacting #37 distal CEJ' },
      ],
      supernumerary: [],
      implants: [],
      structuralAnomalies: case3Anomalies,
      conditionCounts: computeConditionCounts(case3Teeth, []),
    },
  },
];

export interface AnalyzeRadiographRequest {
  file?: File;
  imageUrl: string;
  fileName?: string;
  imageWidth?: number;
  imageHeight?: number;
  patientId?: string;
  patientName?: string;
  patientDob?: string;
  clinicalIndication?: string;
  clinician?: string;
  allowMockFallback?: boolean;
}

/**
 * Primary radiograph analysis entry point.
 * Calls the live FastAPI + ONNX Runtime backend (`POST /api/analyze`) when a File is supplied,
 * with optional simulated fallback if `allowMockFallback` is enabled and the backend is offline.
 */
export async function analyzeRadiograph(
  request: AnalyzeRadiographRequest
): Promise<AnalyzedScanRecord> {
  if (request.file) {
    try {
      return await analyzeRadiographLive({
        file: request.file,
        imageUrl: request.imageUrl,
        imageWidth: request.imageWidth,
        imageHeight: request.imageHeight,
        patientId: request.patientId,
        patientName: request.patientName,
        patientDob: request.patientDob,
        clinician: request.clinician,
        clinicalIndication: request.clinicalIndication,
      });
    } catch (err) {
      if (!request.allowMockFallback) {
        throw err;
      }
      // Graceful offline fallback when explicitly enabled in Settings
      return analyzeRadiographSimulated(request);
    }
  }

  return analyzeRadiographSimulated(request);
}

export async function analyzeRadiographSimulated(
  request: AnalyzeRadiographRequest
): Promise<AnalyzedScanRecord> {
  // Simulate realistic model inference latency
  await new Promise((resolve) => setTimeout(resolve, 900));

  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomSuffix = Math.floor(100 + Math.random() * 899);
  const scanId = `scan-upload-${Date.now()}`;
  const scanCode = `OPG-${stamp}-${randomSuffix}`;
  const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()}`;

  // Generate a balanced panoramic arch overlay for any newly uploaded OPG image
  const upperSlots: Array<{ fdi: FdiNumber; x: number; cond: ToothConditionClass }> = [
    { fdi: '17', x: 255, cond: 'normal' },
    { fdi: '16', x: 295, cond: 'filling' },
    { fdi: '14', x: 365, cond: 'normal' },
    { fdi: '13', x: 398, cond: 'normal' },
    { fdi: '12', x: 430, cond: 'normal' },
    { fdi: '11', x: 462, cond: 'normal' },
    { fdi: '21', x: 538, cond: 'normal' },
    { fdi: '22', x: 570, cond: 'normal' },
    { fdi: '23', x: 602, cond: 'normal' },
    { fdi: '24', x: 635, cond: 'cavity_involved' },
    { fdi: '25', x: 668, cond: 'normal' },
    { fdi: '27', x: 745, cond: 'filling' },
    { fdi: '28', x: 785, cond: 'impacted' },
  ];

  const lowerSlots: Array<{ fdi: FdiNumber; x: number; cond: ToothConditionClass }> = [
    { fdi: '48', x: 225, cond: 'impacted' },
    { fdi: '47', x: 268, cond: 'normal' },
    { fdi: '45', x: 345, cond: 'normal' },
    { fdi: '44', x: 378, cond: 'normal' },
    { fdi: '43', x: 410, cond: 'normal' },
    { fdi: '42', x: 440, cond: 'normal' },
    { fdi: '41', x: 472, cond: 'normal' },
    { fdi: '31', x: 528, cond: 'normal' },
    { fdi: '32', x: 560, cond: 'normal' },
    { fdi: '33', x: 590, cond: 'normal' },
    { fdi: '34', x: 622, cond: 'normal' },
    { fdi: '35', x: 655, cond: 'normal' },
    { fdi: '37', x: 735, cond: 'cavity_involved' },
  ];

  const teeth: ToothSegmentation[] = [
    ...upperSlots.map((s) =>
      makeTooth(
        s.fdi,
        s.x,
        s.cond === 'impacted' ? 202 : 225,
        s.fdi.endsWith('6') || s.fdi.endsWith('7') || s.fdi.endsWith('8') ? 34 : 24,
        74,
        'upper',
        s.cond,
        0.92,
        s.cond === 'impacted' ? 18 : 0
      )
    ),
    ...lowerSlots.map((s) =>
      makeTooth(
        s.fdi,
        s.x,
        s.cond === 'impacted' ? 335 : 340,
        s.fdi.endsWith('6') || s.fdi.endsWith('7') || s.fdi.endsWith('8') ? 34 : 24,
        74,
        'lower',
        s.cond,
        0.93,
        s.cond === 'impacted' ? 28 : 0
      )
    ),
  ];

  const anomaly: StructuralAnomaly = {
    id: `anom-up-${randomSuffix}`,
    type: 'crestal_bone_loss',
    label: 'Crestal Bone Loss (2.6mm)',
    severity: 'warning',
    affectedFdi: '46',
    measurementMm: 2.6,
    region: [292, 300, 44, 72],
    description: 'Mild horizontal crestal bone loss detected adjacent to Implant #46 fixture collar.',
  };

  const implants: ImplantFinding[] = [
    {
      id: `imp-up-26-${randomSuffix}`,
      fdi: '26',
      label: 'Implant #26',
      condition: 'normal',
      statusLabel: 'Normal',
      severity: 'normal',
      confidence: 0.96,
      polygon: makeToothPolygon(706, 224, 28, 74, 'upper', 2),
      centroid: [706, 224],
      badgePosition: [706, 168],
      anomalies: [],
    },
    {
      id: `imp-up-46-${randomSuffix}`,
      fdi: '46',
      label: 'Implant #46',
      condition: 'filling',
      statusLabel: 'Crestal Bone Loss (2.6mm)',
      severity: 'warning',
      confidence: 0.91,
      polygon: makeToothPolygon(310, 338, 28, 74, 'lower', 2),
      centroid: [310, 338],
      badgePosition: [310, 394],
      anomalies: [anomaly],
    },
  ];

  const scan: ScanCase = {
    id: scanId,
    scanCode,
    modality: 'OPG',
    imageUrl: request.imageUrl,
    imageWidth: request.imageWidth ?? 2041,
    imageHeight: request.imageHeight ?? 1024,
    isUploaded: true,
    patient: {
      id: `PM${12000 + randomSuffix}`,
      name: request.patientName || (request.fileName ? `Uploaded Case (${request.fileName.replace(/\.[^.]+$/, '')})` : 'Uploaded Patient'),
      dob: '08/03/1982',
      age: 44,
      sex: 'F',
      clinicalIndication: request.clinicalIndication || 'Uploaded OPG AI diagnostic screening',
    },
    scanDate: formattedDate,
    clinician: request.clinician || 'Dr. A. Patel',
  };

  const analysis: AnalysisResult = {
    scanId,
    modelVersion: 'DentSeg-OPG v2.4 (Simulated Client Inference)',
    inferenceTimeMs: 340,
    overallRisk: 'Moderate',
    summaryNotes:
      'Simulated AI screening completed. Detected 2 dental implants (#26 normal, #46 mild crestal bone loss), 2 impacted third molars (#28, #48), and 2 carious lesions (#24, #37).',
    teeth,
    missingTeeth: [
      { fdi: '15', label: 'Maxillary Right 2nd Premolar', regionCenter: [332, 226] },
      { fdi: '36', label: 'Mandibular Left 1st Molar', regionCenter: [695, 338] },
    ],
    impactedTeeth: [
      { fdi: '28', classification: 'Distoangular', centroid: [785, 202], severity: 'warning' },
      { fdi: '48', classification: 'Mesioangular', centroid: [225, 335], severity: 'warning' },
    ],
    supernumerary: [],
    implants,
    structuralAnomalies: [anomaly],
    conditionCounts: computeConditionCounts(teeth, implants),
  };

  return { scan, analysis };
}

export function getInitialScanCases(): AnalyzedScanRecord[] {
  return INITIAL_SCAN_RECORDS;
}

