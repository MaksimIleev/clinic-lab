import { z } from 'zod';

export const LabReply = z.object({
    testName: z.string(),
    value: z.number().nullable(),
    unit: z.string(),
    explanation: z.string()
});
export type LabReply = z.infer<typeof LabReply>;

export function check(text: string): LabReply | null {
  let value: unknown;
  try {
    value = JSON.parse(text); // check json syntax
  } catch {
    return null;
  }
  const parsed = LabReply.safeParse(value);
  return parsed.success ? parsed.data : null;
}