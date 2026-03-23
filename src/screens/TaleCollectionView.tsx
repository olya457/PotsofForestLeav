import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  useWindowDimensions,
  Share,
  Image,
  Animated,
  Easing,
  ScrollView,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { quizQuestions, QuizQuestion } from '../data/quiz';

type QuizStage = 'start' | 'question' | 'result';

type SavedQuizProgress = {
  levelIndex: number;
  stage: QuizStage;
  questionIndex: number;
  score: number;
  selectedAnswer: string | null;
};

const QUESTIONS_PER_LEVEL = 7;
const QUIZ_LEVEL_STORAGE_KEY = 'forest_quiz_current_level_v2';
const QUIZ_PROGRESS_STORAGE_KEY = 'forest_quiz_progress_v2';
const QUIZ_BEST_SCORES_STORAGE_KEY = 'forest_quiz_best_scores_v2';

function chunkQuestions(items: QuizQuestion[], size: number): QuizQuestion[][] {
  const result: QuizQuestion[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

function clampLevelIndex(index: number, total: number) {
  if (!Number.isFinite(index)) return 0;
  if (index < 0) return 0;
  if (index > total - 1) return Math.max(0, total - 1);
  return index;
}

export default function QuizScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();

  const isSmall = height < 780;
  const isVerySmall = height < 700;
  const isNarrow = width < 360;

  const levels = useMemo(() => chunkQuestions(quizQuestions, QUESTIONS_PER_LEVEL), []);

  const [levelIndex, setLevelIndex] = useState(0);
  const [stage, setStage] = useState<QuizStage>('start');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [hasSavedRun, setHasSavedRun] = useState(false);
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(16)).current;
  const scaleAnim = useRef(new Animated.Value(0.98)).current;

  const currentLevelQuestions = levels[levelIndex] ?? [];
  const questionsCount = currentLevelQuestions.length;
  const currentQuestion = currentLevelQuestions[questionIndex];
  const isLastQuestion = questionIndex === questionsCount - 1;

  const bestScoreForCurrentLevel = bestScores[String(levelIndex)] ?? 0;
  const passedLevel = score >= Math.ceil(Math.max(1, questionsCount) / 2);

  const resultTitle = passedLevel
    ? 'Great job!\nYou did really well!'
    : 'Next time the result will\nbe better!';

  const gnomeWidth = isVerySmall ? 170 : isSmall ? 205 : 245;
  const gnomeHeight = isVerySmall ? 235 : isSmall ? 285 : 335;

  const resultImageWidth = isVerySmall ? 165 : isSmall ? 190 : 225;
  const resultImageHeight = isVerySmall ? 215 : isSmall ? 250 : 295;

  const titleSize = isVerySmall ? 20 : isSmall ? 22 : 24;
  const scoreSize = isVerySmall ? 18 : isSmall ? 22 : 28;
  const answerHeight = isVerySmall ? 46 : isSmall ? 50 : 54;
  const bottomButtonHeight = isVerySmall ? 46 : isSmall ? 50 : 54;
  const questionMinHeight = isVerySmall ? 88 : isSmall ? 96 : 108;
  const buttonTextSize = isVerySmall ? 16 : 18;

  const bottomSafePad = Math.max(insets.bottom + 88, isVerySmall ? 104 : 116);

  const runAppearAnimation = useCallback(() => {
    fadeAnim.setValue(0);
    translateAnim.setValue(16);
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

  const resetToLevelStart = useCallback(() => {
    setStage('start');
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setHasSavedRun(false);
  }, []);

  const saveLevel = useCallback(async (nextLevelIndex: number) => {
    try {
      await AsyncStorage.setItem(QUIZ_LEVEL_STORAGE_KEY, String(nextLevelIndex));
    } catch {}
  }, []);

  const saveProgress = useCallback(
    async (payload: SavedQuizProgress | null) => {
      try {
        if (!payload) {
          await AsyncStorage.removeItem(QUIZ_PROGRESS_STORAGE_KEY);
          return;
        }

        await AsyncStorage.setItem(QUIZ_PROGRESS_STORAGE_KEY, JSON.stringify(payload));
      } catch {}
    },
    []
  );

  const loadBestScores = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(QUIZ_BEST_SCORES_STORAGE_KEY);
      if (!raw) return {};

      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as Record<string, number>;
      }

      return {};
    } catch {
      return {};
    }
  }, []);

  const updateBestScore = useCallback(
    async (targetLevelIndex: number, nextScore: number) => {
      const key = String(targetLevelIndex);
      const previousBest = bestScores[key] ?? 0;
      if (nextScore <= previousBest) return;

      const updated = {
        ...bestScores,
        [key]: nextScore,
      };

      setBestScores(updated);

      try {
        await AsyncStorage.setItem(QUIZ_BEST_SCORES_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    },
    [bestScores]
  );

  const loadSavedData = useCallback(async () => {
    try {
      const [savedLevelRaw, savedProgressRaw, bestRaw] = await Promise.all([
        AsyncStorage.getItem(QUIZ_LEVEL_STORAGE_KEY),
        AsyncStorage.getItem(QUIZ_PROGRESS_STORAGE_KEY),
        AsyncStorage.getItem(QUIZ_BEST_SCORES_STORAGE_KEY),
      ]);

      const parsedLevel = savedLevelRaw ? Number(savedLevelRaw) : 0;
      const safeLevel = clampLevelIndex(parsedLevel, levels.length);

      let parsedBestScores: Record<string, number> = {};
      if (bestRaw) {
        try {
          const bestParsed = JSON.parse(bestRaw);
          if (typeof bestParsed === 'object' && bestParsed !== null) {
            parsedBestScores = bestParsed;
          }
        } catch {}
      }
      setBestScores(parsedBestScores);

      if (savedProgressRaw) {
        try {
          const progress = JSON.parse(savedProgressRaw) as SavedQuizProgress;
          const safeProgressLevel = clampLevelIndex(progress.levelIndex, levels.length);
          const safeQuestions = levels[safeProgressLevel] ?? [];
          const safeQuestionIndex =
            safeQuestions.length > 0
              ? Math.min(Math.max(progress.questionIndex ?? 0, 0), safeQuestions.length - 1)
              : 0;

          const safeStage: QuizStage =
            progress.stage === 'question' || progress.stage === 'result' || progress.stage === 'start'
              ? progress.stage
              : 'start';

          setLevelIndex(safeProgressLevel);
          setStage(safeStage);
          setQuestionIndex(safeQuestionIndex);
          setSelectedAnswer(progress.selectedAnswer ?? null);
          setScore(Number.isFinite(progress.score) ? progress.score : 0);
          setHasSavedRun(safeStage === 'question');
          setIsReady(true);
          return;
        } catch {}
      }

      setLevelIndex(safeLevel);
      resetToLevelStart();
      setIsReady(true);
    } catch {
      setLevelIndex(0);
      resetToLevelStart();
      setIsReady(true);
    }
  }, [levels, resetToLevelStart]);

  useEffect(() => {
    loadSavedData();
  }, [loadSavedData]);

  useFocusEffect(
    useCallback(() => {
      if (isReady) {
        runAppearAnimation();
      }
    }, [isReady, runAppearAnimation])
  );

  useEffect(() => {
    if (!isReady) return;
    runAppearAnimation();
  }, [isReady, stage, questionIndex, levelIndex, runAppearAnimation]);

  useEffect(() => {
    if (!isReady) return;

    if (stage === 'question') {
      saveProgress({
        levelIndex,
        stage,
        questionIndex,
        score,
        selectedAnswer,
      });
      return;
    }

    if (stage === 'start' || stage === 'result') {
      saveProgress(null);
    }
  }, [isReady, levelIndex, questionIndex, score, selectedAnswer, stage, saveProgress]);

  const handleStart = useCallback(() => {
    setStage('question');
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setScore(0);
    setHasSavedRun(false);
  }, []);

  const handleContinueSaved = useCallback(() => {
    setStage('question');
  }, []);

  const handleSelectAnswer = useCallback(
    (answer: string) => {
      if (selectedAnswer || !currentQuestion) return;

      setSelectedAnswer(answer);

      if (answer === currentQuestion.correctAnswer) {
        setScore(prev => prev + 1);
      }
    },
    [currentQuestion, selectedAnswer]
  );

  const handleNext = useCallback(async () => {
    if (!selectedAnswer) return;

    if (isLastQuestion) {
      const finalScore =
        selectedAnswer === currentQuestion?.correctAnswer ? score : score;

      setStage('result');
      setHasSavedRun(false);
      await updateBestScore(levelIndex, finalScore);
      return;
    }

    setQuestionIndex(prev => prev + 1);
    setSelectedAnswer(null);
  }, [currentQuestion?.correctAnswer, isLastQuestion, levelIndex, score, selectedAnswer, updateBestScore]);

  const handleRestartLevel = useCallback(async () => {
    resetToLevelStart();
    await saveProgress(null);
  }, [resetToLevelStart, saveProgress]);

  const handleNextLevel = useCallback(async () => {
    const nextIndex = levelIndex < levels.length - 1 ? levelIndex + 1 : levelIndex;
    setLevelIndex(nextIndex);
    await saveLevel(nextIndex);
    resetToLevelStart();
    await saveProgress(null);
  }, [levelIndex, levels.length, resetToLevelStart, saveLevel, saveProgress]);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        message: `I completed level ${levelIndex + 1} with score ${score}/${questionsCount}!`,
      });
    } catch {}
  }, [levelIndex, questionsCount, score]);

  const getAnswerButtonStyle = useCallback(
    (answer: string) => {
      if (!selectedAnswer || !currentQuestion) {
        return styles.answerButton;
      }

      if (answer === currentQuestion.correctAnswer) {
        return [styles.answerButton, styles.correctAnswerButton];
      }

      if (answer === selectedAnswer && answer !== currentQuestion.correctAnswer) {
        return [styles.answerButton, styles.wrongAnswerButton];
      }

      return [styles.answerButton, styles.inactiveAnswerButton];
    },
    [currentQuestion, selectedAnswer]
  );

  const progressPercent = questionsCount > 0 ? ((questionIndex + 1) / questionsCount) * 100 : 0;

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
            paddingTop: insets.top + 14,
            paddingHorizontal: isVerySmall ? 14 : 18,
          },
        ]}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
          >
            <Text style={styles.iconText}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => navigation.navigate('Settings')}
            activeOpacity={0.85}
          >
            <Text style={styles.settingsText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }, { scale: scaleAnim }],
          }}
        >
          {stage === 'start' && (
            <View
              style={[
                styles.startWrap,
                {
                  paddingBottom: bottomSafePad,
                },
              ]}
            >
              <Text
                style={[
                  styles.startText,
                  {
                    fontSize: titleSize,
                    lineHeight: isVerySmall ? 27 : 30,
                    marginTop: isVerySmall ? 8 : 22,
                  },
                ]}
              >
                The quiz will help you decide{'\n'}what you may or may not know!
              </Text>

              <Text style={styles.levelBadge}>Level {levelIndex + 1}</Text>

              <Text style={styles.bestScoreText}>
                Best score: {bestScoreForCurrentLevel}/{questionsCount}
              </Text>

              <Image
                source={require('../assets/images/gnome_lantern.png')}
                style={{
                  width: gnomeWidth,
                  height: gnomeHeight,
                  marginTop: isVerySmall ? 16 : 22,
                  marginBottom: isVerySmall ? 14 : 22,
                }}
                resizeMode="contain"
              />

              {hasSavedRun ? (
                <>
                  <TouchableOpacity
                    style={[styles.bottomButton, { height: bottomButtonHeight }]}
                    activeOpacity={0.85}
                    onPress={handleContinueSaved}
                  >
                    <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize }]}>
                      Continue Quiz
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.secondaryButton, { height: bottomButtonHeight }]}
                    activeOpacity={0.85}
                    onPress={handleStart}
                  >
                    <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize - 1 }]}>
                      Start Again
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[styles.bottomButton, { height: bottomButtonHeight }]}
                  activeOpacity={0.85}
                  onPress={handleStart}
                >
                  <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize }]}>
                    Start Level {levelIndex + 1}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {stage === 'question' && currentQuestion && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: bottomSafePad,
              }}
            >
              <View style={styles.questionWrap}>
                <Text
                  style={[
                    styles.scoreText,
                    {
                      fontSize: isVerySmall ? 18 : 22,
                      marginTop: isVerySmall ? 2 : 8,
                    },
                  ]}
                >
                  Score: {score}
                </Text>

                <Text
                  style={[
                    styles.levelText,
                    {
                      fontSize: isVerySmall ? 12 : 14,
                    },
                  ]}
                >
                  Level {levelIndex + 1} • Question {questionIndex + 1}/{questionsCount}
                </Text>

                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${Math.min(progressPercent, 100)}%` },
                    ]}
                  />
                  <Text style={styles.progressText}>
                    {questionIndex + 1}/{questionsCount}
                  </Text>
                </View>

                <View
                  style={[
                    styles.questionCard,
                    {
                      minHeight: questionMinHeight,
                      paddingHorizontal: isVerySmall ? 14 : 22,
                      paddingVertical: isVerySmall ? 16 : 22,
                      marginTop: isVerySmall ? 10 : 12,
                      marginBottom: isVerySmall ? 16 : 22,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.questionText,
                      {
                        fontSize: isVerySmall ? 14 : isSmall ? 16 : 18,
                        lineHeight: isVerySmall ? 20 : isSmall ? 22 : 24,
                      },
                    ]}
                  >
                    {currentQuestion.question}
                  </Text>
                </View>

                <View
                  style={[
                    styles.answersWrap,
                    {
                      gap: isVerySmall ? 10 : 12,
                      marginBottom: isVerySmall ? 16 : 24,
                    },
                  ]}
                >
                  {currentQuestion.answers.map(answer => (
                    <TouchableOpacity
                      key={answer}
                      style={[getAnswerButtonStyle(answer), { height: answerHeight }]}
                      activeOpacity={0.85}
                      onPress={() => handleSelectAnswer(answer)}
                    >
                      <Text
                        style={[
                          styles.answerText,
                          {
                            fontSize: isVerySmall ? 13 : isNarrow ? 14 : 15,
                          },
                        ]}
                      >
                        {answer}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  style={[
                    styles.bottomButton,
                    { height: bottomButtonHeight },
                    !selectedAnswer && styles.disabledButton,
                  ]}
                  activeOpacity={0.85}
                  onPress={handleNext}
                  disabled={!selectedAnswer}
                >
                  <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize }]}>
                    {isLastQuestion ? 'Finish Level' : 'Next'}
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
                paddingBottom: bottomSafePad,
              }}
            >
              <View style={styles.resultWrap}>
                <Text
                  style={[
                    styles.resultTitle,
                    {
                      fontSize: titleSize,
                      lineHeight: isVerySmall ? 27 : 30,
                      marginTop: isVerySmall ? 4 : 16,
                    },
                  ]}
                >
                  {resultTitle}
                </Text>

                <Text
                  style={[
                    styles.resultScore,
                    {
                      fontSize: scoreSize,
                      marginTop: isVerySmall ? 14 : 18,
                    },
                  ]}
                >
                  Score: {score}/{questionsCount}
                </Text>

                <Text
                  style={[
                    styles.levelText,
                    {
                      fontSize: isVerySmall ? 12 : 14,
                    },
                  ]}
                >
                  Level {levelIndex + 1} completed
                </Text>

                <Text style={styles.bestScoreText}>
                  Best score: {Math.max(bestScoreForCurrentLevel, score)}/{questionsCount}
                </Text>

                <Image
                  source={require('../assets/images/gnome_lantern.png')}
                  style={{
                    width: resultImageWidth,
                    height: resultImageHeight,
                    marginTop: isVerySmall ? 12 : 18,
                    marginBottom: isVerySmall ? 8 : 14,
                  }}
                  resizeMode="contain"
                />

                <View style={styles.resultButtonsWrap}>
                  <TouchableOpacity
                    style={[styles.bottomButton, styles.shareButton, { height: bottomButtonHeight }]}
                    activeOpacity={0.85}
                    onPress={handleShare}
                  >
                    <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize }]}>Share</Text>
                    <Text style={styles.shareIcon}>↗</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.bottomButton, { height: bottomButtonHeight }]}
                    activeOpacity={0.85}
                    onPress={handleRestartLevel}
                  >
                    <Text style={[styles.bottomButtonText, { fontSize: buttonTextSize }]}>Restart</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.bottomButton, { height: bottomButtonHeight }]}
                    activeOpacity={0.85}
                    onPress={handleNextLevel}
                  >
                    <Text style={[styles.bottomButtonText, { fontSize: isVerySmall ? 15 : buttonTextSize }]}>
                      {levelIndex < levels.length - 1 ? 'Next Level' : 'Stay on Final Level'}
                    </Text>
                  </TouchableOpacity>
                </View>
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
    backgroundColor: 'rgba(0,0,0,0.28)',
  },

  screen: {
    flex: 1,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#6B3E1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 169, 0.28)',
  },

  iconText: {
    color: '#FFF8E8',
    fontSize: 24,
    fontWeight: '900',
    marginTop: -2,
  },

  settingsText: {
    fontSize: 18,
  },

  startWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  questionWrap: {
    flex: 1,
    alignItems: 'center',
  },

  resultWrap: {
    flexGrow: 1,
    alignItems: 'center',
  },

  startText: {
    color: '#D8EE3B',
    fontWeight: '900',
    textAlign: 'center',
  },

  levelBadge: {
    marginTop: 12,
    color: '#F5F7F0',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },

  bestScoreText: {
    marginTop: 8,
    color: '#E7E7D5',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },

  scoreText: {
    color: '#D8EE3B',
    fontWeight: '900',
  },

  levelText: {
    color: '#E7E7D5',
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 12,
    textAlign: 'center',
  },

  progressBarBg: {
    width: '100%',
    height: 18,
    borderRadius: 10,
    backgroundColor: '#E7D5B2',
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(96, 58, 20, 0.35)',
  },

  progressBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#769B2D',
    borderRadius: 10,
  },

  progressText: {
    alignSelf: 'center',
    color: '#5A3719',
    fontSize: 10,
    fontWeight: '800',
  },

  questionCard: {
    width: '100%',
    borderRadius: 26,
    backgroundColor: 'rgba(109, 58, 24, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  questionText: {
    color: '#FFF9E9',
    fontWeight: '500',
    textAlign: 'center',
  },

  answersWrap: {
    width: '100%',
  },

  answerButton: {
    borderRadius: 27,
    backgroundColor: '#415038',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  correctAnswerButton: {
    backgroundColor: '#4C7A2F',
  },

  wrongAnswerButton: {
    backgroundColor: '#6A3D2B',
  },

  inactiveAnswerButton: {
    opacity: 0.75,
  },

  answerText: {
    color: '#F6F7EF',
    fontWeight: '700',
    textAlign: 'center',
  },

  bottomButton: {
    width: '100%',
    borderRadius: 27,
    backgroundColor: '#4B7A39',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
  },

  secondaryButton: {
    width: '100%',
    borderRadius: 27,
    backgroundColor: 'rgba(109, 58, 24, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 14,
  },

  bottomButtonText: {
    color: '#F5F7F0',
    fontWeight: '800',
    textAlign: 'center',
  },

  disabledButton: {
    opacity: 0.55,
  },

  resultTitle: {
    color: '#D8EE3B',
    fontWeight: '900',
    textAlign: 'center',
  },

  resultScore: {
    color: '#D8EE3B',
    fontWeight: '900',
    textAlign: 'center',
  },

  resultButtonsWrap: {
    width: '100%',
    marginTop: 'auto',
  },

  shareButton: {
    flexDirection: 'row',
    gap: 8,
  },

  shareIcon: {
    color: '#F5F7F0',
    fontSize: 18,
    fontWeight: '800',
  },
});