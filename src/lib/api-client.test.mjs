import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolve the tsconfig `@/*` alias so Node can import `src/lib/api-client.ts` directly.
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

const {
  API_BASE_URL,
  analyzeRadiographLive,
  downloadClinicalReportPdf,
  fetchBackendHealth,
  mapBackendResponseToRecord,
  toBackendAnalysisResponse,
} = await import('./api-client.ts');

function makeBackendResponse(overrides = {}) {
  const base = {
    scan: {
      scan_id: 'scan-101',
      scan_code: 'OPG-20260514',
      filename: 'opg-101.png',
      modality: 'OPG',
      native_width: 2000,
      native_height: 1000,
      letterbox_width: 1280,
      letterbox_height: 640,
      patient_id: 'PM10001',
      patient_name: 'Jane Doe',
      patient_dob: '14/05/1978',
      patient_sex: 'F',
      scan_date: '14/05/2026',
      clinician: 'Dr. A. Patel',
      clinical_indication: 'Routine panoramic evaluation',
    },
    overall_risk: 'High',
    summary_notes: 'Active peri-implantitis and posterior caries.',
    inference_time_ms: 412.6,
    execution_mode: {
      stage_a_fdi: 'loaded',
      stage_b_rules: 'live_arch_rules',
      stage_c_roi_classifier: 'loaded',
      stage_c_bone_loss: 'loaded',
    },
    condition_counts: {
      Normal: 1,
      'Cavity-Involved': 1,
      Impacted: 1,
      Filling: 1,
    },
    teeth: [
      {
        id: 't-11',
        fdi: '11',
        label: '',
        condition: 'Normal',
        raw_roi_class: 'normal_crown',
        confidence: 0.98,
        bbox_xyxy: [900, 300, 960, 420],
        polygon: [
          [900, 300],
          [960, 300],
          [960, 420],
          [900, 420],
        ],
        normalized_polygon: [
          [450, 150],
          [480, 150],
          [480, 210],
          [450, 210],
        ],
        centroid: [930, 360],
        normalized_centroid: [465, 180],
        angulation_deg: 0,
        roi_probabilities: { Normal: 0.98 },
        notes: null,
      },
      {
        id: 't-36',
        fdi: '36',
        label: 'Mandibular Left 1st Molar',
        condition: 'Cavity-Involved',
        raw_roi_class: 'deep_caries',
        confidence: 0.89,
        bbox_xyxy: [1300, 620, 1400, 760],
        polygon: [
          [1300, 620],
          [1400, 620],
          [1400, 760],
          [1300, 760],
        ],
        normalized_polygon: [
          [650, 310],
          [700, 310],
          [700, 380],
          [650, 380],
        ],
        centroid: [1350, 690],
        normalized_centroid: [675, 345],
        angulation_deg: 4.5,
        roi_probabilities: { 'Cavity-Involved': 0.89 },
        notes: 'Occlusal lesion',
      },
      {
        id: 't-48',
        fdi: '48',
        label: 'Mandibular Right 3rd Molar',
        condition: 'Impacted',
        raw_roi_class: 'impacted_molar',
        confidence: 0.92,
        bbox_xyxy: [400, 620, 480, 720],
        polygon: [
          [400, 620],
          [480, 620],
          [480, 720],
          [400, 720],
        ],
        normalized_polygon: [
          [200, 310],
          [240, 310],
          [240, 360],
          [200, 360],
        ],
        centroid: [440, 670],
        normalized_centroid: [220, 335],
        angulation_deg: 38.2,
        roi_probabilities: { Impacted: 0.92 },
        notes: null,
      },
      {
        id: 't-26',
        fdi: '26',
        label: 'Maxillary Left 1st Molar',
        condition: 'Filling',
        raw_roi_class: 'composite_restoration',
        confidence: 0.95,
        bbox_xyxy: [1300, 320, 1400, 460],
        polygon: [
          [1300, 320],
          [1400, 320],
          [1400, 460],
          [1300, 460],
        ],
        normalized_polygon: [
          [650, 160],
          [700, 160],
          [700, 230],
          [650, 230],
        ],
        centroid: [1350, 390],
        normalized_centroid: [675, 195],
        angulation_deg: 0,
        roi_probabilities: { Filling: 0.95 },
        notes: null,
      },
    ],
    arch_summary: {
      detected_fdi_count: 4,
      detected_fdi: ['11', '26', '36', '48'],
      missing_teeth: ['18'],
      missing_details: [
        {
          fdi: '18',
          status: 'third_molar_absent',
          gap_ratio: 0.85,
          normalized_region_center: [210, 200],
          notes: null,
        },
      ],
      impacted_teeth: [
        {
          fdi: '48',
          classification: 'Mesioangular',
          angulation_deg: 38.24,
          infra_occluded: true,
          roi_impacted_prob: 0.91,
          severity: 'warning',
          bbox_xyxy: [400, 620, 480, 720],
          normalized_centroid: [220, 335],
        },
      ],
      supernumerary_teeth: [
        {
          id: 'sup-1',
          name: 'Mesiodens',
          region: 'Anterior Maxilla',
          confidence: 0.84,
          bbox_xyxy: [980, 260, 1020, 320],
          normalized_polygon: [
            [490, 130],
            [510, 130],
            [510, 160],
            [490, 160],
          ],
          normalized_centroid: [500, 145],
          source: 'stage_b_clinical_rules',
        },
      ],
    },
    implants: [
      {
        id: 'imp-46',
        fdi: '46',
        label: 'Implant #46',
        status: 'Normal',
        status_label: 'Osseointegrated',
        severity: 'critical',
        confidence: 0.94,
        bbox_xyxy: [600, 640, 680, 780],
        normalized_polygon: [
          [300, 320],
          [340, 320],
          [340, 390],
          [300, 390],
        ],
        normalized_centroid: [320, 355],
        roi_probabilities: { Normal: 0.94 },
        structural_anomalies: [
          {
            id: 'anom-1',
            type: 'Peri-implantitis',
            label: 'Peri-implantitis #46',
            severity: 'critical',
            affected_fdi: '46',
            bone_loss_mm: 3.4,
            confidence: 0.88,
            bbox_xyxy: [580, 650, 700, 790],
            normalized_region: [290, 325, 60, 70],
            description: 'Marginal radiolucency around implant fixture.',
          },
        ],
      },
    ],
    structural_anomalies: [
      {
        id: 'anom-1',
        type: 'Peri-implantitis',
        label: 'Peri-implantitis #46',
        severity: 'critical',
        affected_fdi: '46',
        bone_loss_mm: 3.4,
        confidence: 0.88,
        bbox_xyxy: [580, 650, 700, 790],
        normalized_region: [290, 325, 60, 70],
        description: 'Marginal radiolucency around implant fixture.',
      },
      {
        id: 'anom-2',
        type: 'Crestal Bone Loss',
        label: 'Mild crestal resorption #26',
        severity: 'normal',
        affected_fdi: '26',
        bone_loss_mm: null,
        confidence: 0.72,
        bbox_xyxy: [1280, 300, 1420, 400],
        normalized_region: [640, 150, 70, 50],
        description: 'Early horizontal crestal remodeling.',
      },
      {
        id: 'anom-3',
        type: 'Periapical Bone Loss',
        label: 'Periapical radiolucency #36',
        severity: 'warning',
        affected_fdi: '36',
        bone_loss_mm: 2.1,
        confidence: 0.81,
        bbox_xyxy: [1300, 740, 1400, 820],
        normalized_region: [650, 370, 50, 40],
        description: 'Localized apical lucency.',
      },
    ],
  };

  return {
    ...base,
    ...overrides,
    scan: { ...base.scan, ...overrides.scan },
    execution_mode: { ...base.execution_mode, ...overrides.execution_mode },
    arch_summary: { ...base.arch_summary, ...overrides.arch_summary },
  };
}

