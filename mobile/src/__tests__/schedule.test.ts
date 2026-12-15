import { classToForm, emptyClassForm, formToClass } from '../components/ClassFormModal';
import { classesToday } from '../api/schedule';
import { todaysMood } from '../api/wellness';
import type { ClassSchedule, MoodLog } from '../types';

jest.mock('../api/supabase', () => ({ supabase: {} }));
jest.mock('../lib/monitoring', () => ({ captureException: jest.fn() }));

const savedClass = (overrides: Partial<ClassSchedule>): ClassSchedule =>
  ({
    id: 'c1',
    user_id: 'u1',
    name: 'Biology',
    days: ['Monday'],
    start_time: '09:00:00',
    end_time: '10:15:00',
    color: '#c084fc',
    semester: 'Spring',
    place_id: null,
    location_text: null,
    ...overrides,
  }) as ClassSchedule;

describe('class form', () => {
  it('never sends an id, so the database assigns one', () => {
    const row = formToClass({ ...emptyClassForm(['Monday']), name: '  Biology  ', semester: '  ' });
    expect(row).not.toHaveProperty('id');
    expect(row).toMatchObject({ name: 'Biology', semester: null, days: ['Monday'] });
  });

  it('round-trips a saved class, trimming seconds from times', () => {
    const form = classToForm(savedClass({}));
    expect(form).toMatchObject({ name: 'Biology', start_time: '09:00', end_time: '10:15', semester: 'Spring' });
    expect(formToClass(form)).toMatchObject({ name: 'Biology', start_time: '09:00', end_time: '10:15' });
  });
});

describe('classesToday', () => {
  const monday = new Date(2026, 11, 14, 8, 0);

  it('matches full and short day names and sorts by start time', () => {
    const classes = [
      savedClass({ id: 'late', days: ['Mon', 'Wed'], start_time: '14:00:00' }),
      savedClass({ id: 'early', days: ['Monday'], start_time: '08:00:00' }),
      savedClass({ id: 'tuesday', days: ['Tuesday'] }),
    ];
    expect(classesToday(classes, monday).map((c) => c.id)).toEqual(['early', 'late']);
  });

  it('handles a schedule that has not loaded yet', () => {
    expect(classesToday(undefined, monday)).toEqual([]);
  });
});

describe('todaysMood', () => {
  it('returns today\'s check-in and ignores older ones', () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();
    const moods = [
      { id: 'today', logged_at: now, created_at: now },
      { id: 'yesterday', logged_at: yesterday, created_at: yesterday },
    ] as MoodLog[];
    expect(todaysMood(moods)?.id).toBe('today');
    expect(todaysMood(moods.slice(1))).toBeNull();
  });
});
