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
        name="benh-nhan"
        options={{
          title: 'Bệnh nhân',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="hang-doi"
        options={{
          title: 'Hàng đợi',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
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
        name="thu-phi"
        options={{
          title: 'Thu phí',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cash-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="noi-tru"
        options={{
          title: 'Nội trú',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bed-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="lich-truc"
        options={{
          title: 'Lịch trực',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="sao-ke"
        options={{
          title: 'Sao kê',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt-outline" color={typeof color === "string" ? color : undefined} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="thong-bao"
        options={{
          title: 'Thông báo',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="megaphone-outline" color={typeof color === "string" ? color : undefined} size={size} />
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
