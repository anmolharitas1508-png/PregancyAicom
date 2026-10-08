import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from 'react-native';


const HomeScreen = ({navigation}) => {

  // Temporary user type
  // Later this will come from Signup / backend
  const userType = 'woman';


  const renderLifeStageCard = () => {

    // --------------------------------
    // TEENAGER
    // --------------------------------

    if (userType === 'teenager') {
      return (
        <View style={styles.mainCard}>

          <View style={styles.cardTopRow}>

            <View>
              <Text style={styles.cardSmallTitle}>
                🌸 Your Cycle
              </Text>

              <Text style={styles.bigNumber}>
                Cycle Day 12
              </Text>
            </View>

            <Text style={styles.cardEmoji}>
              🌸
            </Text>

          </View>

          <Text style={styles.cardInfo}>
            Expected period in 15 days
          </Text>

          <TouchableOpacity style={styles.cardButton} onPress={() => navigation.navigate('Cycle')}>
            <Text style={styles.cardButtonText}>
              View Cycle →
            </Text>
          </TouchableOpacity>

        </View>
      );
    }


    // --------------------------------
    // WOMAN
    // --------------------------------

    if (userType === 'woman') {
      return (
        <View style={styles.mainCard}>

          <View style={styles.cardTopRow}>

            <View>
              <Text style={styles.cardSmallTitle}>
                💗 Your Cycle
              </Text>

              <Text style={styles.bigNumber}>
                Cycle Day 12
              </Text>
            </View>

            <Text style={styles.cardEmoji}>
              💗
            </Text>

          </View>

          <View style={styles.cycleRow}>

            <View>
              <Text style={styles.infoLabel}>
                Expected Period
              </Text>

              <Text style={styles.infoValue}>
                Oct 14
              </Text>
            </View>

            <View>
              <Text style={styles.infoLabel}>
                Cycle Length
              </Text>

              <Text style={styles.infoValue}>
                28 days
              </Text>
            </View>

          </View>

          <TouchableOpacity style={styles.cardButton} onPress={() => navigation.navigate('Cycle')}>
            <Text style={styles.cardButtonText}>
              View Cycle →
            </Text>
          </TouchableOpacity>

        </View>
      );
    }


    // --------------------------------
    // PREGNANT
    // --------------------------------

    if (userType === 'pregnant') {
      return (
        <View style={styles.mainCard}>

          <View style={styles.cardTopRow}>

            <View>
              <Text style={styles.cardSmallTitle}>
                🤰 Your Pregnancy
              </Text>

              <Text style={styles.bigNumber}>
                Week 18
              </Text>
            </View>

            <Text style={styles.cardEmoji}>
              🤰
            </Text>

          </View>

          <Text style={styles.cardInfo}>
            Day 3 • Second Trimester
          </Text>

          <TouchableOpacity style={styles.cardButton} onPress={() => navigation.navigate('Pregnancy')}>
            <Text style={styles.cardButtonText}>
              View Pregnancy →
            </Text>
          </TouchableOpacity>

        </View>
      );
    }


    // --------------------------------
    // POSTPARTUM
    // --------------------------------

    if (userType === 'postpartum') {
      return (
        <View style={styles.mainCard}>

          <View style={styles.cardTopRow}>

            <View>
              <Text style={styles.cardSmallTitle}>
                🍼 Postpartum Journey
              </Text>

              <Text style={styles.bigNumber}>
                Recovery Day 24
              </Text>
            </View>

            <Text style={styles.cardEmoji}>
              🍼
            </Text>

          </View>

          <Text style={styles.cardInfo}>
            Focus on recovery, mood & baby care
          </Text>

          <TouchableOpacity style={styles.cardButton} onPress={() => navigation.navigate('Recovery')}>
            <Text style={styles.cardButtonText}>
              View Recovery →
            </Text>
          </TouchableOpacity>

        </View>
      );
    }

    return null;
  };


  return (
    <SafeAreaView style={styles.container}>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* ================= HEADER ================= */}

        <View style={styles.header}>

          <View>

            <Text style={styles.greeting}>
              Good morning 👋
            </Text>

            <Text style={styles.userName}>
              Your Health Companion
            </Text>

          </View>

          <TouchableOpacity style={styles.searchButton} onPress={() => navigation.navigate('Tools')}>
            <Text style={styles.searchIcon}>
              🔍
            </Text>
          </TouchableOpacity>

        </View>


        {/* ================= LIFE STAGE CARD ================= */}

        {renderLifeStageCard()}


        {/* ================= DAILY HEALTH SUMMARY ================= */}

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            Daily Health Summary
          </Text>

          <TouchableOpacity onPress={() => navigation.navigate('Timeline')}>
            <Text style={styles.viewAll}>
              View →
            </Text>
          </TouchableOpacity>

        </View>


        <View style={styles.summaryCard}>

          {/* Medicine */}

          <TouchableOpacity style={styles.summaryRow} onPress={() => navigation.navigate('Medicines')}>

            <View style={styles.summaryIconBox}>
              <Text>💊</Text>
            </View>

            <View style={styles.summaryContent}>

              <Text style={styles.summaryTitle}>
                Medicines
              </Text>

              <Text style={styles.summarySubtitle}>
                2 of 3 medicines logged
              </Text>

            </View>

            <Text style={styles.summaryStatus}>
              2/3
            </Text>

          </TouchableOpacity>


          {/* Mood */}

          <TouchableOpacity style={styles.summaryRow} onPress={() => navigation.navigate('Mood')}>

            <View style={styles.summaryIconBox}>
              <Text>😊</Text>
            </View>

            <View style={styles.summaryContent}>

              <Text style={styles.summaryTitle}>
                Mood
              </Text>

              <Text style={styles.summarySubtitle}>
                Feeling okay today
              </Text>

            </View>

            <Text style={styles.summaryArrow}>
              →
            </Text>

          </TouchableOpacity>


          {/* Symptoms */}

          <TouchableOpacity style={styles.summaryRow} onPress={() => navigation.navigate('Symptoms')}>

            <View style={styles.summaryIconBox}>
              <Text>🌸</Text>
            </View>

            <View style={styles.summaryContent}>

              <Text style={styles.summaryTitle}>
                Symptoms
              </Text>

              <Text style={styles.summarySubtitle}>
                1 symptom logged
              </Text>

            </View>

            <Text style={styles.summaryArrow}>
              →
            </Text>

          </TouchableOpacity>


          {/* Appointment */}

          <TouchableOpacity style={styles.summaryRow} onPress={() => navigation.navigate('Appointment')}>

            <View style={styles.summaryIconBox}>
              <Text>📅</Text>
            </View>

            <View style={styles.summaryContent}>

              <Text style={styles.summaryTitle}>
                Appointment
              </Text>

              <Text style={styles.summarySubtitle}>
                Thursday • 10:30 AM
              </Text>

            </View>

            <Text style={styles.summaryArrow}>
              →
            </Text>

          </TouchableOpacity>

        </View>


        {/* ================= AI INSIGHT ================= */}

        <View style={styles.sectionHeader}>

          <Text style={styles.sectionTitle}>
            AI Insight
          </Text>

          <View style={styles.aiPill}>
            <Text style={styles.aiPillText}>
              AI
            </Text>
          </View>

        </View>


        <TouchableOpacity style={styles.aiCard} onPress={() => navigation.navigate('Insight')}>

          <View style={styles.aiIcon}>
            <Text style={styles.aiEmoji}>
              ✨
            </Text>
          </View>

          <View style={styles.aiContent}>

            <Text style={styles.aiTitle}>
              Today's Insight
            </Text>

            <Text style={styles.aiText}>
              Keep tracking your cycle, symptoms and mood
              to better understand your health patterns.
            </Text>

            <Text style={styles.aiLink}>
              Learn more →
            </Text>

          </View>

        </TouchableOpacity>


        {/* ================= QUICK ACTIONS ================= */}

        <Text style={styles.sectionTitle}>
          Quick Actions
        </Text>


        <View style={styles.quickGrid}>

          {/* Period */}

          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('LogPeriod')}>

            <Text style={styles.quickEmoji}>
              🩸
            </Text>

            <Text style={styles.quickTitle}>
              Log Period
            </Text>

            <Text style={styles.quickSubtitle}>
              Record your period
            </Text>

          </TouchableOpacity>


          {/* Mood */}

          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Mood')}>

            <Text style={styles.quickEmoji}>
              😊
            </Text>

            <Text style={styles.quickTitle}>
              Mood
            </Text>

            <Text style={styles.quickSubtitle}>
              How are you feeling?
            </Text>

          </TouchableOpacity>


          {/* Symptoms */}

          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Symptoms')}>

            <Text style={styles.quickEmoji}>
              📝
            </Text>

            <Text style={styles.quickTitle}>
              Symptoms
            </Text>

            <Text style={styles.quickSubtitle}>
              Log a symptom
            </Text>

          </TouchableOpacity>


          {/* Medicine */}

          <TouchableOpacity style={styles.quickCard} onPress={() => navigation.navigate('Medicines')}>

            <Text style={styles.quickEmoji}>
              💊
            </Text>

            <Text style={styles.quickTitle}>
              Medicine
            </Text>

            <Text style={styles.quickSubtitle}>
              Track medicine
            </Text>

          </TouchableOpacity>

        </View>


        {/* ================= BOTTOM SPACE ================= */}

        <View style={{height: 30}} />

      </ScrollView>


      {/* ================= BOTTOM NAVIGATION ================= */}

      <View style={styles.bottomNav}>

        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>

          <Text style={styles.activeNavIcon}>
            🏠
          </Text>

          <Text style={styles.activeNavText}>
            Today
          </Text>

        </TouchableOpacity>


        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Timeline')}>

          <Text style={styles.navIcon}>
            📅
          </Text>

          <Text style={styles.navText}>
            Timeline
          </Text>

        </TouchableOpacity>


        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Tools')}>

          <Text style={styles.navIcon}>
            🧰
          </Text>

          <Text style={styles.navText}>
            Tools
          </Text>

        </TouchableOpacity>


        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Journal')}>

          <Text style={styles.navIcon}>
            📖
          </Text>

          <Text style={styles.navText}>
            Journal
          </Text>

        </TouchableOpacity>


        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Profile')}>

          <Text style={styles.navIcon}>
            👤
          </Text>

          <Text style={styles.navText}>
            Profile
          </Text>

        </TouchableOpacity>

      </View>

    </SafeAreaView>
  );
};


