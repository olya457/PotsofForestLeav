import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  ScrollView,
  useWindowDimensions,
  Image,
  Share,
  Modal,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type TaskItem = {
  id: string;
  title: string;
  leaves: number;
  text: string;
};

type ActiveTask = TaskItem & {
  done: boolean;
  opened: boolean;
};

const TASKS_PER_LEVEL = 3;

const dailyTips = [
  'Every task you finish grows another leaf in your forest 🌿',
  'Even the smallest task can grow into something big',
  'One completed task today makes your forest a little stronger',
  'Your forest grows quietly with every small step you take',
  'Small daily actions slowly turn into great forests',
  'Each leaf in your forest represents a promise you kept',
  'Every task you finish is another seed planted for the future',
  'Progress is like a forest — it grows slowly but surely',
  'Your forest grows stronger every time you choose to act',
  'The gnome smiles every time you complete a task',
  'Great forests are built from many tiny leaves',
  'One task at a time is all it takes to grow a forest',
  'Every little win today becomes a stronger tree tomorrow',
  'A calm mind and a small task can grow great progress',
  'One leaf today, a whole forest tomorrow 🌳',
  'Consistency is the sunlight that helps your forest grow',
  'Even tiny steps can grow into something magical',
  'Your daily efforts slowly turn into a beautiful forest',
  'Another task completed, another leaf joins your tree',
  'Every task you complete makes your forest a little greener',
  'Progress grows best when you nurture it every day',
  'The forest rewards those who keep moving forward',
  'Every leaf in your forest tells a story of progress',
  'Your habits are the roots that grow a strong forest',
  'Every focused moment helps your forest expand',
  'Little victories today will grow into big achievements',
  'Stay patient — even forests take time to grow',
  'Your forest grows with every small promise you keep',
  'Each task is another step deeper into the forest',
  'Keep going — your forest is already growing beautifully 🌿',
];

