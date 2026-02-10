import React from 'react';
import { StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../store';
import { gradients } from '../constants';

interface GradientBackgroundProps {
  children: React.ReactNode;
  type?: 'background' | 'card' | 'button' | 'accent';
  style?: StyleProp<ViewStyle>;
  colors?: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export function GradientBackground({
  children,
  type = 'background',
  style,
  colors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
}: GradientBackgroundProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  
  const getColors = () => {
    if (colors) return colors;
    
    const themeGradients = darkMode ? gradients.dark : gradients.light;
    
    switch (type) {
      case 'background':
        return themeGradients.background;
      case 'card':
        return themeGradients.card;
      case 'button':
        return themeGradients.button;
      case 'accent':
        return themeGradients.accent;
      default:
        return themeGradients.background;
    }
  };

  return (
    <LinearGradient
      colors={getColors()}
      start={start}
      end={end}
      style={[styles.container, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default GradientBackground;
