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
  StructuralAnomalyType,
  SupernumeraryFinding,
  ToothConditionClass,
  ToothSegmentation,
} from '@/types/radiograph';
import { parseFdiNumber } from '@/lib/fdi-number';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') ||
  'http://localhost:8000';

export type BackendModelStatus = 'loaded' | 'stub_fallback';

export interface BackendStageModelInfo {
  status: BackendModelStatus;
  path: string;
  exists: boolean;
  detail: string;
}

export interface BackendHealthResponse {
  status: 'ok';
  onnxruntime_version: string;
  available_providers: string[];
  active_providers: string[];
  models: Record<string, BackendStageModelInfo>;
}

export type BackendFourClassCondition =
  | 'Normal'
  | 'Cavity-Involved'
  | 'Impacted'
  | 'Filling';

export type BackendStructuralAnomalyType =
  | 'Peri-implantitis'
  | 'Crestal Bone Loss'
  | 'Periapical Bone Loss';

export interface BackendStructuralAnomaly {
  id: string;
  type: BackendStructuralAnomalyType;
  label: string;
  severity: 'normal' | 'warning' | 'critical';
  affected_fdi: string;
  bone_loss_mm: number | null;
  confidence: number;
  bbox_xyxy: [number, number, number, number];
  normalized_region: [number, number, number, number];
  description: string;
}

export interface BackendToothSegmentation {
  id: string;
  fdi: FdiNumber;
  label: string;
  condition: BackendFourClassCondition;
  raw_roi_class: string;
  confidence: number;
  bbox_xyxy: [number, number, number, number];
  polygon: Array<[number, number]>;
  normalized_polygon: NormalizedPoint[];
  centroid: [number, number];
  normalized_centroid: NormalizedPoint;
  angulation_deg: number;
  roi_probabilities: Record<string, number>;
  notes?: string | null;
}

export interface BackendImplantFinding {
  id: string;
  fdi: string;
  label: string;
  status: BackendFourClassCondition;
  status_label: string;
  severity: 'normal' | 'warning' | 'critical';
  confidence: number;
  bbox_xyxy: [number, number, number, number];
  normalized_polygon: NormalizedPoint[];
  normalized_centroid: NormalizedPoint;
  roi_probabilities: Record<string, number>;
  structural_anomalies: BackendStructuralAnomaly[];
}

export interface BackendMissingToothDetail {
  fdi: FdiNumber;
  status:
    | 'edentulous_gap'
    | 'space_closed'
    | 'third_molar_absent'
    | 'replaced_by_implant';
  gap_ratio?: number | null;
  normalized_region_center: NormalizedPoint;
  notes?: string | null;
}

export interface BackendImpactedToothDetail {
  fdi: FdiNumber;
  classification: 'Mesioangular' | 'Distoangular' | 'Horizontal' | 'Vertical';
  angulation_deg: number;
  infra_occluded: boolean;
  roi_impacted_prob?: number | null;
  severity: 'warning' | 'critical';
  bbox_xyxy: [number, number, number, number];
  normalized_centroid: NormalizedPoint;
}

export interface BackendSupernumeraryDetail {
  id: string;
  name: string;
  region: string;
  confidence: number;
  bbox_xyxy: [number, number, number, number];
  normalized_polygon: NormalizedPoint[];
  normalized_centroid: NormalizedPoint;
  source: string;
}

