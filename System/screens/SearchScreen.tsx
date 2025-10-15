import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Animated,
  Keyboard,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import CustomHeader from '../components/CustomHeader';
import CustomTab from '../components/CustomTab';

const { width } = Dimensions.get('window');
const CARD_MARGIN = 10;
const CARD_WIDTH = (width - CARD_MARGIN * 3) / 2;
const TAB_HEIGHT = 78;

/** Normalizes strings for matching:
 * - trims
 * - lowercases
 * - strips diacritics
 * - converts common leetspeak digits to letters (0→o,1→i,3→e,4→a,5→s,7→t)
 */
const normalize = (s: any) => {
  const leetMap: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' };
  return (s ?? '')
    .toString()
    .normalize?.('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[013457]/g, (ch) => leetMap[ch] || ch);
};

/** Returns unique items by normalized name (keep first occurrence). */
const uniqueByNormalizedName = (items: any[]) => {
  const map = new Map<string, any>();
  for (const it of items) {
    const key = normalize(it.name || '');
    if (key && !map.has(key)) map.set(key, it);
  }
  return Array.from(map.values());
};

const PhotocardItem = ({ img, name, description, price, onPress }) => (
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
);

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [allItems, setAllItems] = useState<any[]>([]);
  const [filtered, setFiltered] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [suggestAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const user = auth().currentUser;
        const snapshot = await firestore().collection('photocards').get();
        const items: any[] = [];
        snapshot.forEach(doc => {
          const data = doc.data();
          if (user && data.sellerUid === user.uid) return;
          items.push({ id: doc.id, ...data });
        });
        setAllItems(items);
        setFiltered(items);
      } catch {
        setAllItems([]);
        setFiltered([]);
      }
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    Animated.timing(suggestAnim, {
      toValue: showSuggestions ? 1 : 0,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [showSuggestions]);

  const onChangeSearch = (text: string) => {
    setQuery(text);
    const q = normalize(text);

    if (!q) {
      setFiltered(allItems);
      setShowSuggestions(false);
      return;
    }

    const results = allItems.filter(item => normalize(item.name || '').includes(q));
    setFiltered(results);
    setShowSuggestions(true);
  };

  const onSelectSuggestion = (item: any) => {
    const key = normalize(item.name || '');
    setQuery(item.name || '');
    // Show ALL cards that match this normalized name in the grid
    setFiltered(allItems.filter(i => normalize(i.name || '') === key));
    setShowSuggestions(false);
    Keyboard.dismiss();
  };

  const clearQuery = () => {
    setQuery('');
    setFiltered(allItems);
    setShowSuggestions(false);
    Keyboard.dismiss();
  };

  const renderSuggestion = ({ item, index }) => (
    <TouchableOpacity
      style={[
        styles.suggestionItem,
        index === 0 && { borderTopLeftRadius: 12, borderTopRightRadius: 12 },
      ]}
      activeOpacity={0.6}
      onPress={() => onSelectSuggestion(item)}
    >
      <Ionicons name="person" size={17} color="#4e3aaf" style={{ marginRight: 8 }} />
      <Text style={styles.suggestionText}>{item.name}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#b08dfc" />
      </SafeAreaView>
    );
  }

  const suggestionData = uniqueByNormalizedName(filtered).slice(0, 6);

  return (
    <SafeAreaView style={styles.container}>
      {/* Overlayed Header */}
      <View style={styles.headerOverlay}>
        <CustomHeader navigation={navigation} />
      </View>

      {/* Search bar + suggestion box */}
      <View style={styles.listHeaderPadding}>
        <View style={styles.searchBarWrap}>
          <View style={styles.searchBarElevated}>
            <Ionicons name="search" size={20} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search photocards by name…"
              placeholderTextColor="#b08dfc"
              value={query}
              onChangeText={onChangeSearch}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <TouchableOpacity style={styles.clearIconWrap} onPress={clearQuery}>
                <Ionicons name="close-circle" size={21} color="#4e3aaf" />
              </TouchableOpacity>
            )}
          </View>

          {/* Animated Suggestions */}
          <Animated.View
            style={[
              styles.animatedSuggestions,
              {
                opacity: suggestAnim,
                transform: [
                  {
                    translateY: suggestAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {showSuggestions && suggestionData.length > 0 && (
              <FlatList
                data={suggestionData}
                keyExtractor={item => normalize(item.name) || item.id}
                style={styles.suggestions}
                renderItem={renderSuggestion}
                keyboardShouldPersistTaps="handled"
              />
            )}
            {showSuggestions && suggestionData.length === 0 && (
              <View style={styles.noResultWrap}>
                <Text style={styles.noResultText}>No matches found.</Text>
              </View>
            )}
          </Animated.View>
        </View>
      </View>

      {/* Card grid */}
      <FlatList
        data={filtered}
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
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: TAB_HEIGHT + 22 }}
        columnWrapperStyle={{
          justifyContent: 'space-between',
          paddingHorizontal: CARD_MARGIN,
          marginBottom: CARD_MARGIN,
        }}
      />

      {/* Overlayed CustomTab at bottom */}
      <View style={styles.tabBarOverlay}>
        <CustomTab navigation={navigation} state={{ index: 1 }} descriptors={{}} />
      </View>
    </SafeAreaView>
  );
};

export default SearchScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6ed',
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  tabBarOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    backgroundColor: 'transparent',
  },
  listHeaderPadding: {
    paddingHorizontal: 18,
    paddingTop: 70,
  },
  searchBarWrap: {
    marginBottom: 10,
    marginTop: 12,
    position: 'relative',
  },
  searchBarElevated: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F3FFcc',
    borderRadius: 28,
    elevation: 6,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.13,
    shadowRadius: 9,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1.2,
    borderColor: '#b08dfc',
  },
  searchIcon: {
    marginRight: 8,
    color: '#4e3aaf',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#4e3aaf',
    fontFamily: 'Inter-Regular',
    paddingVertical: 12,
    paddingLeft: 2,
  },
  clearIconWrap: {
    marginLeft: 5,
  },
  animatedSuggestions: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 54,
    zIndex: 10,
  },
  suggestions: {
    maxHeight: 230,
    backgroundColor: '#f9f3ff',
    borderRadius: 22,
    marginTop: 6,
    borderWidth: 1.6,
    borderColor: '#e9dafd',
    shadowColor: '#C5A8FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 10,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 22,
    borderBottomWidth: 1,
    borderBottomColor: '#ece3fc',
    backgroundColor: 'transparent',
  },
  suggestionText: {
    color: '#7c5dcc',
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    letterSpacing: 0.15,
    textShadowColor: '#f3e8ff',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  noResultWrap: {
    alignItems: 'center',
    paddingVertical: 18,
    backgroundColor: 'transparent',
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  noResultText: {
    color: '#b08dfc',
    fontFamily: 'Inter-Regular',
    fontSize: 15,
    letterSpacing: 0.15,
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
});