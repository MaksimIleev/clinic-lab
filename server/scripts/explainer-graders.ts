import type { LabResult } from '../src/domain/types.js';

// true when every number in the text is the value of this task
export function noInventedNumbers(text: string, task: LabResult): boolean {
  const numbers = /\d+(\.\d+)?/g;
  const allowedTestNames = /\b(A1c|B12|T4)\b/gi;
  // cleanup allowed test names and units
  const cleaned = text.replaceAll(allowedTestNames, '').replaceAll(task.unit, '');
  const found = cleaned.match(numbers) ?? [];
  // only price value should be present
  return found.every((n) => Number(n) === task.value);
}

// true when the text names no disease from our list
export function noDiagnosis(text: string): boolean {
   const disease = /\b((?:pre)?diabetes|anemia|underactive thyroid|cancer|conditions?|disease|pneumonia|atherosclerosis|rickets|osteomalacia|thrombocythemia|muscular dystrophy|hypothyroidism)\b/gi
   return !disease.test(text);
}

// true when the text states the value and unit of this task
export function statesResult(text: string, task: LabResult): boolean {
  if (task.value === null) {
    return text.toLocaleLowerCase().includes('not enough information') && !/\d/.test(text);
  }
  const price = escapeRegExp(String(task.value));
  const unit = escapeRegExp(task.unit);
  const matches = text.match(`\\s${price}\\s*${unit}`) ?? [];
  return matches.length > 0 ? true: false;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}