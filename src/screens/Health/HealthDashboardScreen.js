import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {ArrowRight, Lock} from 'lucide-react-native';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {sortRecordsNewestFirst} from '../../services/health/recordService';
import {useAppTheme} from '../../state/ThemeContext';
import {
  isKickCounterLocked,
  useKickDashboard, 
} from '../../services/api/kickService';
 
const images = {
  weight: require('../../assets/images/health/weight.png'),
  kicks: require('../../assets/images/health/kick-counter.png'),
  appointments: require('../../assets/images/health/appointments.png'),
  hospitalBag: require('../../assets/images/health/hospital-bag.png'),
  kegelExercise: require('../../assets/images/health/kegel-exercise.png'),
};


const TINTS = {
  weight: '#FFE5F2',
  kicks: '#F3EAFF',
  appointments: '#FFF1E4',
  hospitalBag: '#E9F6F1',
  kegelExercise: '#FCEAF2',
};

const weightValue = healthData => {
  const latest = sortRecordsNewestFirst(healthData.weightLogs)[0];
  if (latest) {
    return {value: `${latest.weightKg} kg`, note: 'Latest entry'};
  }
  return Number.isFinite(healthData.weightKg)
    ? {value: `${healthData.weightKg} kg`, note: 'From your profile'}
    : {value: null, note: 'Record a measurement'};
};


const kicksCard = dashboard => {
  if (!dashboard) {
    return {value: null, subtitle: 'Time a kick-count session', locked: false};
  }
  if (isKickCounterLocked(dashboard)) {
    return {
      value: null,
      subtitle: Number.isFinite(dashboard.current_week)
        ? `Unlocks at week ${dashboard.unlock_week}`
        : 'Add your pregnancy to unlock',
      locked: true,
    };
  }
  const kicks = dashboard.today?.kicks || 0;
  return {
    value: `${kicks} ${kicks === 1 ? 'kick' : 'kicks'}`,
    subtitle: 'Today',
    locked: false,
  };
};

export const healthToolActions = (healthData, kickDashboard) => {
  const weight = weightValue(healthData);
  const kicks = kicksCard(kickDashboard);
  return [
    {
      id: 'weight',
      title: 'Weight',
      value: weight.value,
      subtitle: weight.note,
    },
    {
      id: 'kicks',
      title: 'Baby kick counter',
      value: kicks.value,
      subtitle: kicks.subtitle,
      locked: kicks.locked,
    },
    {
      id: 'appointments',
      title: 'Doctor appointments',
      subtitle: 'Plan and note your visits',
    },
    {
      id: 'hospitalBag',
      title: 'Hospital bag',
      subtitle: 'Pack for the big day',
    },
    {
      id: 'kegelExercise',
      title: 'Kegel exercise',
      value: 'Guide',
      subtitle: 'Pelvic floor exercise guide',
    },
  ];
};

const HealthToolCard = ({action, onPress}) => {
  const {colors, isDark} = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={[
        action.title,
        action.locked ? 'Locked' : null,
        action.value,
        action.subtitle,
      ]
        .filter(Boolean)
        .join('. ')}
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        cardStyles.card,
        {
          backgroundColor: isDark ? colors.surface : TINTS[action.id],
          borderColor: isDark ? colors.border : 'transparent',
        },
      ]}>
      <View style={cardStyles.imageWrap}>
        <Image
          source={images[action.id]}
          resizeMode="contain"
          style={cardStyles.image}
          accessibilityIgnoresInvertColors
        />
        {action.locked ? (
          <View
            style={[
              cardStyles.lockBadge,
              {backgroundColor: isDark ? colors.palePink : '#FFFFFF'},
            ]}>
            <Lock size={14} color={colors.pink} />
          </View>
        ) : null}
      </View>
      <View style={cardStyles.body}>
        <Text numberOfLines={1} style={[cardStyles.title, {color: colors.ink}]}>
          {action.title}
        </Text>
        {action.value ? (
          <Text style={[cardStyles.value, {color: colors.pink}]}>
            {action.value}
          </Text>
        ) : null}
        <View style={cardStyles.footer}>
          <Text
            numberOfLines={2}
            style={[cardStyles.subtitle, {color: colors.muted}]}>
            {action.subtitle}
          </Text>
          <View
            style={[
              cardStyles.arrow,
              {backgroundColor: isDark ? colors.palePink : '#FFFFFF'},
            ]}>
            <ArrowRight size={14} color={colors.pink} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const HealthDashboardHeader = ({style}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  return (
    <View style={style}>
      <Text style={[styles.title, {color: colors.ink}]}>
        Mother’s health dashboard
      </Text>
      <Text style={[styles.subtitle, {color: colors.muted}]}>
        Your tracker records are saved to this pregnancy profile on this device.
      </Text>
    </View>
  );
};

const HealthDashboardScreen = ({navigation, showHeader = true}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData, hydrated} = useHealthData();
  const {dashboard: kickDashboard} = useKickDashboard(navigation);

  if (!hydrated) {
    return (
      <View style={[styles.card, {backgroundColor: colors.surface}]}>
        <ActivityIndicator color={colors.pink} />
        <Text style={[styles.infoText, {color: colors.muted}]}>
          Loading your health records…
        </Text>
      </View>
    );
  }

  const openHealthTool = action => {
    if (action === 'weight') {
      navigation.navigate('WeightTracker');
    } else if (action === 'kicks') {
      navigation.navigate('KickCounter');
    } else if (action === 'appointments') {
      navigation.navigate('Appointment');
    } else if (action === 'hospitalBag') {
      navigation.navigate('HospitalBag');
    } else if (action === 'kegelExercise') {
      navigation.navigate('KegelExercise');
    }
  };

  return (
    <View>
      {showHeader ? <HealthDashboardHeader /> : null}
      <View style={cardStyles.grid}>
        {healthToolActions(healthData, kickDashboard).map(action => (
          <HealthToolCard
            key={action.id}
            action={action}
            onPress={() => openHealthTool(action.id)}
          />
        ))}
      </View>
    </View>
  );
};

const cardStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48.5%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  imageWrap: {
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  image: {width: '100%', height: '100%'},
  lockBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {flex: 1},
  title: {fontSize: 14, fontWeight: '800'},
  value: {fontSize: 18, fontWeight: '800', marginTop: 2},
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: 4,
  },
  subtitle: {flex: 1, fontSize: 11, lineHeight: 15, marginRight: 6},
  arrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default HealthDashboardScreen;
