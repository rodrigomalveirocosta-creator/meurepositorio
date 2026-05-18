import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { colors } from '../utils/theme';

// Placeholder screens - serão implementados em ficheiros separados
function HomeScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Home</Text>
      <Text style={styles.subtitle}>Visão geral do teu progresso</Text>
    </View>
  );
}

function WorkoutScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Treino do Dia</Text>
      <Text style={styles.subtitle}>Vamos treinar!</Text>
    </View>
  );
}

function NutritionScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Nutrição</Text>
      <Text style={styles.subtitle}>Plano alimentar</Text>
    </View>
  );
}

function ProgressScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Progresso</Text>
      <Text style={styles.subtitle}>Acompanha a tua evolução</Text>
    </View>
  );
}

function ChatScreen() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Chat</Text>
      <Text style={styles.subtitle}>Fala com o teu coach</Text>
    </View>
  );
}

const Tab = createBottomTabNavigator();

export default function ClientTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: styles.tabBarLabel,
        headerStyle: styles.header,
        headerTintColor: colors.text,
        headerTitleStyle: styles.headerTitle,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={[styles.icon, { color }]}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="Treino"
        component={WorkoutScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={[styles.icon, { color }]}>💪</Text>,
        }}
      />
      <Tab.Screen
        name="Nutrição"
        component={NutritionScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={[styles.icon, { color }]}>🥗</Text>,
        }}
      />
      <Tab.Screen
        name="Progresso"
        component={ProgressScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={[styles.icon, { color }]}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={[styles.icon, { color }]}>💬</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#a1a1aa',
  },
  tabBar: {
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#27272a',
    height: 60,
    paddingBottom: 8,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  icon: {
    fontSize: 24,
  },
  header: {
    backgroundColor: '#121212',
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
});