test('mapBackendResponseToRecord derives age accurately for DD/MM/YYYY and ISO dates', (t) => {
  // Local noon avoids cross-timezone day boundary drift while exercising local calendar comparisons.
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 4, 14, 12, 0, 0) });

  const cases = [
    { dob: '14/05/1978', expectedAge: 48, expectedDob: '14/05/1978' },
    { dob: '15/05/1978', expectedAge: 47, expectedDob: '15/05/1978' },
    { dob: '5/3/2000', expectedAge: 26, expectedDob: '5/3/2000' },
    { dob: '1990-05-13', expectedAge: 36, expectedDob: '1990-05-13' },
    { dob: '1990-05-14', expectedAge: 36, expectedDob: '1990-05-14' },
    { dob: '1990-05-15', expectedAge: 35, expectedDob: '1990-05-15' },
    { dob: '  1990-05-14  ', expectedAge: 36, expectedDob: '1990-05-14' },
    { dob: '2026-05-14', expectedAge: 0, expectedDob: '2026-05-14' },
    { dob: '2027-01-01', expectedAge: 0, expectedDob: '2027-01-01' },
    { dob: '31/02/1990', expectedAge: 0, expectedDob: '31/02/1990' },
    { dob: '1990-13-01', expectedAge: 0, expectedDob: '1990-13-01' },
    { dob: 'not-a-date', expectedAge: 0, expectedDob: 'not-a-date' },
    { dob: '', expectedAge: 0, expectedDob: 'Unknown' },
    { dob: null, expectedAge: 0, expectedDob: 'Unknown' },
    { dob: undefined, expectedAge: 0, expectedDob: 'Unknown' },
  ];

  for (const { dob, expectedAge, expectedDob } of cases) {
    const record = mapBackendResponseToRecord(
      makeBackendResponse({ scan: { patient_dob: dob } }),
      '/scans/test.png'
    );
    assert.equal(record.scan.patient.age, expectedAge, `dob=${String(dob)}`);
    assert.equal(record.scan.patient.dob, expectedDob, `dob=${String(dob)}`);
  }
});

