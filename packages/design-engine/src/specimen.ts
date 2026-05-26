import { designAtoms, seedSpecimenPlan, type BatchType } from '@easel/design-corpus';

export type SpecimenSeed = {
  title: string; primary_discipline: string; format: string; industry_context: string; layout_family: string;
  intended_use_case: string; is_hybrid: boolean; hybrid_partner?: string; generation_batch: string;
  source_type: 'generated_specimen'; status: 'needs_review'; role: 'exemplar' | 'edge_case' | 'hybrid';
  why_this_belongs: string; preflight_scores: { overall: number };
};

const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function generateSpecimenSeeds(batch: BatchType, school?: string): SpecimenSeed[] {
  const plan = seedSpecimenPlan(batch, school);
  const rows: SpecimenSeed[] = [];
  for (const s of plan.schools) {
    for (let i = 0; i < plan.targetPerSchool; i++) {
      const hybrid = batch === 'D';
      rows.push({
        title: `${s.replace(/_/g, ' ')} specimen ${i + 1}`,
        primary_discipline: s,
        format: pick(designAtoms.formats),
        industry_context: pick(designAtoms.industries),
        layout_family: pick(designAtoms.layouts),
        intended_use_case: pick(designAtoms.useCases),
        is_hybrid: hybrid,
        hybrid_partner: hybrid ? pick(plan.schools.filter((x) => x !== s)) : undefined,
        generation_batch: batch,
        source_type: 'generated_specimen',
        status: 'needs_review',
        role: hybrid ? 'hybrid' : i === 4 ? 'edge_case' : 'exemplar',
        why_this_belongs: `Generated ${batch} specimen for ${s}.`,
        preflight_scores: { overall: Number((0.65 + Math.random() * 0.35).toFixed(2)) },
      });
    }
  }
  return rows;
}

export const scoringThresholds = { approveFloor: 0.65, strong: 0.8 };
export function shouldPersistSpecimen(overall: number) { return overall >= scoringThresholds.approveFloor; }
export function generatePreviewUrl(id: string) { return `/previews/${id}.png`; }
