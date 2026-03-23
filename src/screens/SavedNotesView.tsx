import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forestStories } from '../data/stories';

const SAVED_STORIES_KEY = 'forest_saved_story_ids';

export default function SavedScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isVerySmall = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSavedStories = useCallback(async () => {
    try {
      setIsLoading(true);

      const raw = await AsyncStorage.getItem(SAVED_STORIES_KEY);

      if (!raw) {
        setSavedIds([]);
        return;
      }

      const parsed = JSON.parse(raw);

      if (Array.isArray(parsed)) {
        setSavedIds(parsed.filter(item => typeof item === 'string'));
      } else {
        setSavedIds([]);
      }
    } catch {
      setSavedIds([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavedStories();
  }, [loadSavedStories]);

  useFocusEffect(
    useCallback(() => {
      setSelectedStoryId(null);
      loadSavedStories();
    }, [loadSavedStories])
  );

  const persistSavedStories = useCallback(async (nextIds: string[]) => {
    try {
      await AsyncStorage.setItem(SAVED_STORIES_KEY, JSON.stringify(nextIds));
    } catch {}
  }, []);

  const savedStories = useMemo(() => {
    const orderMap = new Map(savedIds.map((id, index) => [id, index]));
    return forestStories
      .filter(story => savedIds.includes(story.id))
      .sort((a, b) => {
        const aIndex = orderMap.get(a.id) ?? 0;
        const bIndex = orderMap.get(b.id) ?? 0;
        return aIndex - bIndex;
      });
  }, [savedIds]);

  const selectedStory = useMemo(() => {
    return savedStories.find(item => item.id === selectedStoryId) ?? null;
  }, [savedStories, selectedStoryId]);

  const isEmptyState = !isLoading && !selectedStory && savedStories.length === 0;

  const headerTitleSize = isVerySmall ? 19 : isSmall ? 22 : 24;
  const cardRadius = isVerySmall ? 18 : 24;
  const horizontalPad = isVerySmall ? 12 : 18;
  const topPad = insets.top + (isVerySmall ? 6 : 10);
  const buttonHeight = isVerySmall ? 40 : 46;
  const miniButtonSize = isVerySmall ? 38 : 44;
  const titleFont = isVerySmall ? 13 : isSmall ? 15 : 17;
  const bodyFont = isVerySmall ? 10 : isSmall ? 11 : 12.5;
  const bodyLine = isVerySmall ? 14 : isSmall ? 16 : 18;

  const handleShare = useCallback(async () => {
    if (!selectedStory) return;

    try {
      await Share.share({
        message: `${selectedStory.title}\n\n${selectedStory.content}`,
      });
    } catch {}
  }, [selectedStory]);

  const removeSaved = useCallback(async () => {
    if (!selectedStory) return;

    const nextIds = savedIds.filter(id => id !== selectedStory.id);
    setSavedIds(nextIds);
    await persistSavedStories(nextIds);
    setSelectedStoryId(null);
  }, [persistSavedStories, savedIds, selectedStory]);

  const handleRemovePress = useCallback(() => {
    if (!selectedStory) return;

    Alert.alert(
      'Remove story',
      'Do you want to remove this story from saved?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: removeSaved },
      ]
    );
  }, [removeSaved, selectedStory]);

  return (
    <ImageBackground
      source={require('../assets/images/loading_for_background.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />

      <View
        style={[
          styles.content,
          {
            paddingTop: topPad,
            paddingHorizontal: horizontalPad,
          },
        ]}
      >
        <View
          style={[
            styles.headerRow,
            {
              marginBottom: isVerySmall ? 10 : 16,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.headerButton,
              {
                width: miniButtonSize,
                height: miniButtonSize,
                borderRadius: miniButtonSize / 2,
              },
            ]}
            activeOpacity={0.85}
            onPress={() => {
              if (selectedStory) {
                setSelectedStoryId(null);
              } else {
                navigation.goBack();
              }
            }}
          >
            <Text style={[styles.headerButtonText, { fontSize: isVerySmall ? 19 : 22 }]}>
              ‹
            </Text>
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { fontSize: headerTitleSize }]}>Saved</Text>
            {!isLoading && (
              <Text style={styles.headerSubtitle}>
                {savedStories.length} {savedStories.length === 1 ? 'story' : 'stories'}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.headerButton,
              {
                width: miniButtonSize,
                height: miniButtonSize,
                borderRadius: miniButtonSize / 2,
              },
            ]}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={[styles.settingsText, { fontSize: isVerySmall ? 16 : 18 }]}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#D8EE3B" />
            <Text
              style={[
                styles.loaderText,
                {
                  fontSize: isVerySmall ? 12 : 14,
                  marginTop: 12,
                },
              ]}
            >
              Loading saved stories...
            </Text>
          </View>
        ) : !selectedStory ? (
          isEmptyState ? (
            <View
              style={[
                styles.emptyWrap,
                {
                  paddingBottom: Math.max(insets.bottom + 40, 60),
                },
              ]}
            >
              <Text
                style={[
                  styles.emptyText,
                  {
                    fontSize: isVerySmall ? 11.5 : isSmall ? 13 : 14,
                    lineHeight: isVerySmall ? 16 : isSmall ? 18 : 20,
                    maxWidth: isVerySmall ? 220 : 270,
                    marginTop: isVerySmall ? 8 : 10,
                  },
                ]}
              >
                You don&apos;t have any saved stories yet. Open the stories section and save the ones you want to read later.
              </Text>

              <Image
                source={require('../assets/images/book_guide.png')}
                style={{
                  width: isVerySmall ? 180 : isSmall ? 220 : 255,
                  height: isVerySmall ? 240 : isSmall ? 300 : 350,
                  marginTop: isVerySmall ? 18 : 26,
                }}
                resizeMode="contain"
              />

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  {
                    height: buttonHeight,
                    borderRadius: buttonHeight / 2,
                    marginTop: isVerySmall ? 6 : 10,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Stories')}
              >
                <Text style={[styles.primaryButtonText, { fontSize: isVerySmall ? 12 : 14 }]}>
                  Open Stories
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingTop: 4,
                paddingBottom: Math.max(insets.bottom + 110, 140),
              }}
            >
              {savedStories.map((story, index) => (
                <TouchableOpacity
                  key={story.id}
                  style={[
                    styles.storyButton,
                    {
                      minHeight: isVerySmall ? 46 : isSmall ? 50 : 56,
                      borderRadius: isVerySmall ? 16 : 18,
                      marginBottom: isVerySmall ? 8 : 12,
                      paddingHorizontal: isVerySmall ? 12 : 16,
                      paddingVertical: isVerySmall ? 10 : 13,
                    },
                  ]}
                  activeOpacity={0.88}
                  onPress={() => setSelectedStoryId(story.id)}
                >
                  <View style={styles.storyButtonInner}>
                    <View style={styles.storyButtonTextWrap}>
                      <Text
                        style={[
                          styles.storyButtonText,
                          {
                            fontSize: isVerySmall ? 10.8 : isSmall ? 12 : 13,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {story.title}
                      </Text>

                      <Text style={styles.storyButtonMeta}>Saved story #{index + 1}</Text>
                    </View>

                    <Text style={styles.storyArrow}>›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: 4,
              paddingBottom: Math.max(insets.bottom + 120, 150),
            }}
          >
            <View
              style={[
                styles.storyCard,
                {
                  borderRadius: cardRadius,
                  paddingHorizontal: isVerySmall ? 12 : 18,
                  paddingTop: isVerySmall ? 12 : 18,
                  paddingBottom: isVerySmall ? 14 : 18,
                },
              ]}
            >
              <Text
                style={[
                  styles.storyTitle,
                  {
                    fontSize: titleFont,
                    marginBottom: isVerySmall ? 8 : 12,
                  },
                ]}
              >
                {selectedStory.title}
              </Text>

              <Text
                style={[
                  styles.storyText,
                  {
                    fontSize: bodyFont,
                    lineHeight: bodyLine,
                  },
                ]}
              >
                {selectedStory.content}
              </Text>
            </View>

            <View
              style={[
                styles.actionsRow,
                {
                  marginTop: isVerySmall ? 10 : 14,
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  styles.flexButton,
                  {
                    height: buttonHeight,
                    borderRadius: buttonHeight / 2,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleShare}
              >
                <Text
                  style={[
                    styles.primaryButtonText,
                    {
                      fontSize: isVerySmall ? 11.5 : 14,
                    },
                  ]}
                >
                  Share
                </Text>
                <Text
                  style={[
                    styles.shareIcon,
                    {
                      fontSize: isVerySmall ? 14 : 16,
                    },
                  ]}
                >
                  ↗
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.removeButton,
                  {
                    width: buttonHeight,
                    height: buttonHeight,
                    borderRadius: buttonHeight / 2,
                  },
                ]}
                activeOpacity={0.85}
                onPress={handleRemovePress}
              >
                <Text
                  style={[
                    styles.removeIcon,
                    {
                      fontSize: isVerySmall ? 15 : 17,
                    },
                  ]}
                >
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.backButton,
                {
                  height: buttonHeight,
                  borderRadius: buttonHeight / 2,
                  marginTop: isVerySmall ? 10 : 12,
                },
              ]}
              activeOpacity={0.85}
              onPress={() => setSelectedStoryId(null)}
            >
              <Text
                style={[
                  styles.backButtonText,
                  {
                    fontSize: isVerySmall ? 11.5 : 14,
                  },
                ]}
              >
                Back to saved
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.24)',
  },

  content: {
    flex: 1,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },

  headerTitle: {
    color: '#FFF8EB',
    fontWeight: '900',
    textAlign: 'center',
  },

  headerSubtitle: {
    marginTop: 2,
    color: 'rgba(255, 248, 235, 0.72)',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  headerButton: {
    backgroundColor: '#6B3E1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 169, 0.28)',
  },

  headerButtonText: {
    color: '#FFF8EB',
    fontWeight: '900',
    marginTop: -2,
  },

  settingsText: {
    fontWeight: '700',
  },

  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loaderText: {
    color: '#FFF8EB',
    fontWeight: '600',
    textAlign: 'center',
  },

  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  emptyText: {
    color: '#D8EE3B',
    textAlign: 'center',
    fontWeight: '500',
  },

  storyButton: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    justifyContent: 'center',
  },

  storyButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  storyButtonTextWrap: {
    flex: 1,
    paddingRight: 10,
  },

  storyButtonText: {
    color: '#F7F2E7',
    fontWeight: '700',
    textAlign: 'left',
  },

  storyButtonMeta: {
    marginTop: 4,
    color: 'rgba(247, 242, 231, 0.68)',
    fontSize: 10,
    fontWeight: '500',
  },

  storyArrow: {
    color: '#F7F2E7',
    fontSize: 22,
    fontWeight: '700',
  },

  storyCard: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
  },

  storyTitle: {
    color: '#FFF8EB',
    fontWeight: '800',
    textAlign: 'center',
  },

  storyText: {
    color: '#F5EBDD',
    textAlign: 'center',
    fontWeight: '400',
  },

  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },

  primaryButton: {
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },

  flexButton: {
    flex: 1,
  },

  primaryButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
  },

  shareIcon: {
    color: '#F5F7F0',
    fontWeight: '800',
  },

  removeButton: {
    backgroundColor: '#6B3E1E',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  removeIcon: {
    color: '#FFF8EB',
    fontWeight: '900',
  },

  backButton: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  backButtonText: {
    color: '#FFF8EB',
    fontWeight: '700',
  },
});