test('mapBackendResponseToRecord handles leap-day birthdays without off-by-one errors', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 1, 28, 12, 0, 0) });

  const before = mapBackendResponseToRecord(
    makeBackendResponse({ scan: { patient_dob: '29/02/2000' } }),
    '/scans/test.png'
  );
  assert.equal(before.scan.patient.age, 25);

  t.mock.timers.setTime(new Date(2026, 2, 1, 12, 0, 0).getTime());
  const after = mapBackendResponseToRecord(
    makeBackendResponse({ scan: { patient_dob: '29/02/2000' } }),
    '/scans/test.png'
  );
  assert.equal(after.scan.patient.age, 26);

  const invalidNonLeap = mapBackendResponseToRecord(
    makeBackendResponse({ scan: { patient_dob: '2001-02-29' } }),
    '/scans/test.png'
  );
  assert.equal(invalidNonLeap.scan.patient.age, 0);

  const invalidCenturyNonLeap = mapBackendResponseToRecord(
    makeBackendResponse({ scan: { patient_dob: '1900-02-29' } }),
    '/scans/test.png'
  );
  assert.equal(invalidCenturyNonLeap.scan.patient.age, 0);
});

test('mapBackendResponseToRecord maps patient_sex and falls back to Other', () => {
  for (const [input, expected] of [
    ['M', 'M'],
    ['F', 'F'],
    ['Other', 'Other'],
    [undefined, 'Other'],
    [null, 'Other'],
    ['X', 'Other'],
  ]) {
    const record = mapBackendResponseToRecord(
      makeBackendResponse({ scan: { patient_sex: input } }),
      '/scans/test.png'
    );
    assert.equal(record.scan.patient.sex, expected, `sex=${String(input)}`);
  }
});