const allTasks: TaskItem[] = [
  {
    id: '1',
    title: 'Drink a glass of water',
    leaves: 3,
    text: 'Drink one full glass of water to help your body stay hydrated and energized. A simple habit that improves focus and overall well-being.',
  },
  {
    id: '2',
    title: 'Take a 5 minute walk',
    leaves: 5,
    text: 'Step outside or walk around for five minutes. Moving your body and getting fresh air can refresh your mind and improve concentration.',
  },
  {
    id: '3',
    title: 'Clean your desk',
    leaves: 6,
    text: 'Take a few minutes to tidy your workspace. Remove unnecessary items and organize what you need so your desk feels clean and ready for work.',
  },
  {
    id: '4',
    title: 'Stretch for 5 minutes',
    leaves: 5,
    text: 'Do a short stretching session to relax your body, reduce tension, and improve flexibility after sitting or working for a long time.',
  },
  {
    id: '5',
    title: 'Read 5 pages of a book',
    leaves: 6,
    text: 'Spend a few calm minutes reading five pages. It helps you slow down, focus, and build a steady reading habit.',
  },
  {
    id: '6',
    title: 'Write down 3 tasks for today',
    leaves: 4,
    text: 'Create a short and clear task list for the day. Writing down your priorities helps reduce stress and keeps your mind organized.',
  },
  {
    id: '7',
    title: 'Organize one small space',
    leaves: 7,
    text: 'Pick one drawer, shelf, or corner and put it in order. A small organizing step can make your environment feel lighter and calmer.',
  },
  {
    id: '8',
    title: 'Avoid social media for 30 minutes',
    leaves: 7,
    text: 'Take a short break from notifications and feeds. This gives your brain time to rest and helps you stay more present in what you are doing.',
  },
  {
    id: '9',
    title: 'Take a deep breathing break (3 minutes)',
    leaves: 4,
    text: 'Pause for three minutes and focus on slow, deep breaths. This can reduce tension and help you feel more centered.',
  },
  {
    id: '10',
    title: 'Write one idea in your notes',
    leaves: 4,
    text: 'Capture one thought, idea, or plan in your notes. A small written idea can grow into something useful later.',
  },
  {
    id: '11',
    title: 'Complete a small task you postponed',
    leaves: 8,
    text: 'Choose one small thing you have delayed and finish it now. Completing even one postponed task brings relief and momentum.',
  },
  {
    id: '12',
    title: 'Drink two glasses of water',
    leaves: 4,
    text: 'Give yourself a hydration boost by drinking two glasses of water during the day.',
  },
  {
    id: '13',
    title: 'Go outside for fresh air',
    leaves: 5,
    text: 'Spend a few minutes outdoors to reset your mind, breathe deeply, and step away from routine.',
  },
  {
    id: '14',
    title: 'Write a short journal entry',
    leaves: 6,
    text: 'Write a few lines about your day, your thoughts, or how you feel. It helps reflect and release mental clutter.',
  },
  {
    id: '15',
    title: 'Clean up your digital files',
    leaves: 7,
    text: 'Delete or sort a few files on your phone or computer so your digital space feels more organized.',
  },
  {
    id: '16',
    title: 'Focus on one task for 15 minutes',
    leaves: 8,
    text: 'Choose one task and give it your full attention for fifteen minutes without switching focus.',
  },
  {
    id: '17',
    title: 'Review your goals for the week',
    leaves: 7,
    text: 'Look over your weekly goals and remind yourself what matters most right now.',
  },
  {
    id: '18',
    title: 'Do a 10 minute tidy up',
    leaves: 6,
    text: 'Set a timer and clean or organize your space for ten minutes. Small effort, visible result.',
  },
  {
    id: '19',
    title: 'Finish something you started earlier',
    leaves: 9,
    text: 'Return to something unfinished and bring it to completion. Finishing creates a strong sense of progress.',
  },
  {
    id: '20',
    title: 'Take a 10 minute break without screens',
    leaves: 6,
    text: 'Rest your eyes and mind by stepping away from devices for ten minutes.',
  },
  {
    id: '21',
    title: 'Plan tomorrow’s tasks',
    leaves: 7,
    text: 'Write a simple plan for tomorrow so you can start the next day with more clarity.',
  },
  {
    id: '22',
    title: 'Write down one thing you learned today',
    leaves: 5,
    text: 'Notice one useful thing you discovered today and write it down.',
  },
  {
    id: '23',
    title: 'Do a quick posture check and stretch',
    leaves: 4,
    text: 'Check how you are sitting or standing, then do a small stretch to release tension.',
  },
  {
    id: '24',
    title: 'Organize your task list',
    leaves: 6,
    text: 'Review your current tasks and sort them by priority, urgency, or simplicity.',
  },
  {
    id: '25',
    title: 'Drink water and take a short walk',
    leaves: 6,
    text: 'Combine hydration and movement with a glass of water and a short walk.',
  },
  {
    id: '26',
    title: 'Spend 10 minutes reading',
    leaves: 7,
    text: 'Read for ten focused minutes to slow down and strengthen your attention.',
  },
  {
    id: '27',
    title: 'Clean your inbox for 10 minutes',
    leaves: 7,
    text: 'Archive, delete, or reply to messages for ten minutes to reduce digital clutter.',
  },
  {
    id: '28',
    title: 'Do one task you’ve been avoiding',
    leaves: 10,
    text: 'Choose one avoided task and take action on it now. Starting is often the hardest part.',
  },
  {
    id: '29',
    title: 'Practice deep breathing for 5 minutes',
    leaves: 5,
    text: 'Spend five minutes breathing slowly and intentionally to relax your body and mind.',
  },
  {
    id: '30',
    title: 'Declutter one small drawer',
    leaves: 8,
    text: 'Pick one drawer and clear out what you no longer need. Small decluttering feels satisfying.',
  },
  {
    id: '31',
    title: 'Focus without distractions for 20 minutes',
    leaves: 10,
    text: 'Turn away from distractions and work on one thing with full attention for twenty minutes.',
  },
  {
    id: '32',
    title: 'Write a simple to-do list for tomorrow',
    leaves: 6,
    text: 'Prepare a short list for tomorrow to make your next day feel lighter and clearer.',
  },
  {
    id: '33',
    title: 'Do a short 5 minute exercise',
    leaves: 6,
    text: 'Move your body for five minutes with any simple exercise you enjoy.',
  },
  {
    id: '34',
    title: 'Reflect on one positive moment today',
    leaves: 4,
    text: 'Pause and remember one good moment from today, even if it was small.',
  },
  {
    id: '35',
    title: 'Organize your workspace',
    leaves: 8,
    text: 'Arrange your work area so it feels neat, clear, and easier to use.',
  },
  {
    id: '36',
    title: 'Read something educational for 10 minutes',
    leaves: 7,
    text: 'Spend ten minutes learning something useful or interesting.',
  },
  {
    id: '37',
    title: 'Step away from screens for 10 minutes',
    leaves: 5,
    text: 'Take a short break from screens and give your attention a moment to reset.',
  },
  {
    id: '38',
    title: 'Write down a new idea or goal',
    leaves: 5,
    text: 'Capture one new idea, dream, or goal that came to mind today.',
  },
  {
    id: '39',
    title: 'Drink water and stretch',
    leaves: 4,
    text: 'Refresh your body with water and a brief stretch break.',
  },
  {
    id: '40',
    title: 'Do a 15 minute focused work session',
    leaves: 9,
    text: 'Choose one task and work on it with full focus for fifteen minutes.',
  },
  {
    id: '41',
    title: 'Learn something new for 10 minutes',
    leaves: 7,
    text: 'Use ten minutes to explore a new idea, fact, or useful skill.',
  },
  {
    id: '42',
    title: 'Tidy up your room for 10 minutes',
    leaves: 7,
    text: 'Spend ten minutes improving your room so it feels more calm and comfortable.',
  },
  {
    id: '43',
    title: 'Plan your next small goal',
    leaves: 6,
    text: 'Think of one realistic next step and write it down as your next goal.',
  },
  {
    id: '44',
    title: 'Take a mindful breathing pause',
    leaves: 4,
    text: 'Pause for a moment, breathe slowly, and notice how your body feels.',
  },
  {
    id: '45',
    title: "Write down one thing you're grateful for",
    leaves: 4,
    text: 'Notice one thing you appreciate today and write it down.',
  },
  {
    id: '46',
    title: 'Complete a small personal task',
    leaves: 7,
    text: 'Finish one personal responsibility that has been waiting for your attention.',
  },
  {
    id: '47',
    title: 'Avoid distractions for 20 minutes',
    leaves: 9,
    text: 'Give yourself twenty minutes of focused time with no unnecessary interruptions.',
  },
  {
    id: '48',
    title: 'Reflect on your progress today',
    leaves: 5,
    text: 'Look back on what you managed to do today and notice your effort.',
  },
  {
    id: '49',
    title: 'Review your task list',
    leaves: 4,
    text: 'Check your list, update it, and make your next action clearer.',
  },
  {
    id: '50',
    title: 'Complete one meaningful task',
    leaves: 10,
    text: 'Choose one task that matters and finish it fully today.',
  },
];

