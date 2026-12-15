import React from 'react';
import { Switch } from 'react-native';
import { render } from '@testing-library/react-native';
import { Toggle } from '../components/Toggle';
import { colors } from '../constants';
import { useAppStore } from '../store';

const ksu = { primary: '#ffc629', secondary: '#000000' };

const switchProps = (value: boolean) => render(<Toggle value={value} onValueChange={() => {}} />).UNSAFE_getByType(Switch).props;

describe('Toggle', () => {
  afterEach(() => useAppStore.setState({ darkMode: false, schoolTheme: false, schoolPalette: null }));

  it.each([
    ['Campaura light', { darkMode: false, schoolTheme: false }, colors.purple[600], colors.white],
    ['Campaura dark', { darkMode: true, schoolTheme: false }, colors.purple[400], colors.white],
    ['KSU dark', { darkMode: true, schoolTheme: true }, '#ffc629', '#111111'],
  ])('keeps the thumb visible on the %s track', (_name, state, track, thumb) => {
    useAppStore.setState({ ...state, schoolPalette: ksu });
    const props = switchProps(true);
    expect(props.trackColor.true).toBe(track);
    expect(props.thumbColor).toBe(thumb);
  });

  it('uses a neutral thumb when off', () => {
    expect(switchProps(false).thumbColor).toBe(colors.gray[300]);
  });
});