test('mapBackendResponseToRecord maps conditions, anomalies, arch summary, and model label', () => {
  const payload = makeBackendResponse();
  const record = mapBackendResponseToRecord(payload, '/scans/live.png');

  assert.equal(
    record.analysis.modelVersion,
    'ONNX Runtime Live (Stage A + B + C)'
  );
  assert.equal(record.analysis.inferenceTimeMs, 413);
  assert.deepEqual(record.analysis.conditionCounts, {
    normal: 1,
    cavity_involved: 1,
    impacted: 1,
    filling: 1,
  });

  // Tooth fallback label & ROI note behavior
  assert.equal(record.analysis.teeth[0].label, 'Maxillary Right Central Incisor');
  assert.equal(record.analysis.teeth[0].condition, 'normal');
  assert.equal(record.analysis.teeth[0].notes, undefined);
  assert.equal(record.analysis.teeth[1].condition, 'cavity_involved');
  assert.equal(
    record.analysis.teeth[1].notes,
    'Occlusal lesion · ROI class: deep_caries'
  );
  assert.equal(record.analysis.teeth[2].condition, 'impacted');
  assert.equal(record.analysis.teeth[2].notes, 'ROI class: impacted_molar');
  assert.equal(record.analysis.teeth[3].condition, 'filling');

  // Structural anomalies mapping (types, severities, optional measurementMm, confidence)
  assert.deepEqual(
    record.analysis.structuralAnomalies.map((a) => ({
      type: a.type,
      severity: a.severity,
      measurementMm: a.measurementMm,
      confidence: a.confidence,
    })),
    [
      {
        type: 'peri_implantitis',
        severity: 'critical',
        measurementMm: 3.4,
        confidence: 0.88,
      },
      {
        type: 'crestal_bone_loss',
        severity: 'info',
        measurementMm: undefined,
        confidence: 0.72,
      },
      {
        type: 'periapical_bone_loss',
        severity: 'warning',
        measurementMm: 2.1,
        confidence: 0.81,
      },
    ]
  );

  assert.equal(record.analysis.missingTeeth[0].notes, 'Third molar absent');
  assert.equal(
    record.analysis.impactedTeeth[0].notes,
    'Angulation 38.2° · Infra-occluded'
  );
  assert.equal(
    record.analysis.supernumerary[0].notes,
    'Detected via stage_b_clinical_rules'
  );
  assert.equal(record.analysis.implants[0].anomalies.length, 1);

  const partial = mapBackendResponseToRecord(
    makeBackendResponse({
      execution_mode: { stage_c_bone_loss: 'stub_fallback' },
    }),
    '/scans/live.png'
  );
  assert.equal(
    partial.analysis.modelVersion,
    'FastAPI ONNX Backend (2/3 Live + Fallback)'
  );
});

test('mapBackendResponseToRecord rejects invalid FDI numbers across entities', () => {
  const base = makeBackendResponse();

  assert.throws(
    () =>
      mapBackendResponseToRecord(
        makeBackendResponse({
          teeth: [{ ...base.teeth[0], fdi: '99' }],
        }),
        '/scans/live.png'
      ),
    /invalid FDI tooth number/i
  );
  assert.throws(
    () =>
      mapBackendResponseToRecord(
        makeBackendResponse({
          implants: [{ ...base.implants[0], fdi: '00' }],
        }),
        '/scans/live.png'
      ),
    /invalid FDI tooth number/i
  );
  assert.throws(
    () =>
      mapBackendResponseToRecord(
        makeBackendResponse({
          arch_summary: {
            ...base.arch_summary,
            missing_details: [
              { ...base.arch_summary.missing_details[0], fdi: '51' },
            ],
          },
        }),
        '/scans/live.png'
      ),
    /invalid FDI tooth number/i
  );
  assert.throws(
    () =>
      mapBackendResponseToRecord(
        makeBackendResponse({
          arch_summary: {
            ...base.arch_summary,
            impacted_teeth: [
              { ...base.arch_summary.impacted_teeth[0], fdi: '49' },
            ],
          },
        }),
        '/scans/live.png'
      ),
    /invalid FDI tooth number/i
  );
});

test('toBackendAnalysisResponse round-trips live rawBackendResponse verbatim', () => {
  const payload = makeBackendResponse();
  const record = mapBackendResponseToRecord(payload, '/scans/live.png');
  const roundTripped = toBackendAnalysisResponse(record);

  assert.strictEqual(roundTripped, payload);
  assert.deepEqual(roundTripped, payload);
});

test('toBackendAnalysisResponse converts simulated records to schema-valid payloads', () => {
  const simulatedRecord = {
    scan: {
      id: 'sim-1',
      scanCode: 'OPG-SIM-001',
      modality: 'OPG',
      imageUrl: '/scans/sim.jpg',
      imageWidth: 2000,
      imageHeight: 1000,
      patient: {
        id: 'PM90001',
        name: 'Simulated Patient',
        dob: '08/03/1982',
        age: 44,
        sex: 'M',
        clinicalIndication: 'Implant workup',
      },
      scanDate: '14/05/2026',
      clinician: 'Dr. B. Lee',
    },
    analysis: {
      scanId: 'sim-1',
      modelVersion: 'Synthetic demo output',
      inferenceTimeMs: 340,
      overallRisk: 'Moderate',
      summaryNotes: 'Simulated summary.',
      teeth: [
        {
          id: 't-16',
          fdi: '16',
          label: 'Maxillary Right 1st Molar',
          condition: 'filling',
          confidence: 0.91,
          polygon: [
            [250, 150],
            [300, 150],
            [300, 250],
            [250, 250],
          ],
          centroid: [275, 200],
          badgePosition: [275, 140],
          notes: 'MO amalgam',
        },
      ],
      missingTeeth: [
        {
          fdi: '15',
          label: 'Maxillary Right 2nd Premolar',
          regionCenter: [332, 226],
          notes: 'Historical extraction',
        },
      ],
      impactedTeeth: [
        {
          fdi: '48',
          classification: 'Horizontal',
          centroid: [225, 335],
          severity: 'warning',
        },
      ],
      supernumerary: [
        {
          id: 'sup-sim',
          name: 'Mesiodens',
          regionLabel: 'Midline Maxilla',
          polygon: [
            [490, 120],
            [510, 120],
            [510, 170],
            [490, 170],
          ],
          centroid: [500, 145],
          confidence: 0.8,
          notes: 'Demo note',
        },
      ],
      implants: [
        {
          id: 'imp-46',
          fdi: '46',
          label: 'Implant #46',
          condition: 'cavity_involved',
          statusLabel: 'Crestal defect',
          severity: 'warning',
          confidence: 0.87,
          polygon: [
            [300, 300],
            [350, 300],
            [350, 400],
            [300, 400],
          ],
          centroid: [325, 350],
          badgePosition: [325, 410],
          anomalies: [
            {
              id: 'anom-imp',
              type: 'furcation_involvement',
              label: 'Furcation defect #46',
              severity: 'info',
              affectedFdi: '46',
              region: [300, 300, 50, 40],
              description: 'Demo furcation finding',
            },
          ],
        },
      ],
      structuralAnomalies: [
        {
          id: 'anom-root',
          type: 'root_resorption',
          label: 'Root resorption #16',
          severity: 'warning',
          affectedFdi: '16',
          measurementMm: 1.8,
          region: [250, 150, 50, 100],
          description: 'Mild apical blunting',
        },
      ],
      conditionCounts: {
        normal: 0,
        cavity_involved: 1,
        impacted: 0,
        filling: 1,
      },
    },
  };

  const converted = toBackendAnalysisResponse(simulatedRecord);

  assert.equal(converted.scan.scan_id, 'sim-1');
  assert.equal(converted.scan.filename, 'OPG-SIM-001.jpg');
  assert.equal(converted.scan.patient_dob, '08/03/1982');
  assert.equal(converted.scan.patient_sex, 'M');
  assert.deepEqual(converted.execution_mode, {
    stage_a_fdi: 'stub_fallback',
    stage_b_rules: 'live_arch_rules',
    stage_c_roi_classifier: 'stub_fallback',
    stage_c_bone_loss: 'stub_fallback',
  });
  assert.deepEqual(converted.condition_counts, {
    Normal: 0,
    'Cavity-Involved': 1,
    Impacted: 0,
    Filling: 1,
  });
  assert.deepEqual(converted.teeth[0].bbox_xyxy, [500, 300, 600, 500]);
  assert.deepEqual(converted.teeth[0].polygon, [
    [500, 300],
    [600, 300],
    [600, 500],
    [500, 500],
  ]);
  assert.deepEqual(converted.teeth[0].centroid, [550, 400]);
  assert.equal(converted.teeth[0].condition, 'Filling');
  assert.equal(converted.arch_summary.detected_fdi_count, 1);
  assert.deepEqual(converted.arch_summary.detected_fdi, ['16']);
  assert.deepEqual(converted.arch_summary.missing_teeth, ['15']);
  assert.equal(converted.arch_summary.missing_details[0].status, 'edentulous_gap');
  assert.equal(converted.arch_summary.impacted_teeth[0].angulation_deg, 65);
  assert.equal(
    converted.arch_summary.supernumerary_teeth[0].source,
    'stage_b_clinical_rules'
  );
  assert.equal(converted.implants[0].status, 'Cavity-Involved');
  assert.equal(
    converted.implants[0].structural_anomalies[0].type,
    'Crestal Bone Loss'
  );
  assert.equal(converted.implants[0].structural_anomalies[0].severity, 'normal');
  assert.equal(converted.implants[0].structural_anomalies[0].bone_loss_mm, null);
  assert.equal(converted.structural_anomalies[0].type, 'Periapical Bone Loss');
  assert.equal(converted.structural_anomalies[0].bone_loss_mm, 1.8);
  assert.deepEqual(converted.structural_anomalies[0].bbox_xyxy, [500, 300, 600, 500]);
});

