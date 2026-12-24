import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  CalendarDays,
  HeartPulse,
  Ruler,
  Scale,
  Sparkles,
  UserRound,
} from 'lucide-react-native';
import AnimatedReanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {SafeAreaView} from 'react-native-safe-area-context';
import WheelDatePicker from '../components/WheelDatePicker';
import MeasurementPicker from '../components/MeasurementPicker';
import OnboardingOption from '../components/onboarding/OnboardingOption';
import OnboardingChip from '../components/onboarding/OnboardingChip';
import {
  getOnboardingStatus,
  getOnboardingSteps,
  saveOnboardingAnswer,
} from '../services/api/onboardingService';
import {resolveNextStep} from '../utils/onboardingFlow';
import {useAuth} from '../state/AuthContext';
import {useHealthData} from '../state/HealthDataContext';
import {
  healthFieldsFromOnboardingAnswer,
  healthFieldsFromOnboardingSteps,
} from '../utils/onboardingHealthData';
import {useAppTheme} from '../state/ThemeContext';
import {
  getDateBounds,
  getInitialOnboardingAnswer,
  getMeasurementRulerUnits,
  isNameStep,
  nameAnswerOf,
  nameAnswerPayload,
  onboardingServerErrorMessage,
  validateNameAnswer,
  validateOnboardingAnswer,
} from '../utils/onboardingValidation';
import {
  compareYmd,
  parseYmd,
  resolveRange,
  todayYmd,
  toYmd,
} from '../utils/wheelDates';

const SUPPORTED_STEP_TYPES = [
  'single_select',
  'multi_select',
  'date',
  'date_choice',
  'measurement',
];

const isSupportedStep = step =>
  SUPPORTED_STEP_TYPES.includes(step?.type) || isNameStep(step);

const unsupportedStepMessage = step =>
  `Unsupported step type: "${step?.type}"`;

// Ids of the questions the server says are answered (or skipped).
const answeredIdsOf = steps =>
  new Set(steps.filter(item => item.answered).map(item => item.id));

// Asks before a changed answer deletes other saved answers (e.g. switching
// to Father removes height and activity). Resolves true to go ahead.
const confirmRemovedAnswers = titles =>
  new Promise(resolve => {
    Alert.alert(
      'Change this answer?',
      `This will remove your saved ${
        titles.length === 1 ? 'answer' : 'answers'
      } for:\n\n${titles.map(title => `• ${title}`).join('\n')}`,
      [
        {text: 'Cancel', style: 'cancel', onPress: () => resolve(false)},
        {text: 'Continue', style: 'destructive', onPress: () => resolve(true)},
      ],
      {cancelable: true, onDismiss: () => resolve(false)},
    );
  });

// Same transition feel as the original questionnaire.
const QUESTION_ENTER_MS = 240;
const QUESTION_SLIDE_DISTANCE = 28;
const PROGRESS_MS = 380;
const EASE_OUT = Easing.out(Easing.cubic);

const createQuestionEntering = direction => () => {
  'worklet';
  return {
    initialValues: {
      opacity: 0,
      transform: [{translateX: direction * QUESTION_SLIDE_DISTANCE}],
    },
    animations: {
      opacity: withTiming(1, {duration: QUESTION_ENTER_MS, easing: EASE_OUT}),
      transform: [
        {
          translateX: withTiming(0, {
            duration: QUESTION_ENTER_MS,
            easing: EASE_OUT,
          }),
        },
      ],
    },
  };
};

// Wheel picker settings for a date question. A "date" step with an age
// limit (or about birth) is a date of birth; date_choice uses "future" for a
// due date and "past_recent" for the last period.
const dateVariantOf = (step, kind) => {
  if (step?.type === 'date_choice') {
    return /due/i.test(String(kind || '')) ? 'future' : 'past_recent';
  }
  const input = step?.input || {};
  const validation = step?.validation || {};
  const hasAgeLimit = [input.min_age, input.max_age, validation.min_age, validation.max_age]
    .some(Number.isFinite);
  return hasAgeLimit || /birth|dob/i.test(String(step?.id || '')) ? 'dob' : 'general';
};

