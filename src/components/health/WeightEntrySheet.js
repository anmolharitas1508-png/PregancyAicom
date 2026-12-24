import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import HealthBottomSheet from './HealthBottomSheet';
import HealthDateTimeFields from './HealthDateTimeFields';
import HealthInput from './HealthInput';
import {MetricMeasurementField} from '../MeasurementPicker';
import {useHealthStyles} from './healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {
  formatDate,
  formatDisplayDate,
  parseDate,
  toStorageDate,
} from '../../utils/healthDates';
import {
  addWeight,
  deleteWeight,
  isDailyLimitError,
  newIdempotencyKey,
  updateWeight,
  WEIGHT_MAX_KG,
  WEIGHT_MIN_KG,
  WEIGHT_NOTE_MAX_LENGTH,
  weightEntryChanges,
} from '../../services/api/weightService';
import {fieldErrorsOf} from '../../services/api/apiClient';

const FIELD_LABELS = {value: 'Weight', date: 'Date', note: 'Note', unit: 'Unit'};

// The text for a failed save or delete. A 422 names the field and its
// reason ("Weight must be between 30 and 300 kg."), since the sheet has no
// highlighted fields to point at; the daily limit uses the rules message.
export const weightErrorMessage = (error, rules) => {
  if (isDailyLimitError(error)) {
    return rules?.limit_message || error.message;
  }
  const problems = Object.entries(fieldErrorsOf(error)).map(
    ([field, reason]) => {
      const text = `${FIELD_LABELS[field] || field} ${reason}`.trim();
      return /[.!?]$/.test(text) ? text : `${text}.`;
    },
  );
  if (problems.length) {
    return problems.join('\n');
  }
  return error?.message || 'Could not save. Please try again.';
};

const todayIso = () => formatDate(new Date());
const displayDate = iso => formatDisplayDate(parseDate(iso));

// Checks the form the way the backend does, so most mistakes are caught
// before a request: 30–300 kg, a real date that is not in the future, and a
// note of at most 280 characters. Returns {error} or {value}.
export const checkWeightForm = ({weight, date, note}) => {
  const kg = Number(weight);
  if (!weight || !Number.isFinite(kg)) {
    return {error: 'Pick your weight.'};
  }
  if (kg < WEIGHT_MIN_KG || kg > WEIGHT_MAX_KG) {
    return {
      error: `Enter a weight between ${WEIGHT_MIN_KG} and ${WEIGHT_MAX_KG} kg.`,
    };
  }
  const dateIso = toStorageDate(date);
  if (!dateIso) {
    return {error: 'Choose a valid date.'};
  }
  if (dateIso > todayIso()) {
    return {error: 'The date cannot be in the future.'};
  }
  if ((note || '').trim().length > WEIGHT_NOTE_MAX_LENGTH) {
    return {
      error: `Keep the note to ${WEIGHT_NOTE_MAX_LENGTH} characters or fewer.`,
    };
  }
  return {value: {kg: Math.round(kg * 10) / 10, date: dateIso, note}};
};

// Add (entry = null) or edit/delete one weight entry on the backend.
// `onSaved` receives the response ({entry, dashboard}) after a save or a
// delete, so the caller can refresh without another request.
const WeightEntrySheet = ({visible, entry, rules, onClose, onSaved}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(() => displayDate(todayIso()));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null); // 'save' | 'delete' | null
  // One key per entry being added: a retry after a timeout reuses it, so
  // the backend never adds the same entry twice.
  const idempotencyKey = useRef(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setWeight(entry ? String(entry.kg) : '');
    setDate(displayDate(entry?.date || todayIso()));
    setNote(entry?.note || '');
    setError('');
    setBusy(null);
    idempotencyKey.current = entry ? null : newIdempotencyKey();
  }, [visible, entry]);

  const save = async () => {
    if (busy) {
      return;
    }
    const checked = checkWeightForm({weight, date, note});
    if (checked.error) {
      setError(checked.error);
      return;
    }
    let request;
    if (entry) {
      const fields = weightEntryChanges(entry, checked.value);
      if (!Object.keys(fields).length) {
        onClose();
        return;
      }
      request = () => updateWeight(entry.id, fields);
    } else {
      request = () => addWeight(checked.value, idempotencyKey.current);
    }
    setBusy('save');
    setError('');
    try {
      const response = await request();
      idempotencyKey.current = null;
      onSaved(response);
    } catch (requestError) {
      setError(weightErrorMessage(requestError, rules));
    } finally {
      setBusy(null);
    }
  };

  const remove = () => {
    if (busy || !entry) {
      return;
    }
    Alert.alert(
      'Delete this entry?',
      'It will be removed from your weight history.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusy('delete');
            setError('');
            try {
           onSaved(await deleteWeight(entry.id));
            } catch (requestError) {
              setError(
                requestError?.message
                  ? weightErrorMessage(requestError, rules)
                  : 'Could not delete. Please try again.',
              );
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  };

  return (
    <HealthBottomSheet
      visible={visible}
      onClose={busy ? () => {} : onClose}
      title={entry ? 'Edit weight entry' : 'Add weight entry'}
      subtitle={
        entry
          ? 'Change the weight, date or note.'
          : rules?.frequency_message || 'Log your weight.'
      }>
      <View style={styles.card}>
        <Text style={styles.label}>Weight</Text>
        <MetricMeasurementField
          accessibilityLabel="Current weight"  
          disabled={Boolean(busy)}
          kind="weight"
          onChange={value => {
            setWeight(value);
            setError('');
          }}
          placeholderValue={entry?.kg}
          value={weight}
        />
        <HealthDateTimeFields
          date={date}
          setDate={value => {
            setDate(value);
            setError('');
          }}
          includeTime={false}
        />
        <HealthInput
          label="Notes (optional)"
          maxLength={WEIGHT_NOTE_MAX_LENGTH}
          onChangeText={setNote}
          placeholder="Add a note"
          value={note}
        />
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.infoText, sheetStyles.error, {color: colors.error}]}>
          {error}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{disabled: Boolean(busy), busy: busy === 'save'}}
        disabled={Boolean(busy)}
        onPress={save}
        style={[styles.button, {backgroundColor: colors.pink}]}>
        {busy === 'save' ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {entry ? 'Update entry' : 'Save weight'}
          </Text>
        )}
      </TouchableOpacity>
      {entry ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{disabled: Boolean(busy), busy: busy === 'delete'}}
          disabled={Boolean(busy)}
          onPress={remove}
          style={styles.secondaryButton}>
          {busy === 'delete' ? (
            <ActivityIndicator color={colors.error} />
          ) : (
            <Text style={[styles.secondaryButtonText, {color: colors.error}]}>
              Delete entry
            </Text>
          )}
        </TouchableOpacity>
      ) : null}
    </HealthBottomSheet>
  );
};

const sheetStyles = StyleSheet.create({error: {marginBottom: 10}});

export default WeightEntrySheet;
