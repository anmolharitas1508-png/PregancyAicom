import React from 'react';
import AuthScreen from './AuthScreen';

const SignupScreen = props => <AuthScreen {...props} initialTab="register" />;

export default SignupScreen;