const DATE_LABELS = {
  dob: 'Your birthday',
  future: 'Your due date',
  past_recent: 'First day of your last period',
  general: 'Selected date',
};

// The server's own messages for dates outside the allowed range.
const dateRangeMessages = step => {
  const messages = step?.validation?.messages || {};
  const text = value => (typeof value === 'string' ? value : undefined);
  return {
    beforeMin:
      text(messages.min_date) || text(messages.max_age) || text(messages.range),
    afterMax:
      text(messages.max_date) || text(messages.min_age) || text(messages.range),
  };
};

// Server limits narrowed to the variant's own range (e.g. a due date stays
// in the next 280 days even if the step allows any date).
const dateBoundsFor = (step, variant) => {
  const {minDate, maxDate} = getDateBounds(step);
  if (variant === 'dob' || variant === 'general') {
    return {minDate, maxDate};
  }
  const today = todayYmd();
  const own = resolveRange(variant, undefined, undefined, today);
  const serverMin = parseYmd(minDate);
  const serverMax = parseYmd(maxDate);
  const min = serverMin && compareYmd(serverMin, own.min) > 0 ? serverMin : own.min;
  const max = serverMax && compareYmd(serverMax, own.max) < 0 ? serverMax : own.max;
  return compareYmd(min, max) <= 0
    ? {minDate: toYmd(min), maxDate: toYmd(max)}
    : {minDate: toYmd(own.min), maxDate: toYmd(own.max)};
};

// Icon shown above each question, picked from what the question asks.
const getStepIcon = step => {
  const id = String(step?.id || '').toLowerCase();
  if (isNameStep(step)) return UserRound;
  if (step?.type === 'date' || step?.type === 'date_choice') {
    return CalendarDays;
  }
  if (step?.type === 'measurement') {
    return id.includes('height') ? Ruler : Scale;
  }
  if (step?.type === 'multi_select' || /health|symptom|condition|medic/.test(id)) {
    return HeartPulse;
  }
  if (/focus|journey|stage|baby|pregnan/.test(id)) return Baby;
  return Sparkles;
};

const orderedSteps = steps =>
  [...steps].sort((first, second) => first.order - second.order);

// Groups of chips for a multi-select step: the API's `groups`, plus any
// option missing from them (so nothing is ever hidden); one untitled group
// when the step has no groups.
export const chipGroupsOf = step => {
  const options = step?.options || [];
  const groups = (Array.isArray(step?.groups) ? step.groups : [])
    .filter(group => Array.isArray(group?.options) && group.options.length)
    .map((group, index) => ({
      id: group.id || String(index),
      title: group.title || '',
      options: group.options,
    }));
  if (!groups.length) {
    return [{id: 'all', title: '', options}];
  }
  const grouped = new Set(
    groups.flatMap(group => group.options.map(item => optionValue(item))),
  );
  const rest = options.filter(item => !grouped.has(optionValue(item)));
  return rest.length ? [...groups, {id: 'more', title: '', options: rest}] : groups;
};

const optionValue = choice =>
  typeof choice === 'string' ? choice : choice?.value;

const optionLabel = choice =>
  typeof choice === 'string' ? choice : choice?.label || choice?.value;

// Answers already saved on the backend (GET /onboarding/steps returns them
// as `value`), so a user who comes back sees what they chose before.
export const savedAnswersOf = steps =>
  steps.reduce((saved, item) => {
    if (!item.answered || item.skipped || item.value == null) {
      return saved;
    }
    saved[item.id] =
      item.type === 'measurement' && item.value?.value != null
        ? {...item.value, value: String(item.value.value)}
        : item.value;
    return saved;
  }, {});

