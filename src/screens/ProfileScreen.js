import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {
  Bell,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FileText,
  Gift,
  Heart,
  Images,
  Info,
  Leaf,
  LogOut,
  Moon,
  Pencil,
  Send,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import DateWheelField from '../components/DateWheelField';
import {MetricMeasurementField} from '../components/MeasurementPicker';
import {useHealthData} from '../state/HealthDataContext';
import {useAuth} from '../state/AuthContext';
import {useAppTheme} from '../state/ThemeContext';
import {themeColors} from '../theme/colors';
import {
  formatDate,
  formatUtcDate,
  getPregnancyProgress,
  toStorageDate,
} from '../utils/healthDates';
import {getPregnancyDueDate} from '../utils/pregnancyCalculator';
import {
  buildProfileUpdateFields,
  fullNameOf,
  validateDateOfBirth,
  validateFullName,
} from '../services/api/sessionService';
import {
  ApiError,
  devBypassHeaders,
  fieldErrorsOf,
} from '../services/api/apiClient';
import {
  MEDIA_CATEGORIES,
  uploadMedia,
  validateUpload,
} from '../services/api/mediaService';
import {getFirebaseToken} from '../services/firebaseToken';
import {
  getOnboardingSteps,
  saveOnboardingAnswer,
} from '../services/api/onboardingService';
import {getProfile, updateProfile} from '../services/api/profileService';
import {
  healthFieldsFromOnboardingAnswer,
  profilePregnancyAnswerFor,
} from '../utils/onboardingHealthData';
import {
  profileOnboardingDetails,
  profilePregnancyDetails,
} from '../utils/profilePresentation';

const confirmRemovedProfileAnswers = titles =>
  new Promise(resolve => {
    Alert.alert(
      'Change pregnancy date?',
      `This will remove your saved ${
        titles.length === 1 ? 'answer' : 'answers'
      } for:\n\n${titles.map(title => `• ${title}`).join('\n')}`,
      [
        {text: 'Cancel', style: 'cancel', onPress: () => resolve(false)},
        {text: 'Continue', style: 'destructive', onPress: () => resolve(true)},
      ],
      {cancelable: true, onDismiss: () => resolve(false)},
    );
  });

const SettingsRow = ({
  Icon,
  title,
  subtitle,
  onPress,
  iconOnPress,
  iconAccessibilityLabel,
  colors,
  expanded,
}) => {
  const rowStyle = [
    styles.settingsRow,
    {backgroundColor: colors.surface, borderColor: colors.border},
  ];
  const iconContent = (
    <View style={[styles.settingsIcon, {backgroundColor: colors.iconTile}]}>
      <Icon color={colors.iconTileInk} size={21} strokeWidth={2} />
    </View>
  );
  const icon = iconOnPress ? (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={iconAccessibilityLabel}
      onPress={iconOnPress}>
      {iconContent}
    </TouchableOpacity>
  ) : (
    iconContent
  );
  const copy = (
    <View style={styles.settingsRowCopy}>
      <Text style={[styles.settingsRowTitle, {color: colors.ink}]}>
        {title}
      </Text>
      <Text style={[styles.settingsRowSubtitle, {color: colors.muted}]}>
        {subtitle}
      </Text>
    </View>
  );
  const trailingIcon = expanded ? (
      <ChevronDown color={colors.pink} size={20} />
    ) : (
      <ChevronRight color={colors.muted} size={20} />
    );

  if (iconOnPress) {
    return (
      <View style={rowStyle}>
        {icon}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={expanded == null ? undefined : {expanded}}
          onPress={onPress}
          style={styles.settingsRowAction}>
          {copy}
          {trailingIcon}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={expanded == null ? undefined : {expanded}}
      onPress={onPress}
      style={rowStyle}>
      {icon}
      {copy}
      {trailingIcon}
    </TouchableOpacity>
  );
};

const ProfileDetailRow = ({label, value, colors, isLast}) => (
  <View
    style={[
      styles.profileDetailRow,
      !isLast && styles.profileDetailRowDivider,
      {borderBottomColor: colors.border},
    ]}>
    <Text style={[styles.profileDetailLabel, {color: colors.muted}]}>
      {label}
    </Text>
    <Text style={[styles.profileDetailValue, {color: colors.ink}]}>
      {value || 'Not added yet'}
    </Text>
  </View>
);

const profileLinks = [
  {title: 'Help Center', subtitle: 'FAQs and support information', route: 'HelpCenter'},
  {title: 'Privacy Policy', subtitle: 'How this app handles your data', route: 'PrivacyPolicy'},
  {title: 'Terms of Service', subtitle: 'App terms and important information', route: 'TermsOfService'},
];

const StayConnectedCard = ({onInvite, colors}) => (
  <View>
    <Text style={[styles.accountSectionHeading, {color: colors.ink}]}>Stay Connected</Text>
    <View
      style={[
        styles.settingsRow,
        styles.accountRow,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={[styles.settingsIcon, {backgroundColor: colors.iconTile}]}>
        <Gift color={colors.iconTileInk} size={21} strokeWidth={2} />
      </View>
      <View style={styles.settingsRowCopy}>
        <Text numberOfLines={1} style={[styles.settingsRowTitle, {color: colors.ink}]}>
          Share the Love
        </Text>
        <Text
          numberOfLines={2}
          style={[styles.settingsRowSubtitle, {color: colors.muted}]}>
          Invite friends via WhatsApp, Instagram &amp; more
        </Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Invite Friends"
        hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
        onPress={onInvite}
        style={[styles.inviteButton, {backgroundColor: colors.pink}]}>
        <Send color="#FFFFFF" size={15} strokeWidth={2.2} />
        <Text style={styles.inviteButtonText}>Invite</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const AccountLogoutCard = ({onLogout, colors}) => (
  <View>
    <Text style={[styles.accountSectionHeading, {color: colors.ink}]}>Account</Text>
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Sign Out"
      onPress={onLogout}
      style={[
        styles.settingsRow,
        styles.accountRow,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <View style={[styles.settingsIcon, {backgroundColor: colors.iconTile}]}>
        <LogOut color={colors.iconTileInk} size={21} strokeWidth={2} />
      </View>
      <View style={styles.settingsRowCopy}>
        <Text style={[styles.settingsRowTitle, {color: colors.ink}]}>Sign Out</Text>
        <Text style={[styles.settingsRowSubtitle, {color: colors.muted}]}>
          Sign out from your account
        </Text>
      </View>
      <ChevronRight color={colors.muted} size={20} />
    </TouchableOpacity>
  </View>
);

const ProfileScreen = ({navigation, route, embedded = false, onBack}) => {
  const {colors, preference, setThemePreference, isDark} = useAppTheme();
  const {healthData, updateHealthData, clearHealthData} = useHealthData();
  const {
    logout,
    deleteAccount,
    user,
    backendUser,
    reloadBackendUser,
    updateBackendUser,
  } = useAuth();
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [onboardingSteps, setOnboardingSteps] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [prePregnancyWeightInput, setPrePregnancyWeightInput] = useState('');
  const [pregnancyDraft, setPregnancyDraft] = useState(null);
  const [profileErrors, setProfileErrors] = useState({});
  const [personalDetailsOpen, setPersonalDetailsOpen] = useState(false);
  const [profileDetailsVisible, setProfileDetailsVisible] = useState(false);
  const profileEditSnapshot = useRef(null);
  const [focusPregnancyField, setFocusPregnancyField] = useState(null);
  const appearanceProgress = useRef(
    new Animated.Value(preference === 'dark' ? 1 : 0),
  ).current;
  const [photoUri, setPhotoUri] = useState(null);
  const [photoToken, setPhotoToken] = useState(null);
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const photoRetriedRef = useRef(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const uploadProfilePhoto = async asset => {
    const file = {
      uri: asset.uri,
      name: asset.fileName,
      mimeType: asset.type,
      sizeBytes: asset.fileSize,
    };
    const problem = validateUpload(file, MEDIA_CATEGORIES.PROFILE_IMAGE);
    if (problem) {
      Alert.alert('Photo not uploaded', problem);
      return;
    }
    setPhotoUri(asset.uri);
    setUploadingPhoto(true);
    try {
      const media = await uploadMedia({
        file,
        category: MEDIA_CATEGORIES.PROFILE_IMAGE,
      });
      await updateBackendUser({profile_picture_media_id: media.id});
    } catch (error) {
      setPhotoUri(null);
      Alert.alert(
        'Photo not uploaded',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [accountConfirmation, setAccountConfirmation] = useState(null);
  
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const deleteConfirmed = deleteConfirmText.trim().toUpperCase() === 'DELETE';
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const remotePhotoUrl = backendUser?.profile_picture_url || null;
  const dueDate = getPregnancyDueDate(healthData);
  const dueDateValue = dueDate ? formatUtcDate(dueDate) : '';
  const pregnancyDraftDueDate = pregnancyDraft
    ? getPregnancyDueDate(pregnancyDraft)
    : null;
  const profileDisplayName =
    name.trim() ||
    [profileData?.first_name, profileData?.last_name]
      .filter(Boolean)
      .join(' ') ||
    user?.displayName ||
    'Your Profile';

  const profileDetails = [
    {
      label: 'Full Name',
      value:
        [profileData?.first_name, profileData?.last_name]
          .filter(Boolean)
          .join(' ') ||
        name.trim() ||
        user?.displayName,
    },
    {label: 'Email', value: email || user?.email},
    {
      label: 'Date of Birth',
      value:
        profileData?.date_of_birth ||
        healthData.dateOfBirth ||
        backendUser?.date_of_birth,
    },
    ...profileOnboardingDetails(onboardingSteps, profileData),
    ...(!onboardingSteps.length
      ? [
          {
            label: 'Height',
            value:
              healthData.heightCm == null ? '' : `${healthData.heightCm} cm`,
          },
          {
            label: 'Pre-pregnancy Weight',
            value:
              healthData.prePregnancyWeightKg == null
                ? ''
                : `${healthData.prePregnancyWeightKg} kg`,
          },
          ...(!profileData && dueDateValue
            ? [{label: 'Due Date', value: dueDateValue}]
            : []),
        ]
      : []),
    ...profilePregnancyDetails(profileData),
  ];

  const loadProfileData = useCallback(async () => {
    setProfileLoading(true);
    setProfileLoadError('');
    try {
      const [profileResult, stepsResult] = await Promise.allSettled([
        getProfile(),
        getOnboardingSteps(),
      ]);
      if (profileResult.status === 'fulfilled') {
        setProfileData(profileResult.value);
      }
      if (stepsResult.status === 'fulfilled') {
        setOnboardingSteps(stepsResult.value?.steps || []);
      }
      const failedResult =
        profileResult.status === 'rejected' ? profileResult : stepsResult;
      if (failedResult.status === 'rejected') {
        setProfileLoadError(
          failedResult.reason instanceof Error
            ? failedResult.reason.message
            : 'Could not load profile details. Please try again.',
        );
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    reloadBackendUser().catch(error => {
      if (__DEV__) {
        console.log(
          `GET /auth/me failed (${error?.status ?? '?'}):`,
          error?.message,
        );
      }
    });
  }, [reloadBackendUser]);

  useEffect(() => {
    Animated.spring(appearanceProgress, {
      toValue: preference === 'dark' ? 1 : 0,
      damping: 22,
      stiffness: 220,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [appearanceProgress, preference]);

  useEffect(() => {
    setName(fullNameOf(backendUser) || user?.displayName || '');
    setEmail(user?.email || '');
    setHeightInput(
      healthData.heightCm == null ? '' : String(healthData.heightCm),
    );
    setPrePregnancyWeightInput(
      healthData.prePregnancyWeightKg == null
        ? ''
        : String(healthData.prePregnancyWeightKg),
    );
    if (backendUser?.date_of_birth && !healthData.dateOfBirth) {
      updateHealthData('dateOfBirth', backendUser.date_of_birth);
    }
    
  }, [backendUser, user?.uid]);

  
  useEffect(() => {
    setPhotoLoadFailed(false);
    photoRetriedRef.current = false;
    if (!remotePhotoUrl) {
      setPhotoToken(null);
      return undefined;
    }
    let cancelled = false;
    getFirebaseToken()
      .then(token => {
        if (!cancelled) {
          setPhotoToken(token);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [remotePhotoUrl]);

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const dateOfBirth = toStorageDate(healthData.dateOfBirth) || null;
  const changedFields = buildProfileUpdateFields({
    backendUser,
    name: cleanName,
    dateOfBirth,
  });
  const hasProfileChanges = Object.keys(changedFields).length > 0;
  const heightChanged =
    heightInput.trim() !==
    (healthData.heightCm == null ? '' : String(healthData.heightCm));
  const prePregnancyWeightChanged =
    prePregnancyWeightInput.trim() !==
    (healthData.prePregnancyWeightKg == null
      ? ''
      : String(healthData.prePregnancyWeightKg));
  const pregnancySnapshot = profileEditSnapshot.current;
  const pregnancyDateChanged =
    Boolean(pregnancyDraft && pregnancySnapshot) &&
    (toStorageDate(pregnancyDraft.pregnancyDueDate) !==
      toStorageDate(pregnancySnapshot.pregnancyDueDate) ||
      toStorageDate(pregnancyDraft.pregnancyLmpDate) !==
        toStorageDate(pregnancySnapshot.pregnancyLmpDate) ||
      pregnancyDraft.pregnancyDatingMethod !==
        pregnancySnapshot.pregnancyDatingMethod);
  const hasDraftChanges =
    hasProfileChanges ||
    heightChanged ||
    prePregnancyWeightChanged ||
    pregnancyDateChanged;

  const clearFieldError = key =>
    setProfileErrors(current => ({...current, [key]: undefined}));

  const handleSaveProfile = async () => {
    Keyboard.dismiss();
    const height = heightInput.trim() ? Number(heightInput) : null;
    const weight = prePregnancyWeightInput.trim()
      ? Number(prePregnancyWeightInput)
      : null;
    const localErrors = {
      name: validateFullName(cleanName) || undefined,
      dateOfBirth:
        (healthData.dateOfBirth && !dateOfBirth
          ? 'Choose a valid date of birth.'
          : validateDateOfBirth(dateOfBirth)) || undefined,
      height:
        heightChanged &&
        height !== null &&
        (!Number.isFinite(height) || height < 50 || height > 250)
          ? 'Enter a height between 50 and 250 cm.'
          : undefined,
      prePregnancyWeight:
        prePregnancyWeightChanged &&
        weight !== null &&
        (!Number.isFinite(weight) || weight < 1 || weight > 300)
          ? 'Enter a weight between 1 and 300 kg.'
          : undefined,
    };
    if (Object.values(localErrors).some(Boolean)) {
      setProfileErrors(localErrors);
      return;
    }
    if (!hasDraftChanges || savingProfile) {
      return;
    }
    setSavingProfile(true);
    setProfileErrors({});
    try {
      if (pregnancyDateChanged) {
        const answer = profilePregnancyAnswerFor(
          onboardingSteps,
          pregnancyDraft,
        );
        if (!answer) {
          throw new Error(
            'Could not find your saved pregnancy date question. Refresh your profile and try again.',
          );
        }
        const dateStep = onboardingSteps.find(
          step => step.id === answer.stepId,
        );
        if (dateStep?.answered) {
          let preview = null;
          try {
            preview = await saveOnboardingAnswer(
              answer.stepId,
              answer.value,
              {dryRun: true},
            );
          } catch (previewError) {
            if (previewError?.status !== 422) {
              throw previewError;
            }
          }
          const removedTitles = (preview?.removed_step_ids || [])
            .filter(id => id !== answer.stepId)
            .map(id => onboardingSteps.find(step => step.id === id)?.title || id);
          if (
            removedTitles.length &&
            !(await confirmRemovedProfileAnswers(removedTitles))
          ) {
            return;
          }
        }
        await saveOnboardingAnswer(answer.stepId, answer.value);
        const savedPregnancy = healthFieldsFromOnboardingAnswer(
          dateStep,
          answer.value,
        );
        if (!savedPregnancy.pregnancyDueDate) {
          throw new Error('The saved pregnancy date could not be calculated.');
        }
        updateHealthData(
          'pregnancyDueDate',
          savedPregnancy.pregnancyDueDate || '',
        );
        updateHealthData(
          'pregnancyDatingMethod',
          savedPregnancy.pregnancyDatingMethod,
        );
        updateHealthData(
          'pregnancyLmpDate',
          savedPregnancy.pregnancyLmpDate || '',
        );
        await loadProfileData();
      }
      if (heightChanged || prePregnancyWeightChanged) {
        setProfileData(
          await updateProfile({
            ...(heightChanged ? {height_cm: height} : {}),
            ...(prePregnancyWeightChanged
              ? {pre_pregnancy_weight_kg: weight}
              : {}),
          }),
        );
      }
      if (Object.keys(changedFields).length > 0) {
        await updateBackendUser(changedFields);
      }
      if (heightChanged) {
        updateHealthData('heightCm', height);
      }
      if (prePregnancyWeightChanged) {
        updateHealthData('prePregnancyWeightKg', weight);
      }
      profileEditSnapshot.current = null;
      setPregnancyDraft(null);
      setPersonalDetailsOpen(false);
      Alert.alert('Profile saved', 'Your details have been updated.');
    } catch (error) {
      const fields = error instanceof ApiError ? fieldErrorsOf(error) : {};
      const fieldErrors = {
        name: fields.first_name || fields.last_name,
        dateOfBirth: fields.date_of_birth,
        height: fields.height_cm,
        prePregnancyWeight: fields.pre_pregnancy_weight_kg,
      };
      if (Object.values(fieldErrors).some(Boolean)) {
        setProfileErrors(fieldErrors);
      } else {
        Alert.alert(
          'Could not save profile',
          error instanceof Error ? error.message : 'Please try again.',
        );
      }
    } finally {
      setSavingProfile(false);
    }
  };
  const handleRemotePhotoError = () => {
    if (photoUri || !remotePhotoUrl) {
      return;
    }
    if (photoRetriedRef.current) {
      setPhotoLoadFailed(true);
      return;
    }
    photoRetriedRef.current = true;
    getFirebaseToken(true)
      .then(setPhotoToken)
      .catch(() => setPhotoLoadFailed(true));
  };


  const photoSource = photoUri
    ? {uri: photoUri}
    : remotePhotoUrl && photoToken && !photoLoadFailed
    ? {
        uri: remotePhotoUrl,
        headers: {...devBypassHeaders(), Authorization: `Bearer ${photoToken}`},
      }
    : null;

  const handleInvite = async () => {
    try {
      await Share.share({
        message:
          'Join me on PregnancyAico to track your health journey and find helpful wellness tools.',
      });
    } catch (error) {
      Alert.alert(
        'Could not open sharing',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const handleLogout = () => {
    setAccountConfirmation('logout');
  };

  const handleDeleteAccount = () => {
    setDeleteConfirmText('');
    setAccountConfirmation('delete');
  };

  const openProfileEditor = () => {
    profileEditSnapshot.current = {
      name,
      heightInput,
      prePregnancyWeightInput,
      dateOfBirth: healthData.dateOfBirth,
      pregnancyDueDate: healthData.pregnancyDueDate,
      pregnancyDatingMethod: healthData.pregnancyDatingMethod,
      pregnancyLmpDate: healthData.pregnancyLmpDate,
    };
    setPregnancyDraft({
      pregnancyDueDate: healthData.pregnancyDueDate || '',
      pregnancyDatingMethod: healthData.pregnancyDatingMethod || 'doctor',
      pregnancyLmpDate: healthData.pregnancyLmpDate || '',
    });
    setProfileDetailsVisible(false);
    setPersonalDetailsOpen(true);
  };

  const linkedPregnancyField = route?.params?.editPregnancyDate;
  useEffect(() => {
    if (linkedPregnancyField !== 'lmp' && linkedPregnancyField !== 'dueDate') {
      return;
    }
    openProfileEditor();
    setFocusPregnancyField(linkedPregnancyField);
    navigation?.setParams?.({editPregnancyDate: undefined});
  }, [linkedPregnancyField]);
  useEffect(() => {
    if (!personalDetailsOpen) {
      setFocusPregnancyField(null);
    }
  }, [personalDetailsOpen]);

  const cancelProfileEditing = () => {
    const snapshot = profileEditSnapshot.current;
    if (snapshot) {
      setName(snapshot.name);
      setHeightInput(snapshot.heightInput || '');
      setPrePregnancyWeightInput(snapshot.prePregnancyWeightInput || '');
      updateHealthData('dateOfBirth', snapshot.dateOfBirth || '');
    }
    profileEditSnapshot.current = null;
    setPregnancyDraft(null);
    setPersonalDetailsOpen(false);
  };

  const confirmDeleteAccount = async () => {
    if (deletingAccount || !deleteConfirmed) return;
    setDeletingAccount(true);
    try {
      await deleteAccount({clearLocalData: clearHealthData});
      setAccountConfirmation(null);
    } catch (error) {
      if (error?.accountDeleted) {
        setAccountConfirmation(null);
        Alert.alert('Account deleted', error.message);
      } else if (!error?.sessionEnded) {
        Alert.alert(
          'Could not delete account',
          error instanceof Error && error.message ? error.message : 'Nothing was deleted. Please try again.',
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const confirmAccountAction = async () => {
    setAccountConfirmation(null);
    try {

      await logout();
    } catch (error) {
      Alert.alert(
        'Could not log out',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const openPhotoSource = async source => {
    try {
      if (
        source === 'camera' &&
        Platform.OS === 'android' &&
        (await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera permission',
            message: 'Allow camera access to take a profile photo.',
            buttonPositive: 'Allow',
            buttonNegative: 'Not now',
          },
        )) !== PermissionsAndroid.RESULTS.GRANTED
      ) {
        Alert.alert(
          'Camera permission needed',
          'Allow camera access in your phone settings to take a profile photo.',
          [
            {text: 'Not now', style: 'cancel'},
            {
              text: 'Open settings',
              onPress: () =>
                Linking.openSettings().catch(error =>
                  Alert.alert(
                    'Could not open settings',
                    error instanceof Error
                      ? error.message
                      : 'Please open app settings manually.',
                  ),
                ),
            },
          ],
        );
        return;
      }

      const options = {
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.85,
      };
      const result =
        source === 'camera'
          ? await launchCamera(options)
          : await launchImageLibrary(options);

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        Alert.alert(
          'Photo unavailable',
          result.errorMessage ||
            (source === 'camera'
              ? 'Could not open your camera.'
              : 'Could not open your photo library.'),
        );
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.uri) {
        Alert.alert('Photo unavailable', 'No photo was selected.');
        return;
      }

      await uploadProfilePhoto(asset);
    } catch (error) {
      Alert.alert(
        'Photo unavailable',
        error instanceof Error
          ? error.message
          : source === 'camera'
          ? 'Could not open your camera.'
          : 'Could not open your photo library.',
      );
    }
  };


  const removeProfilePhoto = async () => {
    setUploadingPhoto(true);
    try {
      await updateBackendUser({profile_picture_media_id: null});
      setPhotoUri(null);
    } catch (error) {
      Alert.alert(
        'Photo not removed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const hasProfilePhoto = Boolean(photoUri || remotePhotoUrl);


  const confirmRemoveProfilePhoto = () => {
    if (uploadingPhoto) {
      return;
    }
    Alert.alert('Remove profile photo?', 'Your profile will show the default image.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Remove', style: 'destructive', onPress: removeProfilePhoto},
    ]);
  };

  const handleChoosePhoto = () => {
    if (uploadingPhoto) {
      return;
    }
    setPhotoPickerVisible(true);
  };

  const Container = embedded ? View : SafeAreaView;
  const updateAppearance = nextPreference => {
    setThemePreference(nextPreference).catch(error => {
      Alert.alert(
        'Appearance not saved',
        error instanceof Error ? error.message : 'Please try again.',
      );
    });
  };
  const openSettingsRoute = target => navigation.navigate(target);
  const showAboutApp = () =>
    Alert.alert('PregnancyAico', 'Version 1.0.0');

  const photoPickerSheet = (
    <Modal
      animationType="slide"
      transparent
      visible={photoPickerVisible}
      onRequestClose={() => setPhotoPickerVisible(false)}>
      <View style={styles.photoModalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close photo options"
          onPress={() => setPhotoPickerVisible(false)}
          style={styles.photoModalBackdrop}
        />
        <View
          style={[
            styles.photoPickerSheet,
            {backgroundColor: colors.surface},
          ]}>
          <View style={styles.photoPickerHandle} />
          <View style={styles.photoPickerHeader}>
            <View style={styles.photoPickerHeading}>
              <Text style={[styles.photoPickerTitle, {color: colors.ink}]}>
                Update Profile Photo
              </Text>
              <Text style={[styles.photoPickerSubtitle, {color: colors.muted}]}>
                Choose a photo that feels like you.
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Close photo options"
              onPress={() => setPhotoPickerVisible(false)}
              style={[
                styles.photoPickerClose,
                {backgroundColor: colors.background},
              ]}>
              <X size={20} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View style={styles.photoPickerOptions}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                setPhotoPickerVisible(false);
                openPhotoSource('camera');
              }}
              style={[
                styles.photoPickerOption,
                {backgroundColor: colors.background, borderColor: colors.border},
              ]}>
              <View
                style={[
                  styles.photoPickerIcon,
                  {backgroundColor: colors.iconTile},
                ]}>
                <Camera size={24} color={colors.iconTileInk} />
              </View>
              <Text style={[styles.photoPickerOptionTitle, {color: colors.ink}]}>Take a Photo</Text>
              <Text style={[styles.photoPickerOptionSubtitle, {color: colors.muted}]}>
                Use your camera
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                setPhotoPickerVisible(false);
                openPhotoSource('gallery');
              }}
              style={[
                styles.photoPickerOption,
                {backgroundColor: colors.background, borderColor: colors.border},
              ]}>
              <View
                style={[
                  styles.photoPickerIcon,
                  {backgroundColor: colors.iconTile},
                ]}>
                <Images size={24} color={colors.iconTileInk} />
              </View>
              <Text style={[styles.photoPickerOptionTitle, {color: colors.ink}]}>Choose Photo</Text>
              <Text style={[styles.photoPickerOptionSubtitle, {color: colors.muted}]}>
                From your gallery
              </Text>
            </TouchableOpacity>
          </View>
          {hasProfilePhoto ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                setPhotoPickerVisible(false);
                confirmRemoveProfilePhoto();
              }}
              style={[
                styles.photoPickerRemove,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}>
              <Trash2 size={18} color={colors.error} />
              <Text
                style={[
                  styles.photoPickerRemoveText,
                  {color: colors.error},
                ]}>
                Remove photo
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setPhotoPickerVisible(false)}
            style={[
              styles.photoPickerCancel,
              {backgroundColor: colors.background},
            ]}>
            <Text style={[styles.photoPickerCancelText, {color: colors.ink}]}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <Container style={[styles.container, {backgroundColor: colors.background}]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View
            style={[
              styles.settingsHeader,
              {backgroundColor: colors.background, borderBottomColor: colors.border},
            ]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => {
                if (onBack) {
                  onBack();
                } else if (
                  typeof navigation.canGoBack === 'function' &&
                  navigation.canGoBack()
                ) {
                  navigation.goBack();
                } else {
                  navigation.navigate('Home');
                }
              }}
              style={styles.headerIconButton}>
              <ChevronLeft color={colors.ink} size={24} />
            </TouchableOpacity>
            <Text style={[styles.settingsTitle, {color: colors.ink}]}>
              Settings
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => openSettingsRoute('Reminders')}
              style={styles.headerIconButton}>
              <Bell color={colors.ink} size={21} />
              <View
                style={[
                  styles.notificationDot,
                  {borderColor: colors.background},
                ]}
              />
            </TouchableOpacity>
          </View>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={[styles.profileCard, {backgroundColor: colors.surface}]}>
            <Svg
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
              viewBox="0 0 400 180"
              preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="profileHeroGradient" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={isDark ? '#34243F' : '#FFE1EF'} />
                  <Stop offset="1" stopColor={isDark ? '#282849' : '#EDE1FF'} />
                </LinearGradient>
              </Defs>
              <Rect
                width="400"
                height="180"
                rx="24"
                fill="url(#profileHeroGradient)"
              />
            </Svg>
            <Heart
              color={colors.pink}
              size={17}
              style={styles.heroHeartDecoration}
            />
            <Leaf
              color={isDark ? '#A78BFA' : '#D58AB2'}
              size={20}
              style={styles.heroLeafDecoration}
            />
            <View style={styles.profileHeroRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Choose profile photo"
                onPress={handleChoosePhoto}
                style={styles.photoButton}>
                <Image
                  source={
                    photoSource ||
                    require('../assets/images/pregnancy-mother-onboarding.png')
                  }
                  onError={handleRemotePhotoError}
                  style={styles.photo}
                />
                <View style={styles.cameraBadge}>
                  <Camera color="#FFFFFF" size={14} />
                </View>
              </TouchableOpacity>
              <View style={styles.profileHeroCopy}>
                <Text
                  style={[styles.profileName, {color: colors.ink}]}
                  numberOfLines={1}>
                  {profileDisplayName}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{expanded: profileDetailsVisible}}
                  onPress={() => setProfileDetailsVisible(true)}
                  style={styles.viewProfileButton}>
                  <Text style={[styles.viewProfileText, {color: colors.pink}]}>
                    View Profile
                  </Text>
                  <ChevronRight color={colors.pink} size={18} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Dark Mode"
            accessibilityState={{checked: isDark}}
            onPress={() => updateAppearance(isDark ? 'light' : 'dark')}
            style={({pressed}) => [
              styles.settingsRow,
              {backgroundColor: colors.surface, borderColor: colors.border},
              pressed && styles.appearanceRowPressed,
            ]}>
            <View style={[styles.settingsIcon, {backgroundColor: colors.iconTile}]}>
              {isDark ? (
                <Moon color={colors.iconTileInk} size={21} strokeWidth={2} />
              ) : (
                <Sun color={colors.iconTileInk} size={21} strokeWidth={2} />
              )}
            </View>
            <View style={styles.settingsRowCopy}>
              <Text style={[styles.settingsRowTitle, {color: colors.ink}]}>
                Dark Mode
              </Text>
              <Text style={[styles.settingsRowSubtitle, {color: colors.muted}]}>
                {isDark ? 'On · Easier on the eyes at night' : 'Off · Using light theme'}
              </Text>
            </View>
            <View
              pointerEvents="none"
              style={[
                styles.appearanceSwitchTrack,
                {backgroundColor: isDark ? colors.pink : '#D9D0DE'},
              ]}>
              <Animated.View
                style={[
                  styles.appearanceSwitchKnob,
                  {
                    transform: [
                      {
                        translateX: appearanceProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 22],
                        }),
                      },
                    ],
                  },
                ]}>
                {isDark ? (
                  <Moon color={colors.pink} size={13} strokeWidth={2.4} />
                ) : (
                  <Sun color="#B9A9C4" size={13} strokeWidth={2.4} />
                )}
              </Animated.View>
            </View>
          </Pressable>
          <SettingsRow
            Icon={ShieldCheck}
            title="Privacy & Security"
            subtitle="Your data is safe"
            onPress={() => openSettingsRoute('PrivacyPolicy')}
            colors={colors}
          />
          <SettingsRow
            Icon={CircleHelp}
            title="Help Center"
            subtitle="FAQs & Support"
            onPress={() => openSettingsRoute('HelpCenter')}
            colors={colors}
          />
          <SettingsRow
            Icon={Info}
            title="About App"
            subtitle="Version 1.0.0"
            onPress={showAboutApp}
            colors={colors}
          />
          {profileLinks
            .filter(link => link.route === 'TermsOfService')
            .map(link => (
              <SettingsRow
                key={link.route}
                Icon={FileText}
                title={link.title}
                subtitle={link.subtitle}
                onPress={() => openSettingsRoute(link.route)}
                colors={colors}
              />
            ))}
          {personalDetailsOpen ? (
            <Modal
              animationType="slide"
              onRequestClose={cancelProfileEditing}
              visible={personalDetailsOpen}>
              <SafeAreaView
                style={[
                  styles.profileEditModalRoot,
                  {backgroundColor: colors.background},
                ]}>
                <View style={styles.profileEditHeader}>
                  <Text style={[styles.profileEditTitle, {color: colors.ink}]}>
                    Edit Profile
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Close profile editor"
                    onPress={cancelProfileEditing}
                    style={[
                      styles.profileModalClose,
                      {backgroundColor: colors.surface},
                    ]}>
                    <X color={colors.ink} size={20} />
                  </TouchableOpacity>
                </View>
                <KeyboardAvoidingView
                  style={styles.flex}
                  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
                  <ScrollView
                    contentContainerStyle={styles.profileEditScrollContent}
                    keyboardDismissMode="on-drag"
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}>
                    <View
                      style={[
                        styles.profileDetailsCard,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}>
                      <View style={styles.personalDetailsPanel}>
                <View style={styles.personalDetailsDivider} />
                <Text style={[styles.sectionTitle, {color: colors.ink}]}>
                  Personal Details
                </Text>

                <Text style={[styles.label, {color: colors.ink}]}>Full Name</Text>
                <TextInput
                  keyboardAppearance={isDark ? 'dark' : 'light'}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.ink,
                    },
                  ]}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={value => {
                    setName(value);
                    setProfileErrors(current => ({...current, name: undefined}));
                  }}
                  autoCapitalize="words"
                  maxLength={101}
                  returnKeyType="next"
                />
                {profileErrors.name ? (
                  <Text accessibilityRole="alert" style={styles.fieldError}>
                    {profileErrors.name}
                  </Text>
                ) : null}
            <Text style={[styles.label, {color: colors.ink}]}>Email Address</Text>
            <TextInput
              keyboardAppearance={isDark ? 'dark' : 'light'}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.ink,
                },
              ]}
              placeholder="Enter your email"      
              placeholderTextColor={colors.muted}
              value={email}
              onChangeText={setEmail} 
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />

            <Text style={[styles.label, {color: colors.ink}]}>Date of Birth</Text>
            <DateWheelField
              variant="dob"
              accessibilityLabel="Date of birth"
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.ink,
                },
              ]}
              value={healthData.dateOfBirth}
              onChangeText={value => {
                updateHealthData('dateOfBirth', value);
                setProfileErrors(current => ({
                  ...current,
                  dateOfBirth: undefined,
                }));
              }}
            />
            {healthData.dateOfBirth ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear date of birth"
                onPress={() => {
                  updateHealthData('dateOfBirth', '');
                  setProfileErrors(current => ({
                    ...current,
                    dateOfBirth: undefined,
                  }));
                }}
                style={styles.clearDateButton}>
                <Text                 style={[styles.clearDateText, {color: colors.pink}]}>
                Clear date of birth
              </Text>
              </TouchableOpacity>
            ) : null}
            {profileErrors.dateOfBirth ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>
                {profileErrors.dateOfBirth}
              </Text>
            ) : null}

            <Text style={[styles.sectionTitle, {color: colors.ink, marginTop: 18}]}>Pregnancy Details</Text>
            <Text style={[styles.label, {color: colors.ink}]}>Last Menstrual Period</Text>
            <DateWheelField
              variant="past_recent"
              accessibilityLabel="Last menstrual period"
              autoOpen={focusPregnancyField === 'lmp'}
              maxDate={formatDate(new Date())}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.ink,
                },
              ]}
              value={pregnancyDraft?.pregnancyLmpDate || ''}
              onChangeText={value => {
                const iso = toStorageDate(value);
                setPregnancyDraft(current => ({
                  ...current,
                  pregnancyLmpDate: iso || '',
                  ...(iso ? {pregnancyDatingMethod: 'lmp'} : {}),
                }));
              }}
            />

            <Text style={[styles.label, {color: colors.ink}]}>Height</Text>
            <MetricMeasurementField
              accessibilityLabel="Height"
              kind="height"
              value={heightInput}
              onChange={value => {
                setHeightInput(value);
                setProfileErrors(current => ({...current, height: undefined}));
              }}
            />
            {profileErrors.height ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>{profileErrors.height}</Text>
            ) : null}

            <Text style={[styles.label, {color: colors.ink}]}>Pre-pregnancy Weight</Text>
            <MetricMeasurementField
              accessibilityLabel="Pre-pregnancy weight"
              kind="weight"
              value={prePregnancyWeightInput}
              onChange={value => {
                setPrePregnancyWeightInput(value);
                setProfileErrors(current => ({...current, prePregnancyWeight: undefined}));
              }}
            />
            {profileErrors.prePregnancyWeight ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>{profileErrors.prePregnancyWeight}</Text>
            ) : null}

            <Text style={[styles.label, {color: colors.ink}]}>Due Date</Text>
            <DateWheelField
              variant="future"
              accessibilityLabel="Due date"
              autoOpen={focusPregnancyField === 'dueDate'}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.ink,
                },
              ]}
              value={
                pregnancyDraftDueDate
                  ? formatUtcDate(pregnancyDraftDueDate)
                  : ''
              }
              onChangeText={value => {
                const iso = toStorageDate(value);
                if (!iso || !getPregnancyProgress(iso)) {
                  setProfileErrors(current => ({
                    ...current,
                    dueDate: 'Choose a due date within the pregnancy range.',
                  }));
                  return;
                }
                setPregnancyDraft(current => ({
                  ...current,
                  pregnancyDatingMethod: 'doctor',
                  pregnancyLmpDate: '',
                  pregnancyDueDate: iso,
                }));
                setProfileErrors(current => ({...current, dueDate: undefined}));
              }}
            />
            {profileErrors.dueDate ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>
                {profileErrors.dueDate}
              </Text>
            ) : null}

              <View style={styles.profileEditActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={savingProfile}
                  onPress={cancelProfileEditing}
                  style={[styles.profileEditCancel, {backgroundColor: colors.background}]}>
                  <Text style={[styles.profileEditCancelText, {color: colors.ink}]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={!hasDraftChanges || savingProfile}
                  onPress={handleSaveProfile}
                  style={[
                    styles.profileEditSave,
                    {backgroundColor: colors.pink},
                    (!hasDraftChanges || savingProfile) && styles.confirmationDisabled,
                  ]}>
                  <Text style={styles.profileEditSaveText}>
                    {savingProfile ? 'Saving…' : 'Save changes'}
                  </Text>
                </TouchableOpacity>
              </View>
                      </View>
                    </View>
                  </ScrollView>
                </KeyboardAvoidingView>
              </SafeAreaView>
            </Modal>
          ) : null}

          <SettingsRow
            Icon={Users}
            title="Partner"
            subtitle="Share your pregnancy with your partner"
            onPress={() => openSettingsRoute('Partner')}
            colors={colors}
          />
          <StayConnectedCard onInvite={handleInvite} colors={colors} />
          <AccountLogoutCard onLogout={handleLogout} colors={colors} />
        </ScrollView>
      </KeyboardAvoidingView>
      {/* Inside the details modal while it is open (a second modal cannot
          open over it on iOS), here otherwise. */}
      {profileDetailsVisible ? null : photoPickerSheet}
      <Modal
        animationType="slide"
        onRequestClose={() => setProfileDetailsVisible(false)}
        visible={profileDetailsVisible}>
        <SafeAreaView
          style={[
            styles.profileDetailsModalRoot,
            {backgroundColor: colors.background},
          ]}>
          <View style={styles.profileDetailsHeader}>
            <Text style={[styles.profileEditTitle, {color: colors.ink}]}>
              Profile Details
            </Text>
            <View style={styles.profileDetailsHeaderActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Edit info"
                onPress={openProfileEditor}
                style={[
                  styles.profileEditIconButton,
                  {backgroundColor: colors.iconTile},
                ]}>
                <Pencil color={colors.iconTileInk} size={15} strokeWidth={2} />
                <Text style={[styles.profileEditInfoText, {color: colors.iconTileInk}]}>
                  Edit info
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close profile details"
              onPress={() => setProfileDetailsVisible(false)}
              style={[
                styles.profileModalClose,
                {backgroundColor: colors.surface},
              ]}>
                <X color={colors.ink} size={20} />
              </TouchableOpacity>
            </View>
          </View>
          <ScrollView
            contentContainerStyle={styles.profileDetailsContent}
            showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              accessibilityHint="Opens camera and gallery options"
              activeOpacity={0.85}
              disabled={uploadingPhoto}
              onPress={handleChoosePhoto}
              style={styles.profileDetailsPhotoWrap}>
              <Image
                source={
                  photoSource ||
                  require('../assets/images/pregnancy-mother-onboarding.png')
                }
                onError={handleRemotePhotoError}
                style={[styles.profileDetailsPhoto, {borderColor: colors.surface}]}
              />
              {uploadingPhoto ? (
                <View style={styles.profileDetailsPhotoLoading}>
                  <ActivityIndicator color="#FFFFFF" />
                </View>
              ) : null}
              <View
                style={[
                  styles.profilePhotoBadge,
                  {backgroundColor: colors.pink, borderColor: colors.background},
                ]}>
                <Camera color="#FFFFFF" size={16} strokeWidth={2.2} />
              </View>
            </TouchableOpacity>
            <Text
              style={[styles.profileDetailsName, {color: colors.ink}]}
              numberOfLines={2}>
              {profileDisplayName}
            </Text>
            <View
              style={[
                styles.profileDetailsInfoCard,
                {backgroundColor: colors.surface, borderColor: colors.border},
              ]}>
              <Text style={[styles.profileDetailsSectionTitle, {color: colors.ink}]}>
                Personal Details
              </Text>
              {profileLoading ? (
                <ActivityIndicator
                  accessibilityLabel="Loading profile details"
                  color={colors.pink}
                  style={styles.profileLoading}
                />
              ) : null}
              {profileLoadError ? (
                <View style={styles.profileLoadError}>
                  <Text
                    accessibilityRole="alert"
                    style={[styles.profileLoadErrorText, {color: colors.error}]}>
                    {profileLoadError}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={profileLoading}
                    onPress={loadProfileData}>
                    <Text style={[styles.profileRetryText, {color: colors.pink}]}>
                      Try again
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {profileDetails.map((detail, index) => (
                <ProfileDetailRow
                  key={detail.label}
                  label={detail.label}
                  value={detail.value}
                  colors={colors}
                  isLast={index === profileDetails.length - 1}
                />
              ))}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Delete account"
              onPress={handleDeleteAccount}
              style={styles.profileDeleteAction}>
              <View style={styles.profileDeleteIcon}>
                <Trash2 color="#B85C68" size={18} strokeWidth={2} />
              </View>
              <Text style={styles.profileDeleteText}>Delete Account</Text>
              <ChevronRight color="#B85C68" size={19} />
            </TouchableOpacity>
          </ScrollView>
          {profileDetailsVisible ? photoPickerSheet : null}
        </SafeAreaView>
      </Modal>
      <Modal
        animationType="fade"
        transparent
        visible={accountConfirmation === 'delete'}
        onRequestClose={() => {
          if (!deletingAccount) setAccountConfirmation(null);
        }}>
        <View style={styles.confirmationRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss delete confirmation"
            disabled={deletingAccount}
            onPress={() => setAccountConfirmation(null)}
            style={styles.confirmationBackdrop}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.deleteAccountConfirmationCard,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <View
              style={[
                styles.deleteAccountConfirmationIcon,
                {backgroundColor: colors.iconTile},
              ]}>
              <Trash2 size={25} color={themeColors.light.error} />
            </View>
            <Text style={[styles.deleteAccountConfirmationTitle, {color: colors.ink}]}>
              Delete your account?
            </Text>
            <Text style={[styles.deleteAccountConfirmationMessage, {color: colors.muted}]}>
              This disables your sign-in and permanently erases your profile and
              personal data. You will not be able to sign in with this account
              again.
            </Text>
            <Text style={[styles.deleteReauthHint, {color: colors.ink}]}>
              Type <Text style={[styles.deleteConfirmWord, {color: colors.error}]}>DELETE</Text> to confirm
            </Text>
            <TextInput
              accessibilityLabel="Type DELETE to confirm"
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!deletingAccount}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              onChangeText={setDeleteConfirmText}
              onSubmitEditing={confirmDeleteAccount}
              placeholder="DELETE"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              style={[
                styles.deletePasswordInput,
                {
                  backgroundColor: colors.background,
                  borderColor: deleteConfirmed ? colors.error : colors.border,
                  color: colors.ink,
                },
              ]}
              value={deleteConfirmText}
            />
            <View style={styles.confirmationActions}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={deletingAccount}
                onPress={() => setAccountConfirmation(null)}
                style={[styles.confirmationCancel, {backgroundColor: colors.background}]}>
                <Text style={[styles.confirmationCancelText, {color: colors.ink}]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{disabled: deletingAccount || !deleteConfirmed}}
                disabled={deletingAccount || !deleteConfirmed}
                onPress={confirmDeleteAccount}
                style={[
                  styles.confirmationConfirm,
                  (deletingAccount || !deleteConfirmed) && styles.confirmationDisabled,
                ]}>
                {deletingAccount ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmationConfirmText}>Delete Account</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        transparent
        visible={accountConfirmation === 'logout'}
        onRequestClose={() => setAccountConfirmation(null)}>
        <View style={styles.confirmationRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
            onPress={() => setAccountConfirmation(null)}
            style={styles.confirmationBackdrop}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.logoutConfirmationCard,
              {backgroundColor: colors.surface, borderColor: colors.border},
            ]}>
            <View
              style={[
                styles.confirmationIcon,
                {backgroundColor: colors.iconTile},
              ]}>
              <LogOut size={26} color={colors.iconTileInk} />
            </View>
            <Text style={[styles.confirmationTitle, {color: colors.ink}]}>
              Are you sure you want to sign out?
            </Text>
            <View style={styles.confirmationActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setAccountConfirmation(null)}
                style={[
                  styles.confirmationCancel,
                  {backgroundColor: colors.background},
                ]}>
                <Text
                  style={[
                    styles.confirmationCancelText,
                    {color: colors.ink},
                  ]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={confirmAccountAction}
                style={styles.confirmationConfirm}>
                <Text style={styles.confirmationConfirmText}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Container>
  );
};


const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFF8FC',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  settingsHeader: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 4,
    zIndex: 1,
  },
  headerIconButton: {
    alignItems: 'center',
    height: 42,
    justifyContent: 'center',
    position: 'relative',
    width: 42,
  },
  settingsTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  notificationDot: {
    backgroundColor: '#F02D91',
    borderColor: '#FFF7FC',
    borderRadius: 5,
    borderWidth: 1.5,
    height: 9,
    position: 'absolute',
    right: 7,
    top: 6,
    width: 9,
  },
  loadError: {
    color: '#C0392B',
    fontSize: 14,
    marginTop: 10,
  },
  choiceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    backgroundColor: '#FFFBFC',
    borderColor: '#E5D5DB',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  choiceSelected: {
    backgroundColor: '#D85A7F',
    borderColor: '#D85A7F',
  },
  choiceText: {
    color: '#5F5661',
    fontSize: 14,
    fontWeight: '600',
  },
  choiceTextSelected: {
    color: '#FFFFFF',
  },
  fieldError: {
    color: '#B3261E',
    fontSize: 13,
    marginTop: 6,
  },
  appearanceRowPressed: {
    opacity: 0.85,
  },
  appearanceSwitchTrack: {
    borderRadius: 16,
    height: 30,
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 3,
    width: 52,
  },
  appearanceSwitchKnob: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    elevation: 2,
    height: 24,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.18,
    shadowRadius: 2,
    width: 24,
  },
  clearDateButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
  },
  clearDateText: {
    color: '#D85A7F',
    fontSize: 13,
    fontWeight: '600',
  },
  saveButton: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: '#D85A7F',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 48,
  },
  profileEditActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  profileEditCancel: {
    alignItems: 'center',
    borderRadius: 13,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  profileEditCancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
  profileEditSave: {
    alignItems: 'center',
    borderRadius: 13,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  profileEditSaveText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteAccountConfirmationCard: {
    alignItems: 'center',
    backgroundColor: '#201A38',
    borderColor: '#3A2E55',
    borderRadius: 24,
    borderWidth: 1,
    elevation: 12,
    maxWidth: 420,
    padding: 24,
    shadowColor: '#0B0718',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 20,
    width: '100%',
  },
  deleteAccountConfirmationIcon: {
    alignItems: 'center',
    backgroundColor: '#3A2E55',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    marginBottom: 16,
    width: 56,
  },
  deleteAccountConfirmationTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  deleteAccountConfirmationMessage: {
    color: '#BEB2CE',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: 'center',
  },
  deletePasswordInput: {
    alignSelf: 'stretch',
    backgroundColor: '#302746',
    borderColor: '#4A3A63',
    borderRadius: 12,
    borderWidth: 1,
    color: '#FFFFFF',
    fontSize: 15,
    marginTop: 18,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  deleteReauthHint: {
    color: '#BEB2CE',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: 18,
    textAlign: 'center',
  },
  deleteConfirmWord: {
    fontWeight: '800',
    letterSpacing: 1,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },


  
  profileCard: {
    borderRadius: 24,
    elevation: 3,
    marginTop: 8,
    minHeight: 142,
    overflow: 'hidden',
    padding: 16,
    position: 'relative',
    shadowColor: '#F02D91',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  profileHeroRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 108,
  },
  profileHeroCopy: {
    flex: 1,
    marginLeft: 16,
    minWidth: 0,
  },
  heroHeartDecoration: {
    opacity: 0.24,
    position: 'absolute',
    right: 25,
    top: 20,
  },
  heroLeafDecoration: {
    opacity: 0.24,
    position: 'absolute',
    bottom: 18,
    right: 72,
    transform: [{rotate: '-24deg'}],
  },
  settingsRow: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 12,
    minHeight: 76,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  settingsIcon: {
    alignItems: 'center',
    borderRadius: 15,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  settingsRowAction: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  settingsRowCopy: {
    flex: 1,
    marginLeft: 12,
    minWidth: 0,
  },
  settingsRowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  settingsRowSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  profileDetailsCard: {
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 0,
    padding: 18,
  },
  profileEditModalRoot: {
    flex: 1,
  },
  profileEditHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  profileEditTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  profileEditScrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
  },
  profileModalClose: {
    alignItems: 'center',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  profileDetailsModalRoot: {
    flex: 1,
  },
  profileDetailsHeaderActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  profileEditIconButton: {
    alignItems: 'center',
    borderRadius: 18,
    flexDirection: 'row',
    gap: 6,
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  profileEditInfoText: {
    fontSize: 12,
    fontWeight: '700',
  },
  profileDeleteAction: {
    alignItems: 'center',
    alignSelf: 'stretch',
    borderTopColor: '#F0E7ED',
    borderTopWidth: 1,
    flexDirection: 'row',
    marginTop: 12,
    minHeight: 64,
  },
  profileDeleteIcon: {
    alignItems: 'center',
    backgroundColor: '#FBEAEB',
    borderRadius: 12,
    height: 40,
    justifyContent: 'center',
    marginRight: 12,
    width: 40,
  },
  profileDeleteText: {
    color: '#A84F5C',
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  profileDetailsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  profileDetailsContent: {
    alignItems: 'center',
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 32,
  },
  profileDetailsPhoto: {
    borderColor: '#FFFFFF',
    borderRadius: 56,
    borderWidth: 3,
    height: 112,
    width: 112,
  },
  profileDetailsPhotoWrap: {
    height: 112,
    width: 112,
  },
  profileDetailsPhotoLoading: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    alignItems: 'center',
    backgroundColor: 'rgba(23, 19, 26, 0.45)',
    borderRadius: 56,
    justifyContent: 'center',
  },
  // Small camera button on the photo's lower-right edge.
  profilePhotoBadge: {
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: 3,
    bottom: 2,
    height: 34,
    justifyContent: 'center',
    position: 'absolute',
    right: 2,
    width: 34,
  },
  profileDetailsName: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 14,
    textAlign: 'center',
  },
  profileDetailsInfoCard: {
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 22,
    paddingHorizontal: 16,
    width: '100%',
  },
  profileDetailsSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    paddingTop: 16,
    paddingBottom: 4,
  },
  profileLoading: {
    paddingVertical: 12,
  },
  profileLoadError: {
    paddingVertical: 12,
  },
  profileLoadErrorText: {
    fontSize: 13,
  },
  profileRetryText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  profileDetailRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  profileDetailRowDivider: {
    borderBottomWidth: 1,
  },
  profileDetailLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 12,
  },
  profileDetailValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  profileEditButton: {
    alignItems: 'center',
    borderRadius: 16,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 50,
    width: '100%',
  },
  profileEditButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    elevation: 2,
    marginTop: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  photoButton: {
    height: 82,
    position: 'relative',
    width: 82,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
  },
  viewProfileButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
    marginTop: 8,
    minHeight: 32,
  },
  viewProfileText: {
    fontSize: 14,
    fontWeight: '800',
  },
  personalDetailsPanel: {
    width: '100%',
  },
  personalDetailsDivider: {
    backgroundColor: '#F0E7ED',
    height: 1,
    marginTop: 18,
    marginBottom: 18,
  },
  photo: {
    borderColor: '#FFFFFF',
    borderRadius: 42,
    borderWidth: 3,
    height: 82,
    width: 82,
  },
  cameraBadge: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderColor: '#FFF',
    borderRadius: 12,
    borderWidth: 2,
    bottom: -1,
    height: 25,
    justifyContent: 'center',
    position: 'absolute',
    right: -1,
    width: 25,
  },
  photoAction: {
    color: '#D85A7F',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  photoModalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  photoModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(23, 19, 26, 0.45)',
  },
  photoPickerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
  },
  photoPickerHandle: {
    alignSelf: 'center',
    backgroundColor: '#E6DFE4',
    borderRadius: 3,
    height: 5,
    marginBottom: 22,
    width: 40,
  },
  photoPickerHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  photoPickerHeading: {
    flex: 1,
  },
  photoPickerTitle: {
    color: '#17131A',
    fontSize: 19,
    fontWeight: '700',
  },
  photoPickerSubtitle: {
    color: '#817783',
    fontSize: 13,
    marginTop: 5,
  },
  photoPickerClose: {
    alignItems: 'center',
    backgroundColor: '#F7F2F5',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    marginLeft: 12,
    width: 36,
  },
  photoPickerOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  photoPickerOption: {
    alignItems: 'center',
    backgroundColor: '#FFFAFC',
    borderColor: '#F0E7ED',
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 18,
  },
  photoPickerIcon: {
    alignItems: 'center',
    backgroundColor: '#FDE3EC',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    marginBottom: 12,
    width: 48,
  },
  photoPickerOptionTitle: {
    color: '#17131A',
    fontSize: 13,
    fontWeight: '700',
  },
  photoPickerOptionSubtitle: {
    color: '#817783',
    fontSize: 11,
    marginTop: 5,
  },
  photoPickerRemove: {
    alignItems: 'center',
    borderColor: '#F3D4D2',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 48,
  },
  photoPickerRemoveText: {
    color: '#B3261E',
    fontSize: 15,
    fontWeight: '600',
  },
  photoPickerCancel: {
    alignItems: 'center',
    backgroundColor: '#F7F2F5',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 48,
  },
  photoPickerCancelText: {
    color: '#5E5660',
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    backgroundColor: '#F0E7ED',
    height: 1,
    marginVertical: 24,
  },
  sectionTitle: {
    color: '#17131A',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionDescription: {
    color: '#766D77',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  currentStage: {
    color: '#17131A',
    fontSize: 14,
    fontWeight: '700',
  },
  currentStageRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 8,
  },
  currentStageIcon: {
    width: 24,
    height: 24,
    borderRadius: 6,
    marginRight: 4,
  },
  linkRow: {
    alignItems: 'center',
    borderTopColor: '#F0E7ED',
    borderTopWidth: 1,
    flexDirection: 'row',
    minHeight: 64,
    paddingVertical: 10,
  },
  linkImage: {
    height: 40,
    marginRight: 2,
    borderRadius: 10,
    overflow: 'hidden',
    resizeMode: 'contain',
    width: 40,
  },
  linkCopy: {
    flex: 1,
  },
  linkTitle: {
    color: '#333',
    fontSize: 14,
    fontWeight: '700',
  },
  linkSubtitle: {
    color: '#817783',
    fontSize: 12,
    marginTop: 3,
  },
  chevron: {
    color: '#D85A7F',
    fontSize: 25,
    marginLeft: 8,
  },
  primaryAction: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
  },
  primaryActionText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  accountAction: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 50,
    paddingHorizontal: 16,
    width: '100%',
  },
  logoutAction: {
    backgroundColor: '#FFF2F6',
  },
  deleteAction: {
    backgroundColor: '#FFFFFF',
    borderColor: '#F2DADA',
    borderWidth: 1,
  },
  logoutText: {
    color: '#D85A7F',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  deleteText: {
    color: '#B3261E',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  label: {
    color: '#444',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#FFFBFC',
    borderColor: '#E5D5DB',
    borderRadius: 12,
    borderWidth: 1,
    color: '#333',
    fontSize: 15,
    height: 52,
    paddingHorizontal: 15,
  },
  confirmationRoot: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  confirmationBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(23, 19, 26, 0.48)',
  },
  accountSectionHeading: {
    color: '#17131A',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
  },
  accountRow: {
    marginBottom: 20,
    marginTop: 0,
  },
  inviteButton: {
    alignItems: 'center',
    borderRadius: 18,
    flexDirection: 'row',
    height: 36,
    justifyContent: 'center',
    marginLeft: 8,
    paddingHorizontal: 14,
  },
  inviteButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 6,
  },
  logoutConfirmationCard: {
    alignItems: 'center',
    backgroundColor: '#201A38',
    borderColor: '#3A2E55',
    borderRadius: 24,
    borderWidth: 1,
    elevation: 12,
    maxWidth: 420,
    padding: 24,
    shadowColor: '#0B0718',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 20,
    width: '100%',
  },
  confirmationCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    elevation: 12,
    maxWidth: 420,
    padding: 24,
    shadowColor: '#17131A',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.18,
    shadowRadius: 20,
    width: '100%',
  },
  confirmationIcon: {
    alignItems: 'center',
    backgroundColor: '#FFF2F6',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    marginBottom: 16,
    width: 56,
  },
  deleteConfirmationIcon: {
    backgroundColor: '#FCEEEE',
  },
  confirmationTitle: {
    color: '#17131A',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmationMessage: {
    color: '#766D77',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: 'center',
  },
  confirmationActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    width: '100%',
  },
  confirmationCancel: {
    alignItems: 'center',
    backgroundColor: '#F7F2F5',
    borderRadius: 13,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  confirmationCancelText: {
    color: '#5F5661',
    fontSize: 15,
    fontWeight: '600',
  },
  confirmationConfirm: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderRadius: 13,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  deleteConfirmationButton: {
    backgroundColor: '#B3261E',
  },
  confirmationConfirmText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  confirmationDisabled: {
    opacity: 0.65,
  },
  deleteConfirmLabel: {
    alignSelf: 'stretch',
    color: '#5F5661',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 18,
  },
  deleteConfirmInput: {
    alignSelf: 'stretch',
    borderColor: '#E7DCE2',
    borderRadius: 12,
    borderWidth: 1,
    color: '#17131A',
    fontSize: 16,
    letterSpacing: 1,
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 14,
  },
});

export default ProfileScreen;
