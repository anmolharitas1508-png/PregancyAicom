import {useState} from 'react';
import {Keyboard} from 'react-native';
import {
  getGoogleSignInErrorMessage,
  signInWithGoogle,
} from '../../services/authService';

// Google sign-in for both tabs (same handler as the previous LoginScreen).
// `busy` is true while the tab's own email request is running.
export const useGoogleSignIn = (busy, {onSignInStart, onSignInResult} = {}) => {
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [googleError, setGoogleError] = useState('');

  // Opens Google's account picker. On success AuthContext sees the new
  // Firebase user and the navigator moves to onboarding / Home by itself.
  const handleGoogleLogin = async () => {
    if (googleSigningIn || busy) {
      return;
    }
    Keyboard.dismiss();
    setGoogleError('');
    setGoogleSigningIn(true);
    onSignInStart?.();
    try {
      const credential = await signInWithGoogle();
      onSignInResult?.(credential);
    } catch (error) {
      onSignInResult?.(null);
      setGoogleError(getGoogleSignInErrorMessage(error));
    } finally {
      setGoogleSigningIn(false);
    }
  };

  return {googleSigningIn, googleError, handleGoogleLogin};
};
