import React, { useState, useContext } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import storage from '@react-native-firebase/storage';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import MessageModal from '../components/Messagemodal';
import { ModalContext } from '../components/ModalContext';

const { width } = Dimensions.get('window');
const IMAGE_WIDTH = width * 0.6;

const FACE_FLASK_API_URL = 'http://10.0.2.2:5000/analyze';
const CAPTION_FLASK_API_URL = 'http://10.0.2.2:5001/caption';

// Helper to strip non-digits
const sanitizeDigits = (text) => text.replace(/\D+/g, '');

const UploadPhotocardScreen = ({ navigation }) => {
  const [imageUri, setImageUri] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [group, setGroup] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [swapFor, setSwapFor] = useState('');

  const { showModal } = useContext(ModalContext);

  const runRecognition = async (imgUri) => {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imgUri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });
      const res = await fetch(FACE_FLASK_API_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const json = await res.json();
      return json;
    } catch (e) {
      return { error: e.message || 'Network error' };
    }
  };

  const runCaption = async (imgUri) => {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imgUri,
        type: 'image/jpeg',
        name: 'photo.jpg',
      });
      const res = await fetch(CAPTION_FLASK_API_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const json = await res.json();
      return json;
    } catch (e) {
      return { error: e.message || 'Network error' };
    }
  };

  const extractIdolName = (str) => {
    if (!str) return '';
    const match = str.match(/it's ([\w\s\-!]+)!/i);
    if (match) return match[1].replace('!', '').trim();
    const unsure = str.match(/is it ([\w\s\-?]+)\?/i);
    if (unsure) return unsure[1].replace('?', '').trim();
    return '';
  };

  const handleImageSelection = async () => {
    launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 }, async (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        showModal({ title: 'Error', body: response.errorMessage });
        return;
      }
      const asset = response.assets && response.assets[0];
      if (asset?.uri) {
        setImageUri(asset.uri);
        const recognitionResult = await runRecognition(asset.uri);
        if (recognitionResult.error) {
          showModal({
            title: 'Recognition Failed',
            body: recognitionResult.error,
          });
        } else if (!recognitionResult.success) {
          showModal({
            title: 'Recognition Failed',
            body: recognitionResult.idol || 'Recognition could not be completed.',
          });
        } else {
          const idolCaption = recognitionResult.idol || '';
          const parsedIdolName = extractIdolName(idolCaption);
          setName(parsedIdolName || '');
          showModal({
            title: 'Idol Recognized',
            body: idolCaption || 'No result',
          });
        }
        const captionResult = await runCaption(asset.uri);
        if (captionResult.error) {
          showModal({
            title: 'Caption Failed',
            body: captionResult.error,
          });
        } else if (captionResult.success) {
          setDescription(captionResult.caption || '');
          showModal({
            title: 'Caption Generated',
            body: captionResult.caption || 'No caption',
          });
        }
      }
    });
  };

  const handleSave = async () => {
    if (!group || !name || !description || !condition || !price || !quantity) {
      showModal({ title: 'Missing fields', body: 'Please fill in all fields.' });
      return;
    }
    if (parseInt(quantity, 10) <= 0) {
      showModal({ title: 'Invalid Quantity', body: 'Quantity must be greater than 0.' });
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      showModal({ title: 'Invalid Price', body: 'Price must be a number greater than 0.' });
      return;
    }
    if (!imageUri) {
      showModal({ title: 'No image', body: 'Please select an image.' });
      return;
    }
    setUploading(true);
    try {
      const user = auth().currentUser;
      if (!user) throw new Error('Not logged in.');
      const filename = `${user.uid}_${Date.now()}.jpg`;
      const ref = storage().ref(`photocards/${filename}`);
      await ref.putFile(imageUri);
      const downloadURL = await ref.getDownloadURL();

      const photocardData = {
        group,
        name,
        description,
        condition,
        price: parseInt(price, 10),
        quantity: parseInt(quantity, 10),
        swapFor: swapFor && swapFor.trim() !== '' ? swapFor : 'Not applicable',
        img: downloadURL,
        sellerUid: user.uid,
        createdAt: firestore.FieldValue.serverTimestamp(),
        idolCaption: name || '',
      };
      await firestore().collection('photocards').add(photocardData);

      if (name) {
        const idolFolder = `face_model_dataset/${name}`;
        const idolRef = storage().ref(`${idolFolder}/${filename}`);
        await idolRef.putFile(imageUri);
      }
      const captionImgRef = storage().ref(`caption_model_dataset/images/${filename}`);
      await captionImgRef.putFile(imageUri);

      const captionFileRef = storage().ref('caption_model_dataset/captions.txt');
      let captionsContent = '';
      try {
        const url = await captionFileRef.getDownloadURL();
        const resp = await fetch(url);
        captionsContent = await resp.text();
      } catch (e) {}
      captionsContent += `${filename},${description}\n`;
      const blob = new Blob([captionsContent], { type: 'text/plain' });
      await captionFileRef.put(blob);

      showModal({ title: 'Success', body: 'Photocard uploaded!' });
      setImageUri(null);
      setGroup('');
      setName('');
      setDescription('');
      setCondition('');
      setPrice('');
      setQuantity('');
      setSwapFor('');
      navigation.goBack();
    } catch (e) {
      showModal({ title: 'Error', body: e.message || 'Failed to upload photocard.' });
    }
    setUploading(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image
          source={require('../img/KLUV_main_logo.png')}
          style={styles.headerLogo}
          resizeMode="contain"
        />
        <TouchableOpacity onPress={handleSave} disabled={uploading}>
          <Text style={styles.saveText}>{uploading ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: 60 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.screenTitle}>Upload Photocard</Text>
        <TouchableOpacity
          style={styles.imageContainer}
          onPress={handleImageSelection}
          disabled={uploading}
        >
          <Image
            source={
              imageUri
                ? { uri: imageUri }
                : require('../img/placeholder-card.jpg')
            }
            style={styles.cardImage}
          />
          <View style={styles.cameraIcon}>
            {uploading ? (
              <ActivityIndicator size="small" color="#FFF4E1" />
            ) : (
              <MaterialIcons name="photo-camera" size={28} color="#FFF4E1" />
            )}
          </View>
        </TouchableOpacity>

        {[
          { label: 'Name', value: name, setter: setName, placeholder: 'Enter name' },
          { label: 'Description', value: description, setter: setDescription, placeholder: 'Enter description' },
          { label: 'Group', value: group, setter: setGroup, placeholder: 'Enter group name' },
          { label: 'Condition', value: condition, setter: setCondition, placeholder: 'Enter condition' },
          { label: 'Price', value: price, setter: (t) => setPrice(sanitizeDigits(t)), placeholder: 'Enter price', keyboard: 'numeric' },
          { label: 'Quantity', value: quantity, setter: (t) => setQuantity(sanitizeDigits(t)), placeholder: 'Enter quantity', keyboard: 'numeric' },
          { label: 'Swap For (optional)', value: swapFor, setter: setSwapFor, placeholder: 'Enter photocard you want to swap with (optional)' },
        ].map(({ label, value, setter, placeholder, keyboard }, i) => (
          <View style={styles.fieldContainer} key={i}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={[
                styles.input,
                label === 'Description' && { height: 120, borderRadius: 30 }
              ]}
              placeholder={placeholder}
              placeholderTextColor="#b08dfc"
              value={value}
              onChangeText={setter}
              keyboardType={keyboard}
              inputMode={keyboard === 'numeric' ? 'numeric' : undefined}
              multiline={label === 'Description'}
              numberOfLines={label === 'Description' ? 4 : undefined}
              textAlignVertical={label === 'Description' ? 'top' : undefined}
              editable={!uploading}
            />
          </View>
        ))}
      </ScrollView>
      <MessageModal />
    </SafeAreaView>
  );
};

export default UploadPhotocardScreen;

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
  screenTitle: {
    fontSize: 25,
    fontFamily: 'Unbounded-Bold',
    color: '#4e3aaf',
    marginBottom: 26,
    letterSpacing: 1.3,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 35,
    borderRadius: 28,
    overflow: 'hidden',
    elevation: 10,
    backgroundColor: '#F8E1F90',
  },
  cardImage: {
    width: IMAGE_WIDTH,
    height: IMAGE_WIDTH * 1.3,
    borderRadius: 28,
    backgroundColor: '#F7B8EA44',
    borderWidth: 2,
    borderColor: '#E3D2FF',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 14,
    right: 16,
    backgroundColor: '#4e3aaf',
    padding: 10,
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
  previewName: {
    marginTop: 22,
    fontSize: 21,
    fontFamily: 'Unbounded-Bold',
    color: '#b08dfc',
    textAlign: 'center',
  },
  previewDesc: {
    marginTop: 12,
    fontSize: 17,
    fontFamily: 'Inter-Regular',
    color: '#8B4AE2',
    textAlign: 'center',
  },
});