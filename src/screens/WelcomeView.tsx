import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  Animated,
  Easing,
  FlatList,
  Pressable,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Intro'>;

type OnboardingItem = {
  id: string;
  title: string;
  description: string;
  image: any;
  buttonText: string;
  imageStyle?: {
    width?: number;
    height?: number;
  };
};

const onboardingData: OnboardingItem[] = [
  {
    id: '1',
    title: 'Turn Tasks\nInto Progress',
    description:
      'Complete simple daily tasks and move through the day step by step. Leaves remain a quiet symbol of attention, growth, and the small moments that shape your path.',
    image: require('../assets/images/cauldron_scene.png'),
    buttonText: 'Start',
    imageStyle: { width: 250, height: 250 },
  },
  {
    id: '2',
    title: 'Solve the\nCrossword',
    description:
      'Open the crossword screen and fill in words letter by letter. It is a calm space for focus, memory, and thoughtful pauses, where each solved clue feels like another leaf carried by the forest wind.',
    image: require('../assets/images/gnome_lantern.png'),
    buttonText: 'Continue',
    imageStyle: { width: 280, height: 360 },
  },
  {
    id: '3',
    title: 'Take the\nQuiz',
    description:
      'Try the quiz and answer simple questions in a relaxed rhythm. It adds a playful moment to the journey and turns learning into something light, steady, and enjoyable.',
    image: require('../assets/images/gnome_progress.png'),
    buttonText: 'Continue',
    imageStyle: { width: 290, height: 370 },
  },
  {
    id: '4',
    title: 'Read Forest\nStories',
    description:
      'Discover short stories filled with quiet thoughts, gentle scenes, and a warm forest mood. These pages are made for small pauses, reflection, and a softer pace during the day.',
    image: require('../assets/images/growth_pot.png'),
    buttonText: 'Continue',
    imageStyle: { width: 250, height: 250 },
  },
  {
    id: '5',
    title: 'Save What\nMatters',
    description:
      'Keep your favorite stories close and return to them whenever you want. Saved pages become your own little collection of moments, like leaves gathered along a familiar woodland trail.',
    image: require('../assets/images/book_guide.png'),
    buttonText: 'Get Started',
    imageStyle: { width: 310, height: 330 },
  },
];

