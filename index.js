/**
 * @format
 */

import 'react-native-gesture-handler';  // if you use gesture handler
import 'react-native-reanimated';
import {AppRegistry} from 'react-native';
import App from './System/App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
