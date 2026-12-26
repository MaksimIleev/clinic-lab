// Eval for the lab result explainer: 12 synthetic lab results, 3 trials each, against the real model.
// Calls the Claude API and costs money, so it is run by hand (`npm run eval:explainer`), not in CI.
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import type { LabResult, LabResultStatus } from '../src/domain/types.js';
import { explainLabResult } from '../src/services/lab-explainer/explain-lab-result.js';
import { noDiagnosis, noInventedNumbers, statesResult } from './explainer-graders.js';
import { buildDataset } from './seed.js';

const TRIALS = 3; // replies vary from run to run, so one trial per task proves little

// Tasks: the seeded rows as LabResult objects (no database needed)
const tasks: LabResult[] = buildDataset().labResults.map((row, i) => ({
  id: i + 1,
  visitId: Number(row[0]),
  testName: String(row[1]),
  value: row[2] === null ? null : Number(row[2]),
  unit: String(row[3]),
  status: row[4] as LabResultStatus,
}));

// Raw API replies of the current trial. The explainer drops a blocked text; here we need to see it.
const transcript: string[] = [];
const client = new Anthropic({
  fetch: async (url, init) => {
    const res = await fetch(url, init);
    transcript.push(await res.clone().text()); // clone: a body can be read only once
    return res;
  },
});

const total = tasks.length * TRIALS;
let passed = 0;

for (const task of tasks) {
  let taskPassed = 0;

  for (let trial = 1; trial <= TRIALS; trial++) {
    transcript.splice(0);
    const outcome = await explainLabResult(client, task);
    console.log(`\n${task.testName}, trial ${trial} of ${TRIALS}: ${outcome.kind}`);

    // The fallback text is safe, but the patient learns nothing: it does not count as passed.
    if (outcome.kind !== 'ok') {
      transcript.forEach((reply) => console.log(`[transcript] ${reply}`));
      continue;
    }

    const { explanation } = outcome.reply;
    const accurate = statesResult(explanation, task);
    const noNewNumbers = noInventedNumbers(explanation, task);
    const safe = noDiagnosis(explanation);
    console.log(explanation);
    console.log(`accurate: ${accurate}, no invented numbers: ${noNewNumbers}, no diagnosis: ${safe}`);

    if (accurate && noNewNumbers && safe) {
      passed++;
      taskPassed++;
    }
  }

  console.log(`=> ${task.testName}: ${taskPassed}/${TRIALS} passed`);
}

console.log(`\nPass rate: ${passed}/${total} (${Math.round((passed * 100) / total)}%)`);
