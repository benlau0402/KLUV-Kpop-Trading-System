import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import CustomDrawer from '../components/CustomDrawer';
import CustomHeader from '../components/CustomHeader';
import TabNavigator from './TabNavigator';
import ProfileScreen from '../screens/ProfileScreen';
import MyShopScreen from '../screens/MyShopScreen';
import { TransitionPresets } from '@react-navigation/stack';

const Drawer = createDrawerNavigator();

const DrawerNavigator: React.FC = () => (
  <Drawer.Navigator
    drawerContent={props => <CustomDrawer {...props} />}
    screenOptions={{
      drawerStyle: { backgroundColor: '#ffe6ed' },
      sceneContainerStyle: { backgroundColor: '#ffe6ed' }, // <--- add this line!
      drawerActiveTintColor: '#b08dfc',
      drawerInactiveTintColor: '#4e3aaf',
      drawerActiveBackgroundColor: '#4e3aaf',
      drawerInactiveBackgroundColor: 'transparent',
      drawerItemStyle: { marginVertical: 5, borderRadius: 60, marginHorizontal: 10 },
      drawerLabelStyle: {
        fontSize: 16,
        fontFamily: 'Inter-Regular',
        fontWeight: '700',
      },
    }}
  >

    <Drawer.Screen
      name="Home"
      component={TabNavigator}
      options={({ route, navigation }) => {
        const focusedTab = getFocusedRouteNameFromRoute(route) ?? 'Home';
        // Only show header if it's Home or Search tab
        const showDrawerHeader = focusedTab === 'Home' || focusedTab === 'Search';
        return {
          headerShown: false,
          header: showDrawerHeader
            ? () => <CustomHeader title={focusedTab} navigation={navigation} />
            : undefined,
          drawerIcon: ({ color, size }) => (
            <Ionicons name="home-outline" color={color} size={size} />
          ),
          drawerItemStyle: { height: 0 }, // <--- hides from drawer list if you want!
        };
      }}
    />

    <Drawer.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
        drawerIcon: ({ color, size }) => (
          <Ionicons name="person-outline" color={color} size={size} />
        ),
      }}
    />

    <Drawer.Screen
      name="MyShop"
      component={MyShopScreen}
      options={({ navigation }) => ({
        headerShown: false,
        header: () => <CustomHeader title="My Shop" navigation={navigation} />,
        ...TransitionPresets.SlideFromRightIOS,
        drawerLabel: 'My Shop',
        drawerIcon: ({ color, size }) => (
          <Ionicons name="storefront-outline" color={color} size={size} />
        ),
      })}
    />
  </Drawer.Navigator>
);

export default DrawerNavigator;