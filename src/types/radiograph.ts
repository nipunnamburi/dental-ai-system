export type Quadrant1 = '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18';
export type Quadrant2 = '21' | '22' | '23' | '24' | '25' | '26' | '27' | '28';
export type Quadrant3 = '31' | '32' | '33' | '34' | '35' | '36' | '37' | '38';
export type Quadrant4 = '41' | '42' | '43' | '44' | '45' | '46' | '47' | '48';

export type FdiNumber = Quadrant1 | Quadrant2 | Quadrant3 | Quadrant4;

/**
 * 4-class dental condition classification aligned with radiographic segmentation states.
 */
export type ToothConditionClass =
  | 'normal'
  | 'cavity_involved'
  | 'impacted'
  | 'filling';

export type AnomalySeverity = 'critical' | 'warning' | 'info';

export type StructuralAnomalyType =
  | 'peri_implantitis'
  | 'crestal_bone_loss'
  | 'periapical_bone_loss'
  | 'root_resorption'
  | 'furcation_involvement';

/**
 * Normalized [x, y] coordinate in a 1000x500 panoramic OPG viewBox space.
 */
export type NormalizedPoint = [number, number];

export interface ToothSegmentation {
  id: string;
  fdi: FdiNumber;
  label: string;
  condition: ToothConditionClass;
  confidence: number;
  /** Polygon vertices in 1000x500 normalized radiograph coordinates */
  polygon: NormalizedPoint[];
  /** Center point of the tooth crown/root mask */
  centroid: NormalizedPoint;
  /** Preferred coordinate for the FDI badge overlay */
  badgePosition: NormalizedPoint;
  isImplant?: boolean;
  notes?: string;
}

export interface StructuralAnomaly {
  id: string;
  type: StructuralAnomalyType;
  label: string;
  severity: AnomalySeverity;
  affectedFdi: FdiNumber | string;
  measurementMm?: number;
  /** Highlight bounding box [x, y, width, height] in 1000x500 space */
  region: [number, number, number, number];
  description: string;
}

export interface ImplantFinding {
  id: string;
  fdi: FdiNumber;
  label: string;
  condition: ToothConditionClass;
  statusLabel: string;
  severity: 'normal' | 'warning' | 'critical';
  confidence: number;
  polygon: NormalizedPoint[];
  centroid: NormalizedPoint;
  badgePosition: NormalizedPoint;
  anomalies: StructuralAnomaly[];
}

export interface MissingToothFinding {
  fdi: FdiNumber;
  label: string;
  regionCenter: NormalizedPoint;
  notes?: string;
}

export interface ImpactedToothFinding {
  fdi: FdiNumber;
  classification: 'Mesioangular' | 'Distoangular' | 'Horizontal' | 'Vertical';
  centroid: NormalizedPoint;
  severity: 'warning' | 'critical';
  notes?: string;
}

export interface SupernumeraryFinding {
  id: string;
  name: string;
  regionLabel: string;
  polygon: NormalizedPoint[];
  centroid: NormalizedPoint;
  confidence: number;
  notes: string;
}

export interface PatientInfo {
  id: string;
  name: string;
  dob: string;
  age: number;
  sex: 'M' | 'F' | 'Other';
  clinicalIndication: string;
}

export interface ScanCase {
  id: string;
  scanCode: string;
  modality: 'OPG' | 'Panoramic X-Ray';
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  patient: PatientInfo;
  scanDate: string;
  clinician: string;
  isUploaded?: boolean;
}

export interface AnalysisResult {
  scanId: string;
  modelVersion: string;
  inferenceTimeMs: number;
  overallRisk: 'Low' | 'Moderate' | 'High';
  summaryNotes: string;
  teeth: ToothSegmentation[];
  missingTeeth: MissingToothFinding[];
  impactedTeeth: ImpactedToothFinding[];
  supernumerary: SupernumeraryFinding[];
  implants: ImplantFinding[];
  structuralAnomalies: StructuralAnomaly[];
  conditionCounts: Record<ToothConditionClass, number>;
  executionMode?: {
    stageA: 'loaded' | 'stub_fallback';
    stageB: 'live_arch_rules';
    stageCRoi: 'loaded' | 'stub_fallback';
    stageCBoneLoss: 'loaded' | 'stub_fallback';
  };
  rawBackendResponse?: unknown;
}

export interface AnalyzedScanRecord {
  scan: ScanCase;
  analysis: AnalysisResult;
}

export type ViewerTool = 'inspect' | 'pan' | 'measure' | 'annotate';

export interface MeasurementLine {
  id: string;
  start: NormalizedPoint;
  end: NormalizedPoint;
  distanceMm: number;
}

export interface AnnotationPin {
  id: string;
  position: NormalizedPoint;
  note: string;
  createdAt: string;
}

export type AppNavTab = 'dashboard' | 'patients' | 'reports' | 'settings';

export interface DiagnosticSettings {
  overlayOpacity: number;
  confidenceThreshold: number;
  showFdiByDefault: boolean;
  showMasksByDefault: boolean;
  highlightCriticalAnomalies: boolean;
  clinicName: string;
  clinicianName: string;
  useOfflineMockFallback: boolean;
}

