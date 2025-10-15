import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const { width } = Dimensions.get('window');
const CARD_MARGIN = 10;
const CARD_WIDTH = (width - CARD_MARGIN * 3) / 2;  // MATCH Home/Search!

const PhotocardItem = ({ img, name, description, price, quantity, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
    <View style={styles.imgBox}>
      <Image source={typeof img === 'string' ? { uri: img } : img} style={styles.img} />
    </View>
    <Text style={styles.name}>{name}</Text>
    <Text style={styles.description}>{description}</Text>
    <Text style={styles.price}>
      <Text style={styles.priceUnit}>RM </Text>
      <Text style={{ fontWeight: 'bold' }}>{price}</Text>
    </Text>
    {quantity !== undefined && (
      <Text style={styles.quantity}>Quantity: {quantity}</Text>
    )}
  </TouchableOpacity>
);

const MyShopScreen = ({ navigation }) => {
  const [shopItems, setShopItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = auth().currentUser;
    if (!currentUser) {
      setShopItems([]);
      setLoading(false);
      return;
    }
    const subscriber = firestore()
      .collection('photocards')
      .where('sellerUid', '==', currentUser.uid)
      .onSnapshot(querySnapshot => {
        const items = [];
        querySnapshot.forEach(documentSnapshot => {
          items.push({
            id: documentSnapshot.id,
            ...documentSnapshot.data(),
          });
        });
        setShopItems(items);
        setLoading(false);
      }, error => {
        setLoading(false);
      });

    return () => subscriber();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#ffe6ed" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back-ios-new" size={24} color="#4e3aaf" />
        </TouchableOpacity>
        <Image source={require('../img/KLUV_main_logo.png')} style={styles.headerLogo} />
        <View style={{ width: 24 }} />
      </View>
      <View style={styles.content}>
        <Text style={styles.heading}>My Shop</Text>
        <Text style={styles.total}>Total {shopItems.length}</Text>

        {shopItems.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, marginBottom: 80 }}>
            <Text style={styles.heading2}>
              No photocards uploaded yet. Start selling your first photocard!
            </Text>
          </View>
        ) : (
          <FlatList
            data={shopItems}
            keyExtractor={item => item.id}
            numColumns={2}
            renderItem={({ item }) => (
              <PhotocardItem
                img={item.img}
                name={item.name}
                description={item.description}
                price={item.price}
                quantity={item.quantity}
                onPress={() => {
                  if (!item.id || !item.sellerUid) {
                    console.error('Photocard missing id or sellerUid:', item);
                  }
                  navigation.navigate('EditPhotocardScreen', { photocard: { ...item, id: item.id, sellerUid: item.sellerUid } });
                }}
              />
            )}
            contentContainerStyle={{ paddingBottom: 20 }}
            columnWrapperStyle={{
              justifyContent: 'space-between',
              paddingHorizontal: CARD_MARGIN,
              marginBottom: CARD_MARGIN,
            }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default MyShopScreen;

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
    resizeMode: 'contain',
  },
  content: {
    flex: 1,
    paddingHorizontal: 0, // FlatList handles padding now
    paddingTop: 10,
  },
  heading: {
    fontSize: 22,
    color: '#4e3aaf',
    fontFamily: 'Unbounded-Bold',
    marginBottom: 8,
    marginLeft: 3,
    letterSpacing: 1.1,
    textAlign: 'center',
  },
  heading2: {
    fontSize: 17,
    fontFamily: 'Unbounded-Bold',
    color: '#b08dfc',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: 0.7,
  },
  total: {
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    color: '#4e3aaf',
    marginBottom: 10,
    marginLeft: 3,
    textAlign: 'center',
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#F7F3FFcc',
    borderRadius: 28,
    padding: 16,
    alignItems: 'center',
    marginBottom: CARD_MARGIN,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    borderWidth: 1.2,
    borderColor: '#b08dfc',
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
  name: {
    color: '#4e3aaf',
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'uppercase',
    marginTop: 2,
    marginBottom: 0,
    letterSpacing: 0.7,
    alignSelf: 'flex-start',
    fontWeight: '700',
  },
  description: {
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
    fontFamily: 'Unbounded-Bold',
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
  quantity: {
    fontSize: 12,
    color: '#8B4AE2',
    fontFamily: 'Inter-Regular',
    marginTop: 4,
    alignSelf: 'flex-start',
  },
});