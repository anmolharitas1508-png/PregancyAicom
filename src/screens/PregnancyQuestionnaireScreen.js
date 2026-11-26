import React, {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  CalendarDays,
  Check,
  HeartPulse,
  Minus,
  Plus,
  Ruler,
  Scale,
  Sparkles,
} from 'lucide-react-native';
import AnimatedReanimated, {
  Easing,
  ZoomIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';
import CalendarDatePicker from '../components/CalendarDatePicker';
import {colors} from '../theme/colors';
import {useHealthData} from '../state/HealthDataContext';
import {formatDate} from '../utils/healthDates';
import {
  createInitialPregnancyQuestionnaireAnswers,
  getHeightInCm,
  pregnancyQuestionnaireQuestions,
  togglePregnancySymptom,
  validatePregnancyQuestion,
} from '../utils/pregnancyQuestionnaire';

const getQuestionIcon = question => {
  if (question.id === 'dateOfBirth' || question.id === 'dueDate') {
    return CalendarDays;
  }
  if (question.id === 'height') return Ruler;
  if (question.id === 'weight') return Scale;
  if (question.id === 'pregnancyWeek') return Baby;
  if (
    question.id.includes('symptom') ||
    question.id.includes('health') ||
    question.id.includes('doctor') ||
    question.id.includes('medication')
  ) {
    return HeartPulse;
  }
  return Sparkles;
};

const getOptionIcon = (questionId, option) => {
  const lower = String(option).toLowerCase();
  if (questionId === 'dateOfBirth' || lower.includes('test')) return CalendarDays;
  if (lower.includes('yes')) return Check;
  if (lower.includes('no') || lower.includes('prefer')) return HeartPulse;
  if (lower.includes('twin') || lower.includes('baby')) return Baby;
  if (lower.includes('first') || lower.includes('trimester')) return Sparkles;
  return HeartPulse;
};

// Question transition tuning. Kept short so the flow feels fast.
const QUESTION_EXIT_MS = 150;
const QUESTION_ENTER_MS = 240;
const QUESTION_SLIDE_DISTANCE = 28;
const PROGRESS_MS = 380;
const OPTION_ENTER_MS = 240;
const OPTION_STAGGER_MS = 40;
const OPTION_RISE_DISTANCE = 12;
const EASE_OUT = Easing.out(Easing.cubic);
const EASE_IN = Easing.in(Easing.quad);

const OPTION_IDLE_BACKGROUND = '#FFFDFE';
const OPTION_IDLE_BORDER = '#F0E7ED';

// Subtle fade + slide-up entrance, staggered by option position.
const createOptionEntering = index => {
  const delay = index * OPTION_STAGGER_MS;
  return () => {
    'worklet';
    return {
      initialValues: {
        opacity: 0,
        transform: [{translateY: OPTION_RISE_DISTANCE}],
      },
      animations: {
        opacity: withDelay(
          delay,
          withTiming(1, {duration: OPTION_ENTER_MS, easing: EASE_OUT}),
        ),
        transform: [
          {
            translateY: withDelay(
              delay,
              withTiming(0, {duration: OPTION_ENTER_MS, easing: EASE_OUT}),
            ),
          },
        ],
      },
    };
  };
};

const OnboardingOption = memo(
  ({option, index, selected, onSelect, accessibilityRole, questionId}) => {
    const scale = useSharedValue(1);
    const selection = useSharedValue(selected ? 1 : 0);
    const OptionIcon = getOptionIcon(questionId, option);

    useEffect(() => {
      selection.value = withTiming(selected ? 1 : 0, {duration: 180});
    }, [selected, selection]);

    const surfaceStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(
        selection.value,
        [0, 1],
        [OPTION_IDLE_BACKGROUND, colors.palePink],
      ),
      borderColor: interpolateColor(
        selection.value,
        [0, 1],
        [OPTION_IDLE_BORDER, colors.pink],
      ),
      transform: [{scale: scale.value}],
    }));

    const handlePressIn = () => {
      scale.value = withTiming(0.97, {duration: 90});
    };
    const handlePressOut = () => {
      scale.value = withSpring(1, {damping: 14, stiffness: 260});
    };

    return (
      // The entering animation lives on its own wrapper so it never fights
      // with the press-scale transform on the inner surface.
      <AnimatedReanimated.View entering={createOptionEntering(index)}>
        <TouchableOpacity
          accessibilityRole={accessibilityRole}
          accessibilityState={{
            selected,
            checked: accessibilityRole === 'checkbox' ? selected : undefined,
          }}
          onPress={() => onSelect(questionId, option)}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}>
          <AnimatedReanimated.View style={[styles.option, surfaceStyle]}>
            <View
              style={[
                styles.optionIconWrap,
                selected && styles.optionIconSelected,
              ]}>
              <OptionIcon
                size={18}
                color={selected ? colors.surface : colors.pink}
                strokeWidth={2}
              />
            </View>
            <Text
              style={[styles.optionText, selected && styles.selectedOptionText]}>
              {option}
            </Text>
            {accessibilityRole === 'checkbox' ? (
              <View
                style={[styles.checkbox, selected && styles.checkboxSelected]}>
                {selected ? (
                  <AnimatedReanimated.View entering={ZoomIn.duration(160)}>
                    <Check size={15} color={colors.surface} />
                  </AnimatedReanimated.View>
                ) : null}
              </View>
            ) : (
              <View style={[styles.radio, selected && styles.radioSelected]}>
                {selected ? (
                  <AnimatedReanimated.View entering={ZoomIn.duration(160)}>
                    <Check size={13} color={colors.surface} strokeWidth={3} />
                  </AnimatedReanimated.View>
                ) : null}
              </View>
            )}
          </AnimatedReanimated.View>
        </TouchableOpacity>
      </AnimatedReanimated.View>
    );
  },
);

