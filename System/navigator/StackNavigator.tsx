import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import AuthStackNavigator from './AuthStackNavigator';
import AppStackNavigator from './AppStackNavigator';

const Stack = createStackNavigator();

const StackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="AuthStack"
        component={(props) => <AuthStackNavigator {...props} setModalDismissed={() => {}} />}
      />
      <Stack.Screen name="AppStack" component={AppStackNavigator} />
    </Stack.Navigator>
  );
};

export default StackNavigator;
