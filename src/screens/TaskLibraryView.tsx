import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  Share,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { crosswordLevels, CrosswordLevel, CrosswordPlacement } from '../data/crosswordLevels';

type ScreenStage = 'intro' | 'play' | 'result';

type GridCell = {
  row: number;
  col: number;
  letter: string;
  isActive: boolean;
  number?: number;
  key: string;
};

type NumberedClue = {
  id: string;
  number: number;
  clue: string;
  answer: string;
};

type SavedDraft = {
  levelIndex: number;
  entries: Record<string, string>;
  selectedCellKey: string | null;
};

const STORAGE_UNLOCKED_KEY = 'pots_forest_crossword_unlocked_level_v2';
const STORAGE_DRAFT_KEY = 'pots_forest_crossword_draft_v2';

const KEYBOARD_ROWS = [
  ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  ['H', 'I', 'L', 'M', 'N', 'O', 'P'],
  ['Q', 'R', 'S', 'T', 'U', 'V', 'W'],
  ['Y', 'K', 'CLEAR', '⌫'],
];

function createGrid(level: CrosswordLevel) {
  const matrix: Array<Array<GridCell | null>> = Array.from({ length: level.size }, (_, row) =>
    Array.from({ length: level.size }, (_, col) => null)
  );

  level.placements.forEach(placement => {
    const letters = placement.word.toUpperCase().split('');

    letters.forEach((letter, index) => {
      const row = placement.direction === 'across' ? placement.row : placement.row + index;
      const col = placement.direction === 'across' ? placement.col + index : placement.col;

      const existing = matrix[row][col];

      if (existing && existing.letter !== letter) {
        throw new Error(`Crossword conflict in level ${level.id} at row ${row}, col ${col}`);
      }

      matrix[row][col] = {
        row,
        col,
        letter,
        isActive: true,
        key: `${row}-${col}`,
      };
    });
  });

  const cluesAcross: NumberedClue[] = [];
  const cluesDown: NumberedClue[] = [];

  let currentNumber = 1;

  for (let row = 0; row < level.size; row += 1) {
    for (let col = 0; col < level.size; col += 1) {
      const cell = matrix[row][col];
      if (!cell) continue;

      const startsAcross = !!level.placements.find(
        p => p.direction === 'across' && p.row === row && p.col === col
      );
      const startsDown = !!level.placements.find(
        p => p.direction === 'down' && p.row === row && p.col === col
      );

      if (startsAcross || startsDown) {
        matrix[row][col] = {
          ...cell,
          number: currentNumber,
        };

        if (startsAcross) {
          const placement = level.placements.find(
            p => p.direction === 'across' && p.row === row && p.col === col
          ) as CrosswordPlacement;

          cluesAcross.push({
            id: placement.id,
            number: currentNumber,
            clue: placement.clue,
            answer: placement.word.toUpperCase(),
          });
        }

        if (startsDown) {
          const placement = level.placements.find(
            p => p.direction === 'down' && p.row === row && p.col === col
          ) as CrosswordPlacement;

          cluesDown.push({
            id: placement.id,
            number: currentNumber,
            clue: placement.clue,
            answer: placement.word.toUpperCase(),
          });
        }

        currentNumber += 1;
      }
    }
  }

  return {
    matrix,
    cluesAcross,
    cluesDown,
  };
}

function makeEmptyEntries(matrix: Array<Array<GridCell | null>>) {
  const result: Record<string, string> = {};
  matrix.forEach(row => {
    row.forEach(cell => {
      if (cell?.isActive) {
        result[cell.key] = '';
      }
    });
  });
  return result;
}

function getFirstActiveKey(matrix: Array<Array<GridCell | null>>) {
  for (const row of matrix) {
    for (const cell of row) {
      if (cell?.isActive) return cell.key;
    }
  }
  return null;
}

function getActiveKeys(matrix: Array<Array<GridCell | null>>) {
  const keys: string[] = [];
  matrix.forEach(row => {
    row.forEach(cell => {
      if (cell?.isActive) keys.push(cell.key);
    });
  });
  return keys;
}

function sanitizeEntriesForMatrix(
  matrix: Array<Array<GridCell | null>>,
  rawEntries?: Record<string, string>
) {
  const empty = makeEmptyEntries(matrix);
  if (!rawEntries) return empty;

  const next = { ...empty };

  Object.keys(empty).forEach(key => {
    const value = rawEntries[key];
    if (typeof value === 'string') {
      next[key] = value.slice(0, 1).toUpperCase();
    }
  });

  return next;
}

