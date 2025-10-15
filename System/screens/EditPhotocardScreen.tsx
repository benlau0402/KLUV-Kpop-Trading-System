import React, { useState, useEffect, useContext } from 'react';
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
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import { ModalContext } from '../components/ModalContext';
import MessageModal from '../components/Messagemodal';

const { width } = Dimensions.get('window');
const IMAGE_WIDTH = width * 0.6;

const sanitizeDigits = (t: string) => (t || '').replace(/\D+/g, ''); // strip all non-digits

const EditPhotocardScreen = ({ navigation, route }) => {
  const photocard = route.params?.photocard;

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [group, setGroup] = useState('');
  const [condition, setCondition] = useState('');
  const [price, setPrice] = useState('');       // keep as string in inputs
  const [quantity, setQuantity] = useState(''); // keep as string in inputs
  const [swapFor, setSwapFor] = useState('Not applicable');
  const [loading, setLoading] = useState(false);

  // Originals for change detection (TC07)
  const [originalName, setOriginalName] = useState('');
  const [originalDescription, setOriginalDescription] = useState('');
  const [originalGroup, setOriginalGroup] = useState('');
  const [originalCondition, setOriginalCondition] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [originalQuantity, setOriginalQuantity] = useState('');
  const [originalSwapFor, setOriginalSwapFor] = useState('Not applicable');
  const [originalImageUrl, setOriginalImageUrl] = useState('');

  const { showModal } = useContext(ModalContext);

  useEffect(() => {
    if (photocard) {
      setImageUri(photocard.img || null);

      const pcName = photocard.name || '';
      const pcDesc = photocard.description || '';
      const pcGroup = photocard.group || '';
      const pcCond  = photocard.condition || '';
      const pcPrice = photocard.price != null ? String(photocard.price) : '';
      const pcQty   = photocard.quantity != null ? String(photocard.quantity) : '';
      const pcSwap  = photocard.swapFor && String(photocard.swapFor).trim() !== '' ? photocard.swapFor : 'Not applicable';

      setName(pcName);
      setDescription(pcDesc);
      setGroup(pcGroup);
      setCondition(pcCond);
      setPrice(pcPrice);
      setQuantity(pcQty);
      setSwapFor(pcSwap);

      setOriginalName(pcName);
      setOriginalDescription(pcDesc);
      setOriginalGroup(pcGroup);
      setOriginalCondition(pcCond);
      setOriginalPrice(pcPrice);
      setOriginalQuantity(pcQty);
      setOriginalSwapFor(pcSwap);
      setOriginalImageUrl(photocard.img || '');
    }
  }, [photocard]);

  const extractFilename = (url: string) => {
    try {
      const match = decodeURIComponent(url).match(/\/o\/(.*?)\?/);
      if (match && match[1]) {
        const parts = match[1].split('/');
        return parts[parts.length - 1];
      }
    } catch {}
    return `${Date.now()}.jpg`;
  };

  const appendCaptionAndImage = async (filename: string, imgUrl: string, newDesc: string) => {
    try {
      // Upload image into caption dataset/images
      const response = await fetch(imgUrl);
      const imgBlob = await response.blob();
      const captionImgRef = storage().ref(`caption_model_dataset/images/${filename}`);
      await captionImgRef.put(imgBlob);

      // Append to captions.txt (safer to use putString)
      const captionFileRef = storage().ref('caption_model_dataset/captions.txt');
      let captionsContent = '';
      try {
        const url = await captionFileRef.getDownloadURL();
        const resp = await fetch(url);
        captionsContent = await resp.text();
      } catch (e) {
        // probably doesn't exist yet; that's fine
      }
      captionsContent += `${filename},${newDesc}\n`;
      await captionFileRef.putString(captionsContent);
    } catch (e: any) {
      showModal({ title: 'Caption Dataset Error', body: 'Failed to update caption dataset: ' + e.message });
    }
  };

  const nothingChanged = () => {
    // Normalize values for comparison
    const curPrice = sanitizeDigits(price);
    const curQty   = sanitizeDigits(quantity);

    return (
      (name || '').trim() === (originalName || '').trim() &&
      (description || '').trim() === (originalDescription || '').trim() &&
      (group || '').trim() === (originalGroup || '').trim() &&
      (condition || '').trim() === (originalCondition || '').trim() &&
      curPrice === sanitizeDigits(originalPrice) &&
      curQty === sanitizeDigits(originalQuantity) &&
      (swapFor || '').trim() === (originalSwapFor || '').trim()
    );
  };

  const handleSave = async () => {
    if (!photocard?.id) {
      showModal({ title: 'Error', body: 'Photocard ID is missing.' });
      return;
    }

    // TC07: short-circuit when no edits
    if (nothingChanged()) {
      showModal({ title: 'No change', body: 'There were no changes to save.' });
      return;
    }

    setLoading(true);
    try {
      const descChanged = (description || '').trim() !== (originalDescription || '').trim();
      if (descChanged && originalImageUrl) {
        const filename = extractFilename(originalImageUrl);
        await appendCaptionAndImage(filename, originalImageUrl, description);
      }

      // Sanitize inputs
      const priceSan = sanitizeDigits(price);
      const qtySan   = sanitizeDigits(quantity);

      // Build update payload only with changed fields
      const updatePayload: any = {
        name,
        description,
        group,
        condition,
        swapFor, // allow empty or "Not applicable"
      };

      // Only update price if user typed something; validate > 0
      if (priceSan !== '') {
        const priceVal = parseInt(priceSan, 10);
        if (Number.isNaN(priceVal) || priceVal <= 0) {
          showModal({ title: 'Invalid Price', body: 'Price must be a number greater than 0.' });
          setLoading(false);
          return;
        }
        updatePayload.price = priceVal;
      }

      // Only update quantity if user typed something; validate > 0
      if (qtySan !== '') {
        const qtyVal = parseInt(qtySan, 10);
        if (Number.isNaN(qtyVal) || qtyVal <= 0) {
          showModal({ title: 'Invalid Quantity', body: 'Quantity must be a number greater than 0.' });
          setLoading(false);
          return;
        }
        updatePayload.quantity = qtyVal;
      }

      await firestore()
        .collection('photocards')
        .doc(photocard.id)
        .update(updatePayload);

      // Update originals for subsequent checks without refresh
      setOriginalName(name);
      setOriginalDescription(description);
      setOriginalGroup(group);
      setOriginalCondition(condition);
      if (priceSan !== '') setOriginalPrice(priceSan);
      if (qtySan !== '') setOriginalQuantity(qtySan);
      setOriginalSwapFor(swapFor);

      showModal({ title: 'Success', body: 'Photocard updated!', onClose: () => navigation.goBack('MyShop') });
    } catch (error) {
      showModal({ title: 'Error', body: 'Failed to save photocard. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (!photocard?.id) {
      showModal({ title: 'Error', body: 'Photocard ID is missing.' });
      return;
    }
    showModal({
      title: 'Delete Photocard',
      body: 'Are you sure you want to delete this photocard?',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await firestore().collection('photocards').doc(photocard.id).delete();
              if (photocard.img) {
                const decodeURL = decodeURIComponent(photocard.img);
                const match = decodeURL.match(/\/o\/(.*?)\?/);
                if (match && match[1]) {
                  const filePath = match[1];
                  const storageMod = require('@react-native-firebase/storage').default;
                  await storageMod().ref(filePath).delete();
                }
              }
              showModal({
                title: 'Success',
                body: 'Photocard and image deleted!',
                onClose: () => navigation.goBack(),
              });
            } catch (error) {
              showModal({ title: 'Error', body: 'Failed to delete photocard. Please try again.' });
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity disabled={loading} onPress={() => navigation.goBack('MyShop')}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image
          source={require('../img/KLUV_main_logo.png')}
          style={styles.headerLogo}
          resizeMode="contain"
        />
        <TouchableOpacity disabled={loading} onPress={handleSave}>
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={80}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.screenTitle}>Edit Photocard</Text>

          <View style={styles.imageContainer}>
            <Image
              source={imageUri ? { uri: imageUri } : require('../img/minji.jpg')}
              style={styles.cardImage}
            />
          </View>

          {[
            { label: 'Name', value: name, setter: setName, editable: false },
            { label: 'Description', value: description, setter: setDescription },
            { label: 'Group', value: group, setter: setGroup },
            { label: 'Condition', value: condition, setter: setCondition },
            // Sanitize digits for Price & Quantity (and block "0" for Quantity)
            { label: 'Price', value: price, setter: (t: string) => setPrice(sanitizeDigits(t)), keyboard: 'number-pad' },
            { label: 'Quantity', value: quantity, setter: (t: string) => {
                const v = sanitizeDigits(t);
                setQuantity(v === '0' ? '' : v); // block single "0"
              }, keyboard: 'number-pad'
            },
            { label: 'Swap For (optional)', value: swapFor, setter: setSwapFor, placeholder: 'Enter photocard you want to swap with (optional)' },
          ].map(({ label, value, setter, keyboard, editable, placeholder }, i) => (
            <View style={styles.fieldContainer} key={i}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                style={[
                  styles.input,
                  label === 'Description' && styles.inputDescription,
                  editable === false && styles.inputReadOnly,
                ]}
                value={value}
                onChangeText={setter}
                keyboardType={keyboard as any}
                inputMode={keyboard === 'number-pad' ? 'numeric' : undefined}
                placeholder={placeholder}
                multiline={label === 'Description'}
                numberOfLines={label === 'Description' ? 4 : undefined}
                textAlignVertical={label === 'Description' ? 'top' : undefined}
                placeholderTextColor="#C5A8FF"
                editable={editable !== false && !loading}
              />
            </View>
          ))}

          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} disabled={loading}>
            <MaterialIcons name="delete" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.deleteBtnText}>Delete</Text>
          </TouchableOpacity>

          {loading && (
            <View style={{ marginTop: 20 }}>
              <ActivityIndicator size="large" color="#2D2008" />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <MessageModal />
    </SafeAreaView>
  );
};

export default EditPhotocardScreen;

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
  scrollContent: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 60,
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
  inputReadOnly: {
    backgroundColor: '#eee',
    color: '#b08dfc',
    opacity: 0.8,
  },
  inputDescription: {
    height: 120,
    borderRadius: 30,
    textAlignVertical: 'top',
  },
  deleteBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#D91F1F',
    borderRadius: 60,
    paddingVertical: 13,
    paddingHorizontal: 38,
    elevation: 6,
  },
  deleteBtnText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    letterSpacing: 1,
    fontWeight: '700',
  },
});