export interface BackendAnalysisResponse {
  scan: {
    scan_id: string;
    scan_code: string;
    filename: string;
    modality: 'OPG' | 'Panoramic X-Ray';
    native_width: number;
    native_height: number;
    letterbox_width: number;
    letterbox_height: number;
    patient_id: string;
    patient_name: string;
    patient_dob?: string | null;
    patient_sex?: 'M' | 'F' | 'Other' | null;
    scan_date: string;
    clinician: string;
    clinical_indication: string;
  };
  overall_risk: 'Low' | 'Moderate' | 'High';
  summary_notes: string;
  inference_time_ms: number;
  execution_mode: {
    stage_a_fdi: BackendModelStatus;
    stage_b_rules: 'live_arch_rules';
    stage_c_roi_classifier: BackendModelStatus;
    stage_c_bone_loss: BackendModelStatus;
  };
  condition_counts: Record<BackendFourClassCondition, number>;
  teeth: BackendToothSegmentation[];
  arch_summary: {
    detected_fdi_count: number;
    detected_fdi: FdiNumber[];
    missing_teeth: FdiNumber[];
    missing_details: BackendMissingToothDetail[];
    impacted_teeth: BackendImpactedToothDetail[];
    supernumerary_teeth: BackendSupernumeraryDetail[];
  };
  implants: BackendImplantFinding[];
  structural_anomalies: BackendStructuralAnomaly[];
}

export interface LiveAnalyzeParams {
  file: File;
  imageUrl: string;
  imageWidth?: number;
  imageHeight?: number;
  patientId?: string;
  patientName?: string;
  patientDob?: string;
  clinician?: string;
  clinicalIndication?: string;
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

const CONDITION_TO_FRONTEND: Record<
  BackendFourClassCondition,
  ToothConditionClass
> = {
  Normal: 'normal',
  'Cavity-Involved': 'cavity_involved',
  Impacted: 'impacted',
  Filling: 'filling',
};

const CONDITION_TO_BACKEND: Record<
  ToothConditionClass,
  BackendFourClassCondition
> = {
  normal: 'Normal',
  cavity_involved: 'Cavity-Involved',
  impacted: 'Impacted',
  filling: 'Filling',
};

const ANOMALY_TYPE_TO_FRONTEND: Record<
  BackendStructuralAnomalyType,
  StructuralAnomalyType
> = {
  'Peri-implantitis': 'peri_implantitis',
  'Crestal Bone Loss': 'crestal_bone_loss',
  'Periapical Bone Loss': 'periapical_bone_loss',
};

const ANOMALY_TYPE_TO_BACKEND: Record<
  StructuralAnomalyType,
  BackendStructuralAnomalyType
> = {
  peri_implantitis: 'Peri-implantitis',
  crestal_bone_loss: 'Crestal Bone Loss',
  periapical_bone_loss: 'Periapical Bone Loss',
  root_resorption: 'Periapical Bone Loss',
  furcation_involvement: 'Crestal Bone Loss',
};

function isUpperFdi(fdi: string, centroidY: number): boolean {
  if (fdi.startsWith('1') || fdi.startsWith('2')) return true;
  if (fdi.startsWith('3') || fdi.startsWith('4')) return false;
  return centroidY < 250;
}

function computeBadgePosition(
  fdi: string,
  polygon: NormalizedPoint[],
  centroid: NormalizedPoint
): NormalizedPoint {
  if (!polygon.length) {
    return [
      centroid[0],
      Math.max(14, Math.min(486, isUpperFdi(fdi, centroid[1]) ? centroid[1] - 48 : centroid[1] + 48)),
    ];
  }
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of polygon) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const upper = isUpperFdi(fdi, centroid[1]);
  const rawY = upper ? minY - 10 : maxY + 14;
  return [
    Math.max(16, Math.min(984, Math.round(centroid[0]))),
    Math.max(14, Math.min(486, Math.round(rawY))),
  ];
}

function mapStructuralAnomaly(
  anom: BackendStructuralAnomaly
): StructuralAnomaly {
  return {
    id: anom.id,
    type: ANOMALY_TYPE_TO_FRONTEND[anom.type] ?? 'crestal_bone_loss',
    label: anom.label,
    severity: anom.severity === 'normal' ? 'info' : anom.severity,
    affectedFdi: anom.affected_fdi,
    measurementMm: anom.bone_loss_mm ?? undefined,
    confidence: anom.confidence,
    region: anom.normalized_region,
    description: anom.description,
  };
}

