import React, {useState} from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {healthStyles as styles} from '../health/healthStyles';

const isImage = file =>
  file.mimeType?.startsWith('image/') ||
  /\.(?:jpe?g|png)$/i.test(file.name || '');

const MedicalAttachmentList = ({attachments}) => {
  const [preview, setPreview] = useState(null);

  const openFile = async file => {
    try {
      await Linking.openURL(file.uri);
    } catch (error) {
      Alert.alert(
        'Could not open document',
        error instanceof Error
          ? error.message
          : 'Try opening the original file in your document provider.',
      );
    }
  };

  return (
    <View>
      {attachments.map((file, index) => (
        <TouchableOpacity
          key={`${file.uri}-${index}`}
          accessibilityRole="button"
          onPress={() =>
            isImage(file) ? setPreview(file) : openFile(file)
          }
          style={[styles.entryAction, {alignSelf: 'flex-start', marginTop: 8}]}>
          <Text style={styles.entryActionText}>
            {isImage(file) ? 'Preview image' : 'Open PDF'} · {file.name}
          </Text>
        </TouchableOpacity>
      ))}
      <Modal
        animationType="fade"
        onRequestClose={() => setPreview(null)}
        transparent
        visible={Boolean(preview)}>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            backgroundColor: 'rgba(23,19,26,0.9)',
            padding: 18,
          }}>
          <ScrollView contentContainerStyle={{flexGrow: 1, justifyContent: 'center'}}>
            {preview ? (
              <Image
                accessibilityLabel={preview.name}
                onError={() =>
                  Alert.alert(
                    'Could not display image',
                    'The original file remains attached to this record.',
                  )
                }
                resizeMode="contain"
                source={{uri: preview.uri}}
                style={{width: '100%', height: 480}}
              />
            ) : null}
          </ScrollView>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setPreview(null)}
            style={[styles.secondaryButton, {backgroundColor: '#FFFFFF'}]}>
            <Text style={styles.secondaryButtonText}>Close preview</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

export default MedicalAttachmentList;
