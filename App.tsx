import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VisitsProvider } from './src/hooks/useVisits';
import { LogVisitScreen } from './src/screens/LogVisitScreen';
import { TodaysVisitsScreen } from './src/screens/TodaysVisitsScreen';
import { RootStackParamList } from './src/types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <VisitsProvider>
        <NavigationContainer>
          <StatusBar style="dark" />
          <Stack.Navigator
            initialRouteName="TodaysVisits"
            screenOptions={{
              headerStyle: { backgroundColor: '#FFFFFF' },
              headerTintColor: '#0F172A',
              headerTitleStyle: { fontWeight: '700' },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen
              name="TodaysVisits"
              component={TodaysVisitsScreen}
              options={{ title: "Today's Visits" }}
            />
            <Stack.Screen
              name="LogVisit"
              component={LogVisitScreen}
              options={{ title: 'Log Visit' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </VisitsProvider>
    </SafeAreaProvider>
  );
}
