import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import CustomTab from '../components/CustomTab';

const Tab = createBottomTabNavigator();

const TabNavigator: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: { display: 'none' },
    }}
  >
    <Tab.Screen
      name="Home"
      component={HomeScreen}
      options={{ tabBarStyle: { display: 'none' } }}
    />
    <Tab.Screen
      name="Search"
      component={SearchScreen}
      options={{ tabBarStyle: { display: 'none' } }}
    />
  </Tab.Navigator>
);

export default TabNavigator;