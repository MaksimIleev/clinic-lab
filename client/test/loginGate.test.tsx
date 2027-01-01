import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from '../src/App';

// Target for Repo 2, sitting 2: logged out, every staff screen shows the login form instead of its data.
const openAt = (hash: string) => {
  vi.stubGlobal('window', { location: { hash } }); // App reads the hash while rendering
  return renderToStaticMarkup(<App />);
};

afterEach(() => vi.unstubAllGlobals());

test.each([
  ['', 'patient-search'],
  ['#/patients', 'patient-search'],
  ['#/book', 'booking-patient'],
  ['#/results', 'lab-patient'],
])('logged out at "%s": the login form shows, the screen does not', (hash, screenId) => {
  const markup = openAt(hash);
  expect(markup).toContain('data-testid="login-form"');
  expect(markup).not.toContain(`data-testid="${screenId}"`);
  expect(markup).toContain('data-testid="app-title"'); // the header stays above the form
});

test('the intake form is for patients: no login', () => {
  const markup = openAt('#/intake');
  expect(markup).toContain('data-testid="intake-form"');
  expect(markup).not.toContain('data-testid="login-form"');
});
