import React, { useEffect, useState, memo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Swiper from 'react-native-swiper';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import CustomHeader from '../components/CustomHeader';
import CustomTab from '../components/CustomTab';

const { width } = Dimensions.get('window');
const CARD_MARGIN = 10;
const CARD_WIDTH = (width - CARD_MARGIN * 3) / 2; // (L margin + 1 gap + R margin)
const TAB_HEIGHT = 78;
const HEADER_HEIGHT = 60;

const sliderImages = [
  require('../img/bts.png.jpeg'),
  require('../img/ateez_stock.png.jpeg'),
];

const PhotocardItem = memo(({ img, name, description, price, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
    <View style={styles.imgBox}>
      <Image source={typeof img === 'string' ? { uri: img } : img} style={styles.img} />
    </View>
    <Text style={styles.artist}>{name}</Text>
    <Text style={styles.title}>{description}</Text>
    <Text style={styles.price}>
      <Text style={styles.priceUnit}>RM </Text>
      <Text style={{ fontWeight: 'bold' }}>{String(price)}</Text>
    </Text>
  </TouchableOpacity>
));

/** Safer header component — avoids stray text nodes inside FlatList header */
const HomeHeader = memo(({ photocards }) => {
  return (
    <View>
      {/* Spacer below the overlay header */}
      <View style={{ height: HEADER_HEIGHT + 10 }} />

      {/* Slider */}
      <View style={styles.sliderContainer}>
        <Swiper
          autoplay
          autoplayTimeout={4}
          showsPagination
          dotColor="#ffe6ed"
          activeDotColor="#4e3aaf"
        >
          {sliderImages.map((img, idx) => (
            <Image key={String(idx)} source={img} style={styles.sliderImage} />
          ))}
        </Swiper>
      </View>

      {/* Section Title */}
      <View style={styles.listHeaderPadding}>
        <Text style={styles.heading2}>New Added</Text>
        {photocards.length === 0 && (
          <View style={{ minHeight: 80, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={styles.heading3}>No photocards uploaded by other sellers yet</Text>
          </View>
        )}
      </View>
    </View>
  );
});

const HomeScreen = ({ navigation }) => {
  const [photocards, setPhotocards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchPhotocards = async () => {
      try {
        const user = auth().currentUser;
        const userUid = user?.uid || '';

        const snapshot = await firestore()
          .collection('photocards')
          .orderBy('createdAt', 'desc')
          .get();

        const items = snapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(card => card.sellerUid !== userUid);

        if (mounted) setPhotocards(items);
      } catch (err) {
        // Optionally log
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchPhotocards();
    return () => { mounted = false; };
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Overlayed Header */}
      <View style={styles.headerOverlay}>
        <CustomHeader navigation={navigation} />
      </View>

      <FlatList
        data={photocards}
        keyExtractor={item => item.id}
        numColumns={2}
        renderItem={({ item }) => (
          <PhotocardItem
            img={item.img}
            name={item.name}
            description={item.description}
            price={item.price}
            onPress={() => navigation.navigate('PhotocardDetailScreen', { photocard: item })}
          />
        )}
        ListHeaderComponent={<HomeHeader photocards={photocards} />}
        contentContainerStyle={{ paddingBottom: TAB_HEIGHT + 22 }}
        columnWrapperStyle={{
          justifyContent: 'space-between',
          paddingHorizontal: CARD_MARGIN,
          marginBottom: CARD_MARGIN,
        }}
        showsVerticalScrollIndicator={false}
      />

      {/* Overlayed CustomTab at bottom */}
      <View style={styles.tabBarOverlay}>
        <CustomTab navigation={navigation} state={{ index: 0 }} descriptors={{}} />
      </View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
  },
  listHeaderPadding: {
    paddingHorizontal: 18,
  },
  sliderContainer: {
    height: 200,
    marginBottom: 22,
    marginTop: 10,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 6,
    backgroundColor: '#F7B8EA44',
  },
  sliderImage: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  heading2: {
    fontSize: 22,
    color: '#4e3aaf',
    fontFamily: 'Unbounded-Bold',
    marginBottom: 12,
    marginLeft: 3,
    letterSpacing: 1.1,
  },
  heading3: {
    fontSize: 17,
    fontFamily: 'Unbounded-Bold',
    color: '#b08dfc',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: 0.7,
  },
  imgBox: {
    backgroundColor: '#F8E1F90',
    borderRadius: 18,
    width: 110,
    height: 154,
    overflow: 'hidden',
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E3D2FF',
  },
  img: {
    width: 110,
    height: 154,
    resizeMode: 'cover',
    borderRadius: 18,
    backgroundColor: '#fff',
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#F7F3FFcc',
    borderRadius: 28,
    padding: 16,
    alignItems: 'center',
    marginBottom: CARD_MARGIN, // Only vertical gap!
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    borderWidth: 1.2,
    borderColor: '#b08dfc',
  },
  artist: {
    color: '#4e3aaf',
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
    marginTop: 2,
    marginBottom: 0,
    letterSpacing: 0.7,
    alignSelf: 'flex-start',
    fontWeight: '700',
  },
  title: {
    fontSize: 13,
    color: '#8B4AE2',
    marginTop: 2,
    marginBottom: 6,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'left',
    alignSelf: 'flex-start',
    letterSpacing: 0.2,
  },
  price: {
    fontSize: 15,
    color: '#4e3aaf',
    fontFamily: 'Inter-SemiBold',
    marginTop: 0,
    alignSelf: 'flex-start',
    letterSpacing: 0.3,
    fontWeight: '700',
  },
  priceUnit: {
    fontWeight: '700',
    fontFamily: 'Inter-SemiBold',
    color: '#4e3aaf',
    fontSize: 15,
    letterSpacing: 0.1,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  tabBarOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 11,
    backgroundColor: 'transparent',
  },
});