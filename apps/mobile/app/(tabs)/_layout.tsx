import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={typeof color === "string" ? color : undefined} size={size} />,
        }}
      />
      <Tabs.Screen
        name="thuoc"
        options={{
          title: 'Tra cứu thuốc',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="medkit-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="trang-thai"
        options={{
          title: 'Trạng thái',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pulse-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="tai-khoan"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