export default function CrosswordScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isSmall = height < 780;
  const isVerySmall = height < 700;

  const [stage, setStage] = useState<ScreenStage>('intro');
  const [unlockedLevelIndex, setUnlockedLevelIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);

  const [entries, setEntries] = useState<Record<string, string>>({});
  const [completedLevelIndex, setCompletedLevelIndex] = useState<number | null>(null);
  const [selectedCellKey, setSelectedCellKey] = useState<string | null>(null);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [hasDraftForCurrentLevel, setHasDraftForCurrentLevel] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const moveAnim = useRef(new Animated.Value(18)).current;
  const scaleAnim = useRef(new Animated.Value(0.985)).current;

  const currentLevel = crosswordLevels[unlockedLevelIndex];

  const { matrix, cluesAcross, cluesDown } = useMemo(
    () => createGrid(currentLevel),
    [currentLevel]
  );

  const activeKeys = useMemo(() => getActiveKeys(matrix), [matrix]);
  const emptyEntries = useMemo(() => makeEmptyEntries(matrix), [matrix]);

  const activeCellsCount = useMemo(
    () => matrix.flat().filter(Boolean).length,
    [matrix]
  );

  const progressFilled = useMemo(
    () => Object.values(entries).filter(value => value.trim().length > 0).length,
    [entries]
  );

  const correctFilled = useMemo(() => {
    let count = 0;
    matrix.forEach(row => {
      row.forEach(cell => {
        if (!cell?.isActive) return;
        if ((entries[cell.key] || '').toUpperCase() === cell.letter.toUpperCase()) {
          count += 1;
        }
      });
    });
    return count;
  }, [entries, matrix]);

  const progressPercent = activeCellsCount > 0 ? (progressFilled / activeCellsCount) * 100 : 0;

  const cellSize = useMemo(() => {
    const horizontalPad = isVerySmall ? 44 : isSmall ? 56 : 70;
    const available = width - horizontalPad * 2;
    const raw = Math.floor(available / currentLevel.size);
    return Math.max(20, Math.min(raw, isVerySmall ? 24 : isSmall ? 28 : 32));
  }, [currentLevel.size, width, isSmall, isVerySmall]);

  const keyboardKeyHeight = isVerySmall ? 24 : isSmall ? 26 : 30;
  const keyboardTextSize = isVerySmall ? 9 : 10;

  const introTitleSize = isVerySmall ? 21 : isSmall ? 24 : 28;
  const introTitleLine = isVerySmall ? 27 : isSmall ? 31 : 35;
  const introTextSize = isVerySmall ? 12 : 14;
  const introTextLine = isVerySmall ? 17 : 20;

  const playTitleSize = isVerySmall ? 17 : isSmall ? 19 : 21;

  const buttonHeightMain = isVerySmall ? 42 : isSmall ? 46 : 48;
  const buttonHeightSecondary = isVerySmall ? 40 : isSmall ? 44 : 46;
  const buttonTextSize = isVerySmall ? 14 : 15;

  const clueTitleSize = isVerySmall ? 14 : 15;
  const clueTextSize = isVerySmall ? 11 : 12;
  const clueTextLine = isVerySmall ? 15 : 16;

  const keyboardBlockHeight = isVerySmall ? 136 : isSmall ? 148 : 158;
  const scrollBottomPad = showKeyboard
    ? keyboardBlockHeight + Math.max(insets.bottom + 20, 28)
    : Math.max(insets.bottom + 96, isVerySmall ? 110 : 128);

  const playAppearAnimation = useCallback(() => {
    fadeAnim.setValue(0);
    moveAnim.setValue(18);
    scaleAnim.setValue(0.985);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(moveAnim, {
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
  }, [fadeAnim, moveAnim, scaleAnim]);

  const saveUnlockedProgress = useCallback(async (nextIndex: number) => {
    try {
      await AsyncStorage.setItem(STORAGE_UNLOCKED_KEY, String(nextIndex));
    } catch {}
  }, []);

  const saveDraft = useCallback(
    async (draftEntries: Record<string, string>, draftSelectedKey: string | null) => {
      try {
        const payload: SavedDraft = {
          levelIndex: unlockedLevelIndex,
          entries: draftEntries,
          selectedCellKey: draftSelectedKey,
        };
        await AsyncStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(payload));
      } catch {}
    },
    [unlockedLevelIndex]
  );

  const clearDraft = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_DRAFT_KEY);
    } catch {}
  }, []);

  const restoreDraftForLevel = useCallback(
    async (levelIndex: number, levelMatrix: Array<Array<GridCell | null>>) => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_DRAFT_KEY);
        if (!raw) {
          setHasDraftForCurrentLevel(false);
          return null;
        }

        const parsed = JSON.parse(raw) as SavedDraft;
        if (
          typeof parsed !== 'object' ||
          parsed === null ||
          parsed.levelIndex !== levelIndex
        ) {
          setHasDraftForCurrentLevel(false);
          return null;
        }

        const sanitizedEntries = sanitizeEntriesForMatrix(levelMatrix, parsed.entries);
        const firstKey = getFirstActiveKey(levelMatrix);
        const nextSelected =
          parsed.selectedCellKey && sanitizedEntries.hasOwnProperty(parsed.selectedCellKey)
            ? parsed.selectedCellKey
            : firstKey;

        const hasAnyValue = Object.values(sanitizedEntries).some(v => v.trim().length > 0);
        setHasDraftForCurrentLevel(hasAnyValue);

        if (!hasAnyValue) return null;

        return {
          entries: sanitizedEntries,
          selectedCellKey: nextSelected,
        };
      } catch {
        setHasDraftForCurrentLevel(false);
        return null;
      }
    },
    []
  );

  const loadProgress = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_UNLOCKED_KEY);
      const parsed = raw ? Number(raw) : 0;

      if (Number.isFinite(parsed) && parsed >= 0 && parsed < crosswordLevels.length) {
        setUnlockedLevelIndex(parsed);
      } else {
        setUnlockedLevelIndex(0);
      }
    } catch {
      setUnlockedLevelIndex(0);
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  useEffect(() => {
    if (!isReady) return;

    const initState = async () => {
      const draft = await restoreDraftForLevel(unlockedLevelIndex, matrix);

      if (draft) {
        setEntries(draft.entries);
        setSelectedCellKey(draft.selectedCellKey);
      } else {
        setEntries(emptyEntries);
        setSelectedCellKey(getFirstActiveKey(matrix));
      }

      setStage('intro');
      setCompletedLevelIndex(null);
      setShowKeyboard(false);
      playAppearAnimation();
    };

    initState();
  }, [
    isReady,
    unlockedLevelIndex,
    matrix,
    emptyEntries,
    restoreDraftForLevel,
    playAppearAnimation,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        playAppearAnimation();
      }
    }, [isReady, playAppearAnimation])
  );

  useEffect(() => {
    if (!isReady) return;
    if (stage !== 'play') return;

    saveDraft(entries, selectedCellKey);
  }, [entries, selectedCellKey, stage, isReady, saveDraft]);

  const moveSelectionToNext = useCallback(
    (fromKey: string) => {
      const currentIndex = activeKeys.indexOf(fromKey);
      if (currentIndex === -1) return;

      for (let i = currentIndex + 1; i < activeKeys.length; i += 1) {
        const key = activeKeys[i];
        if (!(entries[key] || '').trim()) {
          setSelectedCellKey(key);
          return;
        }
      }

      const fallback = activeKeys[currentIndex + 1] ?? fromKey;
      setSelectedCellKey(fallback);
    },
    [activeKeys, entries]
  );

  const moveSelectionToPrev = useCallback(
    (fromKey: string) => {
      const currentIndex = activeKeys.indexOf(fromKey);
      if (currentIndex === -1) return;
      const prevKey = activeKeys[currentIndex - 1] ?? fromKey;
      setSelectedCellKey(prevKey);
    },
    [activeKeys]
  );

  const handleKeyboardPress = useCallback(
    (value: string) => {
      if (!selectedCellKey) return;

      if (value === 'CLEAR') {
        setEntries(emptyEntries);
        setSelectedCellKey(getFirstActiveKey(matrix));
        return;
      }

      if (value === '⌫') {
        setEntries(prev => ({
          ...prev,
          [selectedCellKey]: '',
        }));
        moveSelectionToPrev(selectedCellKey);
        return;
      }

      setEntries(prev => ({
        ...prev,
        [selectedCellKey]: value.toUpperCase(),
      }));
      moveSelectionToNext(selectedCellKey);
    },
    [selectedCellKey, emptyEntries, matrix, moveSelectionToPrev, moveSelectionToNext]
  );

  const handleOpenCrossword = useCallback(() => {
    setStage('play');
    setShowKeyboard(false);

    const firstEmptyKey =
      activeKeys.find(key => !(entries[key] || '').trim()) ?? getFirstActiveKey(matrix);

    setSelectedCellKey(firstEmptyKey);
  }, [activeKeys, entries, matrix]);

  const handleStartFresh = useCallback(async () => {
    const clean = makeEmptyEntries(matrix);
    setEntries(clean);
    setSelectedCellKey(getFirstActiveKey(matrix));
    setHasDraftForCurrentLevel(false);
    await saveDraft(clean, getFirstActiveKey(matrix));
    setStage('play');
    setShowKeyboard(false);
  }, [matrix, saveDraft]);

  const handleClear = useCallback(async () => {
    const clean = makeEmptyEntries(matrix);
    setEntries(clean);
    setSelectedCellKey(getFirstActiveKey(matrix));
    await saveDraft(clean, getFirstActiveKey(matrix));
  }, [matrix, saveDraft]);

  const handleCellPress = useCallback((cellKey: string) => {
    setSelectedCellKey(cellKey);
    setShowKeyboard(true);
  }, []);

  const handleCheck = useCallback(async () => {
    const hasEmpty = Object.values(entries).some(value => !value.trim());

    if (hasEmpty) {
      Alert.alert('Fill all cells', 'Please complete the whole crossword first.');
      return;
    }

    const isCorrect = matrix.every(row =>
      row.every(cell => {
        if (!cell?.isActive) return true;
        return (entries[cell.key] || '').toUpperCase() === cell.letter.toUpperCase();
      })
    );

    if (!isCorrect) {
      Alert.alert('Not yet', 'Some letters are incorrect. Check the clues and try again.');
      return;
    }

    setCompletedLevelIndex(unlockedLevelIndex);
    setShowKeyboard(false);
    setHasDraftForCurrentLevel(false);
    await clearDraft();

    if (unlockedLevelIndex < crosswordLevels.length - 1) {
      const nextLevel = unlockedLevelIndex + 1;
      await saveUnlockedProgress(nextLevel);
      setUnlockedLevelIndex(nextLevel);
    } else {
      await saveUnlockedProgress(unlockedLevelIndex);
    }

    setStage('result');
  }, [entries, matrix, unlockedLevelIndex, clearDraft, saveUnlockedProgress]);

  const handleNextLevel = useCallback(async () => {
    setStage('intro');
    setShowKeyboard(false);
    setCompletedLevelIndex(null);

    const nextMatrix = createGrid(crosswordLevels[unlockedLevelIndex]).matrix;
    const empty = makeEmptyEntries(nextMatrix);
    setEntries(empty);
    setSelectedCellKey(getFirstActiveKey(nextMatrix));
    await clearDraft();
  }, [unlockedLevelIndex, clearDraft]);

  const handleRestartLevel = useCallback(async () => {
    const levelToShow = crosswordLevels[completedLevelIndex ?? unlockedLevelIndex];
    const levelMatrix = createGrid(levelToShow).matrix;
    const empty = makeEmptyEntries(levelMatrix);

    setEntries(empty);
    setSelectedCellKey(getFirstActiveKey(levelMatrix));
    setStage('intro');
    setShowKeyboard(false);
    setCompletedLevelIndex(null);
    setHasDraftForCurrentLevel(false);
    await clearDraft();
  }, [completedLevelIndex, unlockedLevelIndex, clearDraft]);

  const handleShare = useCallback(async () => {
    try {
      const shownLevel = (completedLevelIndex ?? unlockedLevelIndex) + 1;
      await Share.share({
        message: `I completed crossword level ${shownLevel} in Pots of Forest Leaves!`,
      });
    } catch {}
  }, [completedLevelIndex, unlockedLevelIndex]);

  if (!isReady) {
    return (
      <ImageBackground
        source={require('../assets/images/loading_for_background.png')}
        style={styles.container}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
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

      <View
        style={[
          styles.screen,
          {
            paddingTop: insets.top + 12,
            paddingHorizontal: isVerySmall ? 10 : 12,
          },
        ]}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconCircle}
            activeOpacity={0.85}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.iconText}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconCircle}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.animatedWrap,
            {
              opacity: fadeAnim,
              transform: [{ translateY: moveAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          {stage === 'intro' && (
            <View style={[styles.centerWrap, { paddingBottom: scrollBottomPad }]}>
              <Text
                style={[
                  styles.introTitle,
                  {
                    fontSize: introTitleSize,
                    lineHeight: introTitleLine,
                  },
                ]}
              >
                Leaf Crossword
              </Text>

              <Text style={styles.introLevel}>{currentLevel.title}</Text>

              <Text
                style={[
                  styles.introText,
                  {
                    fontSize: introTextSize,
                    lineHeight: introTextLine,
                    maxWidth: isVerySmall ? 290 : 320,
                  },
                ]}
              >
                {currentLevel.intro}
              </Text>

              <Image
                source={require('../assets/images/gnome_progress.png')}
                style={{
                  width: isVerySmall ? 160 : isSmall ? 210 : 250,
                  height: isVerySmall ? 200 : isSmall ? 270 : 320,
                  marginTop: isVerySmall ? 14 : 20,
                  marginBottom: isVerySmall ? 18 : 24,
                }}
                resizeMode="contain"
              />

              {hasDraftForCurrentLevel ? (
                <>
                  <TouchableOpacity
                    style={[styles.mainButton, { height: buttonHeightMain }]}
                    activeOpacity={0.85}
                    onPress={handleOpenCrossword}
                  >
                    <Text style={[styles.mainButtonText, { fontSize: buttonTextSize }]}>
                      Continue crossword
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.secondaryButton, { height: buttonHeightSecondary }]}
                    activeOpacity={0.85}
                    onPress={handleStartFresh}
                  >
                    <Text style={[styles.secondaryButtonText, { fontSize: buttonTextSize - 1 }]}>
                      Start fresh
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[styles.mainButton, { height: buttonHeightMain }]}
                  activeOpacity={0.85}
                  onPress={handleOpenCrossword}
                >
                  <Text style={[styles.mainButtonText, { fontSize: buttonTextSize }]}>
                    Open crossword
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {stage === 'play' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: scrollBottomPad,
              }}
            >
              <View style={styles.playWrap}>
                <Text style={[styles.playTitle, { fontSize: playTitleSize }]}>
                  {currentLevel.title}
                </Text>

                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${Math.min(progressPercent, 100)}%` },
                    ]}
                  />
                  <Text style={styles.progressText}>
                    {progressFilled}/{activeCellsCount}
                  </Text>
                </View>

                <Text style={styles.correctHintText}>
                  Correct letters: {correctFilled}/{activeCellsCount}
                </Text>

                <View style={[styles.gridWrap, { padding: isVerySmall ? 4 : 6 }]}>
                  {matrix.map((row, rowIndex) => (
                    <View key={`row-${rowIndex}`} style={styles.gridRow}>
                      {row.map((cell, colIndex) => {
                        if (!cell) {
                          return (
                            <View
                              key={`block-${rowIndex}-${colIndex}`}
                              style={[
                                styles.blockCell,
                                {
                                  width: cellSize,
                                  height: cellSize,
                                },
                              ]}
                            />
                          );
                        }

                        const isSelected = selectedCellKey === cell.key;
                        const value = entries[cell.key] ?? '';

                        return (
                          <TouchableOpacity
                            key={cell.key}
                            activeOpacity={0.85}
                            onPress={() => handleCellPress(cell.key)}
                            style={[
                              styles.activeCell,
                              isSelected && styles.selectedCell,
                              value && styles.filledCell,
                              {
                                width: cellSize,
                                height: cellSize,
                              },
                            ]}
                          >
                            {!!cell.number && (
                              <Text style={styles.cellNumber}>{cell.number}</Text>
                            )}

                            <Text
                              style={[
                                styles.cellLetter,
                                {
                                  fontSize: isVerySmall ? 13 : 16,
                                },
                              ]}
                            >
                              {value}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ))}
                </View>

                {showKeyboard && (
                  <View style={styles.inlineKeyboardWrap}>
                    <View style={styles.keyboardHeadRow}>
                      <View style={styles.selectedBox}>
                        <Text style={styles.selectedBoxText}>
                          Selected: {selectedCellKey ?? '—'}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={styles.hideKeyboardButton}
                        activeOpacity={0.85}
                        onPress={() => setShowKeyboard(false)}
                      >
                        <Text style={styles.hideKeyboardButtonText}>Hide</Text>
                      </TouchableOpacity>
                    </View>

                    {KEYBOARD_ROWS.map((row, rowIndex) => (
                      <View key={`kb-row-${rowIndex}`} style={styles.keyboardRow}>
                        {row.map(key => {
                          const isWide = key === 'CLEAR';
                          const isBack = key === '⌫';

                          return (
                            <TouchableOpacity
                              key={key}
                              activeOpacity={0.85}
                              style={[
                                styles.keyButton,
                                isWide && styles.keyButtonWide,
                                isBack && styles.keyButtonBackspace,
                                {
                                  height: keyboardKeyHeight,
                                },
                              ]}
                              onPress={() => handleKeyboardPress(key)}
                            >
                              <Text
                                style={[
                                  styles.keyButtonText,
                                  {
                                    fontSize: keyboardTextSize,
                                  },
                                ]}
                              >
                                {key}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.cluesCard}>
                  <Text style={[styles.cluesTitle, { fontSize: clueTitleSize }]}>Across</Text>
                  {cluesAcross.map(clue => (
                    <Text
                      key={clue.id}
                      style={[
                        styles.clueText,
                        {
                          fontSize: clueTextSize,
                          lineHeight: clueTextLine,
                        },
                      ]}
                    >
                      {clue.number}. {clue.clue}
                    </Text>
                  ))}

                  <Text
                    style={[
                      styles.cluesTitle,
                      {
                        marginTop: 10,
                        fontSize: clueTitleSize,
                      },
                    ]}
                  >
                    Down
                  </Text>
                  {cluesDown.map(clue => (
                    <Text
                      key={clue.id}
                      style={[
                        styles.clueText,
                        {
                          fontSize: clueTextSize,
                          lineHeight: clueTextLine,
                        },
                      ]}
                    >
                      {clue.number}. {clue.clue}
                    </Text>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.mainButton, { height: buttonHeightMain }]}
                  activeOpacity={0.85}
                  onPress={handleCheck}
                >
                  <Text style={[styles.mainButtonText, { fontSize: buttonTextSize }]}>
                    Check level
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryButton, { height: buttonHeightSecondary }]}
                  activeOpacity={0.85}
                  onPress={handleClear}
                >
                  <Text style={[styles.secondaryButtonText, { fontSize: buttonTextSize - 1 }]}>
                    Clear
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}

          {stage === 'result' && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                flexGrow: 1,
                paddingBottom: scrollBottomPad,
              }}
            >
              <View style={styles.centerWrap}>
                <Text
                  style={[
                    styles.introTitle,
                    {
                      fontSize: introTitleSize,
                      lineHeight: introTitleLine,
                    },
                  ]}
                >
                  Level complete!
                </Text>

                <Text style={styles.resultLevel}>
                  You solved level {(completedLevelIndex ?? unlockedLevelIndex) + 1}
                </Text>

                <Image
                  source={require('../assets/images/gnome_lantern.png')}
                  style={{
                    width: isVerySmall ? 155 : isSmall ? 195 : 230,
                    height: isVerySmall ? 195 : isSmall ? 250 : 295,
                    marginTop: isVerySmall ? 10 : 16,
                    marginBottom: isVerySmall ? 12 : 18,
                  }}
                  resizeMode="contain"
                />

                <TouchableOpacity
                  style={[styles.mainButton, styles.shareButton, { height: buttonHeightMain }]}
                  activeOpacity={0.85}
                  onPress={handleShare}
                >
                  <Text style={[styles.mainButtonText, { fontSize: buttonTextSize }]}>Share</Text>
                  <Text style={styles.shareIcon}>↗</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.mainButton, { height: buttonHeightMain }]}
                  activeOpacity={0.85}
                  onPress={handleNextLevel}
                >
                  <Text style={[styles.mainButtonText, { fontSize: buttonTextSize }]}>
                    {unlockedLevelIndex < crosswordLevels.length
                      ? `Go to ${crosswordLevels[unlockedLevelIndex].title}`
                      : 'Open crossword'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryButton, { height: buttonHeightSecondary }]}
                  activeOpacity={0.85}
                  onPress={handleRestartLevel}
                >
                  <Text style={[styles.secondaryButtonText, { fontSize: buttonTextSize - 1 }]}>
                    Replay intro
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.26)',
  },

  screen: {
    flex: 1,
  },

  animatedWrap: {
    flex: 1,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#6B3E1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 169, 0.28)',
  },

  iconText: {
    color: '#FFF8E8',
    fontSize: 22,
    fontWeight: '800',
    marginTop: -2,
  },

  settingsText: {
    fontSize: 16,
  },

  centerWrap: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  introTitle: {
    color: '#D8EE3B',
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 14,
  },

  introLevel: {
    color: '#F5F7F0',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },

  introText: {
    color: '#FFF8E8',
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 10,
  },

  playWrap: {
    alignItems: 'center',
  },

  playTitle: {
    color: '#D8EE3B',
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 8,
  },

  progressBarBg: {
    width: '100%',
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E7D5B2',
    overflow: 'hidden',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(96, 58, 20, 0.35)',
  },

  progressBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#769B2D',
    borderRadius: 8,
  },

  progressText: {
    alignSelf: 'center',
    color: '#5A3719',
    fontSize: 9,
    fontWeight: '800',
  },

  correctHintText: {
    color: '#FFF8E8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },

  gridWrap: {
    borderRadius: 16,
    backgroundColor: 'rgba(109, 58, 24, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
    marginBottom: 10,
  },

  gridRow: {
    flexDirection: 'row',
  },

  blockCell: {
    margin: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(35, 22, 12, 0.45)',
  },

  activeCell: {
    margin: 1.5,
    borderRadius: 5,
    backgroundColor: '#F4E2BF',
    borderWidth: 1,
    borderColor: 'rgba(96, 58, 20, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  filledCell: {
    backgroundColor: '#F8EBCF',
  },

  selectedCell: {
    borderColor: '#D8EE3B',
    borderWidth: 2,
  },

  cellNumber: {
    position: 'absolute',
    top: 1,
    left: 2,
    fontSize: 6,
    color: '#6A4523',
    fontWeight: '800',
  },

  cellLetter: {
    color: '#533218',
    fontWeight: '900',
    textAlign: 'center',
  },

  inlineKeyboardWrap: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: 'rgba(32, 22, 14, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.10)',
    paddingTop: 4,
    paddingHorizontal: 4,
    paddingBottom: 5,
    marginBottom: 10,
  },

  keyboardHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
    gap: 6,
  },

  selectedBox: {
    flex: 1,
    minWidth: 78,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(109, 58, 24, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  selectedBoxText: {
    color: '#FFF8E8',
    fontSize: 8,
    fontWeight: '700',
  },

  hideKeyboardButton: {
    minWidth: 54,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  hideKeyboardButtonText: {
    color: '#F5F7F0',
    fontSize: 8,
    fontWeight: '800',
  },

  keyboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 2,
    marginTop: 2,
  },

  keyButton: {
    flex: 1,
    borderRadius: 7,
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1,
  },

  keyButtonWide: {
    flex: 1.8,
  },

  keyButtonBackspace: {
    flex: 1.15,
    backgroundColor: '#6B3E1E',
    borderColor: 'rgba(255, 224, 169, 0.20)',
  },

  keyButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
    textAlign: 'center',
  },

  cluesCard: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: 'rgba(63, 109, 34, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(202, 226, 99, 0.42)',
    padding: 10,
    marginBottom: 10,
  },

  cluesTitle: {
    color: '#F3F7EA',
    fontWeight: '800',
    marginBottom: 6,
  },

  clueText: {
    color: '#E7ECD6',
    marginBottom: 4,
  },

  mainButton: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },

  secondaryButton: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: 'rgba(109, 58, 24, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },

  mainButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
  },

  secondaryButtonText: {
    color: '#FFF8E8',
    fontWeight: '700',
  },

  resultLevel: {
    color: '#FFF8E8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },

  shareButton: {
    flexDirection: 'row',
    gap: 8,
  },

  shareIcon: {
    color: '#F5F7F0',
    fontSize: 15,
    fontWeight: '800',
  },
});