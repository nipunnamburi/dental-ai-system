import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolve the tsconfig `@/*` alias so Node can import `src/lib/clinical-report.ts` directly.
const repoRootHref = new URL('../../', import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const targetUrl = new URL(`src/${specifier.slice(2)}.ts`, repoRootHref);
      return nextResolve(targetUrl.href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { buildClinicalReportMarkdown } = await import('./clinical-report.ts');

function makeRecord(overrides = {}) {
  const base = {
    scan: {
      id: 'scan-001',
      scanCode: 'OPG-20260514',
      modality: 'OPG',
      imageUrl: '/scans/case-1.jpg',
      imageWidth: 2041,
      imageHeight: 1024,
      patient: {
        id: 'PM10349',
        name: 'John H. Miller',
        dob: '14/05/1978',
        age: 48,
        sex: 'M',
        clinicalIndication: 'Implant follow-up',
      },
      scanDate: '14/05/2026',
      clinician: 'Dr. A. Patel',
    },
    analysis: {
      scanId: 'scan-001',
      modelVersion: 'ONNX Runtime Live (Stage A + B + C)',
      inferenceTimeMs: 312,
      overallRisk: 'High',
      summaryNotes: 'Peri-implantitis around #46 and impacted #38.',
      teeth: [],
      missingTeeth: [
        { fdi: '15', label: 'Maxillary Right 2nd Premolar', regionCenter: [330, 220] },
        { fdi: '36', label: 'Mandibular Left 1st Molar', regionCenter: [690, 340] },
      ],
      impactedTeeth: [
        {
          fdi: '38',
          classification: 'Mesioangular',
          centroid: [780, 340],
          severity: 'warning',
        },
      ],
      supernumerary: [
        {
          id: 'sup-1',
          name: 'Mesiodens',
          regionLabel: 'Anterior Maxilla',
          polygon: [],
          centroid: [500, 145],
          confidence: 0.84,
          notes: 'Stage B rule finding',
        },
      ],
      implants: [
        {
          id: 'imp-46',
          fdi: '46',
          label: 'Implant #46',
          condition: 'normal',
          statusLabel: 'Peri-implantitis Alert',
          severity: 'critical',
          confidence: 0.924,
          polygon: [],
          centroid: [336, 334],
          badgePosition: [336, 390],
          anomalies: [],
        },
      ],
      structuralAnomalies: [
        {
          id: 'anom-1',
          type: 'peri_implantitis',
          label: 'Peri-implantitis Defect',
          severity: 'critical',
          affectedFdi: '46',
          measurementMm: 3.8,
          region: [300, 320, 60, 70],
          description: '3.8mm crater defect around implant fixture.',
        },
      ],
      conditionCounts: {
        normal: 18,
        cavity_involved: 2,
        impacted: 1,
        filling: 4,
      },
    },
  };

  return {
    scan: { ...base.scan, ...overrides.scan },
    analysis: { ...base.analysis, ...overrides.analysis },
  };
}

test('buildClinicalReportMarkdown formats clinic header, full findings, and 4-class counts', () => {
  const md = buildClinicalReportMarkdown(makeRecord(), 'Apex Dental Imaging');

  assert.match(md, /^# Apex Dental Imaging — AI Panoramic Radiograph Report/m);
  assert.match(md, /\*\*Scan Code:\*\* OPG-20260514/);
  assert.match(md, /\*\*Patient Name:\*\* John H\. Miller \(PM10349\)/);
  assert.match(md, /\*\*DOB \/ Age \/ Sex:\*\* 14\/05\/1978 \(48y \/ M\)/);
  assert.match(md, /\*\*Overall Risk Level:\*\* High/);
  assert.match(md, /- \*\*Missing Teeth \(FDI\):\*\* #15, #36/);
  assert.match(md, /- \*\*Impacted Teeth \(FDI\):\*\* #38 \(Mesioangular\)/);
  assert.match(
    md,
    /- \*\*Supernumerary Findings:\*\* Mesiodens \(Anterior Maxilla\)/
  );
  assert.match(
    md,
    /- \*\*Implant #46\*\* — Status: Peri-implantitis Alert \| 4-Class: Normal \(Confidence: 92%\)/
  );
  assert.match(
    md,
    /- \*\*\[CRITICAL\] Peri-implantitis Defect \(Site #46\):\*\* 3\.8mm crater defect around implant fixture\./
  );
  assert.match(md, /- Normal: 18/);
  assert.match(md, /- Cavity-Involved: 2/);
  assert.match(md, /- Impacted: 1/);
  assert.match(md, /- Filling: 4/);
});

test('buildClinicalReportMarkdown renders clean fallbacks for empty findings', () => {
  const md = buildClinicalReportMarkdown(
    makeRecord({
      analysis: {
        missingTeeth: [],
        impactedTeeth: [],
        supernumerary: [],
        implants: [],
        structuralAnomalies: [],
        conditionCounts: {
          normal: 0,
          cavity_involved: 0,
          impacted: 0,
          filling: 0,
        },
      },
    }),
    'City Oral Clinic'
  );

  assert.match(md, /^# City Oral Clinic — AI Panoramic Radiograph Report/m);
  assert.match(md, /- \*\*Missing Teeth \(FDI\):\*\* None/);
  assert.match(md, /- \*\*Impacted Teeth \(FDI\):\*\* None/);
  assert.match(md, /- \*\*Supernumerary Findings:\*\* None/);
  assert.match(md, /- No dental implants identified\./);
  assert.match(md, /- No structural bone loss anomalies detected\./);
  assert.match(md, /- Normal: 0/);
  assert.match(md, /- Cavity-Involved: 0/);
  assert.match(md, /- Impacted: 0/);
  assert.match(md, /- Filling: 0/);
});
