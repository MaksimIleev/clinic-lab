import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test, vi } from 'vitest';
import { App } from '../src/App';
import { BookingView } from '../src/views/BookingView';
import { IntakeView } from '../src/views/IntakeView';
import { PatientsView } from '../src/views/PatientsView';
import { LabResultsView } from '../src/views/LabResultsView';
import { LoginView } from '../src/views/LoginView';
import { LabResultsTable } from '../src/components/LabResultsTable';
import type { LabResult } from '../../server/src/domain/types';

beforeAll(() => {
  vi.stubGlobal('window', { location: { hash: '' } }); // App reads the hash while rendering
});

const Login = () => <LoginView onLogin={() => {}} />; // LoginView needs its prop
const html = (C: () => React.JSX.Element) => renderToStaticMarkup(<C />);
const idsIn = (markup: string) => [...markup.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
const duplicates = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
const controlsIn = (markup: string) => markup.match(/<(input|select|textarea|button|a)\b[^>]*>/g) ?? [];

test('every input, select, textarea, button and anchor has a data-testid', () => {
  const controls = [App, PatientsView, BookingView, IntakeView, LabResultsView, Login].flatMap((C) => controlsIn(html(C)));
  expect(controls.length).toBeGreaterThan(20);
  for (const tag of controls) expect(tag, tag).toMatch(/data-testid="[^"]+"/);
});

test('no data-testid appears twice, within a view or across the app', () => {
  for (const C of [App, PatientsView, BookingView, IntakeView, LabResultsView, Login]) expect(duplicates(idsIn(html(C)))).toEqual([]);
  // Logged out, App already contains the login form, so combine App with every other view.
  expect(duplicates([App, PatientsView, BookingView, IntakeView, LabResultsView].flatMap((C) => idsIn(html(C))))).toEqual([]);
});

test('the intake form has at least 12 fields', () => {
  const tags = controlsIn(html(IntakeView)).filter((t) => !t.startsWith('<button'));
  const radioGroups = new Set(tags.filter((t) => /type="radio"/.test(t)).map((t) => /name="([^"]+)"/.exec(t)?.[1]));
  const singles = tags.filter((t) => !/type="radio"/.test(t));
  expect(singles.length + radioGroups.size).toBeGreaterThanOrEqual(12);
});

test('the intake form exposes the ids the page objects rely on', () => {
  const ids = idsIn(html(IntakeView));
  for (const id of [
    'intake-form', 'intake-first-name', 'intake-last-name', 'intake-dob',
    'intake-sex-female', 'intake-sex-male', 'intake-sex-other', 'intake-sex-undisclosed',
    'intake-email', 'intake-phone', 'intake-address', 'intake-city', 'intake-postal-code',
    'intake-insurance', 'intake-allergies', 'intake-consent', 'intake-submit',
  ]) expect(ids).toContain(id);
});

// Seeded patient 4 (fixtures/expected.md, "Lab results"). Rendered WITH rows: a view's first render has none,
// because Effects don't run in renderToStaticMarkup, so row-level ids would never be checked otherwise.
const PATIENT_4_RESULTS: LabResult[] = [
  { id: 3, visitId: 6, testName: 'Hemoglobin', value: 13.1, unit: 'g/dL', status: 'corrected' },
  { id: 4, visitId: 6, testName: 'Ferritin', value: null, unit: 'ng/mL', status: 'pending' },
  { id: 5, visitId: 6, testName: 'Vitamin D', value: 31.5, unit: 'ng/mL', status: 'final' },
];

test('the lab results table, rendered with rows, exposes the row ids and shows a pending value as a dash', () => {
  const markup = renderToStaticMarkup(<LabResultsTable results={PATIENT_4_RESULTS} />);
  const ids = idsIn(markup);
  for (const id of ['lab-results-table', 'lab-pending-count', 'lab-row-3', 'lab-row-4', 'lab-row-5', 'lab-value-3', 'lab-value-4', 'lab-value-5']) {
    expect(ids).toContain(id);
  }
  expect(duplicates(ids)).toEqual([]);
  for (const tag of controlsIn(markup)) expect(tag, tag).toMatch(/data-testid="[^"]+"/);
  expect(markup).toMatch(/data-testid="lab-value-4"[^>]*>—</); // pending: value is null
  expect(markup).toMatch(/data-testid="lab-pending-count"[^>]*>1 pending</);
});

test('the lab results view exposes the patient picker before any data loads', () => {
  expect(idsIn(renderToStaticMarkup(<LabResultsView />))).toContain('lab-patient');
});
