import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { LoginScreen } from '../screens/auth/LoginScreen';
import { signIn } from '../api/auth';
import { AppError } from '../api/errors';

jest.mock('../api/auth', () => ({ signIn: jest.fn() }));
jest.mock('../lib/monitoring', () => ({ captureException: jest.fn() }));

const mockSignIn = signIn as jest.Mock;

function renderLogin() {
  const navigation = { navigate: jest.fn() };
  const screen = render(
    <LoginScreen navigation={navigation as never} route={{ key: 'Login', name: 'Login' } as never} />
  );
  return { ...screen, navigation };
}

beforeEach(() => jest.clearAllMocks());

describe('LoginScreen', () => {
  it('asks for both fields before contacting the server', () => {
    const { getByText } = renderLogin();
    fireEvent.press(getByText('Sign in'));
    expect(getByText('Please enter your email and password.')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('signs in with what was typed', async () => {
    mockSignIn.mockResolvedValue(undefined);
    const { getByText, getByPlaceholderText } = renderLogin();
    fireEvent.changeText(getByPlaceholderText('you@school.edu'), 'jordan@students.kennesaw.edu');
    fireEvent.changeText(getByPlaceholderText('••••••••'), 'secret123');
    fireEvent.press(getByText('Sign in'));
    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('jordan@students.kennesaw.edu', 'secret123'));
  });

  it('offers to resend the confirmation email for unconfirmed accounts', async () => {
    mockSignIn.mockRejectedValue(new AppError('Please confirm your email first. Check your inbox for the link we sent.'));
    const { getByText, findByText, getByPlaceholderText, navigation } = renderLogin();
    fireEvent.changeText(getByPlaceholderText('you@school.edu'), ' jordan@students.kennesaw.edu ');
    fireEvent.changeText(getByPlaceholderText('••••••••'), 'secret123');
    fireEvent.press(getByText('Sign in'));

    fireEvent.press(await findByText('Resend confirmation email'));
    expect(navigation.navigate).toHaveBeenCalledWith('CheckEmail', {
      email: 'jordan@students.kennesaw.edu',
      reason: 'confirm',
    });
  });

  it('shows the reason a sign-in failed', async () => {
    mockSignIn.mockRejectedValue(new AppError('Email or password is incorrect.'));
    const { getByText, findByText, getByPlaceholderText } = renderLogin();
    fireEvent.changeText(getByPlaceholderText('you@school.edu'), 'jordan@students.kennesaw.edu');
    fireEvent.changeText(getByPlaceholderText('••••••••'), 'wrong');
    fireEvent.press(getByText('Sign in'));
    expect(await findByText('Email or password is incorrect.')).toBeTruthy();
  });
});
