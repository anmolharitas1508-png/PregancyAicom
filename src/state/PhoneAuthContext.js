import React, {createContext, useContext, useRef, useState} from 'react';
import {getApps} from '@react-native-firebase/app';
import {
  getAuth,
  signInWithPhoneNumber,
} from '@react-native-firebase/auth';

const PhoneAuthContext = createContext(null);

export const PhoneAuthProvider = ({children}) => {
  const [confirmation, setConfirmation] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [cooldown, setCooldown] = useState({phoneNumber: '', endsAt: 0});
  const requestInProgress = useRef(false);

  const getRemainingCooldown = number => {
    if (cooldown.phoneNumber !== number) {
      return 0;
    }
    return Math.max(0, Math.ceil((cooldown.endsAt - Date.now()) / 1000));
  };

  const requestOtp = async number => {
    if (getApps().length === 0) {
      throw Object.assign(
        new Error(
          'Firebase is not configured. Add android/app/google-services.json and rebuild the app.',
        ),
        {code: 'auth/firebase-not-configured'},
      );
    }

    if (requestInProgress.current) {
      throw Object.assign(new Error('An OTP request is already in progress.'), {
        code: 'auth/too-many-requests',
      });
    }

    const remainingSeconds = getRemainingCooldown(number);
    if (remainingSeconds > 0) {
      throw Object.assign(
        new Error(`Wait ${remainingSeconds} seconds before requesting another OTP.`),
        {code: 'auth/too-many-requests'},
      );
    }

    requestInProgress.current = true;
    try {
      const nextConfirmation = await signInWithPhoneNumber(getAuth(), number);
      setConfirmation(nextConfirmation);
      setPhoneNumber(number);
      setCooldown({phoneNumber: number, endsAt: Date.now() + 60_000});
      return nextConfirmation;
    } finally {
      requestInProgress.current = false;
    }
  };

  const verifyOtp = async code => {
    if (!confirmation) {
      throw Object.assign(
        new Error('Your verification session has expired. Request a new OTP.'),
        {code: 'auth/session-expired'},
      );
    }
    return confirmation.confirm(code);
  };

  const clearConfirmation = () => setConfirmation(null);
  const clearPhoneAuth = () => {
    setConfirmation(null);
    setPhoneNumber('');
  };

  return (
    <PhoneAuthContext.Provider
      value={{
        confirmation,
        phoneNumber,
        requestOtp,
        verifyOtp,
        clearConfirmation,
        clearPhoneAuth,
        getRemainingCooldown,
      }}>
      {children}
    </PhoneAuthContext.Provider>
  );
};

export const usePhoneAuth = () => {
  const context = useContext(PhoneAuthContext);
  if (!context) {
    throw new Error('usePhoneAuth must be used inside PhoneAuthProvider.');
  }
  return context;
};