const OnboardingStepsScreen = ({navigation}) => {
  const {colors: theme, isDark} = useAppTheme();
  const {completeOnboarding, reloadBackendUser} = useAuth();
  const {updateHealthData} = useHealthData();
  // Latest updateHealthData without making the callbacks below change on
  // every render (the context recreates it each time).
  const updateHealthDataRef = useRef(updateHealthData);
  updateHealthDataRef.current = updateHealthData;

  // Answers are saved on the backend, but Home and Profile read the health
  // data on the phone: copy what each answer fills in there too.
  const applyHealthFields = useCallback(fields => {
    Object.entries(fields || {}).forEach(([key, value]) =>
      updateHealthDataRef.current(key, value),
    );
  }, []);

  // Copies every saved answer from the server, and reloads the account
  // (name, date of birth) so Profile shows the onboarding details.
  const syncSavedAnswers = useCallback(async () => {
    try {
      const stepsResponse = await getOnboardingSteps();
      applyHealthFields(
        healthFieldsFromOnboardingSteps(stepsResponse?.steps || []),
      );
    } catch {
      // Offline: the answers copied while saving are already on the phone.
    }
    reloadBackendUser?.().catch(() => {});
  }, [applyHealthFields, reloadBackendUser]);
  const [steps, setSteps] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [nameErrors, setNameErrors] = useState({});
  const [focusedNameField, setFocusedNameField] = useState('');
  const lastNameRef = useRef(null);
  // Questions with an answer on the server; changing one of these is
  // previewed with dry_run first.
  const answeredIdsRef = useRef(new Set());

  const step = steps[stepIndex];

  // Debug: shows the exact step the server sends for the name question (and
  // any type this screen does not know yet), so the type string can be
  // matched exactly.
  useEffect(() => {
    if (__DEV__ && step && (isNameStep(step) || !isSupportedStep(step))) {
      console.log(
        '[onboarding] step',
        JSON.stringify(
          {
            id: step.id,
            type: step.type,
            required: step.required,
            input: step.input,
            validation: step.validation,
            value: step.value,
          },
          null,
          2,
        ),
      );
    }
  }, [step]);

  useEffect(() => {
    setNameErrors({});
  }, [step?.id]);
  const answer = step
    ? answers[step.id] ?? getInitialOnboardingAnswer(step)
    : null;
  const canSkip = step?.validation?.skippable === true;

  // Home is opened here as well: when the root navigator is rebuilt for the
  // new route, React Navigation keeps the old screen list, which would open
  // this screen again with no questions ("Step 1 of 0").
  const goHome = useCallback(
    () => navigation.reset({index: 0, routes: [{name: 'Home'}]}),
    [navigation],
  );

  const loadFlow = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const status = await getOnboardingStatus();
      if (status?.completed) {
        // Already finished (e.g. on another device): updating the status
        // moves the app to Home.
        await syncSavedAnswers();
        goHome();
        await completeOnboarding(status);
        return;
      }
      const stepsResponse = await getOnboardingSteps();
      const nextSteps = orderedSteps(stepsResponse?.steps || []);
      if (!nextSteps.length) {
        throw new Error('Onboarding questions are not available right now.');
      }
      const nextStepIndex = nextSteps.findIndex(
        item => item.id === status?.next_step_id,
      );
      const answered = new Set(status?.answered_step_ids || []);
      const firstUnanswered = nextSteps.findIndex(item => !answered.has(item.id));
      answeredIdsRef.current = answeredIdsOf(nextSteps);
      setSteps(nextSteps);
      setStepIndex(
        nextStepIndex >= 0
          ? nextStepIndex
          : firstUnanswered >= 0
          ? firstUnanswered
          : 0,
      );
      setAnswers(savedAnswersOf(nextSteps));
    } catch (loadError) {
      setError(loadError?.message || 'Unable to load onboarding questions.');
    } finally {
      setLoading(false);
    }
  }, [completeOnboarding, goHome, syncSavedAnswers]);

  useEffect(() => {
    loadFlow();
  }, [loadFlow]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!navigation.isFocused() || loading || saving) {
          return false;
        }
        if (stepIndex > 0) {
          setStepIndex(index => index - 1);
          setFieldError('');
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [loading, navigation, saving, stepIndex]);

  const updateAnswer = useCallback(
    value => {
      if (!step) {
        return;
      }
      setAnswers(current => ({...current, [step.id]: value}));
      setFieldError('');
      setNameErrors({});
    },
    [step],
  );

  
  const finish = useCallback(async () => {
    let status = null;
    try {
      // Read directly (not through AuthContext) so the context changes only
      // once, after Home is open.
      status = await getOnboardingStatus();
    } catch {
      // Network error: still go Home below.
    }
    await syncSavedAnswers();
    goHome();
    await completeOnboarding(status);
  }, [completeOnboarding, goHome, syncSavedAnswers]);

  const submit = useCallback(
    async skipped => {
      if (!step || saving) {
        return;
      }
      if (!isSupportedStep(step)) {
        setFieldError(unsupportedStepMessage(step));
        return;
      }
      const nameStep = isNameStep(step);
      const selectedValue = skipped ? null : answer;
      if (nameStep && !skipped) {
        const errors = validateNameAnswer(step, selectedValue);
        if (Object.keys(errors).length) {
          setNameErrors(errors);
          return;
        }
      } else {
        const validationMessage = validateOnboardingAnswer(step, selectedValue);
        if (validationMessage) {
          setFieldError(validationMessage);
          return;
        }
      }
      const value =
        !skipped && step.type === 'measurement'
          ? {...selectedValue, value: Number(selectedValue.value)}
          : !skipped && nameStep
          ? nameAnswerPayload(selectedValue)
          : selectedValue;
      setSaving(true);
      setFieldError('');
      setNameErrors({});
      setError('');
      try {
        // Changing a saved answer can delete other saved answers: preview
        // the change (nothing is saved) and ask before saving it.
        if (answeredIdsRef.current.has(step.id)) {
          let preview = null;
          try {
            preview = await saveOnboardingAnswer(step.id, value, {dryRun: true});
          } catch (previewError) {
            // A refused value is reported by the real save below.
            if (previewError?.status !== 422) {
              throw previewError;
            }
          }
          const removedTitles = (preview?.removed_step_ids || [])
            .filter(id => id !== step.id)
            .map(id => steps.find(item => item.id === id)?.title || id);
          if (
            removedTitles.length &&
            !(await confirmRemovedAnswers(removedTitles))
          ) {
            return;
          }
        }
        let result;
        try {
          result = await saveOnboardingAnswer(step.id, value);
        } catch (saveError) {
          // TEMPORARY: the name step's value shape is not documented. If the
          // object is refused, try once with "First Last" and log which
          // shape the server accepts. Remove once the shape is confirmed.
          if (!nameStep || skipped || saveError?.status !== 422) {
            throw saveError;
          }
          console.log(
            '[onboarding] name answer {first_name, last_name} refused (422):',
            JSON.stringify(saveError.details, null, 2),
          );
          const plainName = [value.first_name, value.last_name]
            .filter(Boolean)
            .join(' ');
          result = await saveOnboardingAnswer(step.id, plainName);
          console.log('[onboarding] name answer accepted as a plain string');
        }
        if (!skipped) {
          applyHealthFields(healthFieldsFromOnboardingAnswer(step, value));
        }
        if (__DEV__) {
          console.log(
            '[onboarding] saved',
            step.id,
            JSON.stringify({
              completed: result?.completed,
              next_step_id: result?.next_step_id,
              removed_step_ids: result?.removed_step_ids,
            }),
          );
        }
        answeredIdsRef.current.add(step.id);
        // Answers the server deleted because of this one are cleared here
        // too, so they are asked again instead of showing the old value.
        const removedIds = (result?.removed_step_ids || []).filter(
          id => id !== step.id,
        );
        if (removedIds.length) {
          removedIds.forEach(id => answeredIdsRef.current.delete(id));
          setAnswers(current => {
            const next = {...current};
            removedIds.forEach(id => delete next[id]);
            return next;
          });
        }
        const next = await resolveNextStep({
          steps,
          currentId: step.id,
          result,
          listChanged: removedIds.length > 0,
          reloadSteps: async () => {
            const [status, stepsResponse] = await Promise.all([
              getOnboardingStatus(),
              getOnboardingSteps(),
            ]);
            return {status, steps: orderedSteps(stepsResponse?.steps || [])};
          },
        });
        if (next.index < 0) {
          // Last question answered: onboarding is done.
          await finish();
          return;
        }
        if (next.reloaded) {
          answeredIdsRef.current = answeredIdsOf(next.steps);
          setSteps(next.steps);
          setAnswers(current => ({...savedAnswersOf(next.steps), ...current}));
        }
        setStepIndex(next.index);
      } catch (saveError) {
        setFieldError(onboardingServerErrorMessage(saveError, step));
      } finally {
        setSaving(false);
      }
    },
    [answer, applyHealthFields, finish, saving, step, steps],
  );

  const progress = useMemo(
    () => (steps.length ? (stepIndex + 1) / steps.length : 0),
    [stepIndex, steps.length],
  );

  // Progress bar glides to the new value; the question slides in from the
  // side it came from (forward = from the right, back = from the left).
  const progressValue = useSharedValue(0);
  useEffect(() => {
    progressValue.value = withTiming(progress, {
      duration: PROGRESS_MS,
      easing: EASE_OUT,
    });
  }, [progress, progressValue]);
  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%`,
  }));
  const lastStepIndexRef = useRef(stepIndex);
  const direction = stepIndex < lastStepIndexRef.current ? -1 : 1;
  useEffect(() => {
    lastStepIndexRef.current = stepIndex;
  }, [stepIndex]);

  const themedInputStyle = [
    styles.input,
    {
      backgroundColor: theme.surface,
      borderColor: theme.border,
      color: theme.ink,
    },
  ];
  const keyboardAppearance = isDark ? 'dark' : 'light';

  const selectChoice = (multi, selectedValues) => (_questionId, value) => {
    if (!multi) {
      updateAnswer(
        step.type === 'date_choice'
          ? // A new kind clears the date: a due date is not a valid period date.
            {kind: value, date: answer?.kind === value ? answer?.date || '' : ''}
          : value,
      );
      return;
    }
    const isNone = String(value).toLowerCase() === 'none';
    const isSelected = selectedValues.includes(value);
    const current = answer || [];
    updateAnswer(
      isNone
        ? isSelected
          ? []
          : [value]
        : isSelected
        ? current.filter(item => item !== value)
        : [
            ...current.filter(item => String(item).toLowerCase() !== 'none'),
            value,
          ],
    );
  };

  const renderChoices = (options, multi) => {
    const selected = multi
      ? answer || []
      : [step?.type === 'date_choice' ? answer?.kind : answer];
    const onSelect = selectChoice(multi, selected);
    return (
      <View style={styles.options}>
        {(options || []).map((option, index) => {
          const value = optionValue(option);
          return (
            <OnboardingOption
              key={`${step.id}:${value}`}
              index={index}
              label={optionLabel(option)}
              value={value}
              iconUrl={option?.icon_url || undefined}
              selected={selected.includes(value)}
              onSelect={onSelect}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              questionId={step.id}
            />
          );
        })}
      </View>
    );
  };

  // Multi-select questions are shown as chips, under the API's group titles
  // when it sends `groups` (e.g. "Lifestyle risk factors").
  const renderChipGroups = () => {
    const selected = answer || [];
    const onSelect = selectChoice(true, selected);
    const groups = chipGroupsOf(step);
    return (
      <View>
        {groups.map((group, groupIndex) => (
          <View
            key={`${step.id}:${group.id}`}
            style={groupIndex > 0 && styles.chipGroupSpaced}>
            {group.title ? (
              <Text
                accessibilityRole="header"
                style={[styles.chipGroupTitle, {color: theme.ink}]}>
                {group.title}
              </Text>
            ) : null}
            <View style={styles.chipWrap}>
              {group.options.map(option => {
                const value = optionValue(option);
                return (
                  <OnboardingChip
                    key={`${step.id}:${value}`}
                    disabled={saving}
                    iconUrl={option?.icon_url}
                    label={optionLabel(option)}
                    onSelect={onSelect}
                    questionId={step.id}
                    selected={selected.includes(value)}
                    value={value}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderNameInput = () => {
    const name = nameAnswerOf(answer);
    const updateName = (field, text) => {
      updateAnswer({...name, [field]: text});
    };
    const nameInputStyle = field => [
      themedInputStyle,
      focusedNameField === field && {borderColor: theme.pink, borderWidth: 1.5},
      nameErrors[field] && {borderColor: theme.error},
    ];
    const fieldErrorText = field =>
      nameErrors[field] ? (
        <Text
          accessibilityRole="alert"
          style={[styles.errorText, {color: theme.error}]}>
          {nameErrors[field]}
        </Text>
      ) : null;
    return (
      <View>
        <Text style={[styles.fieldLabel, {color: theme.ink}]}>First name</Text>
        <TextInput
          accessibilityLabel="First name"
          autoCapitalize="words"
          autoComplete="given-name"
          submitBehavior="submit"
          editable={!saving}
          keyboardAppearance={keyboardAppearance}
          maxLength={100}
          onBlur={() => setFocusedNameField('')}
          onChangeText={text => updateName('first_name', text)}
          onFocus={() => setFocusedNameField('first_name')}
          onSubmitEditing={() => lastNameRef.current?.focus()}
          placeholder="First name"
          placeholderTextColor={theme.muted}
          returnKeyType="next"
          selectionColor={theme.pink}
          style={nameInputStyle('first_name')}
          textContentType="givenName"
          value={name.first_name}
        />
        {fieldErrorText('first_name')}
        <Text
          style={[styles.fieldLabel, styles.fieldLabelSpaced, {color: theme.ink}]}>
          Last name
        </Text>
        <TextInput
          ref={lastNameRef}
          accessibilityLabel="Last name"
          autoCapitalize="words"
          autoComplete="family-name"
          editable={!saving}
          keyboardAppearance={keyboardAppearance}
          maxLength={100}
          onBlur={() => setFocusedNameField('')}
          onChangeText={text => updateName('last_name', text)}
          onFocus={() => setFocusedNameField('last_name')}
          onSubmitEditing={() => submit(false)}
          placeholder="Last name"
          placeholderTextColor={theme.muted}
          returnKeyType="done"
          selectionColor={theme.pink}
          style={nameInputStyle('last_name')}
          textContentType="familyName"
          value={name.last_name}
        />
        {fieldErrorText('last_name')}
      </View>
    );
  };

  const renderMeasurement = () => {
    const units = getMeasurementRulerUnits(step);
    if (!units.length) {
      return null;
    }
    const withDefault = units.find(unit => unit.default !== undefined);
    return (
      <MeasurementPicker
        accessibilityLabel={step.title}
        disabled={saving}
        onChange={updateAnswer}
        placeholderUnit={withDefault?.value}
        placeholderValue={withDefault?.default}
        unit={answer?.unit || units[0].value}
        units={units}
        value={answer?.value ?? ''}
      />
    );
  };

  const renderStepInput = () => {
    if (!step) {
      return null;
    }
    if (step.type === 'single_select') {
      return renderChoices(step.options, false);
    }
    if (step.type === 'multi_select') {
      return renderChipGroups();
    }
    if (step.type === 'date') {
      const variant = dateVariantOf(step);
      const {minDate, maxDate} = dateBoundsFor(step, variant);
      return (
        <WheelDatePicker
          error={fieldError}
          label={DATE_LABELS[variant]}
          maximumDate={maxDate}
          messages={dateRangeMessages(step)}
          minimumDate={minDate}
          onChange={updateAnswer}
          value={answer || null}
          variant={variant}
        />
      );
    }
    if (step.type === 'date_choice') {
      const choices = step.input?.choices || [];
      const variant = dateVariantOf(step, answer?.kind);
      const {minDate, maxDate} = dateBoundsFor(step, variant);
      return (
        <View>
          {renderChoices(choices, false)}
          {answer?.kind ? (
            <WheelDatePicker
              // Remount per kind so the wheels start in the right range.
              key={answer.kind}
              error={fieldError}
              label={DATE_LABELS[variant]}
              maximumDate={maxDate}
              messages={dateRangeMessages(step)}
              minimumDate={minDate}
              onChange={date => updateAnswer({...answer, date})}
              style={styles.dateChoicePicker}
              value={answer.date || null}
              variant={variant}
            />
          ) : null}
        </View>
      );
    }
    if (step.type === 'measurement') {
      return renderMeasurement();
    }
    if (isNameStep(step)) {
      return renderNameInput();
    }
    return (
      <Text style={[styles.errorText, {color: theme.error}]}>
        {unsupportedStepMessage(step)}
      </Text>
    );
  };

  // Shared layout for every question: header
  // with the logo, step count and progress, illustration, question card and
  // the footer buttons, the same design as the original questionnaire.
  const renderQuestionLayout = ({
    contentKey,
    stepLabel,
    percent,
    onBack,
    showBack,
    Icon,
    title,
    subtitle,
    children,
    selectionError,
    hideFieldError,
    footer,
  }) => (
    <SafeAreaView style={[styles.container, {backgroundColor: theme.background}]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}>
        <View style={styles.header}>
          {showBack ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Go to previous question"
              disabled={saving}
              onPress={onBack}
              style={[
                styles.backButton,
                {backgroundColor: theme.surface, borderColor: theme.border},
              ]}>
              <ArrowLeft size={22} color={theme.ink} />
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}
          <View style={styles.brandWrap}>
            <View style={[styles.brandMark, {backgroundColor: theme.iconTile}]}>
              <Image
                accessibilityLabel="Pregnancy AI Companion logo"
                source={require('../assets/images/ic_launcher_round.png')}
                style={styles.brandLogo}
              />
            </View>
            <View>
              <Text style={[styles.brand, {color: theme.pink}]}>
                Pregnancy AI
              </Text>
              <Text style={[styles.brandSubtitle, {color: theme.ink}]}>
                Companion
              </Text>
            </View>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.stepRow}>
          <Text style={[styles.questionCount, {color: theme.muted}]}>
            {stepLabel}
          </Text>
          <Text style={[styles.progressPercent, {color: theme.pink}]}>
            {percent}%
          </Text>
        </View>
        <View
          accessibilityLabel={`Onboarding progress: ${stepLabel}`}
          style={[styles.progressTrack, {backgroundColor: theme.border}]}>
          <AnimatedReanimated.View
            style={[
              styles.progressFill,
              {backgroundColor: theme.pink},
              progressFillStyle,
            ]}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.questionScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.illustrationHero}>
            <View style={[styles.heroGlow, {backgroundColor: theme.palePink}]} />
            <Image
              accessibilityLabel="Pregnancy wellness illustration"
              source={require('../assets/images/pregnancy-mother-onboarding.png')}
              resizeMode="contain"
              style={styles.heroIllustration}
            />
          </View>
          <AnimatedReanimated.View
            key={contentKey}
            entering={createQuestionEntering(direction)}>
            <View
              style={[
                styles.questionCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  shadowColor: theme.ink,
                },
              ]}>
              <View
                style={[
                  styles.questionIconWrap,
                  {
                    backgroundColor: theme.palePink,
                    borderColor: theme.border,
                    shadowColor: theme.pink,
                  },
                ]}>
                <Icon size={21} color={theme.pink} strokeWidth={2} />
              </View>
              <Text style={[styles.title, {color: theme.ink}]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.description, {color: theme.muted}]}>
                  {subtitle}
                </Text>
              ) : null}
              <View
                style={[styles.answerDivider, {backgroundColor: theme.border}]}
              />
              {children}
              {hideFieldError ? null : fieldError && selectionError ? (
                <View
                  accessibilityRole="alert"
                  style={[
                    styles.selectionErrorCard,
                    {backgroundColor: theme.palePink, borderColor: theme.border},
                  ]}>
                  <HeartPulse size={18} color={theme.pink} />
                  <Text style={[styles.selectionErrorText, {color: theme.ink}]}>
                    {fieldError}
                  </Text>
                </View>
              ) : fieldError ? (
                <Text
                  accessibilityRole="alert"
                  style={[styles.errorText, {color: theme.error}]}>
                  {fieldError}
                </Text>
              ) : null}
              {error ? (
                <Text
                  accessibilityRole="alert"
                  style={[styles.errorText, {color: theme.error}]}>
                  {error}
                </Text>
              ) : null}
            </View>
          </AnimatedReanimated.View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {backgroundColor: theme.background, borderTopColor: theme.border},
          ]}>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  const renderPrimaryButton = (label, onPress) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{disabled: saving, busy: saving}}
      disabled={saving}
      onPress={onPress}
      style={[
        styles.continueButton,
        {backgroundColor: theme.pink, shadowColor: theme.pink},
        saving && styles.buttonDisabled,
      ]}>
      {saving ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <View style={styles.continueContent}>
          <Text style={styles.continueText}>{label}</Text>
          <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.4} />
        </View>
      )}
    </TouchableOpacity>
  );

  // No question to show (e.g. while moving to Home): never draw an empty card.
  if (loading || (!step && !error)) {
    return (
      <SafeAreaView style={[styles.centered, {backgroundColor: theme.background}]}>
        <ActivityIndicator size="large" color={theme.pink} />
      </SafeAreaView>
    );
  }

  if (error && !step) {
    return (
      <SafeAreaView style={[styles.centered, {backgroundColor: theme.background}]}>
        <Text style={[styles.errorText, styles.centeredText, {color: theme.error}]}>
          {error}
        </Text>
        <View style={styles.retryButton}>
          {renderPrimaryButton('Try again', loadFlow)}
        </View>
      </SafeAreaView>
    );
  }

  return renderQuestionLayout({
    contentKey: step?.id || 'step',
    stepLabel: `Step ${stepIndex + 1} of ${steps.length}`,
    percent: Math.round(progress * 100),
    showBack: stepIndex > 0,
    onBack: () => {
      setStepIndex(index => Math.max(0, index - 1));
      setFieldError('');
    },
    Icon: getStepIcon(step),
    title: step?.title,
    subtitle: step?.subtitle,
    children: renderStepInput(),
    hideFieldError:
      step?.type === 'date' || (step?.type === 'date_choice' && Boolean(answer?.kind)),
    selectionError: ['single_select', 'multi_select', 'date_choice'].includes(
      step?.type,
    ),
    footer: (
      <>
        {canSkip ? (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={saving}
            onPress={() => submit(true)}
            style={[styles.skipButton, saving && styles.buttonDisabled]}>
            <Text style={[styles.skipText, {color: theme.muted}]}>
              {step.validation.skip_label || 'Skip'}
            </Text>
          </TouchableOpacity>
        ) : null}
        {renderPrimaryButton('Continue', () => submit(false))}
      </>
    ),
  });
};

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chipGroupTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
  },
  chipGroupSpaced: {
    marginTop: 14,
  },
  container: {flex: 1},
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  centeredText: {textAlign: 'center'},
  retryButton: {flexDirection: 'row', marginTop: 20, alignSelf: 'stretch'},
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
    borderWidth: 1,
  },
  headerSpacer: {width: 42},
  brandWrap: {flexDirection: 'row', alignItems: 'center'},
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogo: {width: 38, height: 38, resizeMode: 'contain'},
  brand: {fontSize: 16, fontWeight: '800'},
  brandSubtitle: {fontSize: 10, fontWeight: '700', marginTop: -1},
  stepRow: {
    marginHorizontal: 20,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionCount: {
    fontVariant: ['tabular-nums'],
    fontSize: 13,
    fontWeight: '700',
  },
  progressPercent: {
    minWidth: 40,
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
    overflow: 'hidden',
  },
  progressFill: {height: '100%', borderRadius: 4},
  questionScroll: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 14,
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
  },
  heroIllustration: {width: '100%', height: 125},
  questionCard: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
    borderRadius: 26,
    borderWidth: 1,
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
    borderWidth: 1,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
    elevation: 3,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 29,
    marginTop: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
  answerDivider: {height: 1, marginVertical: 13},
  options: {gap: 9},
  fieldLabel: {marginBottom: 8, fontSize: 14, fontWeight: '700'},
  fieldLabelSpaced: {marginTop: 16},
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 15,
  },
  datePicker: {minHeight: 54},
  dateChoicePicker: {marginTop: 12},
  errorText: {fontSize: 13, lineHeight: 19, marginTop: 10},
  selectionErrorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectionErrorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 10 : 12,
    borderTopWidth: 1,
  },
  skipButton: {
    minHeight: 54,
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {fontSize: 15, fontWeight: '600'},
  continueButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 5,
  },
  buttonDisabled: {opacity: 0.55},
  continueText: {color: '#FFFFFF', fontSize: 16, fontWeight: '800'},
  continueContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
});

export default OnboardingStepsScreen;
