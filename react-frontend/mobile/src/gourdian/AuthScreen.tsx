import { useState } from 'react';
import { Link } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from './api';
import { Icon } from './Icon';
import { useSession } from './session';
import { Button, C, ErrorNote, Field, Screen, s } from './ui';

export default function AuthScreen({ register = false }: { register?: boolean }) 
{
    const { login } = useSession();
    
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
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <Screen>
            <View style={{ paddingTop: register ? 8 : 40, paddingBottom: 24 }}>
                <Text style={{ fontSize: 28, fontWeight: '700', color: C.deep, textAlign: 'center' }}>
                GourDian AI
                </Text>
                <Text style={{ textAlign: 'center', fontSize: 13, color: C.muted, marginTop: 8 }}>
                Caretaker mobile app
                </Text>
            </View>

            <View style={s.card}>
                <Text style={s.h1}>{register ? 'Create account' : 'Sign in'}</Text>
                <Text style={[s.sub, { marginBottom: 22 }]}>
                {register
                    ? 'Register for field records and leaf analysis.'
                    : 'Access your plantations and field records.'}
                </Text>

                <ErrorNote text={error} />

                {register && (
                <Field
                    label="Full name"
                    value={values.name}
                    onChangeText={(v) => set('name', v)}
                    autoComplete="name"
                />
                )}

                <Field
                label="Email address"
                value={values.email}
                onChangeText={(v) => set('email', v)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                />

                <Text style={s.label}>Password</Text>
                <View style={{ marginBottom: 16 }}>
                <TextInput
                    accessibilityLabel="Password"
                    style={[s.input, { paddingRight: 48 }]}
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
                    <Icon name={visible ? 'eyeOff' : 'eye'} color={C.muted} />
                </Pressable>
                </View>

                {register && (
                <>
                    <Field
                    label="Confirm password"
                    secureTextEntry
                    value={values.password_confirmation}
                    onChangeText={(v) => set('password_confirmation', v)}
                    autoComplete="new-password"
                    />
                    <Field
                    label="Municipality"
                    value={values.municipality}
                    onChangeText={(v) => set('municipality', v)}
                    />
                </>
                )}

                <Button
                title={busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
                onPress={submit}
                disabled={busy}
                />

                <Link
                href={register ? '/login' : '/register'}
                style={{ fontSize: 13, color: C.green, textAlign: 'center', padding: 12 }}
                >
                {register ? 'Already registered? Sign in' : 'Create caretaker account'}
                </Link>
            </View>

            <Text style={{ fontSize: 12, color: C.muted, textAlign: 'center', marginTop: 6 }}>
                Owners use the web portal.
            </Text>
            </Screen>
        </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
