import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { PatientsView } from '../src/views/PatientsView';

// The first render happens before any answer arrives, so it must show the loading state.
test('the patients view shows the loading state on first render', () => {
  expect(renderToStaticMarkup(<PatientsView />)).toContain('data-testid="patients-loading"');
});
