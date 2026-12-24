import React, {useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import HealthBottomSheet from '../../components/health/HealthBottomSheet';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useMediaList} from '../../hooks/useMediaList';
import {
  deleteMedia,
  formatFileSize,
  getMedia,
  getMediaFileSource,
  isImageMedia,
  MEDIA_CATEGORIES,
} from '../../services/api/mediaService';
import {parseServerTime} from '../../services/api/kickService';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDate} from '../../utils/healthDates';

const CATEGORY_LABELS = {
  [MEDIA_CATEGORIES.ULTRASOUND_SCAN]: 'Ultrasound',
  [MEDIA_CATEGORIES.MEDICAL_REPORT]: 'Medical report',
  [MEDIA_CATEGORIES.LAB_REPORT]: 'Lab report',
  [MEDIA_CATEGORIES.PRESCRIPTION]: 'Prescription',
  [MEDIA_CATEGORIES.PROFILE_IMAGE]: 'Profile photo',
  [MEDIA_CATEGORIES.OTHER]: 'Other',
};
const FILTERS = [
  {value: undefined, label: 'All'},
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({value, label})),
];

const describe = item =>
  [
    CATEGORY_LABELS[item.category] || item.category,
    formatFileSize(item.size_bytes),
    formatDate(new Date(parseServerTime(item.created_at))),
  ]
    .filter(Boolean)
    .join(' · ');

// Files on the user's account (GET /media): filter, open and delete them.
const UploadedFilesScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const [category, setCategory] = useState(undefined);
  const {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    refresh,
    loadMore,
  } = useMediaList({category});
  const [selected, setSelected] = useState(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [source, setSource] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [deleting, setDeleting] = useState(false);
  // Only the file opened last may fill the sheet.
  const openedIdRef = useRef(null);
  const retriedRef = useRef(false);

  const closeFile = () => {
    openedIdRef.current = null;
    setSheetVisible(false);
  };

  const openFile = async item => {
    openedIdRef.current = item.id;
    retriedRef.current = false;
    setSelected(item);
    setSource(null);
    setPreviewError('');
    setSheetVisible(true);
    try {
      const file = await getMedia(item.id);
      const nextSource = isImageMedia(file)
        ? await getMediaFileSource(item.id)
        : null;
      if (openedIdRef.current === item.id) {
        setSelected(file);
        setSource(nextSource);
      }
    } catch (openError) {
      if (openedIdRef.current !== item.id) {
        return;
      }
      if (openError?.status === 404) {
        closeFile();
        refresh();
        Alert.alert('File not found', 'This file has already been deleted.');
      } else {
        setPreviewError(openError?.message || 'Could not open this file.');
      }
    }
  };

  // The sign-in token may have expired: try once more with a new one.
  const handleImageError = async () => {
    const id = openedIdRef.current;
    if (id && !retriedRef.current) {
      retriedRef.current = true;
      try {
        const nextSource = await getMediaFileSource(id, {refresh: true});
        if (openedIdRef.current === id) {
          setSource(nextSource);
        }
        return;
      } catch {
        // Shown below.
      }
    }
    if (openedIdRef.current === id) {
      setSource(null);
      setPreviewError('This image could not be shown on this phone.');
    }
  };

  const removeFile = async item => {
    setDeleting(true);
    try {
      await deleteMedia(item.id);
      closeFile();
      refresh();
    } catch (deleteError) {
      Alert.alert(
        'Could not delete file',
        deleteError?.message || 'Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = item =>
    Alert.alert(
      'Delete this file?',
      `${item.original_filename} will be removed from your account right away. This cannot be undone.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete', style: 'destructive', onPress: () => removeFile(item)},
      ],
    );

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Uploaded files"
      subtitle="Scans, reports and photos saved to your account."
      onEndReached={loadMore}
      refreshControl={
        <RefreshControl
          refreshing={loading && items.length > 0}
          onRefresh={refresh}
          tintColor={colors.pink}
          colors={[colors.pink]}
        />
      }>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={localStyles.filters}>
        {FILTERS.map(filter => {
          const isSelected = filter.value === category;
          return (
            <TouchableOpacity
              key={filter.label}
              accessibilityRole="button"
              accessibilityState={{selected: isSelected}}
              onPress={() => setCategory(filter.value)}
              style={[styles.chip, isSelected && styles.selectedChip]}>
              <Text
                style={[styles.chipText, isSelected && styles.selectedChipText]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {error.message || "Couldn't load your files."}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={items.length ? loadMore : refresh}>
            <Text style={[localStyles.link, {color: colors.pink}]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
      {loading && !items.length ? (
        <ActivityIndicator color={colors.pink} />
      ) : null}
      {items.map(item => (
        <TouchableOpacity
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.original_filename}`}
          onPress={() => openFile(item)}
          style={styles.entry}>
          <Text numberOfLines={1} style={styles.entryTitle}>
            {item.original_filename}
          </Text>
          <Text style={styles.entryDetails}>{describe(item)}</Text>
        </TouchableOpacity>
      ))}
      {!items.length && !loading && !error ? (
        <HealthEmptyState
          title="No files here"
          message="Files you add to scans, reports and notes will appear here."
        />
      ) : null}
      {loadingMore ? (
        <ActivityIndicator color={colors.pink} />
      ) : hasMore && !loading && !error ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={loadMore}
          style={localStyles.more}>
          <Text style={{color: colors.pink}}>Load more</Text>
        </TouchableOpacity>
      ) : null}

      <HealthBottomSheet
        visible={sheetVisible}
        title={selected?.original_filename || 'File'}
        subtitle={selected ? describe(selected) : undefined}
        onClose={closeFile}>
        {selected ? (
          <>
            {source ? (
              <Image
                accessibilityLabel={selected.original_filename}
                onError={handleImageError}
                resizeMode="contain"
                source={source}
                style={localStyles.image}
              />
            ) : previewError || !isImageMedia(selected) ? (
              <Text style={[localStyles.message, {color: colors.muted}]}>
                {previewError ||
                  'PDF files cannot be shown in the app yet. The file is safe in your account.'}
              </Text>
            ) : (
              <ActivityIndicator
                color={colors.pink}
                style={localStyles.message}
              />
            )}
            <TouchableOpacity
              accessibilityRole="button"
              disabled={deleting}
              onPress={() => confirmDelete(selected)}
              style={[styles.secondaryButton, {borderColor: colors.error}]}>
              <Text style={[localStyles.deleteText, {color: colors.error}]}>
                {deleting ? 'Deleting…' : 'Delete file'}
              </Text>
            </TouchableOpacity>
          </>
        ) : null}
      </HealthBottomSheet>
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  filters: {marginBottom: 8, flexGrow: 0},
  link: {fontSize: 14, fontWeight: '700', marginTop: 8},
  more: {alignSelf: 'center', padding: 12},
  image: {width: '100%', height: 360, marginBottom: 14},
  message: {fontSize: 14, lineHeight: 20, marginVertical: 24},
  deleteText: {fontSize: 14, fontWeight: '700'},
});

export default UploadedFilesScreen;
