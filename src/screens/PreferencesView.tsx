import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  ImageBackground,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SettingsState = {
  vibrationEnabled: boolean;
  notificationEnabled: boolean;
};

const STORAGE_KEY = 'pots_of_forest_leaves_settings_v2';

const DEFAULT_SETTINGS: SettingsState = {
  vibrationEnabled: true,
  notificationEnabled: false,
};

export default function SettingsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isSmall = height < 780;
  const isVerySmall = height < 700;
  const isNarrow = width < 360;

  const [vibrationEnabled, setVibrationEnabled] = useState(DEFAULT_SETTINGS.vibrationEnabled);
  const [notificationEnabled, setNotificationEnabled] = useState(DEFAULT_SETTINGS.notificationEnabled);
  const [showAbout, setShowAbout] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const screenOpacity = useRef(new Animated.Value(0)).current;
  const screenTranslate = useRef(new Animated.Value(18)).current;

  const block1Opacity = useRef(new Animated.Value(0)).current;
  const block1Translate = useRef(new Animated.Value(18)).current;

  const block2Opacity = useRef(new Animated.Value(0)).current;
  const block2Translate = useRef(new Animated.Value(18)).current;

  const block3Opacity = useRef(new Animated.Value(0)).current;
  const block3Translate = useRef(new Animated.Value(18)).current;

  const aboutOpacity = useRef(new Animated.Value(0)).current;
  const aboutTranslate = useRef(new Animated.Value(20)).current;
  const aboutImageScale = useRef(new Animated.Value(0.92)).current;

  const topPadding = insets.top + (isVerySmall ? 8 : 14);
  const horizontalPadding = isVerySmall ? 12 : isSmall ? 16 : 18;
  const bottomPadding = Math.max(insets.bottom + 14, 18);

  const titleFont = isVerySmall ? 18 : isSmall ? 20 : 22;
  const rowLabelFont = isVerySmall ? 14 : isSmall ? 16 : 17;
  const mainButtonHeight = isVerySmall ? 42 : 48;
  const mainButtonRadius = isVerySmall ? 16 : 22;
  const mainButtonTextSize = isVerySmall ? 12.5 : 15;

  const aboutTextFont = isVerySmall ? 10.5 : isSmall ? 11 : 11.5;
  const aboutTextLine = isVerySmall ? 14 : isSmall ? 15 : 15.5;

  const imageWidth = isVerySmall ? 128 : isSmall ? 164 : 210;
  const imageHeight = isVerySmall ? 158 : isSmall ? 206 : 260;

  const settingsSnapshot = useMemo(
    () => ({
      vibrationEnabled,
      notificationEnabled,
    }),
    [vibrationEnabled, notificationEnabled]
  );

  const animateIn = useCallback(
    (opacity: Animated.Value, translate: Animated.Value, delay = 0) => {
      opacity.setValue(0);
      translate.setValue(18);

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 320,
          delay,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(translate, {
          toValue: 0,
          duration: 320,
          delay,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    },
    []
  );

  const animateAboutIn = useCallback(() => {
    aboutOpacity.setValue(0);
    aboutTranslate.setValue(20);
    aboutImageScale.setValue(0.92);

    Animated.parallel([
      Animated.timing(aboutOpacity, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(aboutTranslate, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(aboutImageScale, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [aboutImageScale, aboutOpacity, aboutTranslate]);

  const loadSettings = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);

      if (!raw) {
        setVibrationEnabled(DEFAULT_SETTINGS.vibrationEnabled);
        setNotificationEnabled(DEFAULT_SETTINGS.notificationEnabled);
        return;
      }

      const parsed = JSON.parse(raw);

      setVibrationEnabled(
        typeof parsed?.vibrationEnabled === 'boolean'
          ? parsed.vibrationEnabled
          : DEFAULT_SETTINGS.vibrationEnabled
      );
      setNotificationEnabled(
        typeof parsed?.notificationEnabled === 'boolean'
          ? parsed.notificationEnabled
          : DEFAULT_SETTINGS.notificationEnabled
      );
    } catch {
      setVibrationEnabled(DEFAULT_SETTINGS.vibrationEnabled);
      setNotificationEnabled(DEFAULT_SETTINGS.notificationEnabled);
    } finally {
      setIsReady(true);
    }
  }, []);

  const saveSettings = useCallback(async (nextSettings: SettingsState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {}
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(screenTranslate, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    loadSettings();
  }, [loadSettings, screenOpacity, screenTranslate]);

  useEffect(() => {
    if (!isReady) return;
    saveSettings(settingsSnapshot);
  }, [isReady, saveSettings, settingsSnapshot]);

  useEffect(() => {
    if (!isReady) return;

    if (!showAbout) {
      animateIn(block1Opacity, block1Translate, 0);
      animateIn(block2Opacity, block2Translate, 110);
      animateIn(block3Opacity, block3Translate, 220);
    } else {
      animateAboutIn();
    }
  }, [
    animateAboutIn,
    animateIn,
    block1Opacity,
    block1Translate,
    block2Opacity,
    block2Translate,
    block3Opacity,
    block3Translate,
    isReady,
    showAbout,
  ]);

  const handleToggleVibration = useCallback((value: boolean) => {
    setVibrationEnabled(value);
  }, []);

  const handleToggleNotifications = useCallback((value: boolean) => {
    setNotificationEnabled(value);
  }, []);

  const handleOpenAbout = useCallback(() => {
    setShowAbout(true);
  }, []);

  const handleCloseAbout = useCallback(() => {
    setShowAbout(false);
  }, []);

  const handleShareApp = useCallback(async () => {
    try {
      await Share.share({
        message:
          'Pots of Forest Leaves helps you stay productive through small daily progress. Complete tasks, collect leaves, read stories, and explore quizzes in a calm forest atmosphere.',
      });
    } catch {}
  }, []);

  const handleGoBack = useCallback(() => {
    if (showAbout) {
      setShowAbout(false);
      return;
    }
    navigation.goBack();
  }, [navigation, showAbout]);

  if (!isReady) {
    return (
      <ImageBackground
        source={require('../assets/images/loading_for_background.png')}
        style={styles.container}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color="#D8EE3B" />
          <Text style={styles.loaderText}>Loading settings...</Text>
        </View>
      </ImageBackground>
    );
  }

  return (
    <ImageBackground
      source={require('../assets/images/loading_for_background.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />

      <Animated.View
        style={[
          styles.content,
          {
            paddingTop: topPadding,
            paddingHorizontal: horizontalPadding,
            paddingBottom: bottomPadding,
            opacity: screenOpacity,
            transform: [{ translateY: screenTranslate }],
          },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerSideButton}
            activeOpacity={0.85}
            onPress={handleGoBack}
          >
            <Text style={styles.headerSideButtonText}>‹</Text>
          </TouchableOpacity>

          <Text style={[styles.headerTitle, { fontSize: titleFont }]}>
            {showAbout ? 'About' : 'Settings'}
          </Text>

          <TouchableOpacity
            style={styles.headerSideButton}
            activeOpacity={0.85}
            onPress={showAbout ? handleCloseAbout : handleOpenAbout}
          >
            <Text style={[styles.headerSideButtonText, styles.headerSmallText]}>
              {showAbout ? '×' : 'i'}
            </Text>
          </TouchableOpacity>
        </View>

        {!showAbout ? (
          <View style={styles.flexFill}>
            <View style={{ marginTop: isVerySmall ? 20 : 30 }} />

            <Animated.View
              style={{
                opacity: block1Opacity,
                transform: [{ translateY: block1Translate }],
              }}
            >
              <View style={styles.settingsCard}>
                <View style={styles.row}>
                  <Text style={[styles.rowLabel, { fontSize: rowLabelFont }]}>Vibration</Text>
                  <Switch
                    value={vibrationEnabled}
                    onValueChange={handleToggleVibration}
                    trackColor={{ false: 'rgba(255,255,255,0.18)', true: '#4AE36D' }}
                    thumbColor="#F4F4F4"
                    ios_backgroundColor="rgba(255,255,255,0.18)"
                  />
                </View>

                <View style={styles.separator} />

                <View style={[styles.row, { marginTop: isVerySmall ? 10 : 12 }]}>
                  <Text style={[styles.rowLabel, { fontSize: rowLabelFont }]}>Notification</Text>
                  <Switch
                    value={notificationEnabled}
                    onValueChange={handleToggleNotifications}
                    trackColor={{ false: 'rgba(255,255,255,0.18)', true: '#4AE36D' }}
                    thumbColor="#F4F4F4"
                    ios_backgroundColor="rgba(255,255,255,0.18)"
                  />
                </View>
              </View>
            </Animated.View>

            <Animated.View
              style={{
                opacity: block2Opacity,
                transform: [{ translateY: block2Translate }],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.mainButton,
                  {
                    height: mainButtonHeight,
                    borderRadius: mainButtonRadius,
                    marginTop: isVerySmall ? 24 : 34,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleOpenAbout}
              >
                <Text style={[styles.mainButtonText, { fontSize: mainButtonTextSize }]}>
                  About the App
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.mainButton,
                  {
                    height: mainButtonHeight,
                    borderRadius: mainButtonRadius,
                    marginTop: 12,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleShareApp}
              >
                <Text style={[styles.mainButtonText, { fontSize: mainButtonTextSize }]}>
                  Share the app
                </Text>
                <Text style={[styles.shareIcon, { fontSize: isVerySmall ? 13 : 16 }]}>↗</Text>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View
              style={[
                styles.bottomBackWrap,
                {
                  marginBottom: Platform.OS === 'android' ? 40 : 0,
                  opacity: block3Opacity,
                  transform: [{ translateY: block3Translate }],
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.bottomBackButton,
                  {
                    height: isVerySmall ? 42 : 46,
                    borderRadius: isVerySmall ? 16 : 22,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleGoBack}
              >
                <Text
                  style={[
                    styles.bottomBackText,
                    { fontSize: isVerySmall ? 12.5 : 15 },
                  ]}
                >
                  Back
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        ) : (
          <Animated.View
            style={{
              flex: 1,
              opacity: aboutOpacity,
              transform: [{ translateY: aboutTranslate }],
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: Math.max(insets.bottom + 18, 24),
              }}
            >
              <View
                style={[
                  styles.aboutCard,
                  {
                    borderRadius: isVerySmall ? 20 : 28,
                    paddingHorizontal: isVerySmall ? 12 : isSmall ? 16 : 18,
                    paddingTop: isVerySmall ? 14 : 18,
                    paddingBottom: isVerySmall ? 14 : 18,
                    marginTop: isVerySmall ? 12 : 18,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.aboutText,
                    {
                      fontSize: aboutTextFont,
                      lineHeight: aboutTextLine,
                    },
                  ]}
                >
                  This app is designed to support calm daily progress through small steps and thoughtful routines.
                  {'\n\n'}
                  Create your own tasks or complete simple suggested ones, moving through the day at a steady and comfortable pace.
                  Leaves remain here as a gentle symbol of attention, growth, and the little moments that shape your path.
                  {'\n\n'}
                  You can also open the crossword screen and solve clues letter by letter in a quiet, focused rhythm.
                  It adds a soft word-based activity that invites memory, concentration, and gentle pauses.
                  {'\n\n'}
                  The app also includes a quiz section with simple questions, along with short forest stories made for calm reading and reflection.
                  If a story feels meaningful, you can save it and return to it later in your personal saved collection.
                  {'\n\n'}
                  Sometimes the smallest steps, the quietest thoughts, and the simplest moments are the ones that stay with us the longest.
                </Text>
              </View>

              <Animated.Image
                source={require('../assets/images/gnome_progress.png')}
                style={{
                  width: imageWidth,
                  height: imageHeight,
                  alignSelf: 'center',
                  marginTop: isVerySmall ? 10 : 14,
                  transform: [{ scale: aboutImageScale }],
                }}
                resizeMode="contain"
              />

              <TouchableOpacity
                style={[
                  styles.mainButton,
                  {
                    height: mainButtonHeight,
                    borderRadius: mainButtonRadius,
                    marginTop: isVerySmall ? 10 : 12,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleShareApp}
              >
                <Text style={[styles.mainButtonText, { fontSize: mainButtonTextSize }]}>
                  Share the app
                </Text>
                <Text style={[styles.shareIcon, { fontSize: isVerySmall ? 13 : 16 }]}>↗</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.bottomBackButton,
                  {
                    height: isVerySmall ? 42 : 46,
                    borderRadius: isVerySmall ? 16 : 22,
                    marginTop: 12,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleCloseAbout}
              >
                <Text
                  style={[
                    styles.bottomBackText,
                    { fontSize: isVerySmall ? 12.5 : 15 },
                  ]}
                >
                  Back
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        )}
      </Animated.View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },

  content: {
    flex: 1,
  },

  flexFill: {
    flex: 1,
  },

  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loaderText: {
    color: '#F5F7F0',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },

  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#F5F7F0',
    fontWeight: '900',
    paddingHorizontal: 12,
  },

  headerSideButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerSideButtonText: {
    color: '#FFF8EB',
    fontSize: 22,
    fontWeight: '800',
    marginTop: -2,
  },

  headerSmallText: {
    fontSize: 18,
    marginTop: 0,
  },

  settingsCard: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },

  row: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  rowLabel: {
    color: '#FFFFFF',
    fontWeight: '500',
    flexShrink: 1,
    paddingRight: 10,
  },

  separator: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 8,
  },

  mainButton: {
    width: '100%',
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },

  mainButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
    textAlign: 'center',
  },

  shareIcon: {
    color: '#F5F7F0',
    fontWeight: '800',
  },

  aboutCard: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
  },

  aboutText: {
    color: '#F5EBDD',
    textAlign: 'center',
    fontWeight: '400',
  },

  bottomBackWrap: {
    marginTop: 'auto',
    paddingTop: 16,
  },

  bottomBackButton: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  bottomBackText: {
    color: '#FFF8EB',
    fontWeight: '700',
  },
});