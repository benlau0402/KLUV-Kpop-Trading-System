import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const LOGO = require('../img/KLUV_main_logo.png');
const DEFAULT_PROFILE = require('../img/default_profile.jpg');

const RecentChatScreen = ({ navigation }) => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const myUid = auth().currentUser?.uid;

  useEffect(() => {
    if (!myUid) return;

    const unsubscribe = firestore()
      .collection('chats')
      .where('participants', 'array-contains', myUid)
      .onSnapshot(snapshot => {
        (async () => {
          const chatList = [];
          for (const doc of snapshot.docs) {
            const chatData = doc.data();

            // Get last message
            const messagesSnap = await firestore()
              .collection('chats')
              .doc(doc.id)
              .collection('messages')
              .orderBy('createdAt', 'desc')
              .limit(1)
              .get();

            const lastMessage = messagesSnap.docs[0]?.data();
            const lastMsgTime = lastMessage?.createdAt?.toDate?.();

            // Get the other participant's data
            const otherUid = chatData.participants?.find(uid => uid !== myUid);
            let userData = {};
            if (otherUid) {
              const userSnap = await firestore().collection('users').doc(otherUid).get();
              userData = userSnap.exists ? userSnap.data() : {};
            }

            // ---- Check for unread ----
            const hasUnread =
              Array.isArray(chatData.unreadBy) && chatData.unreadBy.includes(myUid);

            chatList.push({
              chatId: doc.id,
              user: userData,
              lastMessage,
              lastMsgTime,
              hasUnread,
            });
          }
          chatList.sort(
            (a, b) => (b.lastMsgTime?.getTime?.() || 0) - (a.lastMsgTime?.getTime?.() || 0)
          );
          setChats(chatList);
          setLoading(false);
        })();
      });

    return () => unsubscribe && unsubscribe();
  }, [myUid]);

  // ---------- Helper: build a one-line preview ----------
  const buildPreview = (msg, myUid) => {
    if (!msg) return '';

    const youPrefix = msg.sender === myUid ? 'You: ' : '';

    // If text exists, always show it
    const text = (msg.text || '').trim();
    if (text.length > 0) {
      return youPrefix + text;
    }

    // If no text but has image, show sent a photo
    if (msg.image || msg.imageUrl || msg.imageURI || msg.photoUrl || msg.type === 'image') {
      return youPrefix + 'sent a photo';
    }

    // Fallback
    return youPrefix + 'sent a message';
  };

  // ---- Render Chat Row ----
  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => navigation.navigate('ChatScreen', { chatId: item.chatId, user: item.user })}
    >
      <Image
        source={item.user?.img ? { uri: item.user.img } : DEFAULT_PROFILE}
        style={styles.avatar}
      />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.name}>{item.user?.name || 'Unknown'}</Text>
          <Text style={styles.time}>
            {item.lastMsgTime
              ? item.lastMsgTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : ''}
          </Text>
        </View>
        <Text style={styles.preview} numberOfLines={1}>
          {buildPreview(item.lastMessage, myUid)}
        </Text>
      </View>
      {/* ---- Red dot for unread ---- */}
      {item.hasUnread && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#2D2008" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image source={LOGO} style={styles.headerLogo} />
        <View style={{ width: 24 }} />
      </View>
      <FlatList
        data={chats}
        keyExtractor={item => item.chatId}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 10 }}
        ListEmptyComponent={<Text style={styles.empty}>No recent chats.</Text>}
      />
    </View>
  );
};

export default RecentChatScreen;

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
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  headerLogo: {
    width: 120,
    height: 36,
    alignSelf: 'center',
    resizeMode: 'contain',
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F3FFcc',
    borderRadius: 25,
    marginBottom: 15,

    paddingVertical: 15,
    paddingHorizontal: 16,
    shadowColor: '#b08dfc',
    shadowOpacity: 0.10,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 1.2,
    borderColor: '#E3D2FF',
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3D2FF',
    marginRight: 13,
    borderWidth: 2,
    borderColor: '#C5A8FF',
  },
  content: {
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  name: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#4e3aaf',
    letterSpacing: 0.15,
  },
  time: {
    color: '#b08dfc',
    fontSize: 13,
    marginLeft: 10,
    fontFamily: 'Inter-Regular',
  },
  preview: {
    color: '#8B4AE2',
    fontSize: 13,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  empty: {
    textAlign: 'center',
    color: '#b08dfc',
    marginTop: 60,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  unreadDot: {
    position: 'absolute',
    left: 5,
    top: '50%',
    transform: [{ translateY: -7 }],
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#D91F1F',
    borderWidth: 2.5,
    borderColor: '#fff',
    shadowColor: '#D91F1F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
    zIndex: 1,
  },
});