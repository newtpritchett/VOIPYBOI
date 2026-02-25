import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'react-native';
import {
  NavigationContainer,
  NavigationContainerRef,
} from '@react-navigation/native';
import { RootNavigator } from './src/navigation/RootNavigator';
import { requestMicrophonePermission } from './src/utils/permissions';
import { useCallStore, useAuthStore } from './src/stores';
import { RootStackParamList } from './src/types';

function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
  const { callState, remoteUser } = useCallStore();
  const { username, isConnected } = useAuthStore();
  const isLoggedIn = !!username && isConnected;

  useEffect(() => {
    requestMicrophonePermission();
  }, []);

  // Navigate based on call state changes
  useEffect(() => {
    const nav = navigationRef.current;
    if (!nav || !isLoggedIn) return;

    if (callState === 'ringing') {
      nav.navigate('IncomingCall', { from: remoteUser! });
    } else if (callState === 'calling' || callState === 'connected') {
      nav.navigate('Call');
    } else if (callState === 'idle') {
      const currentRoute = nav.getCurrentRoute();
      if (
        currentRoute?.name === 'Call' ||
        currentRoute?.name === 'IncomingCall'
      ) {
        nav.navigate('Home');
      }
    }
  }, [callState, isLoggedIn, remoteUser]);

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default App;