function getTasksForLevel(level: number): ActiveTask[] {
  const startIndex = ((level - 1) * TASKS_PER_LEVEL) % allTasks.length;
  const selected: ActiveTask[] = [];

  for (let i = 0; i < TASKS_PER_LEVEL; i += 1) {
    const task = allTasks[(startIndex + i) % allTasks.length];
    selected.push({
      ...task,
      done: false,
      opened: false,
    });
  }

  return selected;
}

export default function MenuScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isVerySmall = height < 700;
  const isSmall = height < 780;

  const [level, setLevel] = useState(1);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [tasks, setTasks] = useState<ActiveTask[]>(() => getTasksForLevel(1));
  const [totalLeaves, setTotalLeaves] = useState(0);

  const completedCount = useMemo(() => tasks.filter(task => task.done).length, [tasks]);

  const completedLeaves = useMemo(
    () => tasks.filter(task => task.done).reduce((sum, task) => sum + task.leaves, 0),
    [tasks]
  );

  const totalLevelLeaves = useMemo(
    () => tasks.reduce((sum, task) => sum + task.leaves, 0),
    [tasks]
  );

  const progressPercent = useMemo(
    () => (completedCount / TASKS_PER_LEVEL) * 100,
    [completedCount]
  );

  const leavesProgressPercent = useMemo(() => {
    if (totalLevelLeaves === 0) return 0;
    return (completedLeaves / totalLevelLeaves) * 100;
  }, [completedLeaves, totalLevelLeaves]);

  const cardPad = isVerySmall ? 12 : 14;
  const titleSize = isVerySmall ? 11 : 12;
  const descSize = isVerySmall ? 10 : 11;
  const tipTextSize = isVerySmall ? 13 : 14;
  const levelTitleSize = isVerySmall ? 20 : 22;
  const mainButtonHeight = isVerySmall ? 36 : 40;
  const levelImageSize = isVerySmall ? 52 : 58;
  const modalMaxWidth = Math.min(width - 40, 320);

  const animateLayout = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };

  const handleToggleTaskOpen = useCallback((taskId: string) => {
    animateLayout();
    setTasks(prev =>
      prev.map(task =>
        task.id === taskId ? { ...task, opened: !task.opened } : task
      )
    );
  }, []);

  const handleCompleteTask = useCallback((taskId: string) => {
    animateLayout();

    let shouldOpenModal = false;
    let leavesDelta = 0;

    setTasks(prev => {
      const updated = prev.map(task => {
        if (task.id !== taskId) return task;

        const nextDone = !task.done;
        leavesDelta = nextDone ? task.leaves : -task.leaves;

        return {
          ...task,
          done: nextDone,
        };
      });

      const nextCompleted = updated.filter(task => task.done).length;
      shouldOpenModal = nextCompleted === TASKS_PER_LEVEL;

      return updated;
    });

    if (leavesDelta !== 0) {
      setTotalLeaves(prev => Math.max(0, prev + leavesDelta));
    }

    if (!showLevelModal) {
      setTimeout(() => {
        setTasks(current => {
          const nextCompleted = current.filter(task => task.done).length;
          if (nextCompleted === TASKS_PER_LEVEL) {
            setShowLevelModal(true);
          }
          return current;
        });
      }, 180);
    }
  }, [showLevelModal]);

  const handleShareTip = useCallback(async () => {
    try {
      await Share.share({
        message: dailyTips[tipIndex],
      });
    } catch {}
  }, [tipIndex]);

  const handleShareLevel = useCallback(async () => {
    try {
      await Share.share({
        message: `I completed all ${TASKS_PER_LEVEL} daily tasks and reached level ${level + 1}!`,
      });
    } catch {}
  }, [level]);

  const handleNextFact = useCallback(() => {
    setTipIndex(prev => (prev + 1) % dailyTips.length);
  }, []);

  const handleRefreshTasks = useCallback(() => {
    animateLayout();
    setTasks(getTasksForLevel(level + 1));
    setTipIndex(prev => (prev + 1) % dailyTips.length);
  }, [level]);

  const handleConfirmNewLevel = useCallback(() => {
    const nextLevel = level + 1;
    setLevel(nextLevel);
    setShowLevelModal(false);
    setTipIndex(prev => (prev + 1) % dailyTips.length);
    setTasks(getTasksForLevel(nextLevel));
  }, [level]);

  return (
    <ImageBackground
      source={require('../assets/images/loading_for_background.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 18,
          paddingBottom: Math.max(insets.bottom + 110, 130),
          paddingHorizontal: isVerySmall ? 14 : 18,
        }}
      >
        <View style={styles.topBar}>
          <View style={styles.headerInfo}>
            <Text style={[styles.headerTitle, { fontSize: isVerySmall ? 18 : 20 }]}>
              Forest Tasks
            </Text>
            <Text style={styles.headerSubtitle}>Level {level} • {totalLeaves} leaves</Text>
          </View>

          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
            activeOpacity={0.85}
          >
            <Text style={styles.settingsText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.summaryCard, { padding: cardPad }]}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeLabel}>Completed</Text>
              <Text style={styles.summaryBadgeValue}>
                {completedCount}/{TASKS_PER_LEVEL}
              </Text>
            </View>

            <View style={styles.summaryBadge}>
              <Text style={styles.summaryBadgeLabel}>Leaves</Text>
              <Text style={styles.summaryBadgeValue}>{completedLeaves}/{totalLevelLeaves}</Text>
            </View>
          </View>

          <Text style={styles.progressCaption}>Task progress</Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(progressPercent, 100)}%` },
              ]}
            />
            <Text style={styles.progressText}>{completedCount}/{TASKS_PER_LEVEL}</Text>
          </View>

          <Text style={[styles.progressCaption, { marginTop: 10 }]}>Leaves progress</Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.leavesProgressFill,
                { width: `${Math.min(leavesProgressPercent, 100)}%` },
              ]}
            />
            <Text style={styles.progressText}>{completedLeaves}/{totalLevelLeaves}</Text>
          </View>
        </View>

        <View style={[styles.tasksCard, { padding: cardPad }]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardLabel}>Daily tasks</Text>

            <TouchableOpacity
              style={styles.refreshMiniButton}
              activeOpacity={0.85}
              onPress={handleRefreshTasks}
            >
              <Text style={styles.refreshMiniButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>

          {tasks.map(task => (
            <View key={task.id} style={styles.taskItem}>
              <View style={styles.taskRow}>
                <View style={styles.taskTitleWrap}>
                  <Text style={[styles.taskTitle, { fontSize: titleSize }]} numberOfLines={2}>
                    {task.title}
                  </Text>
                  <Text style={styles.taskLeaves}>+{task.leaves} leaves</Text>
                </View>

                <TouchableOpacity
                  style={[styles.taskDot, task.done && styles.taskDotDone]}
                  onPress={() => handleCompleteTask(task.id)}
                  activeOpacity={0.85}
                >
                  {task.done ? <Text style={styles.taskDotCheck}>✓</Text> : null}
                </TouchableOpacity>
              </View>

              {task.opened && (
                <Text style={[styles.taskText, { fontSize: descSize }]}>
                  {task.text}
                </Text>
              )}

              <View style={styles.taskButtonsRow}>
                <TouchableOpacity
                  style={[styles.taskActionButton, styles.taskOpenButton]}
                  onPress={() => handleToggleTaskOpen(task.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.taskActionButtonText}>
                    {task.opened ? 'Hide' : 'Open'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.taskActionButton,
                    task.done ? styles.taskUndoButton : styles.taskDoneButton,
                  ]}
                  onPress={() => handleCompleteTask(task.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.taskActionButtonText}>
                    {task.done ? 'Undo' : 'Done'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.tipCard, { padding: cardPad }]}>
          <Text style={styles.cardLabel}>Daily fact</Text>

          <Text style={[styles.tipText, { fontSize: tipTextSize }]}>
            {dailyTips[tipIndex]}
          </Text>

          <View style={styles.tipButtonsRow}>
            <TouchableOpacity
              style={[styles.shareButton, styles.tipHalfButton, { height: mainButtonHeight }]}
              activeOpacity={0.85}
              onPress={handleShareTip}
            >
              <Text style={styles.shareButtonText}>Share</Text>
              <Text style={styles.shareIcon}>↗</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.shareButton, styles.tipHalfButton, { height: mainButtonHeight }]}
              activeOpacity={0.85}
              onPress={handleNextFact}
            >
              <Text style={styles.shareButtonText}>Next fact</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.levelCard, { padding: cardPad }]}>
          <Text style={[styles.levelTitle, { fontSize: levelTitleSize }]}>LvL {level}</Text>

          <View style={styles.levelRow}>
            <Image
              source={require('../assets/images/growth_pot.png')}
              style={{
                width: levelImageSize,
                height: levelImageSize,
                marginRight: 12,
              }}
              resizeMode="contain"
            />

            <View style={styles.levelRight}>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min(progressPercent, 100)}%` },
                  ]}
                />
                <Text style={styles.progressText}>{completedCount}/{TASKS_PER_LEVEL}</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.upgradeButton,
                  completedCount < TASKS_PER_LEVEL && styles.disabledButton,
                ]}
                onPress={() => {
                  if (completedCount === TASKS_PER_LEVEL) {
                    setShowLevelModal(true);
                  }
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.upgradeButtonText}>
                  {completedCount === TASKS_PER_LEVEL ? 'Upgrade' : 'Complete all tasks'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={showLevelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLevelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <ImageBackground
            source={require('../assets/images/loading_for_background.png')}
            resizeMode="cover"
            style={[styles.modalCard, { maxWidth: modalMaxWidth, minHeight: isSmall ? 470 : 520 }]}
            imageStyle={styles.modalBgImage}
          >
            <View style={styles.modalDark} />

            <Text style={[styles.modalTitle, { fontSize: isVerySmall ? 20 : 22 }]}>
              You have opened{'\n'}a new level!
            </Text>

            <Text style={styles.modalSubtitle}>
              Great job. You completed all daily tasks and grew your forest even more.
            </Text>

            <Image
              source={require('../assets/images/gnome_lantern.png')}
              style={{
                width: isVerySmall ? 170 : 210,
                height: isVerySmall ? 210 : 250,
                alignSelf: 'center',
                marginBottom: 12,
              }}
              resizeMode="contain"
            />

            <TouchableOpacity
              style={styles.modalShareButton}
              activeOpacity={0.85}
              onPress={handleShareLevel}
            >
              <Text style={styles.modalShareText}>Share</Text>
              <Text style={styles.modalShareIcon}>↗</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalOkButton}
              activeOpacity={0.85}
              onPress={handleConfirmNewLevel}
            >
              <Text style={styles.modalOkText}>Open next level</Text>
            </TouchableOpacity>
          </ImageBackground>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 16, 5, 0.2)',
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  headerInfo: {
    flex: 1,
    paddingRight: 12,
  },

  headerTitle: {
    color: '#F7F6EE',
    fontWeight: '900',
  },

  headerSubtitle: {
    color: 'rgba(255, 237, 205, 0.78)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },

  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#6B3E1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 169, 0.28)',
  },

  settingsText: {
    fontSize: 18,
  },

  summaryCard: {
    backgroundColor: 'rgba(73, 55, 21, 0.95)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.16)',
    marginBottom: 12,
  },

  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },

  summaryBadge: {
    flex: 1,
    backgroundColor: 'rgba(216, 183, 125, 0.18)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 224, 169, 0.10)',
  },

  summaryBadgeLabel: {
    color: 'rgba(255, 237, 205, 0.72)',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },

  summaryBadgeValue: {
    color: '#F7F6EE',
    fontSize: 16,
    fontWeight: '900',
  },

  progressCaption: {
    color: 'rgba(255, 237, 205, 0.68)',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 6,
  },

  tasksCard: {
    backgroundColor: 'rgba(109, 58, 24, 0.96)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
  },

  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },

  cardLabel: {
    color: 'rgba(255, 237, 205, 0.62)',
    fontSize: 10,
    fontWeight: '500',
  },

  refreshMiniButton: {
    minWidth: 74,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#4A6E2D',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },

  refreshMiniButtonText: {
    color: '#F4F6EA',
    fontSize: 11,
    fontWeight: '800',
  },

  taskItem: {
    backgroundColor: '#D7B07A',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },

  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },

  taskTitleWrap: {
    flex: 1,
    paddingRight: 10,
  },

  taskTitle: {
    color: '#54331A',
    fontWeight: '800',
  },

  taskLeaves: {
    color: '#6A4322',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },

  taskDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F3EFE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },

  taskDotDone: {
    backgroundColor: '#D9F235',
  },

  taskDotCheck: {
    color: '#33421B',
    fontSize: 12,
    fontWeight: '900',
  },

  taskText: {
    marginTop: 9,
    color: '#5B3C20',
    lineHeight: 15,
    fontWeight: '500',
  },

  taskButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },

  taskActionButton: {
    flex: 1,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  taskOpenButton: {
    backgroundColor: '#3F6F27',
  },

  taskDoneButton: {
    backgroundColor: '#4F5E36',
  },

  taskUndoButton: {
    backgroundColor: '#7A5A31',
  },

  taskActionButtonText: {
    color: '#F4F6EA',
    fontSize: 12,
    fontWeight: '800',
  },

  tipCard: {
    backgroundColor: 'rgba(103, 56, 23, 0.96)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 213, 153, 0.18)',
    marginTop: 12,
  },

  tipText: {
    color: '#FFF9E9',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 12,
  },

  tipButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },

  tipHalfButton: {
    flex: 1,
  },

  shareButton: {
    borderRadius: 20,
    backgroundColor: '#3E7328',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  shareButtonText: {
    color: '#F6F7EF',
    fontSize: 14,
    fontWeight: '800',
  },

  shareIcon: {
    color: '#F6F7EF',
    fontSize: 16,
    fontWeight: '700',
  },

  levelCard: {
    backgroundColor: '#D8B77D',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(92, 56, 20, 0.2)',
    marginTop: 12,
  },

  levelTitle: {
    color: '#5A3719',
    fontWeight: '900',
    marginBottom: 10,
  },

  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  levelRight: {
    flex: 1,
  },

  progressBarBg: {
    height: 18,
    borderRadius: 10,
    backgroundColor: '#E7D5B2',
    overflow: 'hidden',
    justifyContent: 'center',
    marginBottom: 10,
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

  leavesProgressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#4E8B33',
    borderRadius: 10,
  },

  progressText: {
    alignSelf: 'center',
    color: '#5A3719',
    fontSize: 10,
    fontWeight: '800',
  },

  upgradeButton: {
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3C4A2D',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },

  upgradeButtonText: {
    color: '#F7F6EE',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },

  disabledButton: {
    opacity: 0.55,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  modalCard: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 18,
  },

  modalBgImage: {
    borderRadius: 30,
  },

  modalDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.33)',
  },

  modalTitle: {
    color: '#D8EE3B',
    lineHeight: 30,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 26,
    marginBottom: 6,
  },

  modalSubtitle: {
    color: '#FFF8E8',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 6,
    paddingHorizontal: 10,
  },

  modalShareButton: {
    height: 42,
    borderRadius: 21,
    backgroundColor: '#3E7328',
    borderWidth: 1,
    borderColor: 'rgba(188, 226, 107, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },

  modalShareText: {
    color: '#F6F7EF',
    fontSize: 15,
    fontWeight: '800',
  },

  modalShareIcon: {
    color: '#F6F7EF',
    fontSize: 16,
    fontWeight: '700',
  },

  modalOkButton: {
    height: 44,
    borderRadius: 22,
    backgroundColor: '#496E2A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalOkText: {
    color: '#F6F7EF',
    fontSize: 16,
    fontWeight: '800',
  },
});