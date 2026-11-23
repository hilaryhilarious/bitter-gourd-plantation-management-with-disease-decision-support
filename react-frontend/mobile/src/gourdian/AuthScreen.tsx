import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Link } from 'expo-router';
import { ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from './api';
import { Icon } from './Icon';
import { AnalysisLanguageButton, useAnalysisLanguage } from './analysisLanguage';
import { useSession } from './session';
import { Button, C, ErrorNote, Field, s } from './ui';

export default function AuthScreen({ register = false }: { register?: boolean }) 
{
    const { login } = useSession();
    const { t } = useAnalysisLanguage();
    
    const [values, setValues] = useState<Record<string, string>>({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    municipality: '',
    });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [visible, setVisible] = useState(false);

    const set = (key: string, value: string) =>
        setValues((old) => ({ ...old, [key]: value }));

    async function submit() {
        if (busy) return;

        setError('');

        if (!values.email.trim() || !values.password) {
        setError('Enter your email address and password.');
        return;
        }

        if (register && (!values.name.trim() || values.password !== values.password_confirmation)) {
        setError('Enter your name and matching passwords.');
        return;
        }

        setBusy(true);

        try {
        await login({ ...values, email: values.email.trim() }, register);
        } catch (e: any) {
        setError(e.response ? errorMessage(e) : e.message || 'Unable to sign in.');
        } finally {
        setBusy(false);
        }
    }

    return (
        <ImageBackground
            source={require('../../assets/gourdian/ampalaya-login.jpg')}
            resizeMode="cover"
            style={authStyles.background}
        >
        <SafeAreaView style={authStyles.scrim}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={authStyles.scroll} keyboardShouldPersistTaps="handled">
            <View style={authStyles.frame}>
            <View style={authStyles.form}>
            <View style={authStyles.brand}>
                <View style={authStyles.mark}><Icon name="leaf" size={23} color={C.green} /></View>
                <Text style={authStyles.brandName}>
                GourDian AI
                </Text>
                <Text style={authStyles.brandNote}>
                {t('Caretaker mobile app', 'App ng tagapag-alaga')}
                </Text>
            </View>

                <Text accessibilityRole="header" style={[s.h1, authStyles.light]}>{register ? t('Create account', 'Gumawa ng account') : t('Sign in', 'Mag-log in')}</Text>
                <Text style={[s.sub, authStyles.light, { marginBottom: 18 }]}>
                {register
                    ? t('Register for field records and leaf analysis.', 'Magrehistro upang makapagtala sa bukid at makapagsuri ng dahon.')
                    : t('Access your plantations and field records.', 'Tingnan ang iyong mga taniman at tala sa bukid.')}
                </Text>

                <AnalysisLanguageButton disabled={busy} />
                <ErrorNote text={error} />

                {register && (
                <Field
                    onDark                    label={t("Full name", "Buong pangalan")}
                    value={values.name}
                    onChangeText={(v) => set('name', v)}
                    autoComplete="name"
                />
                )}

                <Field
                    onDark                label="Email address"
                value={values.email}
                onChangeText={(v) => set('email', v)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                />

                <Text style={[s.label, authStyles.light]}>Password</Text>
                <View style={{ marginBottom: 16 }}>
                <TextInput
                    accessibilityLabel="Password"
                    style={[s.input, authStyles.input, { paddingRight: 48 }]}
                    secureTextEntry={!visible}
                    value={values.password}
                    onChangeText={(v) => set('password', v)}
                    autoCapitalize="none"
                    autoComplete={register ? 'new-password' : 'current-password'}
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={visible ? 'Hide password' : 'Show password'}
                    onPress={() => setVisible((v) => !v)}
                    style={{ position: 'absolute', right: 0, top: 0, padding: 12 }}
                >
                    <Icon name={visible ? 'eyeOff' : 'eye'} color={C.white} />
                </Pressable>
                </View>

                {register && (
                <>
                    <Field
                    onDark                    label={t("Confirm password", "Ulitin ang password")}
                    secureTextEntry
                    value={values.password_confirmation}
                    onChangeText={(v) => set('password_confirmation', v)}
                    autoComplete="new-password"
                    />
                    <Field
                    onDark                    label={t("Municipality", "Munisipalidad")}
                    value={values.municipality}
                    onChangeText={(v) => set('municipality', v)}
                    />
                </>
                )}

                <Button
                title={busy ? t('Please wait…', 'Maghintay…') : register ? t('Create account', 'Gumawa ng account') : t('Sign in', 'Mag-log in')}
                secondary
                onPress={submit}
                disabled={busy}
                />

                <Link
                href={register ? '/login' : '/register'}
                style={{ fontSize: 14, color: C.white, textAlign: 'center', padding: 12 }}
                >
                {register ? t('Already registered? Sign in', 'May account ka na? Mag-log in') : t('Create caretaker account', 'Gumawa ng account ng tagapag-alaga')}
                </Link>
            </View>

            <Text style={{ fontSize: 13, color: C.white, textAlign: 'center', marginTop: 6 }}>
                {t('Owners use the web portal.', 'Sa web portal mag-log in ang mga may-ari.')}
            </Text>
            </View>
            </ScrollView>
        </KeyboardAvoidingView>
        </SafeAreaView>
        </ImageBackground>
    );
}

const authStyles = StyleSheet.create({
    background: {flex: 1, backgroundColor: C.deep},
    scrim: {flex: 1, backgroundColor: 'rgba(0, 35, 20, 0.42)'},
    scroll: {flexGrow: 1, justifyContent: 'center', padding: 20},
    frame: {width: '100%', maxWidth: 440, alignSelf: 'center'},
    brand: {alignItems: 'center', paddingBottom: 18},
    mark: {height: 44, width: 44, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', marginBottom: 10},
    brandName: {fontSize: 27, fontWeight: '700', color: C.white},
    brandNote: {fontSize: 14, color: C.white, marginTop: 4},
    form: {padding: 22, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,.38)', backgroundColor: 'rgba(12,42,26,.83)', marginBottom: 12},
    light: {color: C.white},
    input: {backgroundColor: 'rgba(255,255,255,.13)', borderColor: 'rgba(255,255,255,.52)', color: C.white, borderRadius: 13},
});
