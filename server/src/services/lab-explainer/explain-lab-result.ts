import type Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { LabResult } from '../../domain/types.js';
import { toExplainerInput } from './explainer-input.js';
import { check, LabReply } from './lab-reply.js';

const SYSTEM = `You explain one lab result to a patient in plain English.
Say what the test measures, then repeat the value and unit exactly as given.
If the value is null, say "not enough information" and give no number.
Never call the result good, bad, high, low, normal or dangerous.
Never state a reference range, a diagnosis or medical advice.`;

export async function explainLabResult(client: Anthropic, result: LabResult): Promise<LabReply | null> {
  const reply = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: 'user', content: JSON.stringify(toExplainerInput(result)) }],
    output_config: { format: zodOutputFormat(LabReply) },
  });

  if (reply.stop_reason !== 'end_turn')
    return null;

  // find the text block;
  // return check() of its text, or null if there is no text block
  const textBlock = reply.content.find((block) => block.type === 'text');
  if (textBlock)
    return check(textBlock.text);

  return null;
}