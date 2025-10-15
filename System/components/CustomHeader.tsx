import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, Image, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

const CustomHeader = ({ navigation }) => {
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    const user = auth().currentUser;
    if (!user) {
      setHasUnread(false);
      return;
    }
    const uid = user.uid;
    // Listen to chats where user is a participant and has unread
    const unsubscribe = firestore()
      .collection('chats')
      .where('participants', 'array-contains', uid)
      .onSnapshot(snapshot => {
        let foundUnread = false;
        snapshot.forEach(doc => {
          const data = doc.data();
          if (data.unreadBy && Array.isArray(data.unreadBy) && data.unreadBy.includes(uid)) {
            foundUnread = true;
          }
        });
        setHasUnread(foundUnread);
      }, error => {
        setHasUnread(false);
      });
    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.openDrawer()}>
        <Ionicons name="menu" size={28} color="#4e3aaf" />
      </TouchableOpacity>
      <Image source={require('../img/KLUV_main_logo.png')} style={styles.headerLogo} resizeMode="contain" />
      <TouchableOpacity onPress={() => navigation.navigate('RecentChatScreen')} style={styles.chatBtn}>
        <Ionicons name="chatbubble-outline" size={26} color="#4e3aaf" />
        {hasUnread && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    </View>
  );
};

export default CustomHeader;

const styles = StyleSheet.create({
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#C5A8FF',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerLogo: {
    width: 120,
    height: 36,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
  chatBtn: {
    paddingLeft: 8,
    paddingRight: 0,
    position: 'relative'
  },
  unreadDot: {
    position: 'absolute',
    top: 3,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'red',
    borderWidth: 1.5,
    borderColor: '#FFF4E1'
  }
});