import { AppError, errorMessage, isAuthError, reportError } from '../api/errors';
import { captureException } from '../lib/monitoring';

jest.mock('../lib/monitoring', () => ({ captureException: jest.fn() }));

describe('errorMessage', () => {
  it('explains offline failures', () => {
    expect(errorMessage(new TypeError('Network request failed'))).toMatch(/offline/);
  });

  it('explains permission failures from the database', () => {
    expect(errorMessage({ code: '42501', message: 'new row violates row-level security policy' })).toBe(
      "You don't have permission to do that."
    );
  });

  it('shows messages written for people and hides the rest', () => {
    expect(errorMessage(new AppError('That code has expired.'))).toBe('That code has expired.');
    expect(errorMessage(new Error('duplicate key value violates unique constraint "users_pkey"'))).toBe(
      'Something went wrong. Please try again.'
    );
    expect(errorMessage(null, 'Could not save.')).toBe('Could not save.');
  });
});

describe('isAuthError', () => {
  it('recognizes expired sessions', () => {
    expect(isAuthError({ status: 401 })).toBe(true);
    expect(isAuthError({ code: 'PGRST301' })).toBe(true);
    expect(isAuthError({ status: 500 })).toBe(false);
  });
});

describe('reportError', () => {
  beforeEach(() => jest.clearAllMocks());

  it('only reports unexpected failures', () => {
    reportError(new TypeError('Network request failed'));
    reportError({ code: '42501' });
    reportError(new AppError('Expected'));
    expect(captureException).not.toHaveBeenCalled();

    const bug = new Error('Cannot read properties of undefined');
    reportError(bug, 'loadProfile');
    expect(captureException).toHaveBeenCalledWith(bug, { context: 'loadProfile' });
  });
});
