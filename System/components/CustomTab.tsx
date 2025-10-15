import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ICONS = {
  Home: 'home-outline',
  Search: 'search-sharp',
};

const CustomTab = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();

  return (
    <View>
      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {/* Home tab */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={state.index === 0 ? { selected: true } : {}}
          onPress={() => navigation.navigate('Home')}
          style={styles.tabItem}
        >
          <Ionicons
            name={ICONS['Home']}
            size={24}
            style={styles.icon}
            color={'#4e3aaf'}
          />
          <Text
            style={[
              styles.label,
              {
                color: '#4e3aaf',
                fontFamily: state.index === 0 ? 'Inter-SemiBold' : 'Inter-Regular',
                fontWeight: '700',
              },
            ]}
          >
            Home
          </Text>
        </TouchableOpacity>

        {/* Upload button */}
        <View style={styles.uploadWrapper}>
          <TouchableOpacity
            style={styles.uploadBtn}
            onPress={() => navigation.navigate('UploadPhotocardScreen')}
            activeOpacity={0.88}
          >
            <Ionicons name="cloud-upload-outline" size={28} color="#ffe6ed" />
          </TouchableOpacity>
          <Text style={styles.uploadLabel}>Upload</Text>
        </View>

        {/* Search tab */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={state.index === 1 ? { selected: true } : {}}
          onPress={() => navigation.navigate('Search')}
          style={styles.tabItem}
        >
          <Ionicons
            name={ICONS['Search']}
            size={24}
            style={styles.icon}
            color={'#4e3aaf'}
          />
          <Text
            style={[
              styles.label,
              {
                color: '#4e3aaf',
                fontFamily: state.index === 1 ? 'Inter-SemiBold' : 'Inter-Regular',
                fontWeight: '700',
              },
            ]}
          >
            Search
          </Text>
        </TouchableOpacity>
      </View>
      {/* Bottom safe area filler */}
      <View
        style={{
          height: insets.bottom,
          backgroundColor: '#C5A8FF',
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
        }}
      />
    </View>
  );
};

export default CustomTab;

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    height: 72,
    backgroundColor: '#C5A8FF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    elevation: 10,
    shadowColor: '#b08dfc',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
  },
  icon: {
    marginBottom: 3,
  },
  label: {
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 1,
    color: '#4e3aaf',
    fontFamily: 'Inter-Regular',
  },
  // Upload FAB
  uploadWrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: Platform.OS === 'ios' ? 16 : 4,
    width: 82,
  },
  uploadBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#4e3aaf',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#8B4AE2',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    marginBottom: 0,
    borderWidth: 4,
    borderColor: '#FFF4E1',
  },
  uploadLabel: {
    color: '#4e3aaf',
    fontSize: 13,
    fontFamily: 'Inter-SemiBold',
    marginTop: 5,
    letterSpacing: 1,
    fontWeight: '700',
  },
});