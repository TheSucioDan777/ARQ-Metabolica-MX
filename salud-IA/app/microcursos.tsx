import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface Leccion {
    titulo: string;
    emoji: string;
    contenido: string[];
}

interface QuizPregunta {
    pregunta: string;
    opciones: string[];
    correcta: number;
}

const LECCIONES: Leccion[] = [
    {
        titulo: '¿Qué es la Resistencia a la Insulina?',
        emoji: '',
        contenido: [
            'La resistencia a la insulina ocurre cuando las células del cuerpo no responden adecuadamente a la insulina, una hormona producida por el páncreas.',
            'La insulina ayuda a que la glucosa (azúcar) de la sangre entre a las células para ser usada como energía.',
            'Cuando hay resistencia, el páncreas produce más insulina para compensar, lo que eventualmente puede llevar a diabetes tipo 2.',
            'Factores como el sedentarismo, la mala alimentación y el estrés contribuyen significativamente a esta condición.',
        ],
    },
    {
        titulo: 'El Entorno Construido y tu Salud',
        emoji: '',
        contenido: [
            'El diseño de las ciudades y colonias influye directamente en los hábitos de actividad física y alimentación.',
            'Colonias sin banquetas, parques o espacios deportivos promueven el sedentarismo.',
            'La presencia excesiva de tiendas de comida ultraprocesada (entorno alimentario de riesgo) facilita una mala nutrición.',
            'La falta de áreas verdes reduce las oportunidades de ejercicio y aumenta el estrés, ambos factores de riesgo metabólico.',
        ],
    },
    {
        titulo: 'El Índice IARRI',
        emoji: '',
        contenido: [
            'El IARRI (Índice de Arquitectura de Riesgo de Resistencia a la Insulina) evalúa 5 variables del entorno urbano.',
            'AV (Acceso a Verde): Disponibilidad de parques y áreas verdes cercanas.',
            'IC (Caminabilidad): Qué tan fácil y seguro es caminar en tu colonia.',
            'ED (Equipamiento Deportivo): Existencia de gimnasios, canchas y espacios deportivos.',
            'EAR (Entorno Alimentario de Riesgo): Proporción de comida no saludable vs. saludable.',
            'IM (Marginación): Nivel de marginación socioeconómica de la zona.',
        ],
    },
    {
        titulo: 'Arquitectura Preventiva',
        emoji: '',
        contenido: [
            'La arquitectura preventiva busca diseñar espacios que promuevan activamente hábitos saludables.',
            'Incluye intervenciones como: banquetas amplias, cruces peatonales seguros, ciclovías protegidas.',
            'Crear microhuertos urbanos para acceso a alimentos frescos.',
            'Diseñar espacios con ventilación natural cruzada para reducir uso de climatización artificial.',
            'Incorporar equipamiento deportivo en espacios públicos y áreas residenciales.',
        ],
    },
];

const QUIZ: QuizPregunta[] = [
    {
        pregunta: '¿Qué hormona está involucrada en la resistencia a la insulina?',
        opciones: ['Cortisol', 'Insulina', 'Adrenalina', 'Melatonina'],
        correcta: 1,
    },
    {
        pregunta: '¿Qué variable del IARRI mide la disponibilidad de parques?',
        opciones: ['IC', 'ED', 'AV', 'EAR'],
        correcta: 2,
    },
    {
        pregunta: '¿Qué significa un IARRI de 0.75?',
        opciones: ['Riesgo bajo', 'Riesgo medio', 'Riesgo alto', 'Sin riesgo'],
        correcta: 2,
    },
    {
        pregunta: '¿Cuál es un ejemplo de arquitectura preventiva?',
        opciones: [
            'Edificios sin ventanas',
            'Microhuertos urbanos',
            'Estacionamientos grandes',
            'Centros comerciales',
        ],
        correcta: 1,
    },
    {
        pregunta: '¿Qué factor NO influye en la resistencia a la insulina?',
        opciones: [
            'Sedentarismo',
            'Color de ojos',
            'Mala alimentación',
            'Entorno urbano',
        ],
        correcta: 1,
    },
];

export default function MicrocursosScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const router = useRouter();

    const [fase, setFase] = useState<'lecciones' | 'quiz' | 'resultado'>('lecciones');
    const [leccionActual, setLeccionActual] = useState(0);
    const [preguntaActual, setPreguntaActual] = useState(0);
    const [respuestas, setRespuestas] = useState<number[]>([]);
    const [seleccion, setSeleccion] = useState<number | null>(null);

    const avanzarLeccion = () => {
        if (leccionActual < LECCIONES.length - 1) {
            setLeccionActual(leccionActual + 1);
        } else {
            setFase('quiz');
        }
    };

    const responderQuiz = (opcion: number) => {
        setSeleccion(opcion);
        setTimeout(() => {
            const nuevasRespuestas = [...respuestas, opcion];
            setRespuestas(nuevasRespuestas);
            setSeleccion(null);

            if (preguntaActual < QUIZ.length - 1) {
                setPreguntaActual(preguntaActual + 1);
            } else {
                // Calcular score
                const score = nuevasRespuestas.filter(
                    (r, i) => r === QUIZ[i].correcta
                ).length;
                guardarResultado(score);
                setFase('resultado');
            }
        }, 800);
    };

    const guardarResultado = async (score: number) => {
        if (!user) return;
        await supabase
            .from('progreso_gamificacion')
            .update({
                curso_insulina_completado: true,
                quiz_score: score,
                arquitecto_bioactivo: score >= 3, // Insignia si ≥3/5
                updated_at: new Date().toISOString(),
            })
            .eq('id_usuario', user.id);
    };

    const score = respuestas.filter((r, i) => r === QUIZ[i].correcta).length;

    if (fase === 'resultado') {
        return (
            <ScrollView
                style={[styles.container, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.resultContent}
            >
                <Text style={styles.resultEmoji}>{score >= 3 ? '' : ''}</Text>
                <Text style={[styles.resultTitle, { color: colors.text }]}>
                    {score >= 3 ? '¡Felicidades!' : 'Sigue aprendiendo'}
                </Text>
                <Text style={[styles.resultScore, { color: colors.tint }]}>
                    {score}/{QUIZ.length}
                </Text>
                <Text style={[styles.resultDesc, { color: colors.textSecondary }]}>
                    {score >= 3
                        ? '¡Has desbloqueado la insignia Arquitecto Bioactivo!'
                        : 'Necesitas al menos 3 aciertos para la insignia. ¡Inténtalo de nuevo!'}
                </Text>
                <TouchableOpacity
                    style={[styles.backButton, { backgroundColor: colors.tint }]}
                    onPress={() => router.back()}
                >
                    <Text style={styles.backButtonText}>Volver</Text>
                </TouchableOpacity>
            </ScrollView>
        );
    }

    if (fase === 'quiz') {
        const pregunta = QUIZ[preguntaActual];
        return (
            <ScrollView
                style={[styles.container, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.quizContent}
            >
                <Text style={[styles.quizProgress, { color: colors.textSecondary }]}>
                    Pregunta {preguntaActual + 1} de {QUIZ.length}
                </Text>
                <Text style={[styles.quizPregunta, { color: colors.text }]}>
                    {pregunta.pregunta}
                </Text>
                {pregunta.opciones.map((opcion, i) => {
                    let bgColor = colors.surface;
                    let borderCol = colors.border;
                    if (seleccion !== null) {
                        if (i === pregunta.correcta) {
                            bgColor = colors.success + '20';
                            borderCol = colors.success;
                        } else if (i === seleccion && seleccion !== pregunta.correcta) {
                            bgColor = colors.danger + '20';
                            borderCol = colors.danger;
                        }
                    }
                    return (
                        <TouchableOpacity
                            key={i}
                            style={[styles.quizOpcion, { backgroundColor: bgColor, borderColor: borderCol }]}
                            onPress={() => seleccion === null && responderQuiz(i)}
                            disabled={seleccion !== null}
                        >
                            <Text style={[styles.quizOpcionText, { color: colors.text }]}>
                                {opcion}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        );
    }

    // Lecciones
    const leccion = LECCIONES[leccionActual];
    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.leccionContent}
        >
            <Text style={[styles.leccionProgress, { color: colors.textSecondary }]}>
                Lección {leccionActual + 1} de {LECCIONES.length}
            </Text>
            <Text style={styles.leccionEmoji}>{leccion.emoji}</Text>
            <Text style={[styles.leccionTitulo, { color: colors.text }]}>
                {leccion.titulo}
            </Text>
            {leccion.contenido.map((parrafo, i) => (
                <Text key={i} style={[styles.leccionParrafo, { color: colors.textSecondary }]}>
                    {parrafo}
                </Text>
            ))}
            <TouchableOpacity
                style={[styles.nextButton, { backgroundColor: colors.tint }]}
                onPress={avanzarLeccion}
            >
                <Text style={styles.nextButtonText}>
                    {leccionActual < LECCIONES.length - 1 ? 'Siguiente leccion' : 'Ir al Quiz'}
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    // Lecciones
    leccionContent: { padding: 24, paddingTop: 20 },
    leccionProgress: { fontSize: 13, fontWeight: '600', marginBottom: 16, textAlign: 'center' },
    leccionEmoji: { fontSize: 56, textAlign: 'center', marginBottom: 16 },
    leccionTitulo: { fontSize: 24, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
    leccionParrafo: { fontSize: 16, lineHeight: 24, marginBottom: 12 },
    nextButton: {
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 24,
    },
    nextButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
    // Quiz
    quizContent: { padding: 24, paddingTop: 20 },
    quizProgress: { fontSize: 13, fontWeight: '600', marginBottom: 20, textAlign: 'center' },
    quizPregunta: { fontSize: 20, fontWeight: '700', marginBottom: 24, lineHeight: 28 },
    quizOpcion: {
        borderRadius: 12,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1.5,
    },
    quizOpcionText: { fontSize: 16 },
    // Resultado
    resultContent: { padding: 24, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
    resultEmoji: { fontSize: 72, marginBottom: 16 },
    resultTitle: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
    resultScore: { fontSize: 48, fontWeight: '800', marginBottom: 12 },
    resultDesc: { fontSize: 16, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
    backButton: { borderRadius: 12, paddingVertical: 16, paddingHorizontal: 48, alignItems: 'center' },
    backButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
