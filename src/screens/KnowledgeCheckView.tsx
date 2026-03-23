import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  ImageBackground,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Loading'>;

const LOADING_DURATION = 3000;
const NEXT_SCREEN: keyof RootStackParamList = 'Intro';

export default function LoadingScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const didNavigateRef = useRef(false);

  const isVerySmall = height < 700;
  const isSmall = height < 780;
  const isLandscape = width > height;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (didNavigateRef.current) return;
      didNavigateRef.current = true;
      navigation.replace(NEXT_SCREEN);
    }, LOADING_DURATION);

    return () => {
      clearTimeout(timer);
    };
  }, [fadeAnim, scaleAnim, navigation]);

  const loaderHtml = useMemo(
    () => `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
          />
          <style>
            html, body {
              margin: 0;
              padding: 0;
              width: 100%;
              height: 100%;
              overflow: hidden;
              background: transparent;
            }

            body {
              display: flex;
              justify-content: center;
              align-items: center;
            }

            .loader {
              display: flex;
              justify-content: center;
              align-items: center;
              --color: hsl(0, 0%, 87%);
              --animation: 2s ease-in-out infinite;
            }

            .loader .circle {
              display: flex;
              align-items: center;
              justify-content: center;
              position: relative;
              width: 20px;
              height: 20px;
              border: solid 2px var(--color);
              border-radius: 50%;
              margin: 0 10px;
              background-color: transparent;
              animation: circle-keys var(--animation);
              box-sizing: border-box;
            }

            .loader .circle .dot {
              position: absolute;
              left: 50%;
              top: 50%;
              transform: translate(-50%, -50%);
              width: 16px;
              height: 16px;
              border-radius: 50%;
              background-color: var(--color);
              animation: dot-keys var(--animation);
            }

            .loader .circle .outline {
              position: absolute;
              left: 50%;
              top: 50%;
              transform: translate(-50%, -50%);
              width: 20px;
              height: 20px;
              border-radius: 50%;
              animation: outline-keys var(--animation);
              box-sizing: border-box;
            }

            .circle:nth-child(2) {
              animation-delay: 0.3s;
            }

            .circle:nth-child(3) {
              animation-delay: 0.6s;
            }

            .circle:nth-child(4) {
              animation-delay: 0.9s;
            }

            .circle:nth-child(5) {
              animation-delay: 1.2s;
            }

            .circle:nth-child(2) .dot {
              animation-delay: 0.3s;
            }

            .circle:nth-child(3) .dot {
              animation-delay: 0.6s;
            }

            .circle:nth-child(4) .dot {
              animation-delay: 0.9s;
            }

            .circle:nth-child(5) .dot {
              animation-delay: 1.2s;
            }

            .circle:nth-child(1) .outline {
              animation-delay: 0.9s;
            }

            .circle:nth-child(2) .outline {
              animation-delay: 1.2s;
            }

            .circle:nth-child(3) .outline {
              animation-delay: 1.5s;
            }

            .circle:nth-child(4) .outline {
              animation-delay: 1.8s;
            }

            .circle:nth-child(5) .outline {
              animation-delay: 2.1s;
            }

            @keyframes circle-keys {
              0% {
                transform: scale(1);
                opacity: 1;
              }

              50% {
                transform: scale(1.5);
                opacity: 0.5;
              }

              100% {
                transform: scale(1);
                opacity: 1;
              }
            }

            @keyframes dot-keys {
              0% {
                transform: translate(-50%, -50%) scale(1);
              }

              50% {
                transform: translate(-50%, -50%) scale(0);
              }

              100% {
                transform: translate(-50%, -50%) scale(1);
              }
            }

            @keyframes outline-keys {
              0% {
                transform: translate(-50%, -50%) scale(0);
                outline: solid 20px var(--color);
                outline-offset: 0;
                opacity: 1;
              }

              100% {
                transform: translate(-50%, -50%) scale(1);
                outline: solid 0 transparent;
                outline-offset: 20px;
                opacity: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="loader">
            <div class="circle">
              <div class="dot"></div>
              <div class="outline"></div>
            </div>
            <div class="circle">
              <div class="dot"></div>
              <div class="outline"></div>
            </div>
            <div class="circle">
              <div class="dot"></div>
              <div class="outline"></div>
            </div>
            <div class="circle">
              <div class="dot"></div>
              <div class="outline"></div>
            </div>
            <div class="circle">
              <div class="dot"></div>
              <div class="outline"></div>
            </div>
          </div>
        </body>
      </html>
    `,
    []
  );

  const loaderWrapperWidth = isLandscape
    ? Math.min(width * 0.34, 240)
    : isVerySmall
    ? 180
    : isSmall
    ? 210
    : 240;

  const loaderWrapperHeight = isLandscape
    ? 72
    : isVerySmall
    ? 68
    : isSmall
    ? 78
    : 90;

  return (
    <ImageBackground
      source={require('../assets/images/loading_for_background.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingHorizontal: 16,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.loaderWrapper,
            {
              width: loaderWrapperWidth,
              height: loaderWrapperHeight,
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <WebView
            originWhitelist={['*']}
            source={{ html: loaderHtml }}
            style={styles.webview}
            containerStyle={styles.webviewContainer}
            scrollEnabled={false}
            bounces={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            androidLayerType="hardware"
            overScrollMode="never"
            javaScriptEnabled
            domStorageEnabled={false}
          />
        </Animated.View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loaderWrapper: {
    backgroundColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

  webviewContainer: {
    backgroundColor: 'transparent',
  },

  webview: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
    opacity: Platform.OS === 'android' ? 0.99 : 1,
  },
});