import React from 'react';
import AuthScreen from './AuthScreen';

// "Login" route: the auth card opened on the Login tab. The login logic
// lives in src/components/auth/LoginForm.js.
const LoginScreen = props => <AuthScreen {...props} initialTab="login" />;

export default LoginScreen;
