export type SpecimenInput = { title: string; body: string };

export function buildSpecimenPrompt(input: SpecimenInput): string {
  return `${input.title}\n\n${input.body}`;
}
