import React, { useEffect, useState, useContext, useCallback, useRef } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import { auth, firestore } from '../firebase';
import storage from '@react-native-firebase/storage';
import MessageModal from '../components/Messagemodal';
import { ModalContext } from '../components/ModalContext';

const DEFAULT_PROFILE = require('../img/default_profile.jpg');

const ProfileScreen = ({ navigation }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null); // can be URL or local URI
  const [imageChanged, setImageChanged] = useState(false); // track unsaved photo change
  const [imageUploading, setImageUploading] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);

  // originals (last saved values)
  const [origName, setOrigName] = useState('');
  const [origPhone, setOrigPhone] = useState('');
  const [origAddress, setOrigAddress] = useState('');
  const [origImg, setOrigImg] = useState<string | null>(null);

  const { showModal } = useContext(ModalContext);

  const fetchUserProfile = useCallback(async () => {
    setLoading(true);
    try {
      const user = auth().currentUser;
      if (!user) {
        setLoading(false);
        return;
      }
      const doc = await firestore().collection('users').doc(user.uid).get();
      if (doc.exists) {
        const data = doc.data() || {};
        const _name = data.name || '';
        const _email = data.email || user.email || '';
        const _phone = data.phone || '';
        const _address = data.address || '';
        const _img = data.img || null;

        setName(_name);
        setEmail(_email);
        setPhone(_phone);
        setAddress(_address);
        setSelectedImage(_img);
        setImageChanged(false);

        setOrigName(_name);
        setOrigPhone(_phone);
        setOrigAddress(_address);
        setOrigImg(_img);
      } else {
        setEmail(user.email || '');
        setSelectedImage(null);
        setImageChanged(false);

        setOrigName('');
        setOrigPhone('');
        setOrigAddress('');
        setOrigImg(null);
      }
    } catch (e) {
      showModal({ title: 'Error', body: 'Failed to load profile data.' });
    }
    setLoading(false);
  }, [showModal]);

  // Refresh on focus; DO NOT reset on blur (keeps in-progress edits when picker blurs)
  useFocusEffect(
    useCallback(() => {
      fetchUserProfile();
      return undefined; // no cleanup on blur
    }, [fetchUserProfile])
  );

  const isProfileChanged = () => {
    return (
      name !== origName ||
      phone !== origPhone ||
      address !== origAddress ||
      imageChanged
    );
  };

  // Preview-only picker (no upload here)
  const handleImageSelection = () => {
    launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 }, async (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        showModal({ title: 'Error', body: response.errorMessage });
        return;
      }
      const asset = response.assets && response.assets[0];
      if (!asset || !asset.uri) {
        showModal({ title: 'Error', body: 'No image selected.' });
        return;
      }
      // local preview only; upload will happen in handleSave
      setSelectedImage(asset.uri);
      setImageChanged(true);
    });
  };

  const handleSave = async () => {
    setLoading(true);
    const user = auth().currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    let didPasswordUpdate = false;
    let didProfileUpdate = false;

    // Update password if provided
    if (newPassword || confirmPassword) {
      if (!newPassword || !confirmPassword) {
        showModal({ title: 'Error', body: 'Please fill both password fields.' });
        setLoading(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        showModal({ title: 'Error', body: 'Passwords do not match.' });
        setLoading(false);
        return;
      }
      if (newPassword.length < 6) {
        showModal({ title: 'Error', body: 'Password must be at least 6 characters.' });
        setLoading(false);
        return;
      }
      try {
        await user.updatePassword(newPassword);
        didPasswordUpdate = true;
      } catch (e: any) {
        showModal({ title: 'Error', body: e?.message || 'Failed to update password.' });
        setLoading(false);
        return;
      }
    }

    // Upload image first (if changed), then write Firestore once with final data
    if (isProfileChanged()) {
      let finalImgUrl = origImg || '';
      try {
        if (imageChanged && selectedImage) {
          setImageUploading(true);
          const imageName = `profile_images/${user.uid}.jpg`;
          // selectedImage may be content:// or file:// — putFile handles both
          await storage().ref(imageName).putFile(selectedImage);
          finalImgUrl = await storage().ref(imageName).getDownloadURL();
        }
      } catch (e) {
        setImageUploading(false);
        showModal({ title: 'Error', body: 'Failed to upload profile photo.' });
        setLoading(false);
        return;
      } finally {
        setImageUploading(false);
      }

      try {
        await firestore().collection('users').doc(user.uid).set(
          {
            uid: user.uid,
            name,
            email,
            phone,
            address,
            img: finalImgUrl || '',
          },
          { merge: true }
        );
        didProfileUpdate = true;

        // sync originals with saved state
        setOrigName(name);
        setOrigPhone(phone);
        setOrigAddress(address);
        setOrigImg(finalImgUrl || null);
        setSelectedImage(finalImgUrl || null);
        setImageChanged(false);
      } catch (e) {
        showModal({ title: 'Error', body: 'Failed to save profile.' });
        setLoading(false);
        return;
      }
    }

    // Success messaging
    if (didPasswordUpdate && !didProfileUpdate) {
      showModal({ title: 'Success', body: 'Password updated successfully.' });
    } else if (!didPasswordUpdate && didProfileUpdate) {
      showModal({ title: 'Success', body: 'Profile updated!' });
    } else if (didPasswordUpdate && didProfileUpdate) {
      showModal({ title: 'Success', body: 'Profile and password updated successfully.' });
    } else {
      showModal({ title: 'No changes', body: 'There were no changes to save.' });
    }

    // Clear password fields
    setNewPassword('');
    setConfirmPassword('');
    setLoading(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#2D2008" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header: back | logo | save */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            // discard unsaved edits (including unsaved photo)
            setName(origName);
            setPhone(origPhone);
            setAddress(origAddress);
            setSelectedImage(origImg);
            setImageChanged(false);
            setNewPassword('');
            setConfirmPassword('');
            navigation.goBack();
          }}
        >
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image source={require('../img/KLUV_main_logo.png')} style={styles.headerLogo} />
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveText}>{loading ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Profile</Text>

        {/* Profile image (preview only; saved on Save) */}
        <TouchableOpacity
          style={styles.imageContainer}
          onPress={handleImageSelection}
          disabled={imageUploading}
        >
          <Image
            source={selectedImage ? { uri: selectedImage } : DEFAULT_PROFILE}
            style={styles.profileImage}
          />
          <View style={styles.cameraIcon}>
            {imageUploading ? (
              <ActivityIndicator size="small" color="#FFF4E1" />
            ) : (
              <MaterialIcons name="photo-camera" size={28} color="#FFF4E1" />
            )}
          </View>
        </TouchableOpacity>

        {/* Name */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter name"
            placeholderTextColor="#b08dfc"
            value={name}
            onChangeText={setName}
          />
        </View>

        {/* Phone */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter phone"
            placeholderTextColor="#b08dfc"
            keyboardType="numeric"
            value={phone}
            onChangeText={(text) => setPhone(text.replace(/[^0-9]/g, ''))}
          />
        </View>

        {/* Email (read-only) */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter email"
            placeholderTextColor="#b08dfc"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            editable={false}
          />
        </View>

        {/* Address */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter address"
            placeholderTextColor="#b08dfc"
            value={address}
            onChangeText={setAddress}
            multiline
          />
        </View>

        {/* Passwords */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>New Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter new password"
            placeholderTextColor="#b08dfc"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            placeholderTextColor="#b08dfc"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
        </View>

        <MessageModal />
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#C5A8FF',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
  },
  headerLogo: {
    width: 120,
    height: 36,
    alignSelf: 'center',
    marginLeft: 50,
    resizeMode: 'contain',
  },
  saveText: {
    color: '#ffe6ed',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    paddingVertical: 6,
    paddingHorizontal: 18,
    backgroundColor: '#4e3aaf',
    borderRadius: 18,
    overflow: 'hidden',
  },
  content: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 25,
    fontFamily: 'Unbounded-Bold',
    color: '#4e3aaf',
    marginBottom: 26,
    letterSpacing: 1.3,
    textAlign: 'center',
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 35,
    marginTop: 20,
    borderRadius: 28,
    overflow: 'hidden',
    elevation: 20,
    backgroundColor: '#F8E1F90',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F7B8EA44',
    borderWidth: 2,
    borderColor: '#E3D2FF',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 5,
    backgroundColor: '#4e3aaf',
    padding: 5,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#FFF4E1',
    elevation: 5,
  },
  fieldContainer: {
    width: '100%',
    marginBottom: 22,
    alignItems: 'flex-start',
  },
  label: {
    color: '#4e3aaf',
    fontSize: 15,
    fontFamily: 'Unbounded-Bold',
    marginBottom: 7,
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#F7F3FFcc',
    color: '#8B4AE2',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 60,
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#b08dfc',
  },
});