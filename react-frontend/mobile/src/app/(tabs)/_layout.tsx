import { Tabs } from 'expo-router';
import { Icon, IconName } from '../../gourdian/Icon';
import { useAnalysisLanguage } from '../../gourdian/analysisLanguage';
import { C } from '../../gourdian/ui';

const names: { name: string; title: string; tagalog: string; icon: IconName }[] = [
	{ name: 'home', title: 'Home', tagalog: 'Pangunahin', icon: 'home' },
	{ name: 'analysis', title: 'Analysis', tagalog: 'Pagsusuri', icon: 'camera' },
	{ name: 'records', title: 'Records', tagalog: 'Mga tala', icon: 'records' },
	{ name: 'account', title: 'Account', tagalog: 'Account', icon: 'account' },
];

export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
	const { t } = useAnalysisLanguage();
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
						title: t(tab.title, tab.tagalog),
						headerTitle: tab.name === 'home' ? 'GourDian AI' : t(tab.title, tab.tagalog),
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
