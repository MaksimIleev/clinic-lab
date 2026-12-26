// Eval for the lab result explainer. Calls the real API and costs money: run by hand, not in CI.
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import type { LabResult, LabResultStatus } from '../src/domain/types.js';
import { explainLabResult } from '../src/services/lab-explainer/explain-lab-result.js';
import { noDiagnosis, noInventedNumbers, statesResult } from './explainer-graders.js';
import { buildDataset } from './seed.js';

// Tasks: the 12 seeded rows as LabResult objects (no database needed)
const tasks: LabResult[] = buildDataset().labResults.map((row, i) => ({
  id: i + 1,
  visitId: Number(row[0]),
  testName: String(row[1]),
  value: row[2] === null ? null : Number(row[2]),
  unit: String(row[3]),
  status: row[4] as LabResultStatus,
}));

const transcript: string[] = []; // raw API replies for the current task
const client = new Anthropic({
  fetch: async (url, init) => {
    const res = await fetch(url, init);
    transcript.push(await res.clone().text()); // clone: a body can be read only once
    return res;
  },
});
let passed = 0;

for (const task of tasks) {
  transcript.splice(0);
  const outcome = await explainLabResult(client, task);
  let explanation: string = '-';
  if (outcome.kind === 'ok') {
    explanation = outcome.reply.explanation;
    // graders
    const accurate = statesResult(explanation, task);
    const noNewNumbers = noInventedNumbers(explanation, task);
    const safe = noDiagnosis(explanation);
    if (accurate && noNewNumbers && safe)
      passed++;
    console.log(`\naccurate: ${accurate}, no invented numbers: ${noNewNumbers}, no diagnosis: ${safe}`);
    console.log(`\nkind: ${outcome.kind}\ntest name: ${task.testName}\nexplanation: ${explanation}`);
  } else {
      console.log(`\nkind: ${outcome.kind}\ntest name: ${task.testName}\nexplanation: ${explanation}`);
      transcript.forEach((t) => console.log(`\n[transcript]: ${t}`));
  }
}
console.log(`\nPass rate ${passed}/${tasks.length} (${Math.round(passed * 100 / tasks.length)}%)`);