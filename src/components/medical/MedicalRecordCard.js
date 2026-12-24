import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {useHealthStyles} from '../health/healthStyles';
import MedicalAttachmentList from './MedicalAttachmentList';

const MedicalRecordCard = ({
  title,
  subtitle,
  details,
  status,
  attachments,
  onEdit,
  onDelete,
  onComplete,
  completeLabel = 'Mark completed',
}) => {
  const styles = useHealthStyles();
  return (
    <View style={styles.entry}>
      <Text style={styles.entryTitle}>{title}</Text>
      {subtitle ? <Text style={styles.entryDetails}>{subtitle}</Text> : null}
      {status ? <Text style={styles.entryWarning}>{status}</Text> : null}
      {details ? <Text style={styles.entryDetails}>{details}</Text> : null}
      {attachments?.length ? (
        <MedicalAttachmentList attachments={attachments} />
      ) : null}
      <View style={styles.entryActions}>
        {onComplete ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onComplete}
            style={styles.entryAction}>
            <Text style={styles.entryActionText}>{completeLabel}</Text>
          </TouchableOpacity>
        ) : null}
        {onEdit ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onEdit}
            style={styles.entryAction}>
            <Text style={styles.entryActionText}>Edit</Text>
          </TouchableOpacity>
        ) : null}
        {onDelete ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onDelete}
            style={[styles.entryAction, styles.deleteAction]}>
            <Text style={[styles.entryActionText, styles.deleteActionText]}>
              Delete
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export default MedicalRecordCard;
