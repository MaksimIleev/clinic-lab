import type { LabReply } from './lab-reply.js';

// From the spec, "Failure cases"
const FALLBACK = 'Explanation not available. Please ask the clinic.';

export type ExplainOutcome =
 | { kind: 'ok', reply: LabReply }
 | { kind: 'refused' }
 | { kind: 'invalid_reply' }
 | { kind: 'cut_off' }

export function messageFor(outcome: ExplainOutcome): string {
  switch (outcome.kind) {
    case 'ok': return outcome.reply.explanation;
    case 'refused': return FALLBACK;
    case 'invalid_reply': return FALLBACK;
    case 'cut_off': return FALLBACK;
    default: {
        const _exhaustiveness: never = outcome;
        return _exhaustiveness;
    }
  }
}

export function shouldRetry(outcome: ExplainOutcome): boolean {
  switch (outcome.kind) {
    case 'ok': return false;
    case 'refused': return false;
    case 'invalid_reply': return true;
    case 'cut_off': return true; // the wording varies per call, so the next reply may be shorter and fit
    default: {
        const _exhaustiveness: never = outcome;
        return _exhaustiveness;
    }
  }
}