const PregnancyQuestionnaireScreen = ({navigation, route}) => {
  const {
    healthData,
    hydrated,
    savePregnancyQuestionnaireDraft,
    savePregnancyQuestionnaire,
  } = useHealthData();
  const resumeDraftRef = useRef();
  if (resumeDraftRef.current === undefined) {
    const savedDraft = healthData.pregnancyQuestionnaireDraft;
    const routeEmail = route.params?.email?.trim().toLowerCase();
    const savedEmail = savedDraft?.account?.email?.trim().toLowerCase();
    resumeDraftRef.current =
      routeEmail && savedEmail && routeEmail !== savedEmail ? null : savedDraft;
  }
  const resumeDraft = resumeDraftRef.current;
  const [answers, setAnswers] = useState(() => {
    const initialAnswers = createInitialPregnancyQuestionnaireAnswers();
    const draftAnswers = resumeDraft?.answers || {};
    const restoredAnswers = {...initialAnswers};
    Object.keys(initialAnswers).forEach(key => {
      if (typeof initialAnswers[key] === 'string') {
        if (typeof draftAnswers[key] === 'string') {
          restoredAnswers[key] = draftAnswers[key];
        }
      }
    });
    if (draftAnswers.heightUnit === 'cm' || draftAnswers.heightUnit === 'ft') {
      restoredAnswers.heightUnit = draftAnswers.heightUnit;
    }
    if (
      draftAnswers.pregnancyWeek === null ||
      draftAnswers.pregnancyWeek === 'notSure' ||
      (Number.isInteger(draftAnswers.pregnancyWeek) &&
        draftAnswers.pregnancyWeek >= 1 &&
        draftAnswers.pregnancyWeek <= 42)
    ) {
      restoredAnswers.pregnancyWeek = draftAnswers.pregnancyWeek;
    }
    if (
      Number.isInteger(draftAnswers.pregnancyDays) &&
      draftAnswers.pregnancyDays >= 0 &&
      draftAnswers.pregnancyDays <= 6
    ) {
      restoredAnswers.pregnancyDays = draftAnswers.pregnancyDays;
    }
    const savedSymptoms = Array.isArray(draftAnswers.symptoms)
      ? draftAnswers.symptoms.filter(symptom =>
          pregnancyQuestionnaireQuestions
            .find(item => item.id === 'symptoms')
            .options.includes(symptom),
        )
      : initialAnswers.symptoms;
    restoredAnswers.symptoms = savedSymptoms.includes('No Symptoms')
      ? ['No Symptoms']
      : savedSymptoms;
    return {
      ...restoredAnswers,
      termsAccepted:
        typeof draftAnswers.termsAccepted === 'boolean'
          ? draftAnswers.termsAccepted
          : typeof route.params?.termsAccepted === 'boolean'
          ? route.params.termsAccepted
          : healthData.termsAccepted,
      healthDataConsent:
        typeof draftAnswers.healthDataConsent === 'boolean'
          ? draftAnswers.healthDataConsent
          : typeof route.params?.healthDataConsent === 'boolean'
          ? route.params.healthDataConsent
          : healthData.healthDataConsent,
    };
  });
  const initialQuestionIndex =
    Number.isInteger(resumeDraft?.questionIndex) &&
    resumeDraft.questionIndex >= 0 &&
    resumeDraft.questionIndex < pregnancyQuestionnaireQuestions.length
      ? resumeDraft.questionIndex
      : 0;
  const [questionIndex, setQuestionIndex] = useState(initialQuestionIndex);
  const [account] = useState(() => ({
    name:
      route.params?.name ||
      resumeDraft?.account?.name ||
      healthData.displayName ||
      '',
    email:
      route.params?.email ||
      resumeDraft?.account?.email ||
      healthData.accountEmail ||
      '',
  }));
  const [questionError, setQuestionError] = useState('');
  const [termsError, setTermsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const questionScrollRef = useRef(null);
  // Question card animation state lives on the UI thread. The card is never
  // remounted; only its content changes while it is fully transparent.
  const contentOpacity = useSharedValue(0);
  const contentTranslateX = useSharedValue(QUESTION_SLIDE_DISTANCE / 2);
  const progressValue = useSharedValue(
    (initialQuestionIndex + 1) / pregnancyQuestionnaireQuestions.length,
  );
  // 1 = forward (slide left), -1 = back (slide right).
  const transitionDirection = useRef(1);
  // A ref (not state) so locking does not re-render or dim the footer.
  const transitionLock = useRef(false);
  const savingLock = useRef(false);
  const homeNavigationLock = useRef(false);
  const mountedRef = useRef(true);
  const saveDraftRef = useRef(savePregnancyQuestionnaireDraft);
  saveDraftRef.current = savePregnancyQuestionnaireDraft;
  const question = pregnancyQuestionnaireQuestions[questionIndex];
  const isLastQuestion =
    questionIndex === pregnancyQuestionnaireQuestions.length - 1;
  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%`,
  }));
  const questionContentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{translateX: contentTranslateX.value}],
  }));
  const currentQuestionError = validatePregnancyQuestion(question.id, answers);
  const hasCurrentAnswer =
    question.type === 'height'
      ? Boolean(
          answers.heightCm || answers.heightFeet || answers.heightInches,
        )
      : question.type === 'weight'
      ? Boolean(answers.weightKg)
      : question.type === 'multiple'
      ? answers.symptoms.length > 0
      : question.id === 'pregnancyWeek'
      ? answers.pregnancyWeek !== null
      : Boolean(answers[question.id]);
  const visibleQuestionError =
    questionError || (hasCurrentAnswer ? currentQuestionError : '');
  const releaseTransitionLock = useCallback(() => {
    transitionLock.current = false;
  }, []);

  // Runs after the new question is committed but before it is painted. The
  // content is still transparent here, so we can reposition it on the
  // incoming side and animate it in without any visible jump.
  useLayoutEffect(() => {
    const direction = transitionDirection.current;
    contentTranslateX.value = direction * QUESTION_SLIDE_DISTANCE;
    contentOpacity.value = withTiming(1, {
      duration: QUESTION_ENTER_MS,
      easing: EASE_OUT,
    });
    contentTranslateX.value = withTiming(
      0,
      {duration: QUESTION_ENTER_MS, easing: EASE_OUT},
      () => {
        scheduleOnRN(releaseTransitionLock);
      },
    );
    progressValue.value = withTiming(
      (questionIndex + 1) / pregnancyQuestionnaireQuestions.length,
      {duration: PROGRESS_MS, easing: EASE_OUT},
    );
  }, [
    contentOpacity,
    contentTranslateX,
    progressValue,
    questionIndex,
    releaseTransitionLock,
  ]);

  useEffect(() => {
    if (!hydrated || healthData.pregnancyQuestionnaireCompleted || saving) {
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      saveDraftRef.current(answers, questionIndex, account).catch(error => {
        if (active) {
          setSaveError(
            error instanceof Error
              ? `Could not save your progress. ${error.message}`
              : 'Could not save your progress. Please continue and retry.',
          );
        }
      });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    account,
    answers,
    healthData.pregnancyQuestionnaireCompleted,
    hydrated,
    questionIndex,
    saving,
  ]);

  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  const navigateHome = useCallback(() => {
    if (homeNavigationLock.current) {
      return;
    }
    homeNavigationLock.current = true;
    navigation.reset({
      index: 0,
      routes: [{
        name: 'Home',
        params: {
          userType: 'pregnant',
          name: account.name,
          email: account.email,
        },
      }],
    });
  }, [account.email, account.name, navigation]);

  useEffect(() => {
    if (healthData.pregnancyQuestionnaireCompleted) {
      navigateHome();
    }
  }, [healthData.pregnancyQuestionnaireCompleted, navigateHome]);

  // Stable (setters only) so memoized options don't re-render on every
  // parent render, e.g. when the draft autosave updates the context.
  const updateAnswer = useCallback((key, value) => {
    setAnswers(current => ({...current, [key]: value}));
    setQuestionError('');
    setSaveError('');
    if (key === 'termsAccepted') {
      setTermsError('');
    }
  }, []);

  const selectSingleOption = useCallback(
    (questionId, option) => updateAnswer(questionId, option),
    [updateAnswer],
  );

  const toggleSymptomOption = useCallback((_questionId, option) => {
    setAnswers(current => ({
      ...current,
      symptoms: togglePregnancySymptom(current.symptoms, option),
    }));
    setQuestionError('');
    setSaveError('');
  }, []);

  // Called on the JS thread once the outgoing question is fully transparent.
  const swapQuestion = (nextIndex, nextError) => {
    if (!mountedRef.current) {
      return;
    }
    questionScrollRef.current?.scrollTo({x: 0, y: 0, animated: false});
    setQuestionError(nextError);
    setQuestionIndex(nextIndex);
  };

  const transitionTo = (nextIndex, nextError = '') => {
    if (
      transitionLock.current ||
      nextIndex < 0 ||
      nextIndex >= pregnancyQuestionnaireQuestions.length
    ) {
      return;
    }
    if (nextIndex === questionIndex) {
      setQuestionError(nextError);
      return;
    }
    transitionLock.current = true;
    Keyboard.dismiss();
    const direction = nextIndex > questionIndex ? 1 : -1;
    transitionDirection.current = direction;
    contentOpacity.value = withTiming(0, {
      duration: QUESTION_EXIT_MS,
      easing: EASE_IN,
    });
    contentTranslateX.value = withTiming(
      -direction * QUESTION_SLIDE_DISTANCE,
      {duration: QUESTION_EXIT_MS, easing: EASE_IN},
      finished => {
        if (finished) {
          scheduleOnRN(swapQuestion, nextIndex, nextError);
        } else {
          scheduleOnRN(releaseTransitionLock);
        }
      },
    );
  };

  const handleBack = () => {
    if (transitionLock.current || savingLock.current) {
      return;
    }
    if (questionIndex === 0) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.replace('Login', {userType: 'pregnant'});
      }
      return;
    }
    transitionTo(questionIndex - 1);
  };

  // Android hardware back follows the same path as the on-screen back arrow:
  // previous question, or leave the questionnaire from the first one.
  const handleBackRef = useRef(handleBack);
  handleBackRef.current = handleBack;
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!navigation.isFocused()) {
          return false;
        }
        handleBackRef.current();
        return true;
      },
    );
    return () => subscription.remove();
  }, [navigation]);

  const handleContinue = () => {
    if (transitionLock.current || savingLock.current) {
      return;
    }
    const error = validatePregnancyQuestion(question.id, answers);
    if (error) {
      setQuestionError(error);
      return;
    }
    transitionTo(questionIndex + 1);
  };

  const handleSkip = () => {
    if (transitionLock.current || savingLock.current) {
      return;
    }
    const clearedValue =
      question.id === 'pregnancyWeek'
        ? {pregnancyWeek: null, pregnancyDays: 0}
        : question.id === 'symptoms'
        ? {symptoms: []}
        : {[question.id]: ''};
    const nextAnswers = {...answers, ...clearedValue};
    setAnswers(nextAnswers);
    setQuestionError('');
    if (isLastQuestion) {
      handleCompleteProfile(nextAnswers);
      return;
    }
    transitionTo(questionIndex + 1);
  };

  const changeHeightUnit = nextUnit => {
    if (nextUnit === answers.heightUnit) {
      return;
    }
    const heightCm = getHeightInCm(answers);
    if (nextUnit === 'ft' && heightCm !== null) {
      const totalInches = Math.round(heightCm / 2.54);
      updateAnswer('heightFeet', String(Math.floor(totalInches / 12)));
      updateAnswer('heightInches', String(totalInches % 12));
    } else if (nextUnit === 'cm' && heightCm !== null) {
      updateAnswer('heightCm', String(Math.round(heightCm * 10) / 10));
    }
    updateAnswer('heightUnit', nextUnit);
  };

  const handleCompleteProfile = async (answersToSave = answers) => {
    if (savingLock.current) {
      return;
    }
    navigateHome();
    const firstInvalidIndex = pregnancyQuestionnaireQuestions.findIndex(
      item => validatePregnancyQuestion(item.id, answersToSave),
    );
    if (firstInvalidIndex !== -1) {
      transitionTo(
        firstInvalidIndex,
        validatePregnancyQuestion(
          pregnancyQuestionnaireQuestions[firstInvalidIndex].id,
          answersToSave,
        ),
      );
      return;
    }
    if (!answersToSave.termsAccepted) {
      setTermsError(
        'Please accept the Terms of Use and Privacy Policy to continue.',
      );
      return;
    }
    if (!hydrated) {
      setSaveError('Please wait while your profile data loads, then try again.');
      return;
    }

    savingLock.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const normalizedAnswers = {
        ...answersToSave,
        heightCm: getHeightInCm(answersToSave),
        weightKg: Number(answersToSave.weightKg),
      };
      await savePregnancyQuestionnaire(normalizedAnswers, account);
      if (mountedRef.current) {
        navigateHome();
      }
    } catch (error) {
      if (mountedRef.current) {
        setSaveError(
          error instanceof Error
            ? error.message
            : 'Could not save your profile. Please try again.',
        );
      }
    } finally {
      savingLock.current = false;
      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const renderSingleChoice = () => (
    <View style={styles.options}>
      {question.options.map((option, index) => {
        const selected = answers[question.id] === option;
        return (
          <OnboardingOption
            // Scoped to the question so every question's options mount
            // fresh (and animate in), even when labels like "Yes" repeat.
            key={`${question.id}:${option}`}
            index={index}
            option={option}
            selected={selected}
            onSelect={selectSingleOption}
            accessibilityRole="radio"
            questionId={question.id}
          />
        );
      })}
      {question.id === 'healthConditions' &&
      answers.healthConditions === 'Yes' ? (
        <TextInput
          accessibilityLabel="Please specify your health condition"
          multiline
          onChangeText={value => updateAnswer('healthConditionDetails', value)}
          placeholder="Please specify your health condition."
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.optionalDetailsInput]}
          textAlignVertical="top"
          value={answers.healthConditionDetails}
        />
      ) : null}
      {question.id === 'medications' && answers.medications === 'Yes' ? (
        <TextInput
          accessibilityLabel="Please mention your medications"
          multiline
          onChangeText={value => updateAnswer('medicationDetails', value)}
          placeholder="Please mention your medications."
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.optionalDetailsInput]}
          textAlignVertical="top"
          value={answers.medicationDetails}
        />
      ) : null}
      {question.id === 'foodAllergies' && answers.foodAllergies === 'Yes' ? (
        <TextInput
          accessibilityLabel="Please specify your food allergies"
          multiline
          onChangeText={value => updateAnswer('allergyDetails', value)}
          placeholder="Please specify your food allergies."
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.optionalDetailsInput]}
          textAlignVertical="top"
          value={answers.allergyDetails}
        />
      ) : null}
    </View>
  );

  const renderHeightInput = () => (
    <>
      <View style={styles.unitToggle}>
        {[
          {key: 'cm', title: 'Centimetres'},
          {key: 'ft', title: 'Feet & inches'},
        ].map(unit => {
          const selected = answers.heightUnit === unit.key;
          return (
            <TouchableOpacity
              key={unit.key}
              accessibilityRole="radio"
              accessibilityState={{selected}}
              onPress={() => changeHeightUnit(unit.key)}
              style={[styles.unitOption, selected && styles.unitSelected]}>
              <Text
                style={[
                  styles.unitOptionText,
                  selected && styles.unitSelectedText,
                ]}>
                {unit.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {answers.heightUnit === 'cm' ? (
        <View style={styles.inputWithUnit}>
          <TextInput
            accessibilityLabel="Height in centimetres"
            keyboardType="decimal-pad"
            onChangeText={value => updateAnswer('heightCm', value)}
            placeholder="e.g. 165"
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.unitInput]}
            value={answers.heightCm}
          />
          <Text style={styles.inputUnit}>cm</Text>
        </View>
      ) : (
        <View style={styles.heightImperialRow}>
          <View style={styles.inputWithUnit}>
            <TextInput
              accessibilityLabel="Height in feet"
              keyboardType="number-pad"
              onChangeText={value =>
                updateAnswer('heightFeet', value.replace(/\D/g, ''))
              }
              placeholder="5"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.unitInput]}
              value={answers.heightFeet}
            />
            <Text style={styles.inputUnit}>ft</Text>
          </View>
          <View style={styles.inputWithUnit}>
            <TextInput
              accessibilityLabel="Additional height in inches"
              keyboardType="number-pad"
              onChangeText={value =>
                updateAnswer('heightInches', value.replace(/\D/g, ''))
              }
              placeholder="4"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.unitInput]}
              value={answers.heightInches}
            />
            <Text style={styles.inputUnit}>in</Text>
          </View>
        </View>
      )}
    </>
  );

  const renderPregnancyWeek = () => {
    const week = answers.pregnancyWeek;
    const selectedWeek = typeof week === 'number' ? week : null;
    const updateWeek = amount => {
      const currentWeek = selectedWeek || 1;
      updateAnswer(
        'pregnancyWeek',
        selectedWeek === null
          ? 1
          : Math.min(42, Math.max(1, currentWeek + amount)),
      );
    };

    return (
      <View style={styles.weekCard}>
        <View style={styles.weekStepper}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Previous pregnancy week"
            accessibilityState={{disabled: selectedWeek === null || selectedWeek <= 1}}
            disabled={selectedWeek === null || selectedWeek <= 1}
            onPress={() => updateWeek(-1)}
            style={[
              styles.stepperButton,
              (selectedWeek === null || selectedWeek <= 1) &&
                styles.stepperButtonDisabled,
            ]}>
            <Minus size={20} color={colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              selectedWeek ? `Pregnancy week ${selectedWeek}` : 'Select pregnancy week'
            }
            onPress={() => {
              if (selectedWeek === null) {
                updateAnswer('pregnancyWeek', 1);
              }
            }}
            style={styles.weekValue}>
            <Text style={styles.weekNumber}>
              {week === 'notSure'
                ? 'Not sure'
                : selectedWeek === null
                ? '—'
                : selectedWeek}
            </Text>
            <Text style={styles.weekLabel}>
              {week === 'notSure'
                ? ''
                : selectedWeek === null
                ? 'Tap + to select'
                : 'weeks pregnant'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Next pregnancy week"
            accessibilityState={{disabled: selectedWeek === 42}}
            disabled={selectedWeek === 42}
            onPress={() => updateWeek(1)}
            style={[
              styles.stepperButton,
              selectedWeek === 42 && styles.stepperButtonDisabled,
            ]}>
            <Plus size={20} color={colors.ink} />
          </TouchableOpacity>
        </View>

        {selectedWeek !== null ? (
          <View style={styles.daysSection}>
            <Text style={styles.daysTitle}>Additional days</Text>
            <View style={styles.daysOptions}>
              {Array.from({length: 7}, (_, day) => {
                const selected = answers.pregnancyDays === day;
                return (
                  <TouchableOpacity
                    key={day}
                    accessibilityRole="radio"
                    accessibilityLabel={`${day} days`}
                    accessibilityState={{selected}}
                    onPress={() => updateAnswer('pregnancyDays', day)}
                    style={[
                      styles.dayOption,
                      selected && styles.dayOptionSelected,
                    ]}>
                    <Text
                      style={[
                        styles.dayOptionText,
                        selected && styles.dayOptionTextSelected,
                      ]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        <TouchableOpacity
          accessibilityRole="radio"
          accessibilityState={{selected: week === 'notSure'}}
          onPress={() => {
            updateAnswer('pregnancyWeek', 'notSure');
            updateAnswer('pregnancyDays', 0);
          }}
          style={[
            styles.notSureOption,
            week === 'notSure' && styles.selectedOption,
          ]}>
          <Text style={styles.optionText}>Not sure</Text>
          {week === 'notSure' ? <Check size={19} color={colors.pink} /> : null}
        </TouchableOpacity>
      </View>
    );
  };

  const renderSymptoms = () => (
    <View style={styles.options}>
      {question.options.map((option, index) => {
        const selected = answers.symptoms.includes(option);
        return (
          <OnboardingOption
            key={`${question.id}:${option}`}
            index={index}
            option={option}
            selected={selected}
            onSelect={toggleSymptomOption}
            accessibilityRole="checkbox"
            questionId={question.id}
          />
        );
      })}
    </View>
  );

  const renderQuestionInput = () => {
    if (question.type === 'date') {
      return (
        <CalendarDatePicker
          accessibilityLabel={
            question.id === 'dateOfBirth' ? 'Date of birth' : 'Expected due date'
          }
          maxDate={question.id === 'dateOfBirth' ? formatDate(new Date()) : null}
          onChangeText={value => updateAnswer(question.id, value)}
          style={styles.datePicker}
          value={answers[question.id]}
        />
      );
    }
    if (question.type === 'height') {
      return renderHeightInput();
    }
    if (question.type === 'weight') {
      return (
        <View style={styles.inputWithUnit}>
          <TextInput
            accessibilityLabel="Current weight in kilograms"
            keyboardType="decimal-pad"
            onChangeText={value => updateAnswer('weightKg', value)}
            placeholder="e.g. 62.5"
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.unitInput]}
            value={answers.weightKg}
          />
          <Text style={styles.inputUnit}>kg</Text>
        </View>
      );
    }
    if (question.type === 'pregnancyWeek') {
      return renderPregnancyWeek();
    }
    if (question.type === 'multiple') {
      return renderSymptoms();
    }
    return renderSingleChoice();
  };

  const changeHealthConsent = () =>
    updateAnswer('healthDataConsent', !answers.healthDataConsent);

  if (healthData.pregnancyQuestionnaireCompleted) {
    return <View style={styles.container} />;
  }

  // The transition lock is intentionally not part of this: dimming the button
  // on every step was the footer flicker. Taps during a transition are
  // ignored by transitionLock instead.
  const buttonDisabled =
    saving ||
    !hydrated ||
    (!question.optional && !hasCurrentAnswer) ||
    // DOB must be a valid date and 18+ before Continue is enabled.
    (question.id === 'dateOfBirth' && Boolean(currentQuestionError));

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoiding}>
        <View style={styles.header}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go to previous step"
            onPress={handleBack} 
            style={styles.backButton}>
            <ArrowLeft size={22} color={colors.ink} />
          </TouchableOpacity>
          <View style={styles.brandWrap}>
            <View style={styles.brandMark}>
              <Image
                accessibilityLabel="Pregnancy AI Companion logo"
                source={require('../assets/images/ic_launcher_round.png')}
                style={styles.brandLogo}
              />
            </View>
            <View>
              <Text style={styles.brand}>Pregnancy AI</Text>
              <Text style={styles.brandSubtitle}>Companion</Text>
            </View>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.stepRow}>
          <Text style={styles.questionCount}>
            Step {questionIndex + 1} of {pregnancyQuestionnaireQuestions.length}
          </Text>
          <Text style={styles.progressPercent}>
            {Math.round(((questionIndex + 1) / pregnancyQuestionnaireQuestions.length) * 100)}%
          </Text>
        </View>
        <View
          accessibilityLabel={`Questionnaire progress ${questionIndex + 1} of ${pregnancyQuestionnaireQuestions.length}`}
          style={styles.progressTrack}>
          <AnimatedReanimated.View
            style={[styles.progressFill, progressFillStyle]}
          />
        </View>

        <ScrollView
          ref={questionScrollRef}
          contentContainerStyle={styles.questionScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.questionContent}>
            {/* Same illustration for every question: kept static. */}
            <View style={styles.illustrationHero}>
              <View style={styles.heroGlow} />
              <Image
                accessibilityLabel="Pregnancy wellness illustration"
                source={require('../assets/images/pregnancy-mother-onboarding.png')}
                resizeMode="contain"
                style={styles.heroIllustration}
              />
            </View>

            {/* Persistent container (no key): content swaps while opacity is 0. */}
            <AnimatedReanimated.View style={questionContentStyle}>
            <View style={styles.questionCard}>
              <View style={styles.questionIconWrap}>
                {React.createElement(getQuestionIcon(question), {
                  size: 21,
                  color: colors.pink,
                  strokeWidth: 2,
                })}
              </View>
              <Text style={styles.category}>{question.category}</Text>
              <Text style={styles.title}>{question.title}</Text>
              {question.description ? (
                <Text style={styles.description}>{question.description}</Text>
              ) : null}
              <View style={styles.answerDivider} />
              {renderQuestionInput()}
              {visibleQuestionError &&
              (question.id === 'dateOfBirth' ||
                question.type === 'single' ||
                question.type === 'multiple') ? (
                <View accessibilityRole="alert" style={styles.dobErrorCard}>
                  <HeartPulse size={18} color={colors.pink} />
                  <Text style={styles.dobErrorText}>{visibleQuestionError}</Text>
                </View>
              ) : visibleQuestionError ? (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {visibleQuestionError}
                </Text>
              ) : null}
            </View>

            {isLastQuestion ? (
              <View style={styles.consentCard}>
                <View style={styles.consentRow}>
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{checked: answers.termsAccepted}}
                    onPress={() =>
                      updateAnswer('termsAccepted', !answers.termsAccepted)
                    }
                    style={styles.consentCheckboxButton}>
                    <View
                      style={[
                        styles.consentCheckbox,
                        answers.termsAccepted &&
                          styles.consentCheckboxSelected,
                      ]}>
                      {answers.termsAccepted ? (
                        <Check size={15} color={colors.surface} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.consentText}>
                    I agree to the{' '}
                    <Text
                      onPress={() => navigation.navigate('PrivacyPolicy')}
                      style={styles.linkText}>
                      Privacy Policy
                    </Text>{' '}
                    and{' '}
                    <Text
                      onPress={() => navigation.navigate('TermsOfService')}
                      style={styles.linkText}>
                      Terms of Use
                    </Text>
                    .
                  </Text>
                </View>
                {termsError ? (
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {termsError}
                  </Text>
                ) : null}

                <View style={[styles.consentRow, styles.optionalConsentRow]}>
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{checked: answers.healthDataConsent}}
                    onPress={changeHealthConsent}
                    style={styles.consentCheckboxButton}>
                    <View
                      style={[
                        styles.consentCheckbox,
                        answers.healthDataConsent &&
                          styles.consentCheckboxSelected,
                      ]}>
                      {answers.healthDataConsent ? (
                        <Check size={15} color={colors.surface} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                  <Text style={styles.consentText}>
                    I consent to using my health information to personalize the
                    app. This is optional.
                  </Text>
                </View>
              </View>
            ) : null}
            </AnimatedReanimated.View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {question.optional ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={saving || !hydrated}
              onPress={handleSkip}
              style={[
                styles.skipButton,
                (saving || !hydrated) && styles.buttonDisabled,
              ]}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{disabled: buttonDisabled}}
            disabled={buttonDisabled}
            onPress={isLastQuestion ? handleCompleteProfile : handleContinue}
            style={[
              styles.continueButton,
              question.optional && styles.optionalContinueButton,
              buttonDisabled && styles.buttonDisabled,
            ]}>
            {saving ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <View style={styles.continueContent}>
                <Text style={styles.continueText}>
                  {isLastQuestion ? 'Complete Profile' : 'Continue'}
                </Text>
                <ArrowRight size={19} color={colors.surface} strokeWidth={2.4} />
              </View>
            )}
          </TouchableOpacity>
        </View>
        {saveError ? (
          <Text accessibilityRole="alert" style={styles.saveError}>
            {saveError}
          </Text>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FC',
  },
  keyboardAvoiding: {
    flex: 1,
  },
  header: {
    minHeight: 68,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3DEE7',
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFEAF2',
  },
  brandLogo: {
    width: 38,
    height: 38,
    resizeMode: 'contain',
  },
  brand: {
    color: colors.pink,
    fontSize: 16,
    fontWeight: '800',
  },
  brandSubtitle: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '700',
    marginTop: -1,
  },
  headerSpacer: {
    width: 42,
  },
  stepRow: {
    marginHorizontal: 20,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionCount: {
    fontVariant: ['tabular-nums'],
    color: '#8C6374',
    fontSize: 13,
    fontWeight: '700',
  },
  progressPercent: {
    minWidth: 40,
    color: colors.pink,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    marginHorizontal: 20,
    marginTop: 2,
    borderRadius: 4,
    backgroundColor: '#F3DCE6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#EC6F9C',
  },
  questionScroll: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 14,
  },
  questionContent: {
    flex: 1,
  },
  illustrationHero: {
    height: 132,
    marginHorizontal: 28,
    marginBottom: -18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroGlow: {
    position: 'absolute',
    width: 150,
    height: 96,
    borderRadius: 75,
    backgroundColor: '#FBE1EC',
  },
  heroIllustration: {
    width: '100%',
    height: 125,
  },
  category: {
    color: colors.pink,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textAlign: 'center',
    textTransform: 'uppercase',
    marginTop: 8,
  },
  title: {
    color: colors.ink,
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 29,
    marginTop: 7,
    textAlign: 'center',
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
  answerDivider: {
    height: 1,
    backgroundColor: '#F5EAF0',
    marginVertical: 13,
  },
  questionCard: {
    marginTop: 0,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#F4DCE6',
    shadowColor: colors.ink,
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  questionIconWrap: {
    alignSelf: 'center',
    width: 40,
    height: 40,
    marginTop: -34,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F6',
    borderWidth: 1,
    borderColor: '#F2D5E1',
    shadowColor: '#D85A7F',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
    elevation: 3,
  },
  options: {
    gap: 9,
  },
  option: {
    minHeight: 58,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#F0E7ED',
    backgroundColor: '#FFFDFE',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#A55D77',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  selectedOption: {
    backgroundColor: colors.palePink,
    borderColor: colors.pink,
  },
  optionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    marginRight: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F6',
  },
  optionIconSelected: {
    backgroundColor: colors.pink,
  },
  optionText: {
    flex: 1,
    color: colors.ink,
    fontSize: 14,
    fontWeight: '650',
  },
  selectedOptionText: {
    color: '#7E2948',
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  radioSelected: {
    borderColor: colors.pink,
    backgroundColor: colors.pink,
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.pink,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  checkboxSelected: {
    borderColor: colors.pink,
    backgroundColor: colors.pink,
  },
  datePicker: {
    minHeight: 54,
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontSize: 15,
  },
  optionalDetailsInput: {
    minHeight: 82,
    paddingTop: 13,
  },
  unitToggle: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 13,
    backgroundColor: colors.background,
    marginBottom: 16,
  },
  unitOption: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  unitSelected: {
    backgroundColor: colors.palePink,
  },
  unitOptionText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  unitSelectedText: {
    color: colors.pink,
  },
  inputWithUnit: {
    justifyContent: 'center',
    flex: 1,
  },
  unitInput: {
    paddingRight: 48,
  },
  inputUnit: {
    position: 'absolute',
    right: 15,
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  heightImperialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  weekCard: {
    gap: 14,
  },
  weekStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  stepperButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.palePink,
  },
  stepperButtonDisabled: {
    opacity: 0.35,
  },
  weekValue: {
    alignItems: 'center',
    minWidth: 110,
  },
  weekNumber: {
    color: colors.pink,
    fontSize: 34,
    fontWeight: '800',
  },
  weekLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  daysSection: {
    gap: 9,
  },
  daysTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  daysOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  dayOption: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  dayOptionSelected: {
    backgroundColor: colors.pink,
  },
  dayOptionText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  dayOptionTextSelected: {
    color: colors.surface,
  },
  notSureOption: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: {
    color: '#B3261E',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  dobErrorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F6C6D6',
    backgroundColor: colors.palePink,
  },
  dobErrorText: {
    flex: 1,
    color: '#A8325A',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  consentCard: {
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  optionalConsentRow: {
    marginTop: 15,
  },
  consentCheckbox: {
    width: 21,
    height: 21,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentCheckboxButton: {
    marginRight: 11,
    marginTop: 1,
  },
  consentCheckboxSelected: {
    borderColor: colors.pink,
    backgroundColor: colors.pink,
  },
  consentText: {
    flex: 1,
    color: colors.ink,
    fontSize: 13,
    lineHeight: 19,
  },
  linkText: {
    color: colors.pink,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 10 : 12,
    borderTopWidth: 1,
    borderTopColor: '#F3E3EA',
    backgroundColor: '#FFF9FC',
  },
  skipButton: {
    minHeight: 54,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '600',
  },
  continueButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DF5A86',
    shadowColor: '#C84F78',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 5,
  },
  optionalContinueButton: {
    flex: 1,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  continueText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '800',
  },
  continueContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  saveError: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    color: '#B3261E',
    fontSize: 13,
    lineHeight: 19,
    backgroundColor: colors.surface,
  },
});

export default PregnancyQuestionnaireScreen;
