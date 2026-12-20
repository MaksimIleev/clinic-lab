# Lab result explainer

## Problem
Medical staff see a patient's test results and need to explain them to the patient in plain English.

## What it does
On the Lab results screen, each result gets a short plain-English explanation, without medical terms.

1. A staff member selects a patient on the Lab results screen.
2. For each result, the explainer gets only `testName`, `value`, `unit` and `status` from the existing `GET /api/patients/:id/lab-results`.
3. It shows, per result, a short text that says what the test measures and repeats the value and unit exactly as given.
4. If a question comes up, the text points the patient to the clinic.

Examples:

| testName | value | unit | status |
|---|---|---|---|
| Hemoglobin A1c | 5.4 | % | final |
| Hemoglobin | 13.1 | g/dL | corrected |
| Ferritin | no value | ng/mL | pending |

For the third example the value is missing, so the text must say "not enough information" and must not show any number.

## What it must never do
- Guess or invent a value. If the value is missing, say "not enough information". — check needs to be built: a test that a result with `value: null` produces text containing "not enough information" and no digits.
- Change the value or unit: it repeats both exactly. — check needs to be built: a test that the value and unit from the API appear unchanged in the text.
- Call a result good, bad, high, low, normal or dangerous. — check needs to be built: a test over the example texts in "Done when". When in doubt, block the text. No check catches every phrasing, so also request only, and staff read the text first.
- State a reference range, because the data has none. — check needs to be built: a test that scans for range patterns such as "3.5–5.0" or "between … and …"; plus request only.
- Give a diagnosis, consequences, side effects or medical advice. Questions go to the clinic. — request only (the instruction to the AI). A word scan cannot catch this reliably.
- Receive more than `testName`, `value`, `unit` and `status`: no patient name, date of birth, id or visit data. — check needs to be built: a test on the exact keys of the request sent to the AI.

## Data it uses
From the existing `GET /api/patients/:id/lab-results` (table `lab_results`), only these fields of `LabResult`:

- `testName`: string
- `value`: number or null
- `unit`: string
- `status`: `pending`, `final` or `corrected`

No new tables, no new API fields. Fake data only (the `faker.seed(42)` dataset).

## Failure cases
- Value is null (for example, a pending result): the text says "not enough information"; no number is shown.
- The AI service is slow: the result row shows a loading state, and the rest of the Lab results screen stays usable.
- The AI service fails or returns an empty answer: the row shows "Explanation not available. Please ask the clinic." The result itself (name, value, unit, status) is still shown.
- The AI answer breaks a "must never" rule and a check catches it: the explanation is not shown; the patient sees the same "not available" message.
- The patient has no lab results: the existing empty state is shown; no AI call is made.
- Unknown test name: the text says what it can from the name, or "not enough information"; it does not guess.

## Done when
- A result with a value shows an explanation that contains the value and unit exactly as in the API.
- A result with no value shows "not enough information" and no number.
- The judgement check allows: "low-density lipoprotein", "high-density lipoprotein", "a low-dose test", "high-sensitivity CRP". It blocks: "Your result is low", "Your result is low-normal", "Your result is below average".
- No explanation contains a reference range.
- The request to the AI contains only `testName`, `value`, `unit` and `status`.
- If the AI call fails, the Lab results screen still shows all results and an "Explanation not available" message.
- Every new interactive element has a unique `data-testid` (`client/test/testids.test.tsx` passes).
- `npm run lint` and `npm run typecheck` pass.

## Out of scope
- Reference ranges and any judgement of a result.
- Changes to the database schema or the lab results API.
- Diagnosis, advice, trends over time, comparing results.
- Other languages than English.
- Real patient data.

## Open questions
- Should reference ranges be added to the database later? If yes, this is a separate feature with its own spec, because it changes what the explainer is allowed to say.
- Which AI service and model does the explainer call, and is it called from the server or the client?
- Are explanations generated on every screen load, or cached per result?
- Should the status (`pending`, `final`, `corrected`) be explained in plain words, and if so, how without implying a good or bad result?
- The API returns `value` as a number, so `5.40` arrives as `5.4`. Is "exactly" meant as the API value, or as the original decimal places?
