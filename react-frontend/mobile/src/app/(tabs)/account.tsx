import { useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { AnalysisLanguageButton, useAnalysisLanguage } from '../../gourdian/analysisLanguage';
import { useSession } from '../../gourdian/session';
import { Badge, Button, Card, C, Heading, Screen, s } from '../../gourdian/ui';

export default function Account() {
	const { session, logout } = useSession();
	const { t } = useAnalysisLanguage();
	const [busy, setBusy] = useState(false);
	const user = session?.user;

	return (
		<Screen>
			<Heading title="Account" subtitle={t("Caretaker account details", "Detalye ng account ng tagapag-alaga")} />
			<Card>
				<Text style={s.h2}>{t("Language", "Wika")}</Text>
				<AnalysisLanguageButton disabled={busy} />
			</Card>
			<Card>
				<View style={s.rowBetween}>
					<Text style={s.h2}>{user?.name}</Text>
					<Badge text="Caretaker" />
				</View>
				{[
					['Email', user?.email],
					['Municipality', user?.municipality],
					['Contact number', user?.contact_number],
					['Status', user?.status],
				].map(([label, value]) => (
					<View
						key={String(label)}
						style={{
							paddingVertical: 12,
							borderBottomWidth: 1,
							borderBottomColor: C.line,
						}}
					>
						<Text style={s.muted}>{label}</Text>
						<Text style={{ fontSize: 15, color: C.text, marginTop: 6 }}>
							{value || 'Not recorded'}
						</Text>
					</View>
				))}
				<Text style={[s.hint, { marginTop: 16 }]}>
					Contact the owner if your account details need updating.
				</Text>
			</Card>
			<Button
				title={busy ? 'Logging out…' : 'Log out'}
				icon="logout"
				disabled={busy}
				onPress={() =>
					Alert.alert(
						'Log out',
						'End your GourDian session on this device?',
						[
							{ text: 'Cancel', style: 'cancel' },
							{
								text: 'Log out',
								onPress: async () => {
									setBusy(true);
									try {
										await logout();
									} catch {
										// Local session is cleared even if the server is unavailable.
									} finally {
										setBusy(false);
									}
								},
							},
						],
					)
				}
			/>
			<Text style={[s.hint, { textAlign: 'center' }]}>
				GourDian AI · Caretaker mobile app
			</Text>
			<Button
				title="Uicons by Flaticon"
				secondary
				onPress={() => {
					void Linking.openURL('https://www.flaticon.com/uicons');
				}}
			/>
		</Screen>
	);
}
