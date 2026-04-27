import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Preguntas extraídas del PDF del profesor
const PREGUNTAS = [
    { id: 1, categoria: 'Síntomas físicos', texto: '¿Sientes cansancio frecuente después de comer?' },
    { id: 2, categoria: 'Síntomas físicos', texto: '¿Tienes antojos intensos de azúcar o carbohidratos?' },
    { id: 3, categoria: 'Síntomas físicos', texto: '¿Te cuesta bajar de peso, especialmente en abdomen?' },
    { id: 4, categoria: 'Síntomas físicos', texto: '¿Presentas grasa abdominal (tipo "panza")?' },
    { id: 5, categoria: 'Síntomas físicos', texto: '¿Tienes piel oscura en cuello/axilas (acantosis)?' },
    { id: 6, categoria: 'Síntomas físicos', texto: '¿Sientes hambre constante aunque hayas comido?' },
    { id: 7, categoria: 'Indicadores metabólicos', texto: '¿Tienes triglicéridos altos?' },
    { id: 8, categoria: 'Indicadores metabólicos', texto: '¿Tienes colesterol HDL bajo ("colesterol bueno")?' },
    { id: 9, categoria: 'Indicadores metabólicos', texto: '¿Te han dicho que tienes glucosa ligeramente elevada?' },
    { id: 10, categoria: 'Indicadores metabólicos', texto: '¿Tienes presión arterial elevada?' },
    { id: 11, categoria: 'Estilo de vida', texto: '¿Haces poco o nada de ejercicio?' },
    { id: 12, categoria: 'Estilo de vida', texto: '¿Consumes bebidas azucaradas frecuentemente?' },
    { id: 13, categoria: 'Estilo de vida', texto: '¿Duermes menos de 6-7 horas regularmente?' },
    { id: 14, categoria: 'Estilo de vida', texto: '¿Tienes estrés constante?' },
];

export default function OnboardingTestScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const router = useRouter();

    const [respuestas, setRespuestas] = useState<Record<number, boolean>>({});
    const [guardando, setGuardando] = useState(false);

    const responder = (id: number, valor: boolean) => {
        setRespuestas(prev => ({ ...prev, [id]: valor }));
    };

    const finalizarTest = async () => {
        // Validar que se respondieron todas
        if (Object.keys(respuestas).length < PREGUNTAS.length) {
            Alert.alert('Incompleto', 'Por favor responde todas las preguntas para continuar.');
            return;
        }

        setGuardando(true);
        try {
            // Contar cuántos "Sí" obtuvo el usuario
            const puntaje = Object.values(respuestas).filter(r => r === true).length;
            
            // Lógica de interpretación basada en el PDF
            let nivelRiesgo = 'Bajo';
            if (puntaje >= 8) nivelRiesgo = 'Alto';
            else if (puntaje >= 4) nivelRiesgo = 'Moderado';

            // Guardar en Supabase
            if (user) {
                const { error } = await supabase
                    .from('perfiles_usuarios')
                    .update({
                        test_inicial_completado: true,
                        nivel_riesgo_clinico: nivelRiesgo
                    })
                    .eq('id', user.id);

                if (error) throw error;
            }

            // Mostrar resultado y dejar pasar a la app principal
            Alert.alert(
                'Test Completado',
                `Tu nivel de riesgo clínico es: ${nivelRiesgo}. Serás redirigido a tu perfil territorial.`,
                [{ text: 'Comenzar', onPress: () => router.replace('/') }]
            );

        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo guardar tu resultado.');
        } finally {
            setGuardando(false);
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: colors.text }]}>Evaluación Médica Inicial</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Para personalizar tu experiencia y cruzarla con tu entorno urbano, por favor responde con honestidad (Obligatorio).
            </Text>

            {PREGUNTAS.map((pregunta, index) => (
                <View key={pregunta.id} style={[styles.questionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.categoryLabel, { color: colors.tint }]}>{pregunta.categoria}</Text>
                    <Text style={[styles.questionText, { color: colors.text }]}>{index + 1}. {pregunta.texto}</Text>
                    
                    <View style={styles.buttonRow}>
                        <TouchableOpacity 
                            style={[
                                styles.optionButton, 
                                respuestas[pregunta.id] === true && { backgroundColor: colors.tint, borderColor: colors.tint }
                            ]}
                            onPress={() => responder(pregunta.id, true)}
                        >
                            <Text style={[
                                styles.optionText, 
                                respuestas[pregunta.id] === true ? { color: '#fff' } : { color: colors.text }
                            ]}>Sí</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity 
                            style={[
                                styles.optionButton, 
                                respuestas[pregunta.id] === false && { backgroundColor: colors.tint, borderColor: colors.tint }
                            ]}
                            onPress={() => responder(pregunta.id, false)}
                        >
                            <Text style={[
                                styles.optionText, 
                                respuestas[pregunta.id] === false ? { color: '#fff' } : { color: colors.text }
                            ]}>No</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ))}

            <TouchableOpacity 
                style={[styles.submitButton, { backgroundColor: colors.tint, opacity: guardando ? 0.7 : 1 }]} 
                onPress={finalizarTest}
                disabled={guardando}
            >
                <Text style={styles.submitButtonText}>{guardando ? 'Guardando...' : 'Finalizar Evaluación'}</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    title: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
    subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 24 },
    questionCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
    },
    categoryLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 1 },
    questionText: { fontSize: 16, fontWeight: '600', marginBottom: 16, lineHeight: 22 },
    buttonRow: { flexDirection: 'row', gap: 12 },
    optionButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        alignItems: 'center',
    },
    optionText: { fontSize: 16, fontWeight: '600' },
    submitButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 40,
    },
    submitButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});