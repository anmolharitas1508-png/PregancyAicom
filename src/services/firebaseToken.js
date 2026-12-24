import {getCurrentUser} from './authService';

export const getFirebaseToken = async (forceRefresh = false) => {
  const user = getCurrentUser();

  if (!user) {
    throw new Error('Please login first');
  }

  return user.getIdToken(forceRefresh);
};
