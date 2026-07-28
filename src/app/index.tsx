import { Host, HStack, Image, Text } from '@expo/ui/swift-ui';
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text as RNText, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlackHoleCanvas } from '@/components/black-hole-canvas';
import { BlackHoleControls } from '@/components/black-hole-controls';
import { themeToPalette, type BlackHoleThemeName } from '@/shaders/black-hole';

const INITIAL_THEME: BlackHoleThemeName = 'Gargantua';
const INITIAL_SPIN = 1.0;
const INITIAL_TILT = 0.25;

export default function Index() {
  const insets = useSafeAreaInsets();
  const spin = useSharedValue(INITIAL_SPIN);
  const tilt = useSharedValue(INITIAL_TILT);
  const doppler = useSharedValue(1);
  const palette = useSharedValue<number[]>(themeToPalette(INITIAL_THEME));
  const [theme, setTheme] = useState<BlackHoleThemeName>(INITIAL_THEME);

  useEffect(() => {
    palette.set(themeToPalette(theme));
  }, [theme, palette]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <BlackHoleCanvas spin={spin} tilt={tilt} doppler={doppler} palette={palette} />

      {Platform.OS === 'ios' ? (
        <Host
          colorScheme="dark"
          matchContents
          style={[styles.titleHost, { top: insets.top + 12 }]}>
          <HStack spacing={8}>
            <Image systemName="hurricane" size={18} color="white" />
            <Text
              modifiers={[
                font({ size: 17, weight: 'semibold' }),
                foregroundStyle({ type: 'color', color: 'white' }),
              ]}>
              Black Hole
            </Text>
          </HStack>
        </Host>
      ) : (
        <RNText style={[styles.titleFallback, { top: insets.top + 16 }]}>BLACK HOLE</RNText>
      )}

      <BlackHoleControls
        spin={spin}
        tilt={tilt}
        doppler={doppler}
        theme={theme}
        onThemeChange={setTheme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  titleHost: {
    position: 'absolute',
    alignSelf: 'center',
  },
  titleFallback: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 2,
  },
});