function parseDobParts(
  dob: string
): { year: number; month: number; day: number } | null {
  const trimmed = dob.trim();
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  let year: number;
  let month: number;
  let day: number;

  if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    return null;
  }

  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  // Validate calendar existence in UTC to avoid timezone/DST shifts.
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function calculateAgeFromDob(
  dob?: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!dob) return null;
  const parts = parseDobParts(dob);
  if (!parts) return null;

  const refYear = referenceDate.getFullYear();
  const refMonth = referenceDate.getMonth() + 1;
  const refDay = referenceDate.getDate();

  let age = refYear - parts.year;
  if (
    refMonth < parts.month ||
    (refMonth === parts.month && refDay < parts.day)
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

function normalizePatientSex(
  sex: BackendAnalysisResponse['scan']['patient_sex']
): 'M' | 'F' | 'Other' {
  return sex === 'M' || sex === 'F' || sex === 'Other' ? sex : 'Other';
}

function formatModelVersionLabel(
  mode: BackendAnalysisResponse['execution_mode']
): string {
  const loadedCount = [
    mode.stage_a_fdi === 'loaded',
    mode.stage_c_roi_classifier === 'loaded',
    mode.stage_c_bone_loss === 'loaded',
  ].filter(Boolean).length;
  if (loadedCount === 3) {
    return 'ONNX Runtime Live (Stage A + B + C)';
  }
  return `FastAPI ONNX Backend (${loadedCount}/3 Live + Fallback)`;
}

export function mapBackendResponseToRecord(
  res: BackendAnalysisResponse,
  imageUrl: string,
  displayDims?: { width: number; height: number }
): AnalyzedScanRecord {
  const teeth: ToothSegmentation[] = res.teeth.map((t) => {
    const fdi = parseFdiNumber(t.fdi);
    const cond = CONDITION_TO_FRONTEND[t.condition] ?? 'normal';
    const noteParts = [t.notes ?? undefined];
    if (t.raw_roi_class && cond !== 'normal') {
      noteParts.push(`ROI class: ${t.raw_roi_class}`);
    }
    return {
      id: t.id,
      fdi,
      label: t.label || FDI_NAMES[fdi] || `Tooth #${fdi}`,
      condition: cond,
      confidence: t.confidence,
      polygon: t.normalized_polygon,
      centroid: t.normalized_centroid,
      badgePosition: computeBadgePosition(
        fdi,
        t.normalized_polygon,
        t.normalized_centroid
      ),
      notes: noteParts.filter(Boolean).join(' · ') || undefined,
    };
  });

  const implants: ImplantFinding[] = res.implants.map((imp) => {
    const fdi = parseFdiNumber(imp.fdi);
    return {
      id: imp.id,
      fdi,
      label: imp.label || `Implant #${fdi}`,
      condition: CONDITION_TO_FRONTEND[imp.status] ?? 'normal',
      statusLabel: imp.status_label,
      severity: imp.severity,
      confidence: imp.confidence,
      polygon: imp.normalized_polygon,
      centroid: imp.normalized_centroid,
      badgePosition: computeBadgePosition(
        fdi,
        imp.normalized_polygon,
        imp.normalized_centroid
      ),
      anomalies: imp.structural_anomalies.map(mapStructuralAnomaly),
    };
  });

  const missingTeeth: MissingToothFinding[] =
    res.arch_summary.missing_details.map((m) => {
      const fdi = parseFdiNumber(m.fdi);
      return {
        fdi,
        label: FDI_NAMES[fdi] || `Tooth #${fdi}`,
        regionCenter: m.normalized_region_center,
        notes:
          m.notes ??
          m.status
            .replace(/_/g, ' ')
            .replace(/^\w/, (ch) => ch.toUpperCase()),
      };
    });

  const impactedTeeth: ImpactedToothFinding[] =
    res.arch_summary.impacted_teeth.map((imp) => {
      const fdi = parseFdiNumber(imp.fdi);
      return {
        fdi,
        classification: imp.classification,
        centroid: imp.normalized_centroid,
        severity: imp.severity,
        notes: `Angulation ${imp.angulation_deg.toFixed(1)}°${
          imp.infra_occluded ? ' · Infra-occluded' : ''
        }`,
      };
    });

  const supernumerary: SupernumeraryFinding[] =
    res.arch_summary.supernumerary_teeth.map((sup) => ({
      id: sup.id,
      name: sup.name,
      regionLabel: sup.region,
      polygon: sup.normalized_polygon,
      centroid: sup.normalized_centroid,
      confidence: sup.confidence,
      notes: `Detected via ${sup.source}`,
    }));

  const structuralAnomalies: StructuralAnomaly[] =
    res.structural_anomalies.map(mapStructuralAnomaly);

  const normalizedDob = res.scan.patient_dob?.trim() || undefined;
  const derivedAge = calculateAgeFromDob(normalizedDob);

  const scan: ScanCase = {
    id: res.scan.scan_id,
    scanCode: res.scan.scan_code,
    modality: res.scan.modality,
    imageUrl,
    imageWidth: res.scan.native_width || displayDims?.width || 2041,
    imageHeight: res.scan.native_height || displayDims?.height || 1024,
    isUploaded: true,
    patient: {
      id: res.scan.patient_id,
      name: res.scan.patient_name,
      dob: normalizedDob ?? 'Unknown',
      age: derivedAge ?? 0,
      sex: normalizePatientSex(res.scan.patient_sex),
      clinicalIndication: res.scan.clinical_indication,
    },
    scanDate: res.scan.scan_date,
    clinician: res.scan.clinician,
  };

  const analysis: AnalysisResult = {
    scanId: res.scan.scan_id,
    modelVersion: formatModelVersionLabel(res.execution_mode),
    inferenceTimeMs: Math.round(res.inference_time_ms),
    overallRisk: res.overall_risk,
    summaryNotes: res.summary_notes,
    teeth,
    missingTeeth,
    impactedTeeth,
    supernumerary,
    implants,
    structuralAnomalies,
    conditionCounts: {
      normal: res.condition_counts.Normal ?? 0,
      cavity_involved: res.condition_counts['Cavity-Involved'] ?? 0,
      impacted: res.condition_counts.Impacted ?? 0,
      filling: res.condition_counts.Filling ?? 0,
    },
    executionMode: {
      stageA: res.execution_mode.stage_a_fdi,
      stageB: res.execution_mode.stage_b_rules,
      stageCRoi: res.execution_mode.stage_c_roi_classifier,
      stageCBoneLoss: res.execution_mode.stage_c_bone_loss,
    },
    rawBackendResponse: res,
  };

  return { scan, analysis };
}

function isBackendAnalysisResponse(
  val: unknown
): val is BackendAnalysisResponse {
  return (
    typeof val === 'object' &&
    val !== null &&
    'scan' in val &&
    'arch_summary' in val &&
    'execution_mode' in val
  );
}

function polygonToBbox(
  poly: NormalizedPoint[],
  w: number,
  h: number
): [number, number, number, number] {
  if (!poly.length) return [0, 0, 10, 10];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of poly) {
    const px = (x / 1000) * w;
    const py = (y / 500) * h;
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }
  return [minX, minY, maxX, maxY];
}

