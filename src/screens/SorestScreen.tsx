import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  TextInput,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forestStories } from '../data/stories';

const SAVED_STORIES_KEY = 'forest_saved_story_ids';

export default function StoriesScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isSmall = height < 780;
  const isVerySmall = height < 700;
  const isNarrow = width < 360;

  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState('');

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
        setSavedIds(parsed.filter((item): item is string => typeof item === 'string'));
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

  const filteredStories = useMemo(() => {
    const normalized = searchText.trim().toLowerCase();

    if (!normalized) return forestStories;

    return forestStories.filter(story => {
      const title = story.title.toLowerCase();
      const content = story.content.toLowerCase();
      return title.includes(normalized) || content.includes(normalized);
    });
  }, [searchText]);

  const selectedStory = useMemo(
    () => forestStories.find(item => item.id === selectedStoryId) ?? null,
    [selectedStoryId]
  );

  const savedCount = savedIds.length;
  const selectedIsSaved = !!selectedStory && savedIds.includes(selectedStory.id);

  const handleShare = useCallback(async () => {
    if (!selectedStory) return;

    try {
      await Share.share({
        message: `${selectedStory.title}\n\n${selectedStory.content}`,
      });
    } catch {}
  }, [selectedStory]);

  const toggleSave = useCallback(async () => {
    if (!selectedStory) return;

    const nextIds = savedIds.includes(selectedStory.id)
      ? savedIds.filter(id => id !== selectedStory.id)
      : [...savedIds, selectedStory.id];

    setSavedIds(nextIds);
    await persistSavedStories(nextIds);
  }, [persistSavedStories, savedIds, selectedStory]);

  const handleBackPress = useCallback(() => {
    if (selectedStoryId) {
      setSelectedStoryId(null);
      return;
    }
    navigation.goBack();
  }, [navigation, selectedStoryId]);

  const getPreviewText = useCallback((text: string) => {
    const trimmed = text.replace(/\s+/g, ' ').trim();
    if (trimmed.length <= 72) return trimmed;
    return `${trimmed.slice(0, 72).trim()}...`;
  }, []);

  const headerButtonSize = isVerySmall ? 40 : 44;
  const buttonHeight = isVerySmall ? 42 : 46;
  const horizontalPad = isVerySmall ? 14 : 18;

  const listBottomPad = Math.max(insets.bottom + 190, 220);
  const detailBottomPad = Math.max(insets.bottom + 104, 116);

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
            paddingTop: insets.top + 8,
            paddingHorizontal: horizontalPad,
          },
        ]}
      >
        <View
          style={[
            styles.headerRow,
            {
              marginBottom: isVerySmall ? 12 : 16,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.headerButton,
              {
                width: headerButtonSize,
                height: headerButtonSize,
                borderRadius: headerButtonSize / 2,
              },
            ]}
            activeOpacity={0.85}
            onPress={handleBackPress}
          >
            <Text style={[styles.headerButtonText, { fontSize: isVerySmall ? 20 : 22 }]}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text
              style={[
                styles.headerTitle,
                {
                  fontSize: isVerySmall ? 20 : 24,
                },
              ]}
            >
              Stories
            </Text>
            {!selectedStory && !isLoading && (
              <Text style={styles.headerSubtitle}>
                {filteredStories.length} stories • {savedCount} saved
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.headerButton,
              {
                width: headerButtonSize,
                height: headerButtonSize,
                borderRadius: headerButtonSize / 2,
              },
            ]}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color="#D8EE3B" />
            <Text style={[styles.loaderText, { fontSize: isVerySmall ? 12 : 14 }]}>
              Loading stories...
            </Text>
          </View>
        ) : !selectedStory ? (
          <>
            <View
              style={[
                styles.searchWrap,
                {
                  height: isVerySmall ? 44 : 48,
                  borderRadius: isVerySmall ? 16 : 18,
                  marginBottom: isVerySmall ? 10 : 12,
                },
              ]}
            >
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Search stories"
                placeholderTextColor="rgba(255, 248, 235, 0.45)"
                style={[
                  styles.searchInput,
                  {
                    fontSize: isVerySmall ? 13 : 15,
                  },
                ]}
              />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingTop: 2,
                paddingBottom: listBottomPad,
              }}
            >
              {filteredStories.length === 0 ? (
                <View
                  style={[
                    styles.emptyWrap,
                    {
                      paddingTop: isVerySmall ? 30 : 40,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.emptyTitle,
                      {
                        fontSize: isVerySmall ? 16 : 18,
                      },
                    ]}
                  >
                    Nothing found
                  </Text>
                  <Text
                    style={[
                      styles.emptyText,
                      {
                        fontSize: isVerySmall ? 11 : 13,
                        lineHeight: isVerySmall ? 16 : 18,
                        maxWidth: isNarrow ? 220 : 260,
                      },
                    ]}
                  >
                    Try another word or clear the search to see all stories.
                  </Text>
                </View>
              ) : (
                filteredStories.map(story => {
                  const isSaved = savedIds.includes(story.id);

                  return (
                    <TouchableOpacity
                      key={story.id}
                      style={[
                        styles.storyButton,
                        {
                          minHeight: isVerySmall ? 74 : isSmall ? 82 : 90,
                          borderRadius: isVerySmall ? 18 : 20,
                          marginBottom: isVerySmall ? 10 : 14,
                          paddingHorizontal: isVerySmall ? 12 : 16,
                          paddingVertical: isVerySmall ? 10 : 12,
                        },
                      ]}
                      activeOpacity={0.88}
                      onPress={() => setSelectedStoryId(story.id)}
                    >
                      <View style={styles.storyTopRow}>
                        <Text
                          style={[
                            styles.storyButtonText,
                            {
                              fontSize: isVerySmall ? 13 : 15,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {story.title}
                        </Text>

                        <Text style={styles.storySavedMark}>{isSaved ? '🔖' : ''}</Text>
                      </View>

                      <Text
                        style={[
                          styles.storyPreview,
                          {
                            fontSize: isVerySmall ? 10.5 : 11.5,
                            lineHeight: isVerySmall ? 14 : 16,
                          },
                        ]}
                        numberOfLines={2}
                      >
                        {getPreviewText(story.content)}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: 4,
              paddingBottom: detailBottomPad,
            }}
          >
            <View
              style={[
                styles.storyCard,
                {
                  borderRadius: isVerySmall ? 22 : 28,
                  paddingHorizontal: isVerySmall ? 16 : 20,
                  paddingTop: isVerySmall ? 16 : 18,
                  paddingBottom: isVerySmall ? 18 : 20,
                },
              ]}
            >
              <Text
                style={[
                  styles.storyTitle,
                  {
                    fontSize: isVerySmall ? 16 : 18,
                    marginBottom: isVerySmall ? 10 : 14,
                  },
                ]}
              >
                {selectedStory.title}
              </Text>

              <Text
                style={[
                  styles.storyText,
                  {
                    fontSize: isVerySmall ? 11 : 12,
                    lineHeight: isVerySmall ? 16 : 18,
                  },
                ]}
              >
                {selectedStory.content}
              </Text>
            </View>

            <View
              style={[
                styles.detailButtonsWrap,
                {
                  marginTop: isVerySmall ? 12 : 16,
                },
              ]}
            >
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[
                    styles.shareButton,
                    {
                      height: buttonHeight,
                      borderRadius: isVerySmall ? 18 : 22,
                    },
                  ]}
                  activeOpacity={0.85}
                  onPress={handleShare}
                >
                  <Text
                    style={[
                      styles.shareButtonText,
                      {
                        fontSize: isVerySmall ? 13 : 15,
                      },
                    ]}
                  >
                    Share
                  </Text>
                  <Text style={styles.shareIcon}>↗</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    selectedIsSaved ? styles.saveButtonActive : styles.saveButton,
                    {
                      width: buttonHeight,
                      height: buttonHeight,
                      borderRadius: isVerySmall ? 18 : 22,
                    },
                  ]}
                  activeOpacity={0.85}
                  onPress={toggleSave}
                >
                  <Text style={styles.saveIcon}>{selectedIsSaved ? '🔖' : '📑'}</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.backButton,
                  {
                    height: buttonHeight,
                    borderRadius: isVerySmall ? 18 : 22,
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => setSelectedStoryId(null)}
              >
                <Text
                  style={[
                    styles.backButtonText,
                    {
                      fontSize: isVerySmall ? 13 : 15,
                    },
                  ]}
                >
                  Back to stories
                </Text>
              </TouchableOpacity>
            </View>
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
    fontSize: 18,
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
    marginTop: 12,
  },

  searchWrap: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  searchInput: {
    color: '#FFF8EB',
    fontWeight: '500',
    paddingVertical: 0,
  },

  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    color: '#FFF8EB',
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyText: {
    marginTop: 8,
    color: '#F5EBDD',
    textAlign: 'center',
    fontWeight: '400',
  },

  storyButton: {
    width: '100%',
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    justifyContent: 'center',
  },

  storyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  storyButtonText: {
    flex: 1,
    color: '#F7F2E7',
    fontWeight: '700',
    textAlign: 'left',
  },

  storySavedMark: {
    minWidth: 20,
    textAlign: 'right',
    fontSize: 16,
  },

  storyPreview: {
    marginTop: 6,
    color: 'rgba(245, 235, 221, 0.82)',
    fontWeight: '400',
    textAlign: 'left',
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

  detailButtonsWrap: {
    width: '100%',
  },

  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },

  shareButton: {
    flex: 1,
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  shareButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
  },

  shareIcon: {
    color: '#F5F7F0',
    fontSize: 16,
    fontWeight: '800',
  },

  saveButton: {
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  saveButtonActive: {
    backgroundColor: '#769B2D',
    borderWidth: 1,
    borderColor: 'rgba(216, 238, 59, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  saveIcon: {
    fontSize: 18,
  },

  backButton: {
    width: '100%',
    marginTop: 12,
    backgroundColor: 'rgba(109, 58, 24, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255, 196, 120, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backButtonText: {
    color: '#FFF8EB',
    fontWeight: '700',
  },
});