import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';

const LifeStageScreen = ({navigation}) => {
  const [selectedStage, setSelectedStage] = useState(null);

  const lifeStages = [
    {
      id: 'cycle',
      emoji: '🌸',
      title: 'Cycle & Period Care',
      description:
        'Track your period, cycle, symptoms, mood and missed periods.',
    },

    {
      id: 'ttc',
      emoji: '💗',
      title: 'Trying to Conceive',
      description:
        'Track fertile days, ovulation, pregnancy tests and preconception health.',
    },

    {
      id: 'pregnancy',
      emoji: '🤰',
      title: 'Pregnancy',
      description:
        'Follow your pregnancy journey, baby development, symptoms and daily tasks.',
    },

    {
      id: 'postpartum',
      emoji: '🍼',
      title: 'Postpartum',
      description:
        'Track recovery, mood, feeding, baby care and postpartum health.',
    },
  ];

  const handleContinue = () => {
    if (!selectedStage) {
      return;
    }

    console.log('Selected Life Stage:', selectedStage);

    // Abhi testing ke liye Home par bhej rahe hain
    navigation.navigate('Home', {
      userType: selectedStage,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>💗</Text>

          <Text style={styles.title}>
            How can we support you?
          </Text>

          <Text style={styles.subtitle}>
            Choose what you're currently focusing on.
          </Text>

          <Text style={styles.smallText}>
            You can change this anytime.
          </Text>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>

          {lifeStages.map(stage => {
            const isSelected = selectedStage === stage.id;

            return (
              <TouchableOpacity
                key={stage.id}
                activeOpacity={0.8}
                style={[
                  styles.optionCard,
                  isSelected && styles.selectedCard,
                ]}
                onPress={() => setSelectedStage(stage.id)}>

                {/* Emoji */}
                <View style={styles.emojiContainer}>
                  <Text style={styles.optionEmoji}>
                    {stage.emoji}
                  </Text>
                </View>

                {/* Text */}
                <View style={styles.textContainer}>
                  <Text style={styles.optionTitle}>
                    {stage.title}
                  </Text>

                  <Text style={styles.optionDescription}>
                    {stage.description}
                  </Text>
                </View>

                {/* Radio */}
                <View
                  style={[
                    styles.radio,
                    isSelected && styles.radioSelected,
                  ]}>
                  {isSelected && (
                    <View style={styles.radioDot} />
                  )}
                </View>

              </TouchableOpacity>
            );
          })}

        </View>

        {/* Continue */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            !selectedStage && styles.disabledButton,
          ]}
          disabled={!selectedStage}
          onPress={handleContinue}>

          <Text style={styles.continueText}>
            Continue
          </Text>

        </TouchableOpacity>

        <Text style={styles.footer}>
          You can update your preferences later from your profile.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8FC',
  },

  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 35,
    paddingBottom: 30,
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  emoji: {
    fontSize: 45,
    marginBottom: 15,
  },

  title: {
    fontSize: 27,
    fontWeight: '700',
    color: '#17131A',
    textAlign: 'center',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 15,
    color: '#8D8490',
    textAlign: 'center',
    lineHeight: 22,
  },

  smallText: {
    fontSize: 13,
    color: '#8D8490',
    marginTop: 5,
  },

  optionsContainer: {
    gap: 14,
  },

  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',

    borderWidth: 1,
    borderColor: '#EFE3F7',

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  selectedCard: {
    borderColor: '#F68AA8',
    backgroundColor: '#FFF7FA',
  },

  emojiContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#EFE3F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  optionEmoji: {
    fontSize: 25,
  },

  textContainer: {
    flex: 1,
    paddingRight: 8,
  },

  optionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#17131A',
    marginBottom: 5,
  },

  optionDescription: {
    fontSize: 13,
    color: '#8D8490',
    lineHeight: 19,
  },

  radio: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D8CDD8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  radioSelected: {
    borderColor: '#F68AA8',
  },

  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#F68AA8',
  },

  continueButton: {
    height: 54,
    backgroundColor: '#F68AA8',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },

  disabledButton: {
    backgroundColor: '#E6DDE3',
  },

  continueText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  footer: {
    textAlign: 'center',
    color: '#8D8490',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 18,
  },
});

export default LifeStageScreen;
