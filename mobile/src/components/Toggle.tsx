import React from 'react';
import { Switch, type SwitchProps } from 'react-native';

import { colors } from '../constants';
import { useTheme } from '../hooks/useTheme';

type ToggleProps = Omit<SwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

export function Toggle({ value, ...props }: ToggleProps) {
  const theme = useTheme();
  return (
    <Switch
      value={value}
      trackColor={{ false: theme.border.default, true: theme.text.accent }}
      thumbColor={value ? theme.text.onAccent : colors.gray[300]}
      {...props}
    />
  );
}

export default Toggle;
