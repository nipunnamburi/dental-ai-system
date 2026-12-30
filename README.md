# Dental AI Radiograph Workspace

Next.js 16 frontend for viewing, inspecting, and reporting on panoramic (OPG) dental radiographs. It connects to an external FastAPI/ONNX/ReportLab backend (not included in this repository) for live radiograph analysis, health checks, and PDF report export.

> **Demo vs. Live Analysis:** Seeded demo cases in the workspace use static pre-authored annotations (not live model output). Uploaded radiographs always require the live backend — simulated overlays are never used as a fallback for uploaded files.

## Prerequisites

- Node.js >= 22.18 (Node 24 LTS or 26 recommended; `npm test` uses Node's native TypeScript type-stripping with `node --test`)
- npm
- Optional for live uploads and PDF export: the external FastAPI/ONNX/ReportLab backend

## Commands

```bash
npm ci            # Install exact dependencies from package-lock.json
npm run dev       # Start Next.js development server at http://localhost:3000
npm run build     # Production build
npm start         # Run production server after build
npx tsc --noEmit  # Type-check without emitting files
npm run lint      # Run ESLint
npm test          # Run unit tests via node --test
```

## Environment Variables

Copy `.env.example` to `.env.local` and update as needed:

```bash
cp .env.example .env.local
```

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Base URL for the external FastAPI backend powering `GET /health`, `POST /api/analyze`, and `POST /api/report`. Trailing slashes are stripped automatically. |

## Expected Backend API Contract

Defined in [`src/lib/api-client.ts`](./src/lib/api-client.ts):

### `GET /health`

Returns `BackendHealthResponse` JSON:

- `status`: `'ok'`
- `onnxruntime_version`: `string`
- `available_providers`: `string[]`
- `active_providers`: `string[]`
- `models`: `Record<string, { status: 'loaded' | 'stub_fallback', path: string, exists: boolean, detail: string }>`

### `POST /api/analyze`

Accepts `multipart/form-data`:

- `file` (required): radiograph image file
- `patient_id` (optional): `string`
- `patient_name` (optional): `string`
- `patient_dob` (optional): `string` (`DD/MM/YYYY` or ISO `YYYY-MM-DD`)
- `clinician` (optional): `string`
- `clinical_indication` (optional): `string`

Returns `BackendAnalysisResponse` JSON containing:

- `scan`: scan dimensions, modality (`'OPG' | 'Panoramic X-Ray'`), metadata, optional `patient_dob?: string | null`, and optional `patient_sex?: 'M' | 'F' | 'Other' | null` (defaults to `'Other'` in the frontend when omitted)
- `overall_risk` (`'Low' | 'Moderate' | 'High'`), `summary_notes`, `inference_time_ms`
- `execution_mode`: model execution status for Stage A, Stage B rules, Stage C ROI classifier, and Stage C bone loss
- `condition_counts`: counts for `Normal`, `Cavity-Involved`, `Impacted`, and `Filling`
- `teeth`: per-tooth segmentations with permanent-tooth FDI numbers (`11`–`48`), polygons, centroids, and probabilities
- `arch_summary`: detected/missing FDI teeth, impacted teeth, and supernumerary findings
- `implants` and `structural_anomalies` (`Peri-implantitis`, `Crestal Bone Loss`, `Periapical Bone Loss`)

### `POST /api/report`

Accepts `application/json`:

```json
{
  "analysis": "<BackendAnalysisResponse>",
  "format": "pdf",
  "clinic_name": "Clinic Name"
}
```

Returns a PDF binary stream (`application/pdf`). Error responses on `POST /api/analyze` and `POST /api/report` may return JSON with a `detail` string.
