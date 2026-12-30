import { CONDITION_STYLES } from '@/lib/clinical-theme';
import type { AnalyzedScanRecord } from '@/types/radiograph';

export function buildClinicalReportMarkdown(
  record: AnalyzedScanRecord,
  clinicName: string
): string {
  const { scan, analysis } = record;
  const lines = [
    `# ${clinicName} — AI Panoramic Radiograph Report`,
    ``,
    `**Scan Code:** ${scan.scanCode}  `,
    `**Scan Date:** ${scan.scanDate}  `,
    `**Patient Name:** ${scan.patient.name} (${scan.patient.id})  `,
    `**DOB / Age / Sex:** ${scan.patient.dob} (${scan.patient.age}y / ${scan.patient.sex})  `,
    `**Attending Clinician:** ${scan.clinician}  `,
    `**Clinical Indication:** ${scan.patient.clinicalIndication}  `,
    `**AI Model:** ${analysis.modelVersion} (${analysis.inferenceTimeMs} ms)  `,
    `**Overall Risk Level:** ${analysis.overallRisk}`,
    ``,
    `## Diagnostic Summary`,
    `${analysis.summaryNotes}`,
    ``,
    `## Key Findings`,
    `- **Missing Teeth (FDI):** ${
      analysis.missingTeeth.length
        ? analysis.missingTeeth.map((m) => `#${m.fdi}`).join(', ')
        : 'None'
    }`,
    `- **Impacted Teeth (FDI):** ${
      analysis.impactedTeeth.length
        ? analysis.impactedTeeth
            .map((t) => `#${t.fdi} (${t.classification})`)
            .join(', ')
        : 'None'
    }`,
    `- **Supernumerary Findings:** ${
      analysis.supernumerary.length
        ? analysis.supernumerary
            .map((s) => `${s.name} (${s.regionLabel})`)
            .join(', ')
        : 'None'
    }`,
    ``,
    `## Dental Implants`,
    ...(analysis.implants.length
      ? analysis.implants.map(
          (imp) =>
            `- **${imp.label}** — Status: ${imp.statusLabel} | 4-Class: ${
              CONDITION_STYLES[imp.condition].label
            } (Confidence: ${Math.round(imp.confidence * 100)}%)`
        )
      : ['- No dental implants identified.']),
    ``,
    `## Structural Anomaly Alerts`,
    ...(analysis.structuralAnomalies.length
      ? analysis.structuralAnomalies.map(
          (a) =>
            `- **[${a.severity.toUpperCase()}] ${a.label} (Site #${
              a.affectedFdi
            }):** ${a.description}`
        )
      : ['- No structural bone loss anomalies detected.']),
    ``,
    `## 4-Class Segmentation Breakdown`,
    `- Normal: ${analysis.conditionCounts.normal}`,
    `- Cavity-Involved: ${analysis.conditionCounts.cavity_involved}`,
    `- Impacted: ${analysis.conditionCounts.impacted}`,
    `- Filling: ${analysis.conditionCounts.filling}`,
    ``,
    `---`,
    `*Generated client-side by Dental AI Diagnostic Suite. Verify all AI-assisted annotations clinically prior to treatment.*`,
  ];

  return lines.join('\n');
}
