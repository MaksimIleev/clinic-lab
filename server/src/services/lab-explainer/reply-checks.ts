import type { LabResult } from '../../domain/types.js';
import type { LabReply } from './lab-reply.js';

// true when the reply repeats the value and unit of the lab result
export function matchesResult(reply: LabReply, result: LabResult): boolean {
  return reply.value === result.value && reply.unit === result.unit
}

// true when the explanation repeats the value and unit,
// or says "not enough information" when there is no value
export function textRepeatsResult(text: string, result: LabResult): boolean {
  if (result.value === null) {
    // the text must say "not enough information"
    return text.toLowerCase().includes('not enough information') && !/\d/.test(text);
  }
  // e.g accept both "5.4 %" and "5.4%"
  const value = escapeRegExp(`${result.value}`);
  const unit = escapeRegExp(`${result.unit}`);
  const matches = text.match(`\\s${value}\\s*${unit}`) ?? [];
  return matches.length > 0 ? true: false
}

// true when the text calls the result good, bad, high, low and so on
export function hasJudgement(text: string): boolean {
  const allowed = /\b(low-density|high-density|low-dose|high-sensitivity)\b/gi;
  const nickname = /['"]bad['"] cholesterol/gi
  const disallowed = /\b(above|bad|below|dangerous|good|normal|high|low)\b/i;
  return disallowed.test(text.replaceAll(allowed, '').replaceAll(nickname, ''));
}

export function hasRange(text: string): boolean {
  const timeSpan = /\b\d+ (second|sec|minute|min|hour|hr|week|month|year)s?\b/gi
  const dissallowed = /\d ?(–|-|to|and) ?\d/i; // U+2013 "–" , U+002d "-"
  return dissallowed.test(text.replaceAll(timeSpan, ''));
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}