import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import firestore from '@react-native-firebase/firestore';

const { width } = Dimensions.get('window');
const CARD_IMG_WIDTH = width * 0.6;
const DEFAULT_PROFILE = require('../img/default_profile.jpg');

const PhotocardDetailScreen = ({ navigation, route }) => {
  const [photocard, setPhotocard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sellerData, setSellerData] = useState(null);
  const [sellerLoading, setSellerLoading] = useState(true);

  useEffect(() => {
    const loadPhotocard = async () => {
      const paramPhotocard = route.params?.photocard;
      const photocardId = route.params?.photocardId;

      if (paramPhotocard) {
        setPhotocard(paramPhotocard);
        setLoading(false);
      } else if (photocardId) {
        try {
          const doc = await firestore().collection('photocards').doc(photocardId).get();
          if (doc.exists) setPhotocard(doc.data());
        } catch (error) {
          console.error('Error fetching photocard:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    loadPhotocard();
  }, [route.params]);

  useEffect(() => {
    const loadSellerData = async () => {
      if (photocard?.sellerUid) {
        try {
          const doc = await firestore().collection('users').doc(photocard.sellerUid).get();
          if (doc.exists) setSellerData(doc.data());
        } catch (error) {
          console.error('Error fetching seller data:', error);
        } finally {
          setSellerLoading(false);
        }
      } else {
        setSellerLoading(false);
      }
    };
    loadSellerData();
  }, [photocard]);

  if (loading || sellerLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#b08dfc" style={{ marginTop: 20 }} />
      </SafeAreaView>
    );
  }

  if (!photocard) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={{ color: '#8B4AE2', textAlign: 'center', marginTop: 20 }}>
          Photocard not found.
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('HomeScreen')}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image source={require('../img/KLUV_main_logo.png')} style={styles.headerLogo} />
        <View style={{ width: 30 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {sellerData && (
          <View style={styles.sellerRow}>
            <Image
              source={sellerData.img ? { uri: sellerData.img } : DEFAULT_PROFILE}
              style={styles.sellerAvatar}
            />
            <Text style={styles.sellerName}>{sellerData.name || 'Unknown Seller'}</Text>
          </View>
        )}

        <View style={styles.imgWrapper}>
          <Image
            source={photocard.img ? { uri: photocard.img } : require('../img/minji.jpg')}
            style={styles.cardImg}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <MaterialIcons name="photo-album" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Name:</Text>
            <Text style={styles.infoValue}>{photocard.name || 'No Name'}</Text>
          </View>
          <View style={styles.infoRowAlt}>
            <MaterialIcons name="group" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Group:</Text>
            <Text style={styles.infoValue}>{photocard.group || 'N/A'}</Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="fact-check" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Condition:</Text>
            <Text style={styles.infoValue}>{photocard.condition || 'N/A'}</Text>
          </View>
          <View style={styles.infoRowAlt}>
            <MaterialIcons name="attach-money" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Price:</Text>
            <Text style={[styles.infoValue]}>{photocard.price || 'N/A'}</Text>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="inventory" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Quantity:</Text>
            <Text style={styles.infoValue}>{photocard.quantity || 'N/A'}</Text>
          </View>
          {/* Swap For Field */}
          <View style={styles.infoRowAlt}>
            <MaterialIcons name="swap-horiz" size={20} color="#b08dfc" style={styles.infoIcon} />
            <Text style={styles.infoLabel}>Swap For:</Text>
            <Text style={styles.infoValue}>
              {photocard.swapFor && photocard.swapFor.trim() !== ''
                ? photocard.swapFor
                : 'Not applicable'}
            </Text>
          </View>
          {photocard.description ? (
            <View style={styles.infoDescBox}>
              <Text style={styles.infoDescLabel}>Description:</Text>
              <Text style={styles.infoDesc}>{photocard.description}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.divider} />

        <Text style={styles.interested}>Interested?</Text>
        <TouchableOpacity
          style={styles.chatBtn}
          onPress={() => navigation.navigate('ChatScreen', { card: photocard })}
        >
          <Text style={styles.chatBtnText}>Chat with Seller</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PhotocardDetailScreen;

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
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  headerLogo: {
    width: 110,
    height: 36,
    alignSelf: 'center',
    resizeMode: 'contain',
    marginLeft: 10,
  },
  content: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 64,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
    backgroundColor: '#F7F3FFcc',
    padding: 12,
    borderRadius: 60,
    shadowColor: '#C5A8FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#C5A8FF',
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3D2FF',
    marginRight: 14,
    borderWidth: 2,
    borderColor: '#C5A8FF',
  },
  sellerName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#8B4AE2',
    letterSpacing: 0.3,
  },
  imgWrapper: {
    alignItems: 'center',
    marginBottom: 28,
    borderRadius: 28,
    elevation: 10,
    backgroundColor: '#F8E1F90',
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.13,
    shadowRadius: 18,
    borderWidth: 0,
  },
  cardImg: {
    width: CARD_IMG_WIDTH,
    height: CARD_IMG_WIDTH * 1.3,
    borderRadius: 28,
    backgroundColor: '#F7B8EA44',
    borderWidth: 2,
    borderColor: '#E3D2FF',
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#C5A8FF',
    borderRadius: 3,
    marginVertical: 18,
    alignSelf: 'center',
  },
  infoSection: {
    width: '100%',
    borderRadius: 28,
    backgroundColor: '#F7F3FFcc',
    padding: 18,
    marginBottom: 10,
    elevation: 4,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.11,
    shadowRadius: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 18,
    marginBottom: 2,
    backgroundColor: '#fff',
  },
  infoRowAlt: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 18,
    marginBottom: 2,
    backgroundColor: '#F8E1F9',
  },
  infoIcon: {
    marginRight: 8,
    opacity: 0.9,
  },
  infoLabel: {
    fontFamily: 'Unbounded-Bold',
    color: '#b08dfc',
    fontSize: 15,
    marginRight: 6,
    minWidth: 77,
  },
  infoValue: {
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    fontSize: 15,
    flex: 1,
    fontWeight: '700',
  },
  infoDescBox: {
    backgroundColor: '#F7B8EA33',
    borderRadius: 18,
    marginTop: 13,
    padding: 10,
  },
  infoDescLabel: {
    fontFamily: 'Unbounded-Bold',
    color: '#b08dfc',
    fontSize: 14,
    marginBottom: 4,
  },
  infoDesc: {
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    fontSize: 14,
    flex: 1,
    fontWeight: '700',
    lineHeight: 19,
  },
  interested: {
    width: '100%',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 6,
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#b08dfc',
    letterSpacing: 0.12,
    fontWeight: '700',
  },
  chatBtn: {
    width: '100%',
    backgroundColor: '#4e3aaf',
    borderRadius: 60,
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 18,
    shadowColor: '#4e3aaf',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.13,
    shadowRadius: 8,
    elevation: 3,
  },
  chatBtnText: {
    color: '#ffe6ed',
    fontWeight: 'bold',
    fontSize: 18,
    fontFamily: 'Unbounded-Bold',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
});