/**
 * Converts either a cached live backend response or a pre-loaded/simulated scan
 * into a schema-valid BackendAnalysisResponse for `POST /api/report`.
 */
export function toBackendAnalysisResponse(
  record: AnalyzedScanRecord
): BackendAnalysisResponse {
  if (isBackendAnalysisResponse(record.analysis.rawBackendResponse)) {
    return record.analysis.rawBackendResponse;
  }

  const { scan, analysis } = record;
  const w = scan.imageWidth || 2041;
  const h = scan.imageHeight || 1024;
  const toNativePoly = (poly: NormalizedPoint[]): Array<[number, number]> =>
    poly.map(([x, y]) => [
      Math.round((x / 1000) * w * 100) / 100,
      Math.round((y / 500) * h * 100) / 100,
    ]);

  const toBackendAnom = (
    a: StructuralAnomaly
  ): BackendStructuralAnomaly => {
    const [nx, ny, nw, nh] = a.region;
    return {
      id: a.id,
      type: ANOMALY_TYPE_TO_BACKEND[a.type] ?? 'Crestal Bone Loss',
      label: a.label,
      severity: a.severity === 'info' ? 'normal' : a.severity,
      affected_fdi: String(a.affectedFdi),
      bone_loss_mm: a.measurementMm ?? null,
      confidence: a.confidence ?? 0.9,
      bbox_xyxy: [
        (nx / 1000) * w,
        (ny / 500) * h,
        ((nx + nw) / 1000) * w,
        ((ny + nh) / 500) * h,
      ],
      normalized_region: a.region,
      description: a.description,
    };
  };

  return {
    scan: {
      scan_id: scan.id,
      scan_code: scan.scanCode,
      filename: `${scan.scanCode}.jpg`,
      modality: scan.modality,
      native_width: w,
      native_height: h,
      letterbox_width: 1280,
      letterbox_height: 640,
      patient_id: scan.patient.id,
      patient_name: scan.patient.name,
      patient_dob: scan.patient.dob,
      patient_sex: scan.patient.sex,
      scan_date: scan.scanDate,
      clinician: scan.clinician,
      clinical_indication: scan.patient.clinicalIndication,
    },
    overall_risk: analysis.overallRisk,
    summary_notes: analysis.summaryNotes,
    inference_time_ms: analysis.inferenceTimeMs,
    execution_mode: {
      stage_a_fdi: analysis.executionMode?.stageA ?? 'stub_fallback',
      stage_b_rules: 'live_arch_rules',
      stage_c_roi_classifier: analysis.executionMode?.stageCRoi ?? 'stub_fallback',
      stage_c_bone_loss: analysis.executionMode?.stageCBoneLoss ?? 'stub_fallback',
    },
    condition_counts: {
      Normal: analysis.conditionCounts.normal,
      'Cavity-Involved': analysis.conditionCounts.cavity_involved,
      Impacted: analysis.conditionCounts.impacted,
      Filling: analysis.conditionCounts.filling,
    },
    teeth: analysis.teeth.map((t) => ({
      id: t.id,
      fdi: t.fdi,
      label: t.label,
      condition: CONDITION_TO_BACKEND[t.condition],
      raw_roi_class: CONDITION_TO_BACKEND[t.condition],
      confidence: t.confidence,
      bbox_xyxy: polygonToBbox(t.polygon, w, h),
      polygon: toNativePoly(t.polygon),
      normalized_polygon: t.polygon,
      centroid: [(t.centroid[0] / 1000) * w, (t.centroid[1] / 500) * h],
      normalized_centroid: t.centroid,
      angulation_deg: 0,
      roi_probabilities: {},
      notes: t.notes ?? null,
    })),
    arch_summary: {
      detected_fdi_count: analysis.teeth.length,
      detected_fdi: analysis.teeth.map((t) => t.fdi),
      missing_teeth: analysis.missingTeeth.map((m) => m.fdi),
      missing_details: analysis.missingTeeth.map((m) => ({
        fdi: m.fdi,
        status: 'edentulous_gap',
        gap_ratio: null,
        normalized_region_center: m.regionCenter,
        notes: m.notes ?? null,
      })),
      impacted_teeth: analysis.impactedTeeth.map((imp) => ({
        fdi: imp.fdi,
        classification: imp.classification,
        angulation_deg: imp.classification === 'Horizontal' ? 65 : 35,
        infra_occluded: true,
        roi_impacted_prob: null,
        severity: imp.severity,
        bbox_xyxy: [
          ((imp.centroid[0] - 18) / 1000) * w,
          ((imp.centroid[1] - 32) / 500) * h,
          ((imp.centroid[0] + 18) / 1000) * w,
          ((imp.centroid[1] + 32) / 500) * h,
        ],
        normalized_centroid: imp.centroid,
      })),
      supernumerary_teeth: analysis.supernumerary.map((sup) => ({
        id: sup.id,
        name: sup.name,
        region: sup.regionLabel,
        confidence: sup.confidence,
        bbox_xyxy: polygonToBbox(sup.polygon, w, h),
        normalized_polygon: sup.polygon,
        normalized_centroid: sup.centroid,
        source: 'stage_b_clinical_rules',
      })),
    },
    implants: analysis.implants.map((imp) => ({
      id: imp.id,
      fdi: imp.fdi,
      label: imp.label,
      status: CONDITION_TO_BACKEND[imp.condition],
      status_label: imp.statusLabel,
      severity: imp.severity,
      confidence: imp.confidence,
      bbox_xyxy: polygonToBbox(imp.polygon, w, h),
      normalized_polygon: imp.polygon,
      normalized_centroid: imp.centroid,
      roi_probabilities: {},
      structural_anomalies: imp.anomalies.map(toBackendAnom),
    })),
    structural_anomalies: analysis.structuralAnomalies.map(toBackendAnom),
  };
}

export async function fetchBackendHealth(
  signal?: AbortSignal
): Promise<BackendHealthResponse> {
  const resp = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    signal,
    cache: 'no-store',
  });
  if (!resp.ok) {
    throw new Error(`Health check failed (${resp.status})`);
  }
  return (await resp.json()) as BackendHealthResponse;
}

function wrapOfflineError(err: unknown, action: string): Error {
  if (err instanceof TypeError) {
    return new Error(
      `Unable to ${action}: the FastAPI/ONNX backend at ${API_BASE_URL} appears unreachable. Ensure the backend server is running and try again.`,
      { cause: err }
    );
  }
  return err instanceof Error ? err : new Error(String(err));
}

export async function analyzeRadiographLive(
  params: LiveAnalyzeParams
): Promise<AnalyzedScanRecord> {
  const form = new FormData();
  form.append('file', params.file, params.file.name);
  if (params.patientId) form.append('patient_id', params.patientId);
  if (params.patientName) form.append('patient_name', params.patientName);
  if (params.patientDob) form.append('patient_dob', params.patientDob);
  if (params.clinician) form.append('clinician', params.clinician);
  if (params.clinicalIndication) {
    form.append('clinical_indication', params.clinicalIndication);
  }

  let resp: Response;
  try {
    resp = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: 'POST',
      body: form,
    });
  } catch (err) {
    throw wrapOfflineError(err, 'analyze the radiograph');
  }

  if (!resp.ok) {
    let detail = `Backend returned HTTP ${resp.status}`;
    try {
      const errBody = (await resp.json()) as { detail?: string };
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // keep status message
    }
    throw new Error(detail);
  }

  const payload = (await resp.json()) as BackendAnalysisResponse;
  return mapBackendResponseToRecord(payload, params.imageUrl, {
    width: params.imageWidth ?? payload.scan.native_width,
    height: params.imageHeight ?? payload.scan.native_height,
  });
}

export async function downloadClinicalReportPdf(
  record: AnalyzedScanRecord,
  clinicName: string
): Promise<void> {
  const analysisPayload = toBackendAnalysisResponse(record);
  let resp: Response;
  try {
    resp = await fetch(`${API_BASE_URL}/api/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        analysis: analysisPayload,
        format: 'pdf',
        clinic_name: clinicName,
      }),
    });
  } catch (err) {
    throw wrapOfflineError(err, 'generate the PDF report');
  }

  if (!resp.ok) {
    let detail = `PDF report generation failed (${resp.status})`;
    try {
      const errBody = (await resp.json()) as { detail?: string };
      if (errBody?.detail) detail = errBody.detail;
    } catch {
      // ignore non-json
    }
    throw new Error(detail);
  }

  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${record.scan.scanCode}-${record.scan.patient.id}-clinical-report.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
