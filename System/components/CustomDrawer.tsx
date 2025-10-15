import React, { useEffect, useState, useContext } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { DrawerItemList } from '@react-navigation/drawer';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Modal from 'react-native-modal';
import { auth, firestore } from '../firebase'; // Your firebase config file
import { ModalContext } from '../components/ModalContext'; // OPTIONAL: Only if you use this

const DEFAULT_PROFILE = require('../img/default_profile.jpg'); // Path to your default image

const CustomDrawer = (props) => {
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // If you use the modal context for error modal
  const { showModal } = useContext(ModalContext);

  // Fetch user data on mount
  useEffect(() => {
    let unsubscribe;
    const fetchUser = async () => {
      try {
        const user = auth().currentUser;
        if (!user) {
          setUserData(null);
          setLoading(false);
          return;
        }
        // Real-time listener for Firestore user doc
        unsubscribe = firestore()
          .collection('users')
          .doc(user.uid)
          .onSnapshot(doc => {
            if (!doc || !doc.exists) {
              setUserData(null);
            } else {
              setUserData(doc.data());
            }
            setLoading(false);
          });
      } catch (e) {
        setUserData(null);
        setLoading(false);
      }
    };
    fetchUser();
    return () => unsubscribe && unsubscribe();
  }, []);

  const handleLogout = () => setLogoutModalVisible(true);

  const confirmLogout = async () => {
    setLogoutModalVisible(false);
    try {
      await auth().signOut();
      // Reset navigation to AuthStack (which contains LoginScreen, RegisterScreen, LandingScreen)
      props.navigation.reset({
        index: 0,
        routes: [{ name: 'AuthStack' }],
      });
    } catch (e) {
      // Optional: show modal alert or error message
      // showModal({ title: 'Error', body: 'Failed to log out.' });
      console.error('Logout error:', e);
    }
    setTimeout(() => props.navigation.closeDrawer(), 300);
  };

  const cancelLogout = () => setLogoutModalVisible(false);

  // Render loading state
  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#2D2008" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Drawer Header */}
      <View style={styles.header}>
        <Image
          source={userData?.img ? { uri: userData.img } : DEFAULT_PROFILE}
          style={styles.profileImage}
        />
        <Text style={styles.name}>{userData?.name || 'User'}</Text>
        <Text style={styles.email}>{userData?.email || ''}</Text>
      </View>

      {/* Drawer Items */}
      <View style={styles.itemsContainer}>
        <DrawerItemList {...props} />
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
            <Ionicons name="exit-outline" size={20} color="#ffe6ed" />
            <Text style={styles.logoutText}>Logout</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.versionText}>KpopTrading V1.0</Text>
      </View>

      {/* Logout Confirmation Modal */}
      <Modal isVisible={logoutModalVisible} onBackdropPress={cancelLogout}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Confirm Logout</Text>
          <Text style={styles.modalMessage}>Are you sure you want to logout?</Text>
          <View style={styles.modalButtonRow}>
            <TouchableOpacity onPress={confirmLogout} style={styles.modalButton}>
              <Text style={styles.modalButtonText}>Yes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cancelLogout} style={styles.modalButton}>
              <Text style={styles.modalButtonText}>No</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CustomDrawer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
  },
  header: {
    backgroundColor: '#4e3aaf',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    marginBottom: 8,
    elevation: 8,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  profileImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: '#ffe6ed',
    marginBottom: 12,
    backgroundColor: '#F7B8EA44',
  },
  name: {
    fontSize: 20,
    color: '#ffe6ed',
    fontFamily: 'Unbounded-Bold',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  email: {
    fontSize: 14,
    color: '#ffe6ed',
    fontFamily: 'Inter-Regular',
    marginBottom: 2,
    fontWeight: '700',
  },
  itemsContainer: {
    flex: 1,
    backgroundColor: '#ffe6ed',
    paddingTop: 10,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1.2,
    borderTopColor: '#b08dfc',
    backgroundColor: '#ffe6ed',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    backgroundColor: '#4e3aaf',
    borderRadius: 60,
    paddingVertical: 10,
    paddingHorizontal: 20,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 4,
  },
  logoutText: {
    marginLeft: 10,
    color: '#ffe6ed',
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    letterSpacing: 0.7,
    fontWeight: '700',
    
  },
  versionText: {
    textAlign: 'center',
    color: '#b08dfc',
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '700',
  },
  modalContent: {
    backgroundColor: '#ffe6ed',
    padding: 28,
    borderRadius: 18,
    alignItems: 'center',
    shadowColor: '#4e3aaf',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    color: '#4e3aaf',
    fontFamily: 'Unbounded-Bold',
    marginBottom: 10,
    letterSpacing: 1.2,
  },
  modalMessage: {
    fontSize: 16,
    color: '#8B4AE2',
    fontFamily: 'Inter-SemiBold',
    marginBottom: 22,
    textAlign: 'center',
    letterSpacing: 0.8,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 10,
  },
  modalButton: {
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: '#4e3aaf',
    paddingVertical: 12,
    borderRadius: 60,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#ffe6ed',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
});