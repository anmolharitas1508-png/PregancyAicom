import React from 'react';
import {Ruler, Scale} from 'lucide-react-native';
import {Text, View} from 'react-native';
import {colors} from '../../theme/colors';
import {styles} from './babyStyles';

const Measurement = ({icon: Icon, label, value, sourceValue}) => (
  <View style={styles.measurementItem}>
    <View style={styles.measurementIcon}>
      <Icon size={17} color={colors.pink} />
    </View>
    <View style={styles.measurementCopy}>
      <Text style={styles.measurementLabel}>{label}</Text>
      <Text style={styles.measurementValue}>{value || 'Not listed'}</Text>
      {sourceValue ? (
        <Text style={styles.measurementSourceValue}>{sourceValue}</Text>
      ) : null}
    </View>
  </View>
);

const BabySizeCard = ({development}) => {
  const checkpoint = development?.measurement;

  return (
    <View style={styles.contentCard}>
      <Text style={styles.cardTitle}>Baby size</Text>
      {checkpoint ? (
        <>
          <Text style={styles.checkpointLabel}>
            Approximate published checkpoint · week {development.week}
          </Text>
          {checkpoint.fruit ? (
            <Text style={styles.fruitComparison}>
              About the size of {checkpoint.fruit}
            </Text>
          ) : null}
          <View style={styles.measurementRow}>
            <Measurement
              icon={Ruler}
              label="Approx. length"
              value={checkpoint.length}
              sourceValue={
                checkpoint.sourceLength &&
                checkpoint.sourceLength !== checkpoint.length
                  ? `Source: ${checkpoint.sourceLength}`
                  : null
              }
            />
            <Measurement
              icon={Scale}
              label="Approx. weight"
              value={checkpoint.weight}
              sourceValue={
                checkpoint.sourceWeight &&
                checkpoint.sourceWeight !== checkpoint.weight
                  ? `Source: ${checkpoint.sourceWeight}`
                  : null
              }
            />
          </View>
          <Text style={styles.disclaimer}>
            General estimates only; this checkpoint is not an assessment of
            your baby’s individual growth.
          </Text>
        </>
      ) : (
        <Text style={styles.bodyText}>
          The cited clinical guide lists approximate length and weight at
          selected month-end checkpoints, not for every week. No numeric
          checkpoint is listed for week {development?.week || '—'}.
        </Text>
      )}
      
      





    </View>
  );
};

export default BabySizeCard;
