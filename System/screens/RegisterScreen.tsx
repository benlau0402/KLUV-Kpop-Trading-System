import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { auth, firestore } from '../firebase';
import MessageModal from '../components/Messagemodal';
import { ModalContext } from '../components/ModalContext';
import messaging from '@react-native-firebase/messaging';

/* Map Firebase Auth error codes to friendly messages */
function getFriendlyErrorMessage(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email address is already registered. Try logging in instead.';
    case 'auth/invalid-email':
      return 'The email address format is invalid. Please check and try again.';
    case 'auth/weak-password':
      return 'Your password is too weak. Please use at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Network problem. Please check your internet connection and try again.';
    default:
      return 'Something went wrong while creating your account. Please try again.';
  }
}

const RegisterScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmed, setPasswordConfirmed] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { showModal, hideModal } = useContext(ModalContext);

  useEffect(() => {
    return () => hideModal();
  }, []);

  const toggleShowPassword = () => setShowPassword(prev => !prev);

  // --------- FCM TOKEN FUNCTION ----------
  async function saveFcmToken(uid) {
    try {
      await messaging().requestPermission();
      const fcmToken = await messaging().getToken();
      if (fcmToken && uid) {
        await firestore().collection('users').doc(uid).set({ fcmToken }, { merge: true });
      }
    } catch {
      // ignore token errors silently
    }
  }

  const handleSignUp = async () => {
    if (!name || !email || !password || !passwordConfirmed) {
      showModal({
        title: 'Missing Info',
        body: 'Please fill in all the fields to create your account.',
      });
      return;
    }
    if (password !== passwordConfirmed) {
      showModal({
        title: 'Password Mismatch',
        body: 'The passwords you entered do not match.',
      });
      return;
    }
    setLoading(true);
    try {
      // Register with Firebase Auth
      const userCredential = await auth().createUserWithEmailAndPassword(email.trim(), password);
      const user = userCredential.user;

      // Save user info to Firestore
      await firestore()
        .collection('users')
        .doc(user.uid)
        .set({
          uid: user.uid,
          name: name.trim(),
          email: email.trim(),
          createdAt: firestore.FieldValue.serverTimestamp(),
        });

      // Save FCM token to Firestore
      await saveFcmToken(user.uid);

      showModal({
        title: 'Success',
        body: 'Your account has been created successfully!',
      });
      setTimeout(() => {
        hideModal();
        navigation.navigate('LoginScreen');
      }, 800);
    } catch (error) {
      showModal({
        title: 'Registration Failed',
        body: getFriendlyErrorMessage(error),
      });
    }
    setLoading(false);
  };

  const handleNavigateToLogin = () => {
    navigation.navigate('LoginScreen');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.innerContainer}>
        <View style={styles.headerContainer}>
          <Text style={[styles.title, { fontFamily: 'Unbounded-Bold' }]}>Register</Text>
          <Text style={styles.subtitle}>
            Create an account so you can trade the photocards you want
          </Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Name"
            placeholderTextColor="#b08dfc"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#b08dfc"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#b08dfc"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={toggleShowPassword} style={styles.eyeIconContainer}>
              <Image
                source={showPassword ? require('../img/eye.png') : require('../img/hidden.png')}
                style={styles.eyeIcon}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor="#b08dfc"
              secureTextEntry={!showPassword}
              value={passwordConfirmed}
              onChangeText={setPasswordConfirmed}
            />
            <TouchableOpacity onPress={toggleShowPassword} style={styles.eyeIconContainer}>
              <Image
                source={showPassword ? require('../img/eye.png') : require('../img/hidden.png')}
                style={styles.eyeIcon}
              />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.signUpButton} onPress={handleSignUp} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFF4E1" />
          ) : (
            <Text style={styles.signUpButtonText}>Sign up</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={handleNavigateToLogin} style={styles.signInLink}>
          <Text style={styles.signInLinkText}>Already have an account? Sign in</Text>
        </TouchableOpacity>

        <MessageModal />
      </View>
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  innerContainer: {
    padding: 20,
  },
  headerContainer: {
    alignItems: 'center',
    marginVertical: 30,
  },
  title: {
    fontSize: 30,
    color: '#4e3aaf',
    fontFamily: 'Unbounded-Bold',
  },
  subtitle: {
    fontSize: 15,
    maxWidth: '70%',
    textAlign: 'center',
    color: '#b08dfc',
    fontFamily: 'Inter-SemiBold',
    marginTop: 10,
    fontWeight: '700',
  },
  inputContainer: {
    marginTop: 30,
  },
  input: {
    backgroundColor: '#F7F3FFcc',
    color: '#4e3aaf',
    padding: 15,
    marginBottom: 15,
    borderRadius: 60,
    paddingRight: 45,
    fontFamily: 'Inter-Regular',
    borderWidth: 1,
    borderColor: '#b08dfc',
  },
  passwordContainer: {
    position: 'relative',
    marginBottom: 0,
  },
  eyeIconContainer: {
    position: 'absolute',
    right: 15,
    top: 13,
  },
  eyeIcon: {
    width: 24,
    height: 24,
    tintColor: '#b08dfc',
  },
  signUpButton: {
    padding: 15,
    backgroundColor: '#4e3aaf',
    borderRadius: 60,
    marginTop: 10,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    alignItems: 'center',
  },
  signUpButtonText: {
    fontFamily: 'Inter-SemiBold',
    color: '#ffe6ed',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
  },
  signInLink: {
    padding: 10,
  },
  signInLinkText: {
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
  },
});