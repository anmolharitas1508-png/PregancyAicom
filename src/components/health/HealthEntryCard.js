import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {useHealthStyles} from './healthStyles';

const HealthEntryCard = ({
  title,
  details,
  dateLabel,
  warning,
  onEdit,
  onDelete,
}) => {
  const styles = useHealthStyles();
  return (
  <View style={styles.entry}>
    <Text style={styles.entryTitle}>{title}</Text>
    <Text style={styles.entryDetails}>
      {[dateLabel, details].filter(Boolean).join(' · ')}
    </Text>
    {warning ? <Text style={styles.entryWarning}>{warning}</Text> : null}
    <View style={styles.entryActions}>
      {onEdit ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onEdit}
          style={styles.entryAction}>
          <Text style={styles.entryActionText}>Edit</Text>
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onDelete}
        style={[styles.entryAction, styles.deleteAction]}>
        <Text style={[styles.entryActionText, styles.deleteActionText]}>
          Delete
        </Text>
      </TouchableOpacity>
    </View>
  </View>
  );
};

export default HealthEntryCard;
