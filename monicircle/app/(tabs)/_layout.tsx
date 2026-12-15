import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme';
import { t } from '@/i18n';
import { useLanguage } from '@/context/language';

export default function TabLayout() {
  const { colors } = useTheme();
  // Subscribe to language so the tab titles re-render on toggle; without this
  // the navigator keeps the labels from first render.
  useLanguage();
  // Android gesture bar / 3-button nav bar sits on top of the tab bar unless we
  // add its height ourselves; React Navigation does not do it for us here.
  const insets = useSafeAreaInsets();
  const bottomInset = Platform.OS === 'android' ? insets.bottom : 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: (Platform.OS === 'ios' ? 20 : 8) + bottomInset,
          height: (Platform.OS === 'ios' ? 84 : 64) + bottomInset,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          // React Navigation renders these labels itself, outside the
          // components/AppText wrapper, so the family is named directly.
          fontFamily: 'Pretendard-Medium',
          marginBottom: Platform.OS === 'android' ? 4 : 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('home.title'),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="home-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t('calendar.title'),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="calendar-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('notifications.title'),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="bell-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('profile.title'),
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="account-outline" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