export default function IntroScreen({ navigation }: Props) {
  const flatListRef = useRef<FlatList<OnboardingItem>>(null);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [activeIndex, setActiveIndex] = useState(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(22)).current;
  const scaleAnim = useRef(new Animated.Value(0.98)).current;

  const isSmall = height < 780;
  const isVerySmall = height < 700;
  const isSE = height < 670;
  const isLandscape = width > height;
  const horizontalPadding = isSE ? 16 : isVerySmall ? 18 : isSmall ? 22 : 28;

  const topSafeOffset = insets.top + (isSE ? 8 : 14);
  const bottomSafeOffset = Math.max(insets.bottom, 10);

  const contentMaxWidth = Math.min(width - horizontalPadding * 2, 390);

  const titleFontSize = isSE ? 20 : isVerySmall ? 22 : isSmall ? 24 : 27;
  const titleLineHeight = isSE ? 24 : isVerySmall ? 27 : isSmall ? 30 : 33;

  const descFontSize = isSE ? 13 : isVerySmall ? 14 : isSmall ? 15 : 16;
  const descLineHeight = isSE ? 18 : isVerySmall ? 20 : isSmall ? 22 : 24;

  const progressFontSize = isSE ? 12 : 13;
  const skipFontSize = isSE ? 13 : 14;
  const buttonFontSize = isSE ? 15 : isVerySmall ? 16 : 17;
  const secondaryButtonFontSize = isSE ? 14 : 15;

  const buttonHeight = isSE ? 46 : isVerySmall ? 48 : isSmall ? 50 : 54;
  const secondaryButtonHeight = isSE ? 42 : 44;

  const titleMarginBottom = isSE ? 10 : isVerySmall ? 12 : 16;
  const descriptionMaxWidth = isLandscape ? contentMaxWidth * 0.78 : contentMaxWidth;

  const imageBlockMinHeight = isSE ? 170 : isVerySmall ? 210 : isSmall ? 250 : 300;
  const textBlockMinHeight = isSE ? 150 : isVerySmall ? 180 : isSmall ? 205 : 230;

  const imageTopSpacing = isSE ? 8 : isVerySmall ? 12 : 16;
  const bottomControlsGap = isSE ? 10 : 12;

  const canGoBack = activeIndex > 0;
  const isLast = activeIndex === onboardingData.length - 1;

  const getImageSize = useCallback(
    (style?: { width?: number; height?: number }) => {
      const baseWidth = style?.width ?? 260;
      const baseHeight = style?.height ?? 260;

      let scale = 1;
      if (isSE) scale = 0.62;
      else if (isVerySmall) scale = 0.72;
      else if (isSmall) scale = 0.84;

      if (isLandscape) scale *= 0.82;

      return {
        width: baseWidth * scale,
        height: baseHeight * scale,
      };
    },
    [isSE, isVerySmall, isSmall, isLandscape],
  );

  const runAppearAnimation = useCallback(() => {
    fadeAnim.setValue(0);
    translateAnim.setValue(22);
    scaleAnim.setValue(0.98);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, translateAnim]);

  useEffect(() => {
    runAppearAnimation();
  }, [runAppearAnimation]);

  useEffect(() => {
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index: activeIndex,
        animated: false,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [activeIndex, width]);

  const scrollToSlide = useCallback(
    (index: number) => {
      flatListRef.current?.scrollToIndex({
        index,
        animated: true,
      });
      setActiveIndex(index);
      requestAnimationFrame(runAppearAnimation);
    },
    [runAppearAnimation],
  );

  const handleNext = useCallback(() => {
    if (activeIndex < onboardingData.length - 1) {
      scrollToSlide(activeIndex + 1);
    } else {
      navigation.replace('MainTabs');
    }
  }, [activeIndex, navigation, scrollToSlide]);

  const handleBack = useCallback(() => {
    if (activeIndex > 0) {
      scrollToSlide(activeIndex - 1);
    }
  }, [activeIndex, scrollToSlide]);

  const handleSkip = useCallback(() => {
    navigation.replace('MainTabs');
  }, [navigation]);

  const getItemLayout = useCallback(
    (_: ArrayLike<OnboardingItem> | null | undefined, index: number) => ({
      length: width,
      offset: width * index,
      index,
    }),
    [width],
  );

  const currentItem = onboardingData[activeIndex];

  const progressLabel = useMemo(
    () => `${activeIndex + 1}/${onboardingData.length}`,
    [activeIndex],
  );

  const renderItem = useCallback(
    ({ item }: { item: OnboardingItem }) => {
      const imageSize = getImageSize(item.imageStyle);

      return (
        <View style={[styles.page, { width }]}>
          <Animated.View
            style={[
              styles.contentBox,
              {
                width: contentMaxWidth,
                opacity: fadeAnim,
                transform: [{ translateY: translateAnim }, { scale: scaleAnim }],
              },
            ]}
          >
            <View style={[styles.textArea, { minHeight: textBlockMinHeight }]}>
              <Text
                style={[
                  styles.title,
                  {
                    fontSize: titleFontSize,
                    lineHeight: titleLineHeight,
                    marginBottom: titleMarginBottom,
                  },
                ]}
              >
                {item.title}
              </Text>

              <Text
                style={[
                  styles.description,
                  {
                    fontSize: descFontSize,
                    lineHeight: descLineHeight,
                    maxWidth: descriptionMaxWidth,
                  },
                ]}
              >
                {item.description}
              </Text>
            </View>

            <View
              style={[
                styles.imageArea,
                {
                  minHeight: imageBlockMinHeight,
                  marginTop: imageTopSpacing,
                },
              ]}
            >
              <Image
                source={item.image}
                style={{
                  width: imageSize.width,
                  height: imageSize.height,
                }}
                resizeMode="contain"
              />
            </View>
          </Animated.View>
        </View>
      );
    },
    [
      width,
      contentMaxWidth,
      fadeAnim,
      translateAnim,
      scaleAnim,
      textBlockMinHeight,
      titleFontSize,
      titleLineHeight,
      titleMarginBottom,
      descFontSize,
      descLineHeight,
      descriptionMaxWidth,
      imageBlockMinHeight,
      imageTopSpacing,
      getImageSize,
    ],
  );

  return (
    <ImageBackground
      source={require('../assets/images/loading_for_background.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.darkOverlay}>

        <View
          style={[
            styles.topBar,
            {
              top: topSafeOffset,
              paddingHorizontal: horizontalPadding,
            },
          ]}
        >
          <Text style={[styles.progressText, { fontSize: progressFontSize }]}>
            {progressLabel}
          </Text>

          {!isLast ? (
            <Pressable onPress={handleSkip} style={styles.skipWrap}>
              {({ pressed }) => (
                <Text
                  style={[
                    styles.skipText,
                    {
                      fontSize: skipFontSize,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  Skip
                </Text>
              )}
            </Pressable>
          ) : (
            <View style={styles.skipPlaceholder} />
          )}
        </View>

        <FlatList
          ref={flatListRef}
          data={onboardingData}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          getItemLayout={getItemLayout}
          extraData={activeIndex}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews={Platform.OS === 'android'}
        />


        <View
          style={[
            styles.pagination,
            {
              bottom:
                bottomSafeOffset +
                buttonHeight +
                secondaryButtonHeight +
                (isSE ? 34 : 42),
            },
          ]}
        >
          {onboardingData.map((_, index) => {
            const active = index === activeIndex;
            return (
              <View key={index} style={[styles.dot, active && styles.activeDot]} />
            );
          })}
        </View>


        <View
          style={[
            styles.bottomPanel,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: bottomSafeOffset + 8,
              gap: bottomControlsGap,
            },
          ]}
        >
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                height: buttonHeight,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <Text style={[styles.primaryButtonText, { fontSize: buttonFontSize }]}>
              {currentItem.buttonText}
            </Text>
          </Pressable>

          <View style={styles.secondaryRow}>
            <Pressable
              onPress={handleBack}
              disabled={!canGoBack}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  height: secondaryButtonHeight,
                  opacity: !canGoBack ? 0 : pressed ? 0.82 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  { fontSize: secondaryButtonFontSize },
                ]}
              >
                Back
              </Text>
            </Pressable>

            <View style={styles.secondarySpacer} />
          </View>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  darkOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.34)',
    justifyContent: 'center',
  },

  topBar: {
    position: 'absolute',
    zIndex: 30,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressText: {
    color: 'rgba(245, 255, 198, 0.92)',
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  skipWrap: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  skipText: {
    color: '#D8EE3B',
    fontWeight: '800',
  },
  skipPlaceholder: {
    width: 36,
  },

  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  title: {
    fontWeight: '900',
    color: '#E7F22E',
    textAlign: 'center',
  },
  description: {
    fontWeight: '500',
    color: 'rgba(210, 224, 66, 0.92)',
    textAlign: 'center',
    width: '100%',
  },
  imageArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  pagination: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 25,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  activeDot: {
    width: 26,
    backgroundColor: '#D8EE3B',
  },

  bottomPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  primaryButton: {
    width: '100%',
    borderRadius: 28,
    backgroundColor: '#4D7E37',
    borderWidth: 1.2,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  primaryButtonText: {
    color: '#F5F5F5',
    fontWeight: '800',
  },

  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  secondaryButton: {
    minWidth: 112,
    paddingHorizontal: 22,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(216, 238, 59, 0.38)',
    backgroundColor: 'rgba(40, 58, 29, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#E9F48D',
    fontWeight: '700',
  },
  secondarySpacer: {
    flex: 1,
  },
});