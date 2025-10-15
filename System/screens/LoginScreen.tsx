import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { auth, firestore } from '../firebase';
import MessageModal from '../components/Messagemodal';
import { ModalContext } from '../components/ModalContext';
import messaging from '@react-native-firebase/messaging';

/* Map Firebase auth error codes to friendly copy */
function getFriendlyErrorMessage(error) {
  const code = String(error?.code || '').toLowerCase();
  const msg  = String(error?.message || '').toLowerCase();

  // Handle wrong-password variants FIRST (Firebase has multiple)
  if (
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials' ||
    code === 'auth/invalid-password' ||
    msg.includes('invalid_login_credentials') ||
    (msg.includes('invalid') && msg.includes('credential'))
  ) {
    return 'That password is incorrect. Please try again.';
  }

  switch (code) {
    case 'auth/invalid-email':
      return 'The email address looks invalid. Please check and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support for help.';
    case 'auth/user-not-found':
      return 'No account was found for that email. Please check the email or create a new account.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network issue. Please check your connection and try again.';
    default:
      return 'Something went wrong while signing in. Please try again.';
  }
}

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { showModal, hideModal } = useContext(ModalContext);

  // Hide modal on screen unmount or navigation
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
      // silently ignore token failures
    }
  }

  const signIn = async () => {
    const emailTrim = email.trim();
    const pass = password;

    if (!emailTrim || !pass) {
      showModal({
        title: 'Missing Info',
        body: 'Please enter both your email and password.',
      });
      return;
    }

    setLoading(true);
    try {
      await auth().signInWithEmailAndPassword(emailTrim, pass);
      const user = auth().currentUser;
      if (user) {
        await saveFcmToken(user.uid);
      }
      hideModal();
      navigation.reset({
        index: 0,
        routes: [{ name: 'AppStack' }],
      });
    } catch (error) {
      showModal({
        title: 'Sign In Failed',
        body: getFriendlyErrorMessage(error),
      });
    }
    setLoading(false);
  };

  const resetPassword = async () => {
    const emailTrim = email.trim();
    if (!emailTrim) {
      showModal({
        title: 'Missing Email',
        body: 'Please enter your email address so we can send you a reset link.',
      });
      return;
    }
    try {
      await auth().sendPasswordResetEmail(emailTrim);
      showModal({
        title: 'Email Sent',
        body: 'We’ve sent a password reset link to your email. Please check your inbox.',
      });
    } catch (error) {
      showModal({
        title: 'Reset Failed',
        body: getFriendlyErrorMessage(error),
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.innerContainer}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Login</Text>
          <Text style={styles.subtitle}>Welcome back, you’ve been missed!</Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#b08dfc"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCorrect={false}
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
        </View>

        <TouchableOpacity onPress={resetPassword} style={styles.forgotPasswordContainer}>
          <Text style={styles.forgotPasswordText}>Forgot your password?</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signInButton} onPress={signIn} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFF4E1" />
          ) : (
            <Text style={styles.signInButtonText}>Sign in</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('RegisterScreen')} style={styles.signInLink}>
          <Text style={styles.signInLinkText}>Create new account</Text>
        </TouchableOpacity>

        <MessageModal />
      </View>
    </SafeAreaView>
  );
};

export default LoginScreen;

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
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 30,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#4e3aaf',
    fontFamily: 'Inter-SemiBold',
    fontWeight: '700',
  },
  signInButton: {
    padding: 15,
    backgroundColor: '#4e3aaf',
    borderRadius: 60,
    marginBottom: 10,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    alignItems: 'center',
  },
  signInButtonText: {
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