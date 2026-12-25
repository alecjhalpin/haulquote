import { Tabs } from 'expo-router/js-tabs';
import { Icon, type IconName } from '../../ui/kit';
import { FONT, useTheme } from '../../ui/theme';

/** Browser stand-in for the native tab bar, used by the screen tests. */
export default function TabsLayout() {
  const t = useTheme();
  const tab = (title: string, icon: IconName) => ({
    title,
    tabBarIcon: ({ color }: { color: unknown }) => <Icon name={icon} size={24} color={color as string} />,
  });
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.tint,
        tabBarInactiveTintColor: t.muted,
        tabBarLabelStyle: { fontFamily: FONT.semi, fontSize: 11 },
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line, height: 78, paddingTop: 6, paddingBottom: 22 },
      }}
    >
      <Tabs.Screen name="index" options={tab('Quote', 'quote')} />
      <Tabs.Screen name="jobs" options={tab('Jobs', 'jobs')} />
      <Tabs.Screen name="money" options={tab('Money', 'money')} />
      <Tabs.Screen name="setup" options={tab('Setup', 'setup')} />
    </Tabs>
  );
}
