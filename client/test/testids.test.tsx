import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test, vi } from 'vitest';
import { App } from '../src/App';
import { INTAKE_FIELDS, intakeErrorId, TID } from '../src/testids';
import { BookingView } from '../src/views/BookingView';
import { IntakeView } from '../src/views/IntakeView';
import { PatientsView } from '../src/views/PatientsView';

beforeAll(() => {
  vi.stubGlobal('window', { location: { hash: '' } }); // App reads the hash while rendering
});

const idsIn = (markup: string) => [...markup.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
const allStatic = (obj: object): string[] => Object.values(obj).flatMap((v) => (typeof v === 'string' ? [v] : allStatic(v)));
const hasDuplicates = (ids: string[]) => new Set(ids).size !== ids.length;

test('every data-testid in TID is unique', () => {
  expect(hasDuplicates(allStatic(TID))).toBe(false);
});

test('the 12 intake error ids are unique and do not collide with TID', () => {
  const errors = INTAKE_FIELDS.map(intakeErrorId);
  expect(errors).toHaveLength(12);
  expect(hasDuplicates([...errors, ...allStatic(TID)])).toBe(false);
});

test('the intake form has at least 12 fields, each with its own test id', () => {
  expect(INTAKE_FIELDS.length).toBeGreaterThanOrEqual(12);
  const ids = idsIn(renderToStaticMarkup(<IntakeView />));
  for (const field of INTAKE_FIELDS) {
    const expected = field === 'sex' ? [TID.intake.sexFemale, TID.intake.sexMale, TID.intake.sexOther, TID.intake.sexUndisclosed] : [TID.intake[field]];
    for (const id of expected) expect(ids, `${field} → ${id}`).toContain(id);
  }
  expect(ids).toContain(TID.intake.form);
  expect(ids).toContain(TID.intake.submit);
});

test('every input, select, textarea, button and anchor has a data-testid', () => {
  const markup = [App, PatientsView, BookingView, IntakeView].map((C) => renderToStaticMarkup(<C />)).join('');
  const controls = markup.match(/<(input|select|textarea|button|a)\b[^>]*>/g) ?? [];
  expect(controls.length).toBeGreaterThan(20);
  for (const tag of controls) expect(tag, tag).toMatch(/data-testid="[^"]+"/);
});

test('rendered markup has no duplicate data-testid values', () => {
  const views = [BookingView, IntakeView, PatientsView].map((C) => idsIn(renderToStaticMarkup(<C />)));
  for (const ids of views) expect(hasDuplicates(ids)).toBe(false);
  // App already contains the patients view, so combine App + booking + intake.
  const combined = [App, BookingView, IntakeView].flatMap((C) => idsIn(renderToStaticMarkup(<C />)));
  expect(hasDuplicates(combined)).toBe(false);
});
