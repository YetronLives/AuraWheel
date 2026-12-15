import React from 'react';
import {
  View,
  ViewStyle,
  StyleProp,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../store';
import { borderRadius, spacing, shadows, lightTheme, darkTheme, gradients } from '../constants';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'gradient' | 'solid';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  shadow?: boolean;
  accessibilityLabel?: string;
}

export function Card({
  children,
  variant = 'default',
  onPress,
  style,
  padding = 'lg',
  shadow = true,
  accessibilityLabel,
}: CardProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const getPadding = (): number => {
    switch (padding) {
      case 'none':
        return 0;
      case 'sm':
        return spacing.md;
      case 'md':
        return spacing.lg;
      case 'lg':
        return spacing.xl;
      default:
        return spacing.xl;
    }
  };

  const getBackgroundColor = (): string => {
    switch (variant) {
      case 'solid':
        return theme.background.cardSolid;
      default:
        return theme.background.card;
    }
  };

  const containerStyle: ViewStyle = {
    padding: getPadding(),
    borderRadius: borderRadius.card,
    ...(shadow ? shadows.lg : {}),
  };

  if (variant === 'gradient') {
    const cardGradient = darkMode ? gradients.dark.card : gradients.light.card;
    
    const content = (
      <LinearGradient
        colors={cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[containerStyle, style]}
      >
        {children}
      </LinearGradient>
    );

    if (onPress) {
      return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
          {content}
        </TouchableOpacity>
      );
    }

    return content;
  }

  const defaultContent = (
    <View
      style={[
        containerStyle,
        {
          backgroundColor: getBackgroundColor(),
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        {defaultContent}
      </TouchableOpacity>
    );
  }

  return defaultContent;
}

export default Card;
