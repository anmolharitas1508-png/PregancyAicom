// User profiles keyed by Firebase UID.
//
// Firestore is not installed in this project, so profiles are stored on the
// device with AsyncStorage. To sync across devices later, replace the three
// storage helpers below with Firestore reads/writes on `users/{uid}`; the
// rest of the app only uses getUserProfile / saveUserProfile.
import AsyncStorage from '@react-native-async-storage/async-storage';

const keyFor = uid => `@pregnancy_aico/user_profile/${uid}`;

// Writes are chained so concurrent saves for the same user never overwrite
// each other's fields.
let writeQueue = Promise.resolve();

const readProfile = async uid => {
  const value = await AsyncStorage.getItem(keyFor(uid));
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const getUserProfile = uid => (uid ? readProfile(uid) : null);

// Merges `fields` into the stored profile and returns the result.
export const saveUserProfile = (uid, fields) => {
  const task = writeQueue.then(async () => {
    const current = (await readProfile(uid)) || {uid, createdAt: Date.now()};
    const next = {...current, ...fields, uid, updatedAt: Date.now()};
    await AsyncStorage.setItem(keyFor(uid), JSON.stringify(next));
    return next;
  });
  writeQueue = task.catch(() => {});
  return task;
};

// Removes the stored profile, e.g. after the account is deleted.
export const removeUserProfile = uid => {
  const task = writeQueue.then(() => AsyncStorage.removeItem(keyFor(uid)));
  writeQueue = task.catch(() => {});
  return task;
};

// Builds the profile fields we know from the Firebase user object.
export const profileFieldsFromUser = user => ({
  name: user?.displayName || '',
  email: user?.email || '',
  phoneNumber: user?.phoneNumber || '',
  provider: user?.phoneNumber && !user?.email ? 'phone' : 'password',
});
