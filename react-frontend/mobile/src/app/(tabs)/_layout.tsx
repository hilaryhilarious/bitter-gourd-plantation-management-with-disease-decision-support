import { Tabs } from 'expo-router';
import { Icon, IconName } from '../../gourdian/Icon';
import { C } from '../../gourdian/ui';

const names: { name: string; title: string; icon: IconName }[] = [
	{ name: 'home', title: 'Home', icon: 'home' },
	{ name: 'analysis', title: 'Analysis', icon: 'camera' },
	{ name: 'records', title: 'Records', icon: 'records' },
	{ name: 'account', title: 'Account', icon: 'account' },
];

export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
	return (
		<Tabs
			screenOptions={{
				headerStyle: { backgroundColor: C.deep },
				headerTintColor: 'white',
				headerTitleStyle: { fontSize: 17 },
				headerShadowVisible: false,
				tabBarActiveTintColor: C.green,
				tabBarInactiveTintColor: C.muted,
				tabBarStyle: { backgroundColor: 'white', borderTopColor: C.line },
				tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
			}}
		>
			{names.map((tab) => (
				<Tabs.Screen
					key={tab.name}
					name={tab.name}
					options={{
						title: tab.title,
						headerTitle: tab.name === 'home' ? 'GourDian AI' : tab.title,
						tabBarIcon: ({ color, size }) => (
							<Icon
								name={tab.icon}
								color={typeof color === 'string' ? color : C.muted}
								size={size - 2}
							/>
						),
					}}
				/>
			))}
		</Tabs>
	);
}
