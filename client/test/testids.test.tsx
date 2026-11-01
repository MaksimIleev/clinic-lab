import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test, vi } from 'vitest';
import { App } from '../src/App';
import { BookingView } from '../src/views/BookingView';
import { IntakeView } from '../src/views/IntakeView';
import { PatientsView } from '../src/views/PatientsView';

beforeAll(() => {
  vi.stubGlobal('window', { location: { hash: '' } }); // App reads the hash while rendering
});

const html = (C: () => React.JSX.Element) => renderToStaticMarkup(<C />);
const idsIn = (markup: string) => [...markup.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]);
const duplicates = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);
const controlsIn = (markup: string) => markup.match(/<(input|select|textarea|button|a)\b[^>]*>/g) ?? [];

test('every input, select, textarea, button and anchor has a data-testid', () => {
  const controls = [App, PatientsView, BookingView, IntakeView].flatMap((C) => controlsIn(html(C)));
  expect(controls.length).toBeGreaterThan(20);
  for (const tag of controls) expect(tag, tag).toMatch(/data-testid="[^"]+"/);
});

test('no data-testid appears twice, within a view or across the app', () => {
  for (const C of [App, PatientsView, BookingView, IntakeView]) expect(duplicates(idsIn(html(C)))).toEqual([]);
  // App already contains the patients view, so combine App + booking + intake.
  expect(duplicates([App, BookingView, IntakeView].flatMap((C) => idsIn(html(C))))).toEqual([]);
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
