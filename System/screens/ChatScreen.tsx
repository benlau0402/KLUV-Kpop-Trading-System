import React, { useState, useRef, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Image,
  Modal,
  ActivityIndicator
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import storage from '@react-native-firebase/storage';
import { launchImageLibrary } from 'react-native-image-picker';
import { useChatContext } from '../ChatContext'; // <<== ADDED

const LOGO = require('../img/KLUV_icon.png');
const DEFAULT_PROFILE = require('../img/default_profile.jpg');

const ChatScreen = ({ navigation, route }) => {
  const { card, chatId: routeChatId, user: otherUser } = route.params || {};
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef(null);

  // Chat user info (the other participant)
  const [chatUser, setChatUser] = useState(otherUser || null);

  // Image preview (before sending)
  const [previewImage, setPreviewImage] = useState(null); // { uri, fileName }
  const [previewCaption, setPreviewCaption] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [sendingImage, setSendingImage] = useState(false);

  // Full-screen viewer (when tapping an image bubble)
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerSrc, setViewerSrc] = useState(null); // string URL

  const myUid = auth().currentUser?.uid;
  let chatId = routeChatId;
  let sellerUid;

  // === Register/clear active chat in context ===
  const { setActiveChatId } = useChatContext();
  useEffect(() => {
    setActiveChatId(chatId);
    return () => setActiveChatId(null);
  }, [chatId]);

  if (card) {
    sellerUid = card.sellerUid;
    const buyerUid = myUid;
    chatId = sellerUid && buyerUid ? [sellerUid, buyerUid].sort().join('_') : null;
  } else if (otherUser) {
    sellerUid = otherUser.uid;
  }

  // Fetch the chatting user's info if not provided
  useEffect(() => {
    if (chatUser) return;
    if (sellerUid && sellerUid !== myUid) {
      firestore()
        .collection('users')
        .doc(sellerUid)
        .get()
        .then(doc => {
          if (doc.exists) setChatUser({ uid: sellerUid, ...doc.data() });
        });
    }
  }, [sellerUid, chatUser, myUid]);

  // Cache photocard info for banners
  const [photoCache, setPhotoCache] = useState({});

  // Listen for messages and mark as read in real time
  useEffect(() => {
    if (!chatId) {
      setLoading(false);
      setMessages([]);
      return;
    }
    const unsubscribe = firestore()
      .collection('chats')
      .doc(chatId)
      .collection('messages')
      .orderBy('createdAt')
      .onSnapshot(async snapshot => {
        if (!snapshot || !snapshot.docs) {
          setMessages([]);
          setLoading(false);
          return;
        }
        // Collect all unique photocardUids used in this message history
        const msgs = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));
        // Find all unique photocardUids in order of appearance
        const uniqueUids = [];
        msgs.forEach(msg => {
          if (msg.photocardUid && !uniqueUids.includes(msg.photocardUid)) {
            uniqueUids.push(msg.photocardUid);
          }
        });
        // Fetch and cache the photocard data
        const photoInfo = { ...photoCache };
        for (const uid of uniqueUids) {
          if (!photoInfo[uid]) {
            const snap = await firestore().collection('photocards').doc(uid).get();
            if (snap.exists) photoInfo[uid] = snap.data();
          }
        }
        setPhotoCache(photoInfo);

        // Group messages by photocardUid
        const grouped = [];
        let lastPhotoUid = null;
        for (const msg of msgs) {
          if (msg.photocardUid && msg.photocardUid !== lastPhotoUid) {
            lastPhotoUid = msg.photocardUid;
            grouped.push({ type: 'banner', photocard: photoInfo[msg.photocardUid], photocardUid: msg.photocardUid });
          }
          grouped.push({ type: 'msg', ...msg });
        }
        setMessages(grouped);
        setLoading(false);

        // After processing and updating messages, always mark chat as read for current user
        if (chatId && myUid) {
          await firestore().collection('chats').doc(chatId).update({
            unreadBy: firestore.FieldValue.arrayRemove(myUid)
          });
        }
      });
    return unsubscribe;
    // eslint-disable-next-line
  }, [chatId]);

  // --- Send message (include photocardUid) ---
  const sendMessage = async () => {
    if ((!input.trim() && !previewImage) || !chatId || !myUid) return;
    // Determine which photocardUid to use
    let photocardUid = null;
    if (card) photocardUid = card.photocardUid || card.id;
    else {
      const lastBanner = [...messages].reverse().find(i => i.type === 'banner');
      photocardUid = lastBanner?.photocardUid;
      if (!photocardUid) return alert('No photocard selected for this message!');
    }
    const sellerUidForChat = card ? card.sellerUid : sellerUid;
    const participants = sellerUidForChat ? [sellerUidForChat, myUid] : null;
    let recipientUid = sellerUidForChat ? sellerUidForChat : (chatUser ? chatUser.uid : null);
    if (recipientUid === myUid) recipientUid = null; // don't mark yourself

    if (participants) {
      await firestore().collection('chats').doc(chatId).set(
        {
          participants: participants,
          photocardUid: photocardUid,
        },
        { merge: true }
      );
    }

    // If sending a text message (not previewing image)
    if (!previewImage) {
      await firestore()
        .collection('chats')
        .doc(chatId)
        .collection('messages')
        .add({
          text: input,
          sender: myUid,
          photocardUid,
          createdAt: firestore.FieldValue.serverTimestamp(),
        });

      // Mark recipient as having unread message
      if (recipientUid) {
        await firestore().collection('chats').doc(chatId).update({
          unreadBy: firestore.FieldValue.arrayUnion(recipientUid)
        });
      }
      setInput('');
    }
  };

  // --- Pick image (opens modal for preview) ---
  const sendImage = async () => {
    launchImageLibrary(
      { mediaType: 'photo', quality: 0.7 },
      (response) => {
        if (response.didCancel || !response.assets || response.assets.length === 0) return;
        const asset = response.assets[0];
        setPreviewImage({ uri: asset.uri, fileName: asset.fileName });
        setModalVisible(true);
        setPreviewCaption('');
      }
    );
  };

  // --- Actually upload & send image message after user confirms ---
  const handleSendImage = async () => {
    if (!previewImage || !chatId || !myUid) return;
    setSendingImage(true);
    try {
      const ext = previewImage.fileName ? previewImage.fileName.split('.').pop() : 'jpg';
      const storagePath = `chat_images/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
      let uploadUri = previewImage.uri;
      if (uploadUri.startsWith('file://')) uploadUri = uploadUri.replace('file://', '');

      await storage().ref(storagePath).putFile(uploadUri);
      const downloadURL = await storage().ref(storagePath).getDownloadURL();

      // Determine which photocardUid to use
      let photocardUid = null;
      if (card) photocardUid = card.photocardUid || card.id;
      else {
        const lastBanner = [...messages].reverse().find(i => i.type === 'banner');
        photocardUid = lastBanner?.photocardUid;
      }
      // Mark recipient
      let recipientUid = sellerUid ? sellerUid : (chatUser ? chatUser.uid : null);
      if (recipientUid === myUid) recipientUid = null;

      await firestore()
        .collection('chats')
        .doc(chatId)
        .collection('messages')
        .add({
          sender: myUid,
          createdAt: firestore.FieldValue.serverTimestamp(),
          image: downloadURL,
          text: previewCaption,
          photocardUid: photocardUid,
        });

      if (recipientUid) {
        await firestore().collection('chats').doc(chatId).update({
          unreadBy: firestore.FieldValue.arrayUnion(recipientUid)
        });
      }

      setModalVisible(false);
      setPreviewImage(null);
      setPreviewCaption('');
    } catch (error) {
      console.warn('Image upload failed:', error);
    }
    setSendingImage(false);
  };

  // --- Render FlatList items: banner and message ---
  const renderItem = ({ item }) => {
    if (item.type === 'banner') {
      const photo = item.photocard;
      return (
        <View style={styles.cardBanner}>
          <Image
            source={
              photo && photo.img
                ? typeof photo.img === 'string'
                  ? { uri: photo.img }
                  : photo.img
                : DEFAULT_PROFILE
            }
            style={styles.cardThumb}
          />
          <Text style={styles.cardBannerText}>
            {photo && photo.name ? `Chat about: ${photo.name}` : 'Chat about photocard'}
          </Text>
        </View>
      );
    }
    return (
      <View
        style={[
          styles.bubbleRow,
          item.sender === myUid ? styles.bubbleRight : styles.bubbleLeft,
        ]}
      >
        <Text style={[
          styles.senderLabel,
          item.sender === myUid ? { alignSelf: 'flex-end' } : {},
        ]}>
          {item.sender === myUid
            ? 'you'
            : chatUser && chatUser.name
              ? chatUser.name
              : 'user'
          }
        </Text>
        <View style={[
          styles.bubble,
          item.sender === myUid ? styles.userBubble : styles.sellerBubble,
        ]}>
          {item.image ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setViewerSrc(item.image);
                setViewerVisible(true);
              }}
            >
              <Image
                source={{ uri: item.image }}
                style={{ width: 160, height: 200, borderRadius: 10, marginBottom: item.text ? 6 : 0 }}
                resizeMode="cover"
              />
            </TouchableOpacity>
          ) : null}
          {item.text ? (
            <Text style={[
              styles.bubbleText,
              item.sender === myUid ? { color: '#4e3aaf' } : { color: '#4e3aaf' },
            ]}>
              {item.text}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBack}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <View style={styles.headerUserInfo}>
          <Image
            source={
              chatUser && chatUser.img
                ? typeof chatUser.img === 'string'
                  ? { uri: chatUser.img }
                  : chatUser.img
                : DEFAULT_PROFILE
            }
            style={styles.headerAvatar}
          />
          <Text style={styles.headerUserName} numberOfLines={1}>
            {chatUser && chatUser.name ? chatUser.name : 'User'}
          </Text>
        </View>
      </View>

      {/* Chat body */}
      <KeyboardAvoidingView
        style={styles.flexGrow}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text>Loading chat...</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item, idx) =>
              item.type === 'banner'
                ? `banner-${item.photocardUid}-${idx}`
                : item.id
            }
            renderItem={renderItem}
            contentContainerStyle={styles.chatBody}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TouchableOpacity style={styles.imageBtn} onPress={sendImage}>
            <MaterialIcons name="image" size={22} color="#FFF4E1" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor="#4e3aaf"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
            editable={!modalVisible}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={modalVisible}>
            <MaterialIcons name="send" size={22} color="#FFF4E1" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Modal for image preview & caption (before sending) */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setModalVisible(false)}>
              <MaterialIcons name="close" size={24} color="#FFF4E1" />
            </TouchableOpacity>
            {previewImage?.uri && (
              <Image source={{ uri: previewImage.uri }} style={styles.modalImage} resizeMode="contain" />
            )}
            <TextInput
              style={styles.modalCaptionInput}
              placeholder="Type a message..."
              placeholderTextColor="#4e3aaf"
              value={previewCaption}
              onChangeText={setPreviewCaption}
              multiline
            />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
              <TouchableOpacity
                style={[styles.modalSendBtn, { backgroundColor: '#4e3aaf' }]}
                onPress={() => setModalVisible(false)}
                disabled={sendingImage}
              >
                <Text style={{ color: '#ffe6ed', fontSize: 16 }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSendBtn}
                onPress={handleSendImage}
                disabled={sendingImage}
              >
                <Text style={{ color: '#ffe6ed', fontSize: 16 }}>
                  {sendingImage ? 'Sending...' : 'Send'}
                </Text>
              </TouchableOpacity>
            </View>
            {sendingImage && <ActivityIndicator style={{ marginTop: 10 }} color="#2D2008" />}
          </View>
        </View>
      </Modal>

      {/* Full-screen viewer for tapped chat images */}
      <Modal
        visible={viewerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerOverlay}>
          {/* tap anywhere to close */}
          <TouchableOpacity
            activeOpacity={1}
            style={StyleSheet.absoluteFill}
            onPress={() => setViewerVisible(false)}
          />
          <View style={styles.viewerTopBar}>
            <TouchableOpacity
              style={styles.viewerCloseBtn}
              onPress={() => setViewerVisible(false)}
            >
              <MaterialIcons name="close" size={26} color="#FFE6ED" />
            </TouchableOpacity>
          </View>
          {!!viewerSrc && (
            <Image
              source={{ uri: viewerSrc }}
              style={styles.viewerImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
  },
  flexGrow: { flex: 1, justifyContent: 'flex-end' },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#C5A8FF',
    paddingHorizontal: 14,
    paddingVertical: 0,
    height: 68,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 10,
  },
  headerBack: {
    paddingRight: 8,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerUserInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
    marginRight: 12,
    overflow: 'hidden',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E3D2FF',
    borderWidth: 2,
    borderColor: '#C5A8FF',
    marginRight: 10,
  },
  headerUserName: {
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    fontSize: 17,
    letterSpacing: 0.1,
    maxWidth: 140,
    fontWeight: '700',
  },
  headerLogo: {
    width: 40,
    height: 38,
    resizeMode: 'contain',
    marginLeft: 8,
  },
  cardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F3FFcc',
    borderRadius: 22,
    marginVertical: 14,
    padding: 12,
    minHeight: 50,
    shadowColor: '#b08dfc',
    shadowOpacity: 0.10,
    shadowRadius: 10,
    borderWidth: 1.1,
    borderColor: '#C5A8FF',
  },
  cardThumb: {
    width: 38,
    height: 48,
    borderRadius: 10,
    marginRight: 13,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E3D2FF',
  },
  cardBannerText: {
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    fontSize: 15,
    letterSpacing: 0.12,
  },
  chatBody: {
    padding: 10,
    paddingTop: 14,
    flexGrow: 1,
  },
  bubbleRow: {
    marginBottom: 18,
    maxWidth: '81%',
  },
  bubbleLeft: { alignSelf: 'flex-start' },
  bubbleRight: { alignSelf: 'flex-end' },
  senderLabel: {
    fontSize: 13,
    color: '#b08dfc',
    marginBottom: 3,
    marginLeft: 5,
    fontFamily: 'Inter-SemiBold',
  },
  bubble: {
    borderRadius: 22,
    paddingVertical: 13,
    paddingHorizontal: 20,
    marginBottom: 3,
    maxWidth: 260,
    shadowColor: '#b08dfc',
    shadowOpacity: 0.12,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    borderWidth: 1.2,
  },
  sellerBubble: {
    backgroundColor: '#C5A8FF',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 5,
    borderColor: '#b08dfc',
  },
  userBubble: {
    backgroundColor: '#F7F3FFcc',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 5,
    borderColor: '#C5A8FF',
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    color: '#4e3aaf',
    letterSpacing: 0.1,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: '#F7F3FFcc',
    borderWidth: 1,
    borderColor: '#C5A8FF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    elevation: 4,
    shadowColor: '#C5A8FF',
    shadowOpacity: 0.09,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: -2 },
  },
  input: {
    flex: 1,
    backgroundColor: '#F7F3FFcc',
    borderRadius: 28,
    paddingVertical: 13,
    paddingHorizontal: 17,
    fontSize: 15,
    color: '#4e3aaf',
    fontFamily: 'Inter-Regular',
    borderWidth: 1.2,
    borderColor: '#b08dfc',
    marginHorizontal: 4,
  },
  sendBtn: {
    marginLeft: 10,
    backgroundColor: '#4e3aaf',
    borderRadius: 30,
    padding: 10,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#4e3aaf',
    shadowOpacity: 0.17,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  imageBtn: {
    marginRight: 7,
    backgroundColor: '#4e3aaf',
    borderRadius: 100,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#4e3aaf',
    elevation: 2,
    shadowColor: '#4e3aaf',
    shadowOpacity: 0.15,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 2 },
  },
  // --- SEND PREVIEW MODAL STYLES ---
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffe6ed',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    width: '85%',
    elevation: 11,
    shadowColor: '#C5A8FF',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1.3,
    borderColor: '#E3D2FF',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 2,
    backgroundColor: '#4e3aaf',
    borderRadius: 22,
    padding: 4,
    elevation: 2,
  },
  modalImage: {
    width: 220,
    height: 270,
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 8,
    backgroundColor: '#F7F3FFcc',
    borderWidth: 2,
    borderColor: '#C5A8FF',
  },
  modalCaptionInput: {
    width: '100%',
    backgroundColor: '#F7F3FFcc',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#4e3aaf',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#b08dfc',
    fontFamily: 'Inter-Regular',
  },
  modalSendBtn: {
    paddingVertical: 11,
    paddingHorizontal: 32,
    borderRadius: 60,
    backgroundColor: '#4e3aaf',
    marginHorizontal: 7,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#b08dfc',
    shadowOpacity: 0.14,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },
  // --- FULL-SCREEN VIEWER STYLES ---
  viewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    paddingTop: Platform.OS === 'ios' ? 20 : 10,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  viewerCloseBtn: {
    alignSelf: 'flex-end',
    backgroundColor: '#4e3aaf',
    padding: 6,
    borderRadius: 20,
  },
  viewerImage: {
    width: '94%',
    height: '80%',
    borderRadius: 12,
  },
});