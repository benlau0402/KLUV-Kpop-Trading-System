import 'react-native-gesture-handler';
import 'react-native-reanimated';
import React, { useEffect, useRef } from "react";
import { Alert, PermissionsAndroid, Platform, SafeAreaView } from 'react-native';
import { NavigationContainer } from "@react-navigation/native";
import StackNavigator from './navigator/StackNavigator';
import { ModalProvider } from "./components/ModalContext";
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import messaging from '@react-native-firebase/messaging';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import '@react-native-firebase/app';
import MessageModal from './components/Messagemodal'; // <-- ADD THIS

import FlashMessage, { showMessage, hideMessage } from "react-native-flash-message";
import { ChatProvider, useChatContext } from './ChatContext'; // <-- Adjust path as needed
import { SafeAreaProvider } from 'react-native-safe-area-context';

export const navigationRef = React.createRef();

MaterialIcons.loadFont();

const NotificationHandler = () => {
  const { activeChatId } = useChatContext();

  useEffect(() => {
    // Android 13+ notification permission
    const requestAndroidNotificationPermission = async () => {
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: 'Notification Permission',
            message: 'This app needs notification permission to send you updates.',
            buttonPositive: 'Allow',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    };

    const requestPermissionAndSaveToken = async () => {
      const androidGranted = await requestAndroidNotificationPermission();
      if (!androidGranted) {
        Alert.alert(
          'Permission denied',
          'You will not receive notifications until you allow them in system settings.'
        );
        return;
      }
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        const token = await messaging().getToken();
        const currentUser = auth().currentUser;
        if (currentUser) {
          await firestore()
            .collection('users')
            .doc(currentUser.uid)
            .set({ fcmToken: token }, { merge: true });
        }
      }
    };

    requestPermissionAndSaveToken();

    // FCM token refresh handler
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (token) => {
      const currentUser = auth().currentUser;
      if (currentUser) {
        await firestore()
          .collection('users')
          .doc(currentUser.uid)
          .set({ fcmToken: token }, { merge: true });
      }
    });

    // FCM foreground notification handler
    const unsubscribeMessage = messaging().onMessage(async remoteMessage => {
      // Get chat and sender info from data payload
      const { chatId, userName, userUid } = remoteMessage.data || {};

      // Only show flash if not in this chat screen
      if (chatId !== activeChatId) {
        showMessage({
          message: userName ? `Message from ${userName}` : "New Message",
          description: remoteMessage.notification?.body || "You have a new message.",
          backgroundColor: '#4e3aaf',
          color: '#FFE6ED',
          icon: "auto",
          duration: 7000,
          floating: true,
          style: { marginTop: Platform.OS === 'ios' ? 50 : 10 },
          onPress: () => {
            hideMessage();
            if (chatId && navigationRef.current) {
              navigationRef.current.navigate('ChatScreen', {
                chatId,
                user: { name: userName, uid: userUid }
              });
            }
          }
        });
      }
    });

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeMessage();
    };
  }, [activeChatId]);

  return null;
};

const App = () => (
  <SafeAreaProvider >
    <ModalProvider>
      <ChatProvider>
        <NotificationHandler />
        <NavigationContainer ref={navigationRef}>
          <StackNavigator />
        </NavigationContainer>
        <FlashMessage position="top" />
      </ChatProvider>
    </ModalProvider>
  </SafeAreaProvider>
);

export default App;