import { createStackNavigator, TransitionPresets } from "@react-navigation/stack";
import DrawerNavigator from "./DrawerNavigator";
import TabNavigator from "./TabNavigator";
import DashboardScreen from "../screens/HomeScreen";
import SearchScreen from "../screens/SearchScreen";
import PhotocardDetailScreen from "../screens/PhotocardDetailScreen";
import ChatScreen from '../screens/ChatScreen';
import EditPhotocardScreen from '../screens/EditPhotocardScreen';
import UploadPhotocardScreen from '../screens/UploadPhotocardScreen';
import MyShopScreen from '../screens/MyShopScreen';
import RecentChatScreen from '../screens/RecentChatScreen';

const AppStack = createStackNavigator();

const AppStackNavigator = () => {
  return (
    <AppStack.Navigator
      // Add SlideFromRightIOS for smoother transitions between screens!
      screenOptions={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
      }}
    >
      <AppStack.Screen
        name="DrawerNavigator"
        component={DrawerNavigator}
      />
      <AppStack.Screen
        name="TabNavigator"
        component={TabNavigator}
      />
      <AppStack.Screen
        name="DashboardScreen"
        component={DashboardScreen}
      />
      <AppStack.Screen
        name="SearchScreen"
        component={SearchScreen}
      />
      <AppStack.Screen
        name="PhotocardDetailScreen"  
        component={PhotocardDetailScreen}
      />
      <AppStack.Screen 
        name="ChatScreen" 
        component={ChatScreen} 
      />
      <AppStack.Screen 
        name="MyShopScreen" 
        component={MyShopScreen} 
      />
      <AppStack.Screen 
        name="EditPhotocardScreen" 
        component={EditPhotocardScreen} 
      />
      {/* Make this screen slide from bottom as a modal */}
      <AppStack.Screen
        name="UploadPhotocardScreen"
        component={UploadPhotocardScreen}
        options={{
          presentation: 'modal',
          ...TransitionPresets.ModalSlideFromBottomIOS,
        }}
      />
      <AppStack.Screen 
        name="RecentChatScreen"
        component={RecentChatScreen}
      />
    </AppStack.Navigator>
  );
};

export default AppStackNavigator;