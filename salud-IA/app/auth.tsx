import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';

export default function AuthScreen() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [nombre, setNombre] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const { signIn, signUp } = useAuth();

    const showAlert = (title: string, msg: string) => {
        if (Platform.OS === 'web') {
            window.alert(`${title}\n\n${msg}`);
        } else {
            Alert.alert(title, msg);
        }
    };

    const handleSubmit = async () => {
        setErrorMsg('');
        setSuccessMsg('');

        if (!email || !password) {
            setErrorMsg('Por favor completa todos los campos');
            return;
        }

        setLoading(true);
        console.log('[AUTH] Intentando', isLogin ? 'login' : 'registro', email);

        try {
            if (isLogin) {
                const { error } = await signIn(email, password);
                console.log('[AUTH] Resultado login:', error ? error.message : 'OK');
                if (error) {
                    setErrorMsg(error.message);
                }
            } else {
                if (!nombre) {
                    setErrorMsg('Por favor ingresa tu nombre');
                    setLoading(false);
                    return;
                }
                const { error } = await signUp(email, password, nombre);
                console.log('[AUTH] Resultado registro:', error ? error.message : 'OK');
                if (error) {
                    setErrorMsg(error.message);
                } else {
                    setSuccessMsg('¡Registro exitoso! Revisa tu correo para confirmar tu cuenta.');
                }
            }
        } catch (e: any) {
            console.error('[AUTH] Error catch:', e);
            setErrorMsg(e?.message || 'Error desconocido al conectar con el servidor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.gradient}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <Text style={styles.logo}>ARQ</Text>
                            <Text style={styles.title}>ARQ Metabólica</Text>
                            <Text style={styles.subtitle}>
                                Arquitectura Preventiva contra{'\n'}la Resistencia a la Insulina
                            </Text>
                        </View>

                        {/* Card */}
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>
                                {isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}
                            </Text>

                            {errorMsg ? (
                                <View style={styles.errorBanner}>
                                    <Text style={styles.errorText}>{errorMsg}</Text>
                                </View>
                            ) : null}

                            {successMsg ? (
                                <View style={styles.successBanner}>
                                    <Text style={styles.successText}>{successMsg}</Text>
                                </View>
                            ) : null}

                            {!isLogin && (
                                <View style={styles.inputContainer}>
                                    <Text style={styles.label}>Nombre completo</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Tu nombre"
                                        placeholderTextColor="#999"
                                        value={nombre}
                                        onChangeText={setNombre}
                                        autoCapitalize="words"
                                    />
                                </View>
                            )}

                            <View style={styles.inputContainer}>
                                <Text style={styles.label}>Correo electrónico</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="correo@ejemplo.com"
                                    placeholderTextColor="#999"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                />
                            </View>

                            <View style={styles.inputContainer}>
                                <Text style={styles.label}>Contraseña</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor="#999"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.button, loading && styles.buttonDisabled]}
                                onPress={handleSubmit}
                                disabled={loading}
                                activeOpacity={0.8}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.buttonText}>
                                        {isLogin ? 'Entrar' : 'Registrarme'}
                                    </Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => setIsLogin(!isLogin)}
                                style={styles.switchButton}
                            >
                                <Text style={styles.switchText}>
                                    {isLogin
                                        ? '¿No tienes cuenta? Regístrate'
                                        : '¿Ya tienes cuenta? Inicia sesión'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Footer */}
                        <Text style={styles.footer}>
                            Proyecto de Investigación — IARRI
                        </Text>
                    </ScrollView>
                </KeyboardAvoidingView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
        backgroundColor: '#0F4C3A',
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 40,
    },
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    logo: {
        fontSize: 56,
        marginBottom: 12,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: 1,
    },
    subtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.75)',
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 20,
    },
    card: {
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: 20,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 8,
    },
    cardTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0F4C3A',
        marginBottom: 20,
        textAlign: 'center',
    },
    inputContainer: {
        marginBottom: 16,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#555',
        marginBottom: 6,
        marginLeft: 4,
    },
    input: {
        backgroundColor: '#F5F7FA',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#333',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    button: {
        backgroundColor: '#0F4C3A',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 8,
        shadowColor: '#0F4C3A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    errorBanner: {
        backgroundColor: '#FEE2E2',
        borderRadius: 10,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    errorText: {
        color: '#DC2626',
        fontSize: 14,
        fontWeight: '500',
    },
    successBanner: {
        backgroundColor: '#D1FAE5',
        borderRadius: 10,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#A7F3D0',
    },
    successText: {
        color: '#059669',
        fontSize: 14,
        fontWeight: '500',
    },
    switchButton: {
        marginTop: 16,
        alignItems: 'center',
    },
    switchText: {
        color: '#0D7377',
        fontSize: 14,
        fontWeight: '500',
    },
    footer: {
        color: 'rgba(255,255,255,0.5)',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 24,
    },
});
