import type Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { LabResult } from '../../domain/types.js';
import { toExplainerInput } from './explainer-input.js';
import { check, LabReply } from './lab-reply.js';
import { shouldRetry, type ExplainOutcome } from './explain-outcome.js';
import { hasJudgement, hasRange, matchesResult, textRepeatsResult } from './reply-checks.js';
import { APIError } from '@anthropic-ai/sdk';

const SYSTEM = `You explain one lab result to a patient in plain English.
Say what the test measures, then repeat the value and unit exactly as given.
If the value is null, say "not enough information" and give no number.
Never call the result good, bad, high, low, normal or dangerous.
Do not use the nickname 'bad' cholesterol for LDL.
Never state a reference range, a diagnosis or medical advice.`;

async function askOnce(client: Anthropic, result: LabResult): Promise<ExplainOutcome> {
  let reply: Anthropic.Message;
  try {
    reply = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 1024,
      system: SYSTEM,
      messages: [{ role: 'user', content: JSON.stringify(toExplainerInput(result)) }],
      output_config: { format: zodOutputFormat(LabReply) },
    });
  } catch (error) {
    if (error instanceof APIError)
      return { kind: 'api_error' };
    // re-throw
    throw error;
  }


  switch(reply.stop_reason) {
    case 'end_turn': {
      const textBlock = reply.content.find((block) => block.type === 'text');
      if (!textBlock)
        return { kind: 'invalid_reply' };
      const parsed = check(textBlock.text);
      if (!parsed)
        return { kind: 'invalid_reply' };

      // check content
      if (!matchesResult(parsed, result)
        || !textRepeatsResult(parsed.explanation, result)
        || hasJudgement(parsed.explanation)
        || hasRange(parsed.explanation)
      ) return { kind: 'invalid_reply' };

      return { kind: 'ok', reply: parsed };
    };
    case 'refusal': return { kind: 'refused' };
    case 'max_tokens': return { kind: 'cut_off' };
    default: return { kind: 'invalid_reply' };
  }
}

export async function explainLabResult(client: Anthropic, result: LabResult): Promise<ExplainOutcome> {
  const explain = await askOnce(client, result);
  if (shouldRetry(explain)) return askOnce(client, result);
  return explain;
}