import { Canvas, Fill, Shader } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { blackHoleEffect } from '@/shaders/black-hole';

export type BlackHoleCanvasProps = {
  spin: SharedValue<number>;
  tilt: SharedValue<number>;
  doppler: SharedValue<number>;
  palette: SharedValue<number[]>;
};

export function BlackHoleCanvas({ spin, tilt, doppler, palette }: BlackHoleCanvasProps) {
  const { width, height } = useWindowDimensions();
  const time = useSharedValue(0);

  useFrameCallback((info) => {
    const dt = info.timeSincePreviousFrame ?? 16.7;
    time.set(time.get() + dt / 1000);
  });

  const uniforms = useDerivedValue(() => {
    const p = palette.get();
    return {
      u_resolution: [width, height],
      u_time: time.get(),
      u_spin: spin.get(),
      u_tilt: tilt.get(),
      u_doppler: doppler.get(),
      u_colA: [p[0], p[1], p[2]],
      u_colB: [p[3], p[4], p[5]],
      u_colC: [p[6], p[7], p[8]],
    };
  }, [width, height]);

  if (!blackHoleEffect) {
    return <View style={styles.root} />;
  }

  return (
    <Canvas style={styles.root}>
      <Fill>
        <Shader source={blackHoleEffect} uniforms={uniforms} />
      </Fill>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
  },
});