const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#FFF8FC',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },


  // ================= HEADER =================

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  greeting: {
    fontSize: 15,
    color: '#8D8490',
    marginBottom: 4,
  },

  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#17131A',
  },

  searchButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },

  searchIcon: {
    fontSize: 20,
  },


  // ================= MAIN CARD =================

  mainCard: {
    backgroundColor: '#FDE3EC',
    borderRadius: 28,
    padding: 22,
    marginBottom: 25,
  },

  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cardSmallTitle: {
    fontSize: 15,
    color: '#8D8490',
    marginBottom: 8,
  },

  bigNumber: {
    fontSize: 27,
    fontWeight: '800',
    color: '#17131A',
  },

  cardEmoji: {
    fontSize: 45,
  },

  cardInfo: {
    fontSize: 14,
    color: '#6F6570',
    marginTop: 12,
  },

  cycleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 5,
  },

  infoLabel: {
    fontSize: 12,
    color: '#8D8490',
    marginBottom: 4,
  },

  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#17131A',
  },

  cardButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    marginTop: 18,
  },

  cardButtonText: {
    color: '#D85A7F',
    fontSize: 13,
    fontWeight: '700',
  },


  // ================= SECTION =================

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#17131A',
    marginBottom: 12,
  },

  viewAll: {
    color: '#D85A7F',
    fontSize: 13,
    fontWeight: '600',
  },


  // ================= SUMMARY =================

  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 25,
    elevation: 3,
  },

  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F2EAF0',
  },

  summaryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F8EEF7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  summaryContent: {
    flex: 1,
    marginLeft: 12,
  },

  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#17131A',
  },

  summarySubtitle: {
    fontSize: 12,
    color: '#8D8490',
    marginTop: 3,
  },

  summaryStatus: {
    fontSize: 13,
    fontWeight: '700',
    color: '#86C9A7',
  },

  summaryArrow: {
    fontSize: 18,
    color: '#B0A5AE',
  },


  // ================= AI =================

  aiPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },

  aiPillText: {
    color: '#D85A7F',
    fontSize: 11,
    fontWeight: '800',
  },

  aiCard: {
    flexDirection: 'row',
    backgroundColor: '#EFE3F7',
    borderRadius: 24,
    padding: 18,
    marginBottom: 25,
  },

  aiIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  aiEmoji: {
    fontSize: 22,
  },

  aiContent: {
    flex: 1,
    marginLeft: 14,
  },

  aiTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#17131A',
    marginBottom: 5,
  },

  aiText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#6F6570',
  },

  aiLink: {
    color: '#D85A7F',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },


  // ================= QUICK ACTIONS =================

  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  quickCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 17,
    marginBottom: 12,
    elevation: 2,
  },

  quickEmoji: {
    fontSize: 25,
    marginBottom: 10,
  },

  quickTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#17131A',
  },

  quickSubtitle: {
    fontSize: 11,
    color: '#8D8490',
    marginTop: 4,
    lineHeight: 16,
  },


  // ================= BOTTOM NAV =================

  bottomNav: {
    height: 72,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0E7ED',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    elevation: 10,
  },

  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 55,
  },

  navIcon: {
    fontSize: 20,
    marginBottom: 3,
  },

  activeNavIcon: {
    fontSize: 21,
    marginBottom: 3,
  },

  navText: {
    fontSize: 10,
    color: '#8D8490',
  },

  activeNavText: {
    fontSize: 10,
    color: '#F68AA8',
    fontWeight: '700',
  },

});

export default HomeScreen;