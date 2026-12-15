import { expect, test } from 'vitest';
import { mergeSchedules, type Slot } from '../src/lib/schedule';

const lee = (time: string): Slot => ({ doctor: 'Lee', startsAt: `2031-05-04 ${time}` });
const kim = (time: string): Slot => ({ doctor: 'Kim', startsAt: `2031-05-04 ${time}` });

test('takes turns between the two doctors by time', () => {
  expect(mergeSchedules([lee('09:00'), lee('11:00')], [kim('10:00'), kim('12:00')])).toEqual([
    lee('09:00'), kim('10:00'), lee('11:00'), kim('12:00'),
  ]);
});

test('keeps everything left over in the longer list', () => {
  expect(mergeSchedules([lee('13:00'), lee('14:00'), lee('15:00')], [kim('08:00')])).toEqual([
    kim('08:00'), lee('13:00'), lee('14:00'), lee('15:00'),
  ]);
});

test('works when either list is empty', () => {
  expect(mergeSchedules([], [kim('08:00')])).toEqual([kim('08:00')]);
  expect(mergeSchedules([lee('08:00')], [])).toEqual([lee('08:00')]);
  expect(mergeSchedules([], [])).toEqual([]);
});

test('at the same time, the first list goes first', () => {
  expect(mergeSchedules([lee('09:00')], [kim('09:00')])).toEqual([lee('09:00'), kim('09:00')]);
});

test('does not change the lists it was given', () => {
  const a = [lee('11:00')];
  const b = [kim('09:00')];
  mergeSchedules(a, b);
  expect(a).toEqual([lee('11:00')]);
  expect(b).toEqual([kim('09:00')]);
});
