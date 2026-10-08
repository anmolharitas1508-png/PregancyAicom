import React, {useState} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const userTypes = [
  {
    value: 'teenager',
    emoji: '🌸',
    title: 'Teenager / Young Girl',
    description: 'Period, menstrual cycle & period delay tracking',
  },
  {
    value: 'woman',
    emoji: '💗',
    title: 'Woman – Period & Cycle Care',
    description: 'Cycle tracking, symptoms, irregular periods & delay',
  },
  {
    value: 'pregnant',
    emoji: '🤰',
    title: 'Pregnant',
    description: 'Pregnancy journey, baby development & symptoms',
  },
  {
    value: 'postpartum',
    emoji: '🍼',
    title: 'Postpartum / New Mother',
    description: 'Recovery, postpartum periods & mother-baby care',
  },
];

const UserTypeScreen = ({navigation}) => {
  const [userType, setUserType] = useState('');

  const handleContinue = () => {
    if (!userType) {
      return;
    }

    console.log('User Type:', userType);
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <Text style={styles.question}>Which best describes you?</Text>
        <Text style={styles.questionSubtext}>
          We'll personalize your experience based on your selection.
        </Text>

        {userTypes.map(option => {
          const isSelected = userType === option.value;

          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{selected: isSelected}}
              style={[styles.option, isSelected && styles.selectedOption]}
              onPress={() => setUserType(option.value)}
            >
              <Text style={styles.optionEmoji}>{option.emoji}</Text>
              <View style={styles.optionContent}>
                <Text style={styles.optionTitle}>{option.title}</Text>
                <Text style={styles.optionDescription}>
                  {option.description}
                </Text>
              </View>
              <View style={[styles.radio, isSelected && styles.radioSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{disabled: !userType}}
          disabled={!userType}
          style={[styles.signupButton, !userType && styles.disabledButton]}
          onPress={handleContinue}
        >
          <Text style={styles.signupButtonText}>Create Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7FA',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 25,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 1,
    paddingRight: 12,
  },
  backText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '600',
  },
  question: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginTop: 16,
    marginBottom: 5,
  },
  questionSubtext: {
    fontSize: 13,
    color: '#888',
    marginBottom: 18,
    lineHeight: 18,
  },
  option: {
    minHeight: 78,
    borderWidth: 1,
    borderColor: '#E5D5DB',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: '#FFFBFC',
  },
  selectedOption: {
    borderColor: '#D85A7F',
    backgroundColor: '#FFF0F5',
  },
  optionEmoji: {
    fontSize: 28,
    width: 42,
    textAlign: 'center',
  },
  optionContent: {
    flex: 1,
    paddingHorizontal: 8,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 3,
  },
  optionDescription: {
    fontSize: 11,
    color: '#888',
    lineHeight: 16,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#C9B8BE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioSelected: {
    borderColor: '#D85A7F',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#D85A7F',
  },
  signupButton: {
    height: 54,
    backgroundColor: '#D85A7F',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  signupButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});

export default UserTypeScreen;