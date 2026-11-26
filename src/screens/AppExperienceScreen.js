import React, {useState} from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AppIcon from '../components/AppIcon';

const experienceOptions = [
  'Yes, lots of times!',
  'Yes, once or twice',
  "No, I'm new to PregancyAico",
];

const AppExperienceScreen = ({navigation, route}) => {
  const [selectedExperience, setSelectedExperience] = useState('');
  const continueOnboarding = () => {
    navigation.navigate('BodyMeasurements', {
      ...route.params,
      userType: 'pregnant',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.topBar}>
          <TouchableOpacity
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>

          <View style={styles.brand}>
            <Text style={styles.brandText}>Pregnancy AI</Text>
            <AppIcon name="flower" size={19} color="#FF5B82" />
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={continueOnboarding}
            style={styles.skipButton}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </View>

        <View
          accessibilityLabel="Onboarding progress, step 1 of 3"
          style={styles.progressTrack}>
          <View style={styles.progress} />
        </View>

        <Text style={styles.question}>
          Have you used the PregancyAico app before?
        </Text>

        <View style={styles.options}>
          {experienceOptions.map(option => {
            const isSelected = selectedExperience === option;
            return (
              <TouchableOpacity
                key={option}
                accessibilityRole="radio"
                accessibilityState={{selected: isSelected}}
                onPress={() => setSelectedExperience(option)}
                style={[styles.option, isSelected && styles.selectedOption]}>
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={continueOnboarding}
            style={[
              styles.nextButton,
              selectedExperience && styles.nextButtonSelected,
            ]}>
            <Text style={styles.nextText}>Next</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 4,
  },
  topBar: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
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
    width: 52,
    height: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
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
    width: '33%',
    height: '100%',
    backgroundColor: '#FF5B82',
    borderRadius: 4,
  },
  question: {
    color: '#111111',
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 40,
    marginTop: 42,
    marginBottom: 34,
  },
  options: {
    gap: 16,
  },
  option: {
    minHeight: 64,
    justifyContent: 'center',
    backgroundColor: '#F2F2F2',
    borderColor: '#F2F2F2',
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  selectedOption: {
    backgroundColor: '#FFF3F6',
    borderColor: '#FF8FA9',
  },
  optionText: {
    color: '#111111',
    fontSize: 17,
  },
  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 10,
  },
  nextButton: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFA4B9',
    borderRadius: 34,
  },
  nextButtonSelected: {
    backgroundColor: '#D85A7F',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});

export default AppExperienceScreen;
