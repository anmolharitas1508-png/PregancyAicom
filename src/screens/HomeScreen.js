import React, {useRef, useState} from 'react';
import SosButton from '../components/safety/SosButton';

import {
  Alert,
  Image,
  Share,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {getApps} from '@react-native-firebase/app';
import Video from 'react-native-video';
import AppIcon from '../components/AppIcon';
import SvgIcon from '../components/SvgIcon';
import {careIcons} from '../assets/icons/careIcons';
import PregnancyDashboard from '../components/dashboard/PregnancyDashboard';
import PregnancyWeekScreen from './PregnancyWeekScreen';
import HealthDashboardScreen, {
  HealthDashboardHeader,
} from './Health/HealthDashboardScreen';
import {useHealthData} from '../state/HealthDataContext';
import {useAuth} from '../state/AuthContext';
import {fullNameOf} from '../services/api/sessionService';
import ProfileScreen from './ProfileScreen';
import {
  HealthChatScreen,
} from './TrackingScreens';
import {getAuth} from '@react-native-firebase/auth';
import {
  daysBetween,
  formatDisplayDate,
  getBabySizeComparison,
  getPregnancyProgress,
  getTrimesterProgress,
  parseDate,
} from '../utils/healthDates';
import {useAppTheme} from '../state/ThemeContext';

const babyPregnancyIcon = require('../assets/images/baby-pregnancy.png');
const dailyCareReminderIcon = require('../assets/images/daily-care-reminder-new.png');
const healthChatIcon = require('../assets/images/health-chat.png');
const doctorAppointmentIcon = require('../assets/images/doctor-appointment.png');
const moodIcon = require('../assets/images/mood.png');
const symptomCheckinIcon = require('../assets/images/symptom-checkin.png');
const pregnancyTestIcon = require('../assets/images/pregnancy-test.png');

const dailyPregnancyTips = [
  'Bring questions or changes you notice to your next prenatal visit.',
  'Every pregnancy is different. Follow the care guidance that is right for you.',
  'Check with your healthcare professional before starting or stopping medicine or supplements.',
  'Keep prenatal appointments and test results together in your health records.',
  'For severe symptoms or an emergency, seek urgent local medical care.',
];

const dashboardContent = {
  pregnant: {
    sectionTitle: 'Your pregnancy journey',
    insightTitle: 'Your baby this week',
    insight:
      'Follow your baby’s development week by week and keep your care team appointments handy.',
    items: [
      {iconImage: babyPregnancyIcon, roundedIcon: true, title: 'Baby development', subtitle: 'See what is happening this week', route: 'Pregnancy'},
      {icon: '📅', title: 'Appointments', subtitle: 'Review upcoming prenatal visits', route: 'Appointment'},
      {icon: '📝', title: 'Pregnancy symptoms', subtitle: 'Track how you are feeling', route: 'Symptoms'},
      {iconImage: pregnancyTestIcon, roundedIcon: true, title: 'Pregnancy tests', subtitle: 'Review saved test results', route: 'PregnancyTests'},
    ],
    actions: [
      {icon: '📅', title: 'Appointments', subtitle: 'View prenatal visits', route: 'Appointment'},
      {iconImage: babyPregnancyIcon, roundedIcon: true, title: 'Baby development', subtitle: 'View this week', route: 'Pregnancy'},
      {iconImage: dailyCareReminderIcon, roundedIcon: true, title: 'Daily care', subtitle: 'Checklist and water reminders', route: 'Reminders'},
      {iconImage: healthChatIcon, roundedIcon: true, title: 'Health chat', subtitle: 'Ask an educational FAQ', route: 'HealthChat'},
    ],
  },
};

const HomeScreen = ({navigation}) => {
  const {colors, isDark} = useAppTheme();
  const {healthData} = useHealthData();
  const {backendUser} = useAuth();
  // The name from onboarding / Profile wins over the sign-in name.
  const accountName =
    fullNameOf(backendUser) ||
    healthData.displayName ||
    (getApps().length > 0 ? getAuth().currentUser?.displayName || '' : '');
  const [selectedTab, setSelectedTab] = useState('Home');
  const scrollRef = useRef(null);
  const selectTab = tab => {
    setSelectedTab(tab);
    scrollRef.current?.scrollTo({y: 0, animated: false});
  };

  const content = dashboardContent.pregnant;
  const pregnancy = getPregnancyProgress(healthData.pregnancyDueDate);
  const pregnancyDueDate = parseDate(healthData.pregnancyDueDate);
  const today = new Date();
  const todayUtc = new Date(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const daysUntilDue = pregnancy
    ? daysBetween(todayUtc, pregnancy.dueDate)
    : null;
  const babySize = pregnancy ? getBabySizeComparison(pregnancy.week) : null;
  const trimesterProgress = pregnancy
    ? getTrimesterProgress(pregnancy.week, pregnancy.day)
    : null;
  const dayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      (24 * 60 * 60 * 1000),
  );
  const dailyTip = dailyPregnancyTips[(dayOfYear - 1) % dailyPregnancyTips.length];
  const timelineItems = [
    ...healthData.appointments.map(appointment => ({
      id: `appointment-${appointment.id}`,
      svgIcon: careIcons.appointments,
      iconImage: doctorAppointmentIcon,
      date: appointment.date,
      icon: '🩺',
      title: appointment.doctor || 'Appointment',
      details: [appointment.time, appointment.location].filter(Boolean).join(' · '),
    })),
    ...healthData.pregnancyTests.map(test => ({
      id: `pregnancy-test-${test.id}`,
      date: test.date,
      svgIcon: careIcons.pregnancyTests,
      iconImage: pregnancyTestIcon,
      title: 'Pregnancy test',
      details: [test.result, test.note].filter(Boolean).join(' · '),
    })),
    ...(pregnancyDueDate
      ? [{
          id: 'pregnancy-due-date',
          date: healthData.pregnancyDueDate,
          svgIcon: careIcons.dueDate,
          iconImage: babyPregnancyIcon,
          title: 'Estimated due date',
          details: 'Pregnancy milestone',
        }]
      : []),
    ...Object.entries(healthData.dailyLogs).flatMap(([date, log]) => {
      const details = [
        log.mood && `Mood: ${log.mood}`,
        log.symptoms?.length && `Symptoms: ${log.symptoms.join(', ')}`,
        log.kickCount && `${log.kickCount} baby movements logged`,
        log.contractions?.length &&
          `${log.contractions.length} contraction timings logged`,
        log.sleepHours && `${log.sleepHours} hours sleep`,
        log.exerciseMinutes && `${log.exerciseMinutes} minutes activity`,
        log.waterCups && `${log.waterCups} glasses water`,
      ].filter(Boolean);
      return details.length
        ? [{
            id: `daily-${date}`,
            date,
            svgIcon: careIcons.dailyCheckIn,
            iconImage: log.symptoms?.length
              ? symptomCheckinIcon
              : log.mood
              ? moodIcon
              : undefined,
            icon: '📝',
            title: 'Daily check-in',
            details: details.join(' · '),
          }]
        : [];
    }),
  ]
    .filter(item => parseDate(item.date))
    .sort((a, b) => b.date.localeCompare(a.date));
  const openRoute = route => {
    if (route === 'Pregnancy') {
      selectTab('Baby');
    } else if (route === 'HealthChat') {
      selectTab('AI Chat');
    } else {
      navigation.navigate(route);
    }
  };

  const exportHealthReport = async () => {
    try {
      await Share.share({
        title: 'PregnancyAico health report',
        message: JSON.stringify(healthData, null, 2),
      });
    } catch (error) {
      Alert.alert(
        'Could not export report',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };


  const renderPregnancyCard = () => (
    <View style={styles.mainCard}>
      <View style={styles.cardTopRow}>
        <View>
          <View style={styles.cardTitleRow}>
            <Image
              accessibilityLabel="Pregnancy illustration"
              source={babyPregnancyIcon}
              style={styles.cardTitleIcon}
            />
            <Text style={styles.cardSmallTitle}>Your Pregnancy</Text>
          </View>
          <Text style={styles.bigNumber}>
            {pregnancy ? `Week ${pregnancy.week}` : 'Set Due Date'}
          </Text>
        </View>
        <Image
          accessibilityLabel="Pregnancy illustration"
          source={babyPregnancyIcon}
          style={styles.cardIcon}
        />
      </View>
      <Text style={styles.cardInfo}>
        {pregnancy
          ? `Day ${pregnancy.day} • ${pregnancy.trimester} Trimester`
          : 'Add your due date to see weekly progress'}
      </Text>
      {pregnancy ? (
        <>
          <Text style={styles.dashboardMetric}>
            Baby size: about the size of {babySize}
          </Text>
          <Text style={styles.comparisonNote}>
            Fruit and vegetable comparisons are approximate.
          </Text>
          <Text style={styles.dashboardMetric}>
            {daysUntilDue >= 0
              ? `${daysUntilDue} days until your due date`
              : `${Math.abs(daysUntilDue)} days past your estimated due date`}
          </Text>
          <View style={styles.trimesterProgressHeader}>
            <Text style={styles.dashboardMetric}>
              {pregnancy.trimester} trimester progress
            </Text>
            <Text style={styles.comparisonNote}>
              {Math.round(trimesterProgress * 100)}%
            </Text>
          </View>
          <View
            accessibilityLabel={`${Math.round(trimesterProgress * 100)} percent through the ${pregnancy.trimester} trimester`}
            accessibilityRole="progressbar"
            style={styles.trimesterProgressTrack}>
            <View
              style={[
                styles.trimesterProgressFill,
                {width: `${trimesterProgress * 100}%`},
              ]}
            />
          </View>
        </>
      ) : null}
      <View style={styles.dailyTipCard}>
        <Text style={styles.dailyTipTitle}>Today's pregnancy tip</Text>
        <Text style={styles.dailyTipText}>{dailyTip}</Text>
      </View>
      <TouchableOpacity
        style={styles.cardButton}
        onPress={() => openRoute('Pregnancy')}>
        <Text style={styles.cardButtonText}>View Pregnancy →</Text>
      </TouchableOpacity>
    </View>
  );

  const renderSelectedTab = () => {
    if (selectedTab === 'Home') {
      return (
        <>
          {renderPregnancyCard()}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{content.sectionTitle}</Text>
            <TouchableOpacity onPress={() => selectTab('Health')}>
              <Text style={styles.viewAll}>View →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryCard}>
            {content.items.map((item, index) => (
              <TouchableOpacity
                key={item.title}
                style={[
                  styles.summaryRow,
                  index === content.items.length - 1 && styles.lastSummaryRow,
                ]}
                onPress={() => openRoute(item.route)}>
                <View style={styles.summaryIconBox}>
                  {item.iconVideo ? (
                    <Video
                      accessibilityLabel={`${item.title} icon`}
                      muted
                      repeat
                      resizeMode="contain"
                      source={item.iconVideo}
                      style={styles.summaryIconImage}
                    />
                  ) :
                  item.route === 'Mood' ||
                  item.route === 'Symptoms' ||
                  item.route === 'Appointment' ||
                  item.iconImage ? (
                    <Image
                      accessibilityLabel={`${item.title} icon`}
                      source={
                        item.route === 'Mood'
                          ? moodIcon
                          : item.route === 'Symptoms'
                          ? symptomCheckinIcon
                          : item.route === 'Appointment'
                          ? doctorAppointmentIcon
                          : item.iconImage
                      }
                      style={[
                        styles.summaryIconImage,
                        item.route === 'Mood' && styles.roundedIconImage,
                        item.route === 'Symptoms' &&
                          styles.roundedIconImage,
                        item.route === 'Appointment' &&
                          styles.roundedIconImage,
                      ]}
                    />
                  ) : (
                    <Text>{item.icon}</Text>
                  )}
                </View>
                <View style={styles.summaryContent}>
                  <Text style={styles.summaryTitle}>{item.title}</Text>
                  <Text style={styles.summarySubtitle}>{item.subtitle}</Text>
                </View>
                <Text style={styles.summaryArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {content.insightTitle}
            </Text>
            <View style={styles.aiPill}>
              <Text style={styles.aiPillText}>TIP</Text>
            </View>
          </View>

          <View style={styles.aiCard}>
            <View style={styles.aiIcon}>
              <Text style={styles.aiEmoji}>✨</Text>
            </View>
            <View style={styles.aiContent}>
              <Text style={styles.aiTitle}>
                {content.insightTitle}
              </Text>
              <Text style={styles.aiText}>
                {content.insight}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            {content.actions.map(action => (
              <TouchableOpacity
                key={action.title}
                style={styles.quickCard}
                onPress={() => openRoute(action.route)}>
                {action.iconVideo ? (
                  <Video
                    accessibilityLabel={`${action.title} icon`}
                    muted
                    repeat
                    resizeMode="contain"
                    source={action.iconVideo}
                    style={styles.hydrationIconImage}
                  />
                ) :
                action.route === 'Mood' ||
                action.route === 'Symptoms' ||
                action.route === 'Appointment' ||
                action.iconImage ? (
                  <Image
                    accessibilityLabel={`${action.title} icon`}
                    source={
                      action.route === 'Mood'
                        ? moodIcon
                        : action.route === 'Symptoms'
                        ? symptomCheckinIcon
                        : action.route === 'Appointment'
                        ? doctorAppointmentIcon
                        : action.iconImage
                    }
                    style={[
                      styles.hydrationIconImage,
                      (action.roundedIcon ||
                        action.route === 'Mood' ||
                        action.route === 'Symptoms' ||
                        action.route === 'Appointment') &&
                        styles.roundedIconImage,
                    ]}
                  />
                ) : (
                  <Text style={styles.quickEmoji}>{action.icon}</Text>
                )}
                <Text style={styles.quickTitle}>{action.title}</Text>
                <Text style={styles.quickSubtitle}>{action.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      );
    }

    if (selectedTab === 'Health') {
      return (
        <View style={{backgroundColor: colors.background}}>
          <HealthDashboardScreen
            navigation={navigation}
            onSelectTab={selectTab}
            showHeader={false}
          />
          <Text
            style={[
              styles.tabTitle,
              styles.healthActivityTitle,
              {color: colors.ink},
            ]}>
            Recent health activity
          </Text>
          {timelineItems.length ? (
            timelineItems.map(item => (
              <View
                key={item.id}
                style={[
                  styles.workspaceCard,
                  {backgroundColor: colors.surface},
                ]}>
                <View
                  style={[
                    styles.workspaceIcon,
                    {backgroundColor: colors.iconTile},
                  ]}>
                  {item.svgIcon ? (
                    <SvgIcon
                      accessibilityLabel={`${item.title} icon`}
                      xml={item.svgIcon}
                      size={30}
                    />
                  ) : item.iconImage ? (
                    <Image
                      accessibilityLabel={`${item.title} icon`}
                      source={item.iconImage}
                      style={styles.workspaceImage}
                    />
                  ) : (
                    <Text style={styles.workspaceEmoji}>{item.icon}</Text>
                  )}
                </View>
                <View style={styles.workspaceText}>
                  <Text style={[styles.workspaceTitle, {color: colors.ink}]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.workspaceDetails, {color: colors.muted}]}>
                    {formatDisplayDate(parseDate(item.date))}
                    {item.details ? ` · ${item.details}` : ''}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View
              style={[
                styles.emptyCard,
                {backgroundColor: colors.surface},
              ]}>
              <Text style={[styles.workspaceTitle, {color: colors.ink}]}>
                No health activity yet
              </Text>
              <Text style={[styles.workspaceDetails, {color: colors.muted}]}>
                Pregnancy milestones, appointments, and daily check-ins will appear here.
              </Text>
            </View>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            onPress={exportHealthReport}
            style={[
              styles.exportButton,
              {backgroundColor: colors.palePink},
            ]}>
            <SvgIcon xml={careIcons.healthReport} size={24} onDark={isDark} />
            <Text style={[styles.exportButtonText, {color: colors.pink}]}>
              Export health report
            </Text>
          </TouchableOpacity>
          <Text style={[styles.exportNote, {color: colors.muted}]}>
            Your report is shared only after you choose an app in the system
            share sheet.
          </Text>
        </View>
      );
    }

    return null;
  };

  const renderActiveScreen = () => {
    if (selectedTab === 'Home') {
      return (
        <PregnancyDashboard
          navigation={navigation}
          onSelectTab={selectTab}
          displayName={accountName || healthData.displayName || healthData.name}
        />
      );
    }
    if (selectedTab === 'Baby') {
      return <PregnancyWeekScreen navigation={navigation} />;
    }
    if (selectedTab === 'AI Chat') {
      return <HealthChatScreen navigation={navigation} />;
    }
    if (selectedTab === 'Profile') {
      return (
        <ProfileScreen
          embedded
          navigation={navigation}
          onBack={() => selectTab('Home')}
        />
      );
    }

    const isHealthTab = selectedTab === 'Health';

    return (
      <>
      {isHealthTab ? (
        <HealthDashboardHeader
          style={[
            styles.fixedTabHeader,
            {backgroundColor: colors.background, borderBottomColor: colors.border},
          ]}
        />
      ) : null}
      <ScrollView
        ref={scrollRef}
        style={[styles.scrollView, {backgroundColor: colors.background}]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isHealthTab && styles.scrollContentBelowHeader,
        ]}>
        {selectedTab !== 'Health' ? (
          <View style={styles.header}>
            <Text style={styles.userName}>
              {selectedTab === 'Home' ? 'Your Pregnancy Companion' : selectedTab}
            </Text>
          </View>
        ) : null}
        {renderSelectedTab()}
        <View style={styles.scrollSpacer} />
      </ScrollView>
      </>
    );
  };

  const bottomTabs = [
    {key: 'Home', icon: 'home'},
    {key: 'Baby', icon: 'baby'},
    {key: 'AI Chat', icon: 'insight'},
    {key: 'Health', icon: 'heartPulse'},
    {key: 'Profile', icon: 'profile'},
  ];

  return (
    <SafeAreaView
      style={[styles.container, {backgroundColor: colors.background}]}
      edges={['top', 'bottom']}>
      <View style={styles.mainContent}>
        {renderActiveScreen()}
        {/* Red-flag safety: SOS on Home, just above the nav bar. */}
        {selectedTab === 'Home' ? (
          <SosButton />
        ) : null}
      </View>
      <View
        style={[
          styles.bottomNav,
          {backgroundColor: colors.surface, borderTopColor: colors.border},
        ]}>
        {bottomTabs.map(tab => {
          const isSelected = selectedTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.key}
              accessibilityState={{selected: isSelected}}
              activeOpacity={0.8}
              onPress={() => selectTab(tab.key)}
              style={styles.navItem}>
              <View style={styles.navIconContainer}>
                <AppIcon
                  name={tab.icon}
                  size={21}
                  color={isSelected ? colors.pink : colors.muted}
                />
              </View>
              {!isSelected ? (
                <Text style={[styles.navText, {color: colors.muted}]}>
                  {tab.key}
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mainContent: {
    flex: 1,
  },
  healthActivityTitle: {
    marginTop: 16,
  },

  scrollView: {
    backgroundColor: '#FFF8FC',
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },

  scrollContentBelowHeader: {
    paddingTop: 14,
  },

  fixedTabHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 16,
    zIndex: 1,
  },

  scrollSpacer: {
    height: 30,
  },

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
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitleEmoji: {
    fontSize: 18,
  },
  cardTitleIcon: {
    width: 28,
    height: 28,
    resizeMode: 'contain',
  },

  bigNumber: {
    fontSize: 27,
    fontWeight: '800',
    color: '#17131A',
  },

  cardEmoji: {
    fontSize: 45,
  },
  cardIcon: {
    width: 64,
    height: 64,
    resizeMode: 'contain',
  },

  cardInfo: {
    fontSize: 14,
    color: '#6F6570',
    marginTop: 12,
  },
  dashboardMetric: {
    color: '#514852',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  comparisonNote: {
    color: '#817783',
    fontSize: 11,
    marginTop: 3,
  },
  trimesterProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  trimesterProgressTrack: {
    height: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    marginTop: 7,
    overflow: 'hidden',
  },
  trimesterProgressFill: {
    height: '100%',
    backgroundColor: '#D85A7F',
    borderRadius: 4,
  },
  dailyTipCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 16,
    padding: 14,
  },
  dailyTipTitle: {
    color: '#17131A',
    fontSize: 13,
    fontWeight: '700',
  },
  dailyTipText: {
    color: '#6F6570',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },

  cycleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 5,
  },

  ovulationRow: {
    marginTop: 8,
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

  lastSummaryRow: {
    borderBottomWidth: 0,
  },

  summaryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F8EEF7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  summaryIconImage: {
    width: 38,
    height: 38,
    resizeMode: 'contain',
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

  tabTitle: {
    color: '#17131A',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 5,
  },

  tabSubtitle: {
    color: '#8D8490',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 18,
  },

  workspaceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    marginBottom: 10,
    elevation: 2,
  },

  workspaceIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8EEF7',
  },

  workspaceEmoji: {
    fontSize: 20,
  },
  workspaceImage: {
    width: 36,
    height: 36,
    resizeMode: 'contain',
  },

  workspaceText: {
    flex: 1,
    marginLeft: 12,
  },

  workspaceTitle: {
    color: '#17131A',
    fontSize: 14,
    fontWeight: '700',
  },

  workspaceDetails: {
    color: '#8D8490',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    elevation: 2,
  },

  journalActions: {
    marginBottom: 10,
  },

  journalAction: {
    minHeight: 46,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 15,
    marginBottom: 9,
  },

  journalActionText: {
    color: '#D85A7F',
    fontSize: 13,
    fontWeight: '700',
  },
  journalActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  journalActionIcon: {
    width: 28,
    height: 28,
    marginRight: 8,
    resizeMode: 'contain',
  },

  exportButton: {
    minHeight: 50,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#FDE3EC',
    marginTop: 8,
  },

  exportButtonText: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
  },

  exportNote: {
    color: '#8D8490',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },

  summaryArrow: {
    fontSize: 18,
    color: '#B0A5AE',
  },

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

  hydrationIconImage: {
    width: 48,
    height: 48,
    marginBottom: 10,
    resizeMode: 'contain',
  },

  roundedIconImage: {
    borderRadius: 10,
    overflow: 'hidden',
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

  bottomNav: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0E7ED',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    elevation: 10,
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    paddingVertical: 2,
  },

  navIconContainer: {
    alignItems: 'center',
    borderRadius: 16,
    height: 30,
    justifyContent: 'center',
    marginBottom: 2,
    width: 40,
  },

  navText: {
    fontSize: 10,
    color: '#8D8490',
    textAlign: 'center',
    includeFontPadding: false,
  },

});

export default HomeScreen;
