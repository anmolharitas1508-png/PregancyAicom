import React, {useState} from 'react';
import {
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
import {Camera, Images, LogOut, Trash2, X} from 'lucide-react-native';
import AppIcon from '../components/AppIcon';
import Video from 'react-native-video';
import CalendarDatePicker from '../components/CalendarDatePicker';
import {useHealthData} from '../state/HealthDataContext';
import {formatDate} from '../utils/healthDates';

const profileLinks = [
  {title: 'Help Center', subtitle: 'FAQs and support information', route: 'HelpCenter'},
  {title: 'Privacy Policy', subtitle: 'How this app handles your data', route: 'PrivacyPolicy'},
  {title: 'Terms of Service', subtitle: 'App terms and important information', route: 'TermsOfService'},
];

const ProfileScreen = ({navigation, embedded = false}) => {
  const {healthData, updateHealthData, clearHealthData} = useHealthData();
  const [photoUri, setPhotoUri] = useState(null);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [accountConfirmation, setAccountConfirmation] = useState(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const currentUserType = {value: 'pregnant', title: 'Pregnancy'};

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
    setAccountConfirmation('delete');
  };

  const confirmAccountAction = async () => {
    if (accountConfirmation === 'logout') {
      setAccountConfirmation(null);
      navigation.reset({
        index: 0,
        routes: [{name: 'Login'}],
      });
      return;
    }

    if (accountConfirmation !== 'delete' || deletingAccount) {
      return;
    }

    setDeletingAccount(true);
    try {
      await clearHealthData();
      setAccountConfirmation(null);
      navigation.reset({
        index: 0,
        routes: [{name: 'Signup'}],
      });
    } catch (error) {
      setAccountConfirmation(null);
      Alert.alert(
        'Could not delete data',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setDeletingAccount(false);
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

      const selectedPhotoUri = result.assets?.[0]?.uri;
      if (!selectedPhotoUri) {
        Alert.alert('Photo unavailable', 'No photo was selected.');
        return;
      }

      setPhotoUri(selectedPhotoUri);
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

  const handleChoosePhoto = () => {
    setPhotoPickerVisible(true);
  };

  const Container = embedded ? View : SafeAreaView;

  return (
    <Container style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Your Profile</Text>
          <Text style={styles.subtitle}>
            Add a photo and keep your personal details close at hand.
          </Text>

          <View style={styles.profileCard}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Choose profile photo"
              onPress={handleChoosePhoto}
              style={styles.photoButton}>
              {photoUri ? (
                <Image source={{uri: photoUri}} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Video
                    accessibilityLabel="Animated profile avatar"
                    muted
                    repeat
                    resizeMode="cover"
                    source={require('../assets/videos/profile-avatar.mp4')}
                    style={styles.placeholderVideo}
                  />
                </View>
              )}
              <View style={styles.cameraBadge}>
                <Text style={styles.cameraIcon}>＋</Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.photoAction}>Add Profile Photo</Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Personal Details</Text>

            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              returnKeyType="next"
            />
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"      
              placeholderTextColor="#999"
              value={email}
              onChangeText={setEmail} 
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />

            <Text style={styles.label}>Date of Birth</Text>
            <CalendarDatePicker
              accessibilityLabel="Date of birth"
              maxDate={formatDate(new Date())}
              style={styles.input}
              value={healthData.dateOfBirth}
              onChangeText={value => updateHealthData('dateOfBirth', value)}
            />
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <AppIcon name="heartPulse" size={18} color="#D85A7F" />
              <Text style={styles.sectionTitle}>Pregnancy Profile</Text>
            </View>
            <View style={styles.currentStageRow}>
              {/* <Image
                accessibilityLabel="Pregnancy illustration"
                source={require('../assets/images/baby-pregnancy.png')}
                style={styles.currentStageIcon} */}
              {/* /> */}
              {/* <Text style={styles.currentStage}>{currentUserType.title} tracker</Text> */}
            </View>
            {/* <Text style={styles.sectionDescription}>
              Your profile is set up for pregnancy tracking.
            </Text> */}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => navigation.navigate('Reminders')}
              style={styles.linkRow}>
              <Image
                accessibilityLabel="Notifications and Daily Care"
                source={require('../assets/images/daily-care-reminder-new.png')}
                style={styles.linkImage}
              />
              <View style={styles.linkCopy}>
                <Text style={styles.linkTitle}>Notifications & Daily Care</Text>
                <Text style={styles.linkSubtitle}>Manage reminders and checklist</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Support & Information</Text>
            {profileLinks.map(link => (
              <TouchableOpacity
                key={link.route}
                accessibilityRole="button"
                onPress={() => navigation.navigate(link.route)}
                style={styles.linkRow}>
                {link.route === 'HelpCenter' ? (
                  <Image
                    accessibilityLabel="Help Center support"
                    source={require('../assets/images/help-center.png')}
                    style={styles.linkImage}
                  />
                ) : link.route === 'PrivacyPolicy' ? (
                  <Image
                    accessibilityLabel="Privacy Policy shield and lock"
                    source={require('../assets/images/privacy-policy.png')}
                    style={styles.linkImage}
                  />
                ) : link.route === 'TermsOfService' ? (
                  <Image
                    accessibilityLabel="Terms of Service document and check mark"
                    source={require('../assets/images/terms-of-service.png')}
                    style={styles.linkImage}
                  />
                ) : (
                  <AppIcon name="document" size={28} color="#D85A7F" />
                )}
                <View style={styles.linkCopy}>
                  <Text style={styles.linkTitle}>{link.title}</Text>
                  <Text style={styles.linkSubtitle}>{link.subtitle}</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Invite friends</Text>
            <Text style={styles.sectionDescription}>
              Share PregnancyAico with your friends who may find it helpful.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleInvite}
              style={styles.primaryAction}>
              <Text style={styles.primaryActionText}>Share App</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionCard}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleLogout}
              style={[styles.accountAction, styles.logoutAction]}>
              <Text style={styles.logoutText}>Log Out</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleDeleteAccount}
              style={[styles.accountAction, styles.deleteAction]}>
              <Text style={styles.deleteText}>Delete Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
          <View style={styles.photoPickerSheet}>
            <View style={styles.photoPickerHandle} />
            <View style={styles.photoPickerHeader}>
              <View style={styles.photoPickerHeading}>
                <Text style={styles.photoPickerTitle}>Update Profile Photo</Text>
                <Text style={styles.photoPickerSubtitle}>
                  Choose a photo that feels like you.
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close photo options"
                onPress={() => setPhotoPickerVisible(false)}
                style={styles.photoPickerClose}>
                <X size={20} color="#766D77" />
              </TouchableOpacity>
            </View>

            <View style={styles.photoPickerOptions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setPhotoPickerVisible(false);
                  openPhotoSource('camera');
                }}
                style={styles.photoPickerOption}>
                <View style={styles.photoPickerIcon}>
                  <Camera size={24} color="#D85A7F" />
                </View>
                <Text style={styles.photoPickerOptionTitle}>Take a photo</Text>
                <Text style={styles.photoPickerOptionSubtitle}>
                  Use your camera
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setPhotoPickerVisible(false);
                  openPhotoSource('gallery');
                }}
                style={styles.photoPickerOption}>
                <View style={styles.photoPickerIcon}>
                  <Images size={24} color="#D85A7F" />
                </View>
                <Text style={styles.photoPickerOptionTitle}>Choose Photo</Text>
                <Text style={styles.photoPickerOptionSubtitle}>
                  From your gallery
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setPhotoPickerVisible(false)}
              style={styles.photoPickerCancel}>
              <Text style={styles.photoPickerCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="fade"
        transparent
        visible={accountConfirmation !== null}
        onRequestClose={() => {
          if (!deletingAccount) {
            setAccountConfirmation(null);
          }
        }}>
        <View style={styles.confirmationRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
            disabled={deletingAccount}
            onPress={() => setAccountConfirmation(null)}
            style={styles.confirmationBackdrop}
          />
          <View
            accessibilityViewIsModal
            style={styles.confirmationCard}>
            <View
              style={[
                styles.confirmationIcon,
                accountConfirmation === 'delete' &&
                  styles.deleteConfirmationIcon,
              ]}>
              {accountConfirmation === 'delete' ? (
                <Trash2 size={26} color="#B3261E" />
              ) : (
                <LogOut size={26} color="#D85A7F" />
              )}
            </View>
            <Text style={styles.confirmationTitle}>
              {accountConfirmation === 'delete'
                ? 'Delete account data?'
                : 'Log out?'}
            </Text>
            <Text style={styles.confirmationMessage}>
              {accountConfirmation === 'delete'
                ? 'This permanently removes your saved health logs and preferences from this device. This demo does not use an online account.'
                : 'Your health data will stay saved on this device. You can log in again later.'}
            </Text>
            <View style={styles.confirmationActions}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={deletingAccount}
                onPress={() => setAccountConfirmation(null)}
                style={styles.confirmationCancel}>
                <Text style={styles.confirmationCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={deletingAccount}
                onPress={confirmAccountAction}
                style={[
                  styles.confirmationConfirm,
                  accountConfirmation === 'delete' &&
                    styles.deleteConfirmationButton,
                  deletingAccount && styles.confirmationDisabled,
                ]}>
                <Text style={styles.confirmationConfirmText}>
                  {deletingAccount
                    ? 'Deleting…'
                    : accountConfirmation === 'delete'
                    ? 'Delete data'
                    : 'Log out'}
                </Text>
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
  title: {
    color: '#17131A',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#766D77',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },



  
  profileCard: {
    alignItems: 'stretch',
    backgroundColor: '#FFF',
    borderRadius: 20,
    elevation: 3,
    marginTop: 28,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  sectionCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    elevation: 2,
    marginTop: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  photoButton: {
    alignSelf: 'center',
    height: 120,
    marginTop: 4,
    position: 'relative',
    width: 120,
  },
  photo: {
    borderRadius: 60,
    height: 120,
    width: 120,
  },
  photoPlaceholder: {
    alignItems: 'center',
    backgroundColor: '#FDE3EC',
    borderRadius: 60,
    height: 120,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 120,
  },
  placeholderVideo: {
    height: 120,
    width: 120,
  },
  cameraBadge: {
    alignItems: 'center',
    backgroundColor: '#D85A7F',
    borderColor: '#FFF',
    borderRadius: 18,
    borderWidth: 3,
    bottom: 0,
    height: 36,
    justifyContent: 'center',
    position: 'absolute',
    right: 0,
    width: 36,
  },
  cameraIcon: {
    color: '#FFF',
    fontSize: 23,
    fontWeight: '600',
    lineHeight: 25,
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
});

export default ProfileScreen;