test('fetchBackendHealth returns health payload and surfaces HTTP errors', async () => {
  const originalFetch = globalThis.fetch;
  try {
    const expected = {
      status: 'ok',
      onnxruntime_version: '1.21.0',
      available_providers: ['CPUExecutionProvider'],
      active_providers: ['CPUExecutionProvider'],
      models: {},
    };
    let seenUrl = '';
    let seenOptions = null;
    globalThis.fetch = async (url, options) => {
      seenUrl = String(url);
      seenOptions = options;
      return new Response(JSON.stringify(expected), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const result = await fetchBackendHealth();
    assert.equal(seenUrl, `${API_BASE_URL}/health`);
    assert.equal(seenOptions.method, 'GET');
    assert.equal(seenOptions.cache, 'no-store');
    assert.deepEqual(result, expected);

    globalThis.fetch = async () => new Response('Unavailable', { status: 503 });
    await assert.rejects(
      () => fetchBackendHealth(),
      /Health check failed \(503\)/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('analyzeRadiographLive handles success, HTTP detail errors, and offline TypeError', async () => {
  const originalFetch = globalThis.fetch;
  const sampleFile = new File(['fake-opg'], 'scan.png', { type: 'image/png' });
  const params = {
    file: sampleFile,
    imageUrl: 'blob:scan',
    patientId: 'PM42',
    patientName: 'Test Patient',
    patientDob: '1990-05-14',
    clinician: 'Dr. Test',
    clinicalIndication: 'Screening',
  };

  try {
    const backendPayload = makeBackendResponse({
      scan: { patient_id: 'PM42', patient_name: 'Test Patient', patient_dob: '1990-05-14' },
    });
    let seenUrl = '';
    let seenForm = null;
    globalThis.fetch = async (url, options) => {
      seenUrl = String(url);
      seenForm = options.body;
      return new Response(JSON.stringify(backendPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const record = await analyzeRadiographLive(params);
    assert.equal(seenUrl, `${API_BASE_URL}/api/analyze`);
    assert.ok(seenForm instanceof FormData);
    assert.equal(seenForm.get('patient_id'), 'PM42');
    assert.equal(seenForm.get('patient_dob'), '1990-05-14');
    assert.equal(record.scan.patient.id, 'PM42');

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ detail: 'Unsupported image format' }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' },
      });
    await assert.rejects(
      () => analyzeRadiographLive(params),
      /Unsupported image format/
    );

    globalThis.fetch = async () => new Response('boom', { status: 500 });
    await assert.rejects(
      () => analyzeRadiographLive(params),
      /Backend returned HTTP 500/
    );

    const networkErr = new TypeError('Failed to fetch');
    globalThis.fetch = async () => {
      throw networkErr;
    };
    await assert.rejects(() => analyzeRadiographLive(params), (err) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.includes(API_BASE_URL));
      assert.match(err.message, /unreachable/i);
      assert.strictEqual(err.cause, networkErr);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('downloadClinicalReportPdf handles success with deferred revoke, HTTP detail errors, and offline TypeError', async () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  const record = mapBackendResponseToRecord(
    makeBackendResponse(),
    '/scans/live.png'
  );

  try {
    let clicked = false;
    let downloadAttr = '';
    const revoked = [];
    const scheduled = [];
    let seenUrl = '';
    let seenBody = null;

    globalThis.document = {
      createElement() {
        return {
          href: '',
          download: '',
          click() {
            clicked = true;
            downloadAttr = this.download;
          },
        };
      },
      body: {
        appendChild() {},
        removeChild() {},
      },
    };
    globalThis.window = {
      setTimeout(fn, ms) {
        scheduled.push({ fn, ms });
        return 1;
      },
    };
    URL.createObjectURL = () => 'blob:mock-pdf';
    URL.revokeObjectURL = (url) => {
      revoked.push(url);
    };

    globalThis.fetch = async (url, options) => {
      seenUrl = String(url);
      seenBody = JSON.parse(options.body);
      return new Response(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      });
    };

    await downloadClinicalReportPdf(record, 'Apex Dental');
    assert.equal(seenUrl, `${API_BASE_URL}/api/report`);
    assert.equal(seenBody.format, 'pdf');
    assert.equal(seenBody.clinic_name, 'Apex Dental');
    assert.equal(clicked, true);
    assert.equal(downloadAttr, 'OPG-20260514-PM10001-clinical-report.pdf');
    assert.deepEqual(revoked, []);
    assert.equal(scheduled.length, 1);
    assert.equal(scheduled[0].ms, 1000);
    scheduled[0].fn();
    assert.deepEqual(revoked, ['blob:mock-pdf']);

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ detail: 'Report renderer busy' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    await assert.rejects(
      () => downloadClinicalReportPdf(record, 'Apex Dental'),
      /Report renderer busy/
    );

    const networkErr = new TypeError('Failed to fetch');
    globalThis.fetch = async () => {
      throw networkErr;
    };
    await assert.rejects(
      () => downloadClinicalReportPdf(record, 'Apex Dental'),
      (err) => {
        assert.ok(err instanceof Error);
        assert.ok(err.message.includes(API_BASE_URL));
        assert.match(err.message, /unreachable/i);
        assert.strictEqual(err.cause, networkErr);
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});
