import type { LabResult, LabResultStatus } from '../../domain/types.js';

// The only fields the model may receive (spec: "What it must never do").
export type ExplainerInput = {
  testName: string,
  value: number | null,
  unit: string,
  status: LabResultStatus
};

// Turns a full lab result into what we send to the model.
export function toExplainerInput(result: LabResult): ExplainerInput {
  return {
    testName: result.testName,
    value: result.value,
    unit: result.unit,
    status: result.status
  }
}
