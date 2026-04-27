import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Animated,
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
    explicacion: string;
}

const LECCIONES: Leccion[] = [
    {
        titulo: '¿Qué es la Resistencia a la Insulina?',
        emoji: '🧬',
        contenido: [
            'La resistencia a la insulina ocurre cuando las células del cuerpo no responden adecuadamente a la insulina, una hormona producida por el páncreas.',
            'La insulina ayuda a que la glucosa (azúcar) de la sangre entre a las células para ser usada como energía.',
            'Cuando hay resistencia, el páncreas produce más insulina para compensar, lo que eventualmente puede llevar a diabetes tipo 2.',
            'Factores como el sedentarismo, la mala alimentación y el estrés contribuyen significativamente a esta condición.',
        ],
    },
    {
        titulo: 'El Entorno Construido y tu Salud',
        emoji: '🏙️',
        contenido: [
            'El diseño de las ciudades y colonias influye directamente en los hábitos de actividad física y alimentación.',
            'Colonias sin banquetas, parques o espacios deportivos promueven el sedentarismo.',
            'La presencia excesiva de tiendas de comida ultraprocesada (entorno alimentario de riesgo) facilita una mala nutrición.',
            'La falta de áreas verdes reduce las oportunidades de ejercicio y aumenta el estrés, ambos factores de riesgo metabólico.',
        ],
    },
    {
        titulo: 'El Índice IARRI',
        emoji: '📊',
        contenido: [
            'El IARRI (Índice de Arquitectura de Riesgo de Resistencia a la Insulina) evalúa 5 variables del entorno urbano.',
            '🌿 AV (Acceso a Verde): Disponibilidad de parques y áreas verdes cercanas.',
            '🚶 IC (Caminabilidad): Qué tan fácil y seguro es caminar en tu colonia.',
            '🏋️ ED (Equipamiento Deportivo): Existencia de gimnasios, canchas y espacios deportivos.',
            '🍔 EAR (Entorno Alimentario de Riesgo): Proporción de comida no saludable vs. saludable.',
            '📉 IM (Marginación): Nivel de marginación socioeconómica de la zona.',
        ],
    },
    {
        titulo: 'Arquitectura Preventiva',
        emoji: '🏗️',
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
        explicacion: 'La insulina es la hormona que regula la glucosa en sangre. En la resistencia a la insulina, las células no responden correctamente a ella.',
    },
    {
        pregunta: '¿Qué variable del IARRI mide la disponibilidad de parques?',
        opciones: ['IC', 'ED', 'AV', 'EAR'],
        correcta: 2,
        explicacion: 'AV (Acceso a Verde) mide la disponibilidad de parques, jardines y áreas verdes cercanas a la zona.',
    },
    {
        pregunta: '¿Qué significa un IARRI de 0.75?',
        opciones: ['Riesgo bajo', 'Riesgo medio', 'Riesgo alto', 'Sin riesgo'],
        correcta: 2,
        explicacion: 'Un IARRI mayor a 0.66 indica riesgo alto. 0.75 está por encima de ese umbral.',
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
        explicacion: 'Los microhuertos urbanos proveen acceso a alimentos frescos y promueven la actividad física, pilares de la arquitectura preventiva.',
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
        explicacion: 'El color de ojos es una característica genética que no tiene relación con la resistencia a la insulina.',
    },
];

const TOTAL_STEPS = LECCIONES.length + 1; // lecciones + quiz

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
    const [showExplicacion, setShowExplicacion] = useState(false);

    const currentStep = fase === 'lecciones' ? leccionActual + 1 :
                        fase === 'quiz' ? LECCIONES.length + 1 : TOTAL_STEPS;
    const progressPercent = (currentStep / TOTAL_STEPS) * 100;

    const avanzarLeccion = () => {
        if (leccionActual < LECCIONES.length - 1) {
            setLeccionActual(leccionActual + 1);
        } else {
            setFase('quiz');
        }
    };

    const retrocederLeccion = () => {
        if (leccionActual > 0) {
            setLeccionActual(leccionActual - 1);
        }
    };

    const responderQuiz = (opcion: number) => {
        setSeleccion(opcion);
        setShowExplicacion(true);

        setTimeout(() => {
            // FIX 1: Usar la forma funcional para evitar el "Stale Closure"
            setRespuestas((prevRespuestas) => {
                const nuevasRespuestas = [...prevRespuestas, opcion];
                
                // Movemos la lógica de avance DENTRO de la actualización para asegurar sincronía
                if (preguntaActual < QUIZ.length - 1) {
                    setPreguntaActual(preguntaActual + 1);
                } else {
                    // Calcular score con el arreglo más fresco
                    const score = nuevasRespuestas.filter(
                        (r, i) => r === QUIZ[i].correcta
                    ).length;
                    guardarResultado(score);
                    setFase('resultado');
                }
                return nuevasRespuestas;
            });

            setSeleccion(null);
            setShowExplicacion(false);
        }, 2500);
    };

    const guardarResultado = async (score: number) => {
        if (!user) return;
        const puntos = score * 20; 
        
        // FIX 2: Agregar bloque try/catch para evitar bloqueos silenciosos
        try {
            const { error } = await supabase
                .from('progreso_gamificacion')
                .update({
                    curso_insulina_completado: true,
                    quiz_score: score,
                    arquitecto_bioactivo: score >= 3, 
                    puntos_totales: puntos,
                    updated_at: new Date().toISOString(),
                })
                .eq('id_usuario', user.id);

            if (error) throw error;
            console.log(" Progreso guardado con éxito");
            
        } catch (error) {
            console.error("Error al guardar el progreso en Supabase:", error);
            // Opcional: Podrías usar Alert.alert() aquí para avisarle al usuario
        }
    };

    const reiniciarQuiz = () => {
        setFase('quiz');
        setPreguntaActual(0);
        setRespuestas([]);
        setSeleccion(null);
        setShowExplicacion(false);
    };

    const score = fase === 'resultado'
        ? respuestas.filter((r, i) => r === QUIZ[i].correcta).length
        : 0;

    // ─── RESULTADO ───
    if (fase === 'resultado') {
        const passed = score >= 3;
        return (
            <ScrollView
                style={[styles.container, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.resultContent}
            >
                {/* Progress bar */}
                <View style={styles.progressBarOuter}>
                    <View style={[styles.progressBarInner, { width: '100%', backgroundColor: passed ? colors.success : colors.warning }]} />
                </View>

                <Text style={styles.resultEmoji}>{passed ? '🏆' : '📚'}</Text>
                <Text style={[styles.resultTitle, { color: colors.text }]}>
                    {passed ? '¡Felicidades!' : 'Sigue aprendiendo'}
                </Text>
                <Text style={[styles.resultScore, { color: colors.tint }]}>
                    {score}/{QUIZ.length}
                </Text>
                <Text style={[styles.resultPuntos, { color: colors.textSecondary }]}>
                    +{score * 20} puntos
                </Text>
                <Text style={[styles.resultDesc, { color: colors.textSecondary }]}>
                    {passed
                        ? '¡Has desbloqueado la insignia "Arquitecto Bioactivo"! 🏅'
                        : 'Necesitas al menos 3 aciertos para la insignia. ¡Inténtalo de nuevo!'}
                </Text>

                {/* Desglose de respuestas */}
                <View style={[styles.desgloseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.desgloseTitle, { color: colors.text }]}>Tus respuestas</Text>
                    {QUIZ.map((q, i) => {
                        const correct = respuestas[i] === q.correcta;
                        return (
                            <View key={i} style={[styles.desgloseRow, { borderBottomColor: colors.border }]}>
                                <Text style={styles.desgloseIcon}>{correct ? '✅' : '❌'}</Text>
                                <Text style={[styles.desglosePregunta, { color: colors.text }]} numberOfLines={2}>
                                    {q.pregunta}
                                </Text>
                            </View>
                        );
                    })}
                </View>

                <View style={styles.resultButtons}>
                    {!passed && (
                        <TouchableOpacity
                            style={[styles.retryButton, { backgroundColor: colors.warning }]}
                            onPress={reiniciarQuiz}
                        >
                            <Text style={styles.retryButtonText}>🔄 Reintentar Quiz</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={[styles.backButton, { backgroundColor: colors.tint }]}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.backButtonText}>Volver a Retos</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        );
    }

    // ─── QUIZ ───
    if (fase === 'quiz') {
        const pregunta = QUIZ[preguntaActual];
        return (
            <ScrollView
                style={[styles.container, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.quizContent}
            >
                {/* Progress bar */}
                <View style={styles.progressBarOuter}>
                    <View style={[styles.progressBarInner, { width: `${progressPercent}%`, backgroundColor: colors.tint }]} />
                </View>

                <View style={styles.quizHeaderRow}>
                    <Text style={[styles.quizProgress, { color: colors.textSecondary }]}>
                        📝 Pregunta {preguntaActual + 1} de {QUIZ.length}
                    </Text>
                    <Text style={[styles.quizPoints, { color: colors.tint }]}>
                        +20 pts
                    </Text>
                </View>

                <Text style={[styles.quizPregunta, { color: colors.text }]}>
                    {pregunta.pregunta}
                </Text>

                {pregunta.opciones.map((opcion, i) => {
                    let bgColor = colors.surface;
                    let borderCol = colors.border;
                    let icon = '';
                    if (seleccion !== null) {
                        if (i === pregunta.correcta) {
                            bgColor = colors.success + '20';
                            borderCol = colors.success;
                            icon = '  ✓';
                        } else if (i === seleccion && seleccion !== pregunta.correcta) {
                            bgColor = colors.danger + '20';
                            borderCol = colors.danger;
                            icon = '  ✗';
                        }
                    }
                    return (
                        <TouchableOpacity
                            key={i}
                            style={[styles.quizOpcion, { backgroundColor: bgColor, borderColor: borderCol }]}
                            onPress={() => seleccion === null && responderQuiz(i)}
                            disabled={seleccion !== null}
                        >
                            <View style={styles.opcionRow}>
                                <View style={[styles.opcionLetra, { backgroundColor: seleccion === null ? colors.tint + '15' : 'transparent' }]}>
                                    <Text style={[styles.opcionLetraText, { color: colors.tint }]}>
                                        {String.fromCharCode(65 + i)}
                                    </Text>
                                </View>
                                <Text style={[styles.quizOpcionText, { color: colors.text }]}>
                                    {opcion}{icon}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    );
                })}

                {/* Explicación */}
                {showExplicacion && (
                    <View style={[styles.explicacionCard, {
                        backgroundColor: seleccion === pregunta.correcta ? colors.success + '10' : colors.warning + '10',
                        borderColor: seleccion === pregunta.correcta ? colors.success : colors.warning,
                    }]}>
                        <Text style={[styles.explicacionText, { color: colors.text }]}>
                            💡 {pregunta.explicacion}
                        </Text>
                    </View>
                )}
            </ScrollView>
        );
    }

    // ─── LECCIONES ───
    const leccion = LECCIONES[leccionActual];
    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.leccionContent}
        >
            {/* Progress bar */}
            <View style={styles.progressBarOuter}>
                <View style={[styles.progressBarInner, { width: `${progressPercent}%`, backgroundColor: colors.tint }]} />
            </View>

            <Text style={[styles.leccionProgress, { color: colors.textSecondary }]}>
                📖 Lección {leccionActual + 1} de {LECCIONES.length}
            </Text>

            <View style={[styles.leccionEmojiContainer, { backgroundColor: colors.tint + '12' }]}>
                <Text style={styles.leccionEmoji}>{leccion.emoji}</Text>
            </View>

            <Text style={[styles.leccionTitulo, { color: colors.text }]}>
                {leccion.titulo}
            </Text>

            {leccion.contenido.map((parrafo, i) => (
                <View key={i} style={[styles.parrafoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={[styles.parrafoNum, { backgroundColor: colors.tint + '15' }]}>
                        <Text style={[styles.parrafoNumText, { color: colors.tint }]}>{i + 1}</Text>
                    </View>
                    <Text style={[styles.leccionParrafo, { color: colors.textSecondary }]}>
                        {parrafo}
                    </Text>
                </View>
            ))}

            <View style={styles.navButtons}>
                {leccionActual > 0 && (
                    <TouchableOpacity
                        style={[styles.prevButton, { borderColor: colors.tint }]}
                        onPress={retrocederLeccion}
                    >
                        <Text style={[styles.prevButtonText, { color: colors.tint }]}>← Anterior</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.nextButton, { backgroundColor: colors.tint, flex: leccionActual === 0 ? 1 : undefined }]}
                    onPress={avanzarLeccion}
                >
                    <Text style={styles.nextButtonText}>
                        {leccionActual < LECCIONES.length - 1 ? 'Siguiente →' : 'Ir al Quiz 📝'}
                    </Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    // Progress bar
    progressBarOuter: {
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 3,
        marginBottom: 20,
        overflow: 'hidden',
    },
    progressBarInner: {
        height: '100%',
        borderRadius: 3,
    },
    // Lecciones
    leccionContent: { padding: 24, paddingTop: 20 },
    leccionProgress: { fontSize: 13, fontWeight: '600', marginBottom: 20, textAlign: 'center' },
    leccionEmojiContainer: {
        width: 88,
        height: 88,
        borderRadius: 44,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginBottom: 20,
    },
    leccionEmoji: { fontSize: 44 },
    leccionTitulo: { fontSize: 24, fontWeight: '800', marginBottom: 20, textAlign: 'center' },
    parrafoCard: {
        flexDirection: 'row',
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        alignItems: 'flex-start',
        gap: 12,
    },
    parrafoNum: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 2,
    },
    parrafoNumText: { fontSize: 13, fontWeight: '800' },
    leccionParrafo: { fontSize: 15, lineHeight: 22, flex: 1 },
    navButtons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 24,
        marginBottom: 40,
    },
    prevButton: {
        borderRadius: 12,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderWidth: 1.5,
        alignItems: 'center',
    },
    prevButtonText: { fontSize: 15, fontWeight: '700' },
    nextButton: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    nextButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
    // Quiz
    quizContent: { padding: 24, paddingTop: 20 },
    quizHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    quizProgress: { fontSize: 13, fontWeight: '600' },
    quizPoints: { fontSize: 14, fontWeight: '800' },
    quizPregunta: { fontSize: 20, fontWeight: '700', marginBottom: 24, lineHeight: 28 },
    quizOpcion: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1.5,
    },
    opcionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    opcionLetra: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    opcionLetraText: { fontSize: 14, fontWeight: '800' },
    quizOpcionText: { fontSize: 16, flex: 1 },
    explicacionCard: {
        borderRadius: 14,
        padding: 16,
        marginTop: 12,
        borderWidth: 1,
    },
    explicacionText: { fontSize: 14, lineHeight: 20 },
    // Resultado
    resultContent: { padding: 24, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
    resultEmoji: { fontSize: 72, marginBottom: 16 },
    resultTitle: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
    resultScore: { fontSize: 48, fontWeight: '800', marginBottom: 4 },
    resultPuntos: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
    resultDesc: { fontSize: 16, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
    desgloseCard: {
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        width: '100%',
        marginBottom: 24,
    },
    desgloseTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
    desgloseRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        gap: 10,
    },
    desgloseIcon: { fontSize: 18 },
    desglosePregunta: { fontSize: 14, flex: 1 },
    resultButtons: { gap: 10, width: '100%' },
    retryButton: {
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    retryButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
    backButton: { borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
    backButtonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
