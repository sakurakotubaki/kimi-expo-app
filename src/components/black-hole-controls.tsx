import { Host, HStack, Picker, Slider, Text, Toggle, VStack } from '@expo/ui/swift-ui';
import {
  background,
  clipShape,
  font,
  foregroundStyle,
  frame,
  glassEffect,
  padding,
  pickerStyle,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BLACK_HOLE_THEMES, type BlackHoleThemeName } from '@/shaders/black-hole';

const THEME_NAMES = Object.keys(BLACK_HOLE_THEMES) as BlackHoleThemeName[];

const LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

export type BlackHoleControlsProps = {
  spin: SharedValue<number>;
  tilt: SharedValue<number>;
  doppler: SharedValue<number>;
  theme: BlackHoleThemeName;
  onThemeChange: (theme: BlackHoleThemeName) => void;
};

export function BlackHoleControls({
  spin,
  tilt,
  doppler,
  theme,
  onThemeChange,
}: BlackHoleControlsProps) {
  const insets = useSafeAreaInsets();
  const [spinValue, setSpinValue] = useState(1.0);
  const [tiltValue, setTiltValue] = useState(0.25);
  const [dopplerOn, setDopplerOn] = useState(true);

  if (Platform.OS !== 'ios') {
    return null;
  }

  const panelModifiers = [
    padding({ all: 18 }),
    ...(LIQUID_GLASS
      ? [glassEffect({ cornerRadius: 24, glass: { variant: 'regular' }, shape: 'roundedRectangle' })]
      : [background('#D9101016'), clipShape('roundedRectangle', 24)]),
  ];

  const labelModifiers = [
    font({ size: 13, weight: 'medium' as const }),
    foregroundStyle({ type: 'hierarchical' as const, style: 'secondary' as const }),
    frame({ width: 84, alignment: 'leading' as const }),
  ];

  return (
    <Host
      colorScheme="dark"
      matchContents={{ vertical: true }}
      style={[styles.host, { bottom: insets.bottom + 16 }]}>
      <VStack spacing={14} modifiers={panelModifiers}>
        <Picker
          modifiers={[pickerStyle('segmented')]}
          label="カラーテーマ"
          selection={theme}
          onSelectionChange={(selection) => onThemeChange(selection as BlackHoleThemeName)}>
          {THEME_NAMES.map((name) => (
            <Text key={name} modifiers={[tag(name)]}>
              {name}
            </Text>
          ))}
        </Picker>

        <HStack spacing={10}>
          <Text modifiers={labelModifiers}>スピン</Text>
          <Slider
            value={spinValue}
            min={0}
            max={3}
            onValueChange={(value) => {
              setSpinValue(value);
              spin.set(value);
            }}
          />
        </HStack>

        <HStack spacing={10}>
          <Text modifiers={labelModifiers}>傾き</Text>
          <Slider
            value={tiltValue}
            min={0}
            max={1}
            onValueChange={(value) => {
              setTiltValue(value);
              tilt.set(value);
            }}
          />
        </HStack>

        <Toggle
          label="ドップラー効果"
          isOn={dopplerOn}
          onIsOnChange={(isOn) => {
            setDopplerOn(isOn);
            doppler.set(isOn ? 1 : 0);
          }}
          modifiers={[font({ size: 13, weight: 'medium' as const })]}
        />
      </VStack>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
});
