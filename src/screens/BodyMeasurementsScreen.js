import React, {useState} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';
import {useHealthData} from '../state/HealthDataContext';

const CM_PER_INCH = 2.54;
const KG_PER_POUND = 2.20462;

const formatMeasurement = value => String(Number(value.toFixed(1)));

const BodyMeasurementsScreen = ({navigation, route}) => {
  const {healthData, updateHealthData} = useHealthData();
  const [unit, setUnit] = useState('metric');
  const [height, setHeight] = useState(
    healthData.heightCm == null ? '' : String(healthData.heightCm),
  );
  const [weight, setWeight] = useState(
    healthData.weightKg == null ? '' : String(healthData.weightKg),
  );
  const [errors, setErrors] = useState({});

  const changeUnit = nextUnit => {
    if (nextUnit === unit) {
      return;
    }

    if (unit === 'metric') {
      setHeight(
        height ? formatMeasurement(Number(height) / CM_PER_INCH) : '',
      );
      setWeight(
        weight ? formatMeasurement(Number(weight) * KG_PER_POUND) : '',
      );
    } else {
      setHeight(
        height ? formatMeasurement(Number(height) * CM_PER_INCH) : '',
      );
      setWeight(
        weight ? formatMeasurement(Number(weight) / KG_PER_POUND) : '',
      );
    }
    setUnit(nextUnit);
    setErrors({});
    Keyboard.dismiss();
  };

  const continueOnboarding = ({saveMeasurements}) => {
    if (saveMeasurements) {
      const heightValue = Number(height);
      const weightValue = Number(weight);
      const heightCm = unit === 'metric' ? heightValue : heightValue * CM_PER_INCH;
      const weightKg = unit === 'metric' ? weightValue : weightValue / KG_PER_POUND;
      const nextErrors = {};

      if (!height.trim() || !Number.isFinite(heightCm) || heightCm < 50 || heightCm > 250) {
        nextErrors.height = 'Enter a height between 50 and 250 cm.';
      }
      if (!weight.trim() || !Number.isFinite(weightKg) || weightKg < 1 || weightKg > 300) {
        nextErrors.weight = 'Enter a weight between 1 and 300 kg.';
      }

      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        return;
      }

      updateHealthData('heightCm', heightCm);
      updateHealthData('weightKg', weightKg);
    }

    Keyboard.dismiss();
    navigation.navigate('PrivacyFirst', route.params);
  };

  const unitLabel = unit === 'metric' ? {height: 'cm', weight: 'kg'} : {height: 'in', weight: 'lb'};

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <View style={styles.topBar}>
            <TouchableOpacity
              accessibilityLabel="Go back"
              accessibilityRole="button"
              onPress={() => navigation.goBack()}
              style={styles.sideButton}>
              <Text style={styles.backArrow}>‹</Text>
            </TouchableOpacity>

            <View style={styles.brand}>
              <Text style={styles.brandText}>Pregnancy AI</Text>
              <AppIcon name="flower" size={19} color="#FF5B82" />
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => continueOnboarding({saveMeasurements: false})}
              style={[styles.sideButton, styles.skipButton]}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          </View>

          <View
            accessibilityLabel="Onboarding progress"
            style={styles.progressTrack}>
            <View style={styles.progress} />
          </View>

          <Text style={styles.title}>What’s your height and weight?</Text>

          <View style={styles.unitToggle}>
            {['metric', 'imperial'].map(option => {
              const isSelected = unit === option;
              return (
                <TouchableOpacity
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{selected: isSelected}}
                  onPress={() => changeUnit(option)}
                  style={[styles.unitOption, isSelected && styles.selectedUnit]}>
                  <Text
                    style={[
                      styles.unitText,
                      isSelected && styles.selectedUnitText,
                    ]}>
                    {option === 'metric' ? 'Metric' : 'Imperial'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.fields}>
            <View>
              <View
                style={[
                  styles.inputRow,
                  errors.height && styles.inputError,
                ]}>
                <TextInput
                  accessibilityLabel={`Height in ${unitLabel.height}`}
                  keyboardType="decimal-pad"
                  onChangeText={value => {
                    if (/^\d*\.?\d*$/.test(value)) {
                      setHeight(value);
                      setErrors(current => ({...current, height: ''}));
                    }
                  }}
                  placeholder="Height"
                  placeholderTextColor="#8A8A8A"
                  style={styles.input}
                  value={height}
                />
                <Text style={styles.unitSuffix}>{unitLabel.height}</Text>
              </View>
              {errors.height ? (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {errors.height}
                </Text>
              ) : null}
            </View>

            <View>
              <View
                style={[
                  styles.inputRow,
                  errors.weight && styles.inputError,
                ]}>
                <TextInput
                  accessibilityLabel={`Weight in ${unitLabel.weight}`}
                  keyboardType="decimal-pad"
                  onChangeText={value => {
                    if (/^\d*\.?\d*$/.test(value)) {
                      setWeight(value);
                      setErrors(current => ({...current, weight: ''}));
                    }
                  }}
                  placeholder="Weight"
                  placeholderTextColor="#8A8A8A"
                  style={styles.input}
                  value={weight}
                />
                <Text style={styles.unitSuffix}>{unitLabel.weight}</Text>
              </View>
              {errors.weight ? (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {errors.weight}
                </Text>
              ) : null}
            </View>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => continueOnboarding({saveMeasurements: true})}
            style={styles.nextButton}>
            <Text style={styles.nextText}>Next</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 29,
    paddingTop: 12,
  },
  topBar: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideButton: {
    width: 52,
    height: 36,
    justifyContent: 'center',
  },
  backArrow: {
    color: '#171717',
    fontSize: 36,
    lineHeight: 38,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  brandText: {
    color: '#FF5B82',
    fontSize: 20,
    fontWeight: '700',
    fontStyle: 'italic',
  },
  skipButton: {
    alignItems: 'flex-end',
  },
  skipText: {
    color: '#555555',
    fontSize: 15,
  },
  progressTrack: {
    height: 8,
    backgroundColor: '#E8E8E8',
    borderRadius: 4,
    marginTop: 8,
  },
  progress: {
    width: '66%',
    height: '100%',
    backgroundColor: '#FF5B82',
    borderRadius: 4,
  },
  title: {
    color: '#111111',
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 40,
    marginTop: 55,
    marginBottom: 26,
  },
  unitToggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#F2F2F2',
    borderRadius: 22,
    padding: 3,
    marginBottom: 13,
  },
  unitOption: {
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  selectedUnit: {
    backgroundColor: '#FFFFFF',
  },
  unitText: {
    color: '#555555',
    fontSize: 15,
  },
  selectedUnitText: {
    color: '#111111',
    fontWeight: '700',
  },
  fields: {
    gap: 12,
  },
  inputRow: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F2',
    borderColor: '#F2F2F2',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  inputError: {
    borderColor: '#C62828',
  },
  input: {
    flex: 1,
    color: '#111111',
    fontSize: 16,
  },
  unitSuffix: {
    color: '#111111',
    fontSize: 15,
    marginLeft: 8,
  },
  errorText: {
    color: '#B4233D',
    fontSize: 12,
    marginTop: 4,
  },
  nextButton: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF5B82',
    borderRadius: 34,
    marginTop: 16,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});

export default BodyMeasurementsScreen;
