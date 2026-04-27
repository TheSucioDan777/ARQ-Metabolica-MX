import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { calcularIARRI } from '@/lib/iarri';
import { supabase } from '@/lib/supabase';
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface RecomendacionItem {
    id: string;
    emoji: string;
    titulo: string;
    descripcion: string;
    categoria: string;
    dificultad: 'Fácil' | 'Moderado' | 'Avanzado';
    seccion: 'entorno' | 'espacio';
}

const RECOMENDACIONES: Record<string, RecomendacionItem[]> = {
    Bajo: [
        {
            id: 'bajo_verde', emoji: '🌳', titulo: 'Mantén tus espacios verdes',
            descripcion: 'Tu zona tiene buen acceso a áreas verdes. Aprovecha para caminar al menos 30 minutos diarios en parques cercanos.',
            categoria: 'Espacio Verde', dificultad: 'Fácil', seccion: 'entorno',
        },
        {
            id: 'bajo_bici', emoji: '🚲', titulo: 'Movilidad activa',
            descripcion: 'Considera usar bicicleta o caminar para trayectos cortos. Tu colonia tiene buena caminabilidad.',
            categoria: 'Movilidad', dificultad: 'Fácil', seccion: 'entorno',
        },
        {
            id: 'bajo_mercado', emoji: '🥬', titulo: 'Alimentación local',
            descripcion: 'Busca mercados locales con opciones frescas y saludables para complementar tu buena zona.',
            categoria: 'Alimentación', dificultad: 'Fácil', seccion: 'espacio',
        },
        {
            id: 'bajo_patio', emoji: '🌱', titulo: 'Jardín de hierbas',
            descripcion: 'Crea un pequeño jardín de hierbas aromáticas en tu patio o balcón. Mejora tu cocina y tu bienestar.',
            categoria: 'Arquitectura', dificultad: 'Fácil', seccion: 'espacio',
        },
    ],
    Medio: [
        {
            id: 'med_ruta', emoji: '🗺️', titulo: 'Crear ruta peatonal diaria',
            descripcion: 'Diseña una ruta peatonal de 20-30 minutos por tu colonia. Identifica calles arboladas y evita avenidas principales.',
            categoria: 'Movilidad', dificultad: 'Fácil', seccion: 'entorno',
        },
        {
            id: 'med_equipo', emoji: '🏋️', titulo: 'Busca equipamiento deportivo',
            descripcion: 'Tu zona tiene equipamiento limitado. Busca gimnasios al aire libre o crea rutinas con peso corporal en casa.',
            categoria: 'Ejercicio', dificultad: 'Moderado', seccion: 'entorno',
        },
        {
            id: 'med_huerto', emoji: '🌿', titulo: 'Microhuerto en casa',
            descripcion: 'Crea un microhuerto con hierbas aromáticas y vegetales. Mejora tu alimentación y crea un espacio verde personal.',
            categoria: 'Alimentación', dificultad: 'Moderado', seccion: 'espacio',
        },
        {
            id: 'med_patio', emoji: '🏡', titulo: 'Rediseño de patio',
            descripcion: 'Transforma tu patio en un espacio activo: agrega una zona de ejercicio, plantas y un área de descanso al aire libre.',
            categoria: 'Arquitectura', dificultad: 'Moderado', seccion: 'espacio',
        },
        {
            id: 'med_ventila', emoji: '🌬️', titulo: 'Ventilación cruzada',
            descripcion: 'Optimiza la ventilación de tu hogar abriendo ventanas opuestas. Reduce la dependencia del aire acondicionado.',
            categoria: 'Arquitectura', dificultad: 'Fácil', seccion: 'espacio',
        },
        {
            id: 'med_rutas', emoji: '🚶', titulo: 'Rutas alternativas',
            descripcion: 'Identifica rutas peatonales más seguras y arboladas. Evita avenidas principales para caminar.',
            categoria: 'Movilidad', dificultad: 'Fácil', seccion: 'entorno',
        },
    ],
    Alto: [
        {
            id: 'alto_plan', emoji: '🚨', titulo: 'Plan de acción urgente',
            descripcion: 'Tu zona tiene alto riesgo metabólico. Es importante que tomes medidas preventivas inmediatas.',
            categoria: 'General', dificultad: 'Fácil', seccion: 'entorno',
        },
        {
            id: 'alto_rediseno', emoji: '🏠', titulo: 'Rediseño del espacio habitable',
            descripcion: 'Adapta tu hogar: crea zonas de ejercicio, mejora la iluminación natural y añade plantas purificadoras.',
            categoria: 'Arquitectura', dificultad: 'Avanzado', seccion: 'espacio',
        },
        {
            id: 'alto_ruta_peatonal', emoji: '🛤️', titulo: 'Crear ruta peatonal diaria',
            descripcion: 'Diseña una ruta peatonal segura en tu colonia. Mapea las calles con sombra y menor tráfico vehicular.',
            categoria: 'Movilidad', dificultad: 'Fácil', seccion: 'entorno',
        },
        {
            id: 'alto_huerto', emoji: '🌱', titulo: 'Microhuerto comunitario',
            descripcion: 'Organiza con vecinos un huerto comunitario. Mejora el acceso a alimentos frescos y crea comunidad.',
            categoria: 'Alimentación', dificultad: 'Avanzado', seccion: 'entorno',
        },
        {
            id: 'alto_patio', emoji: '🏗️', titulo: 'Rediseño de patio integral',
            descripcion: 'Transforma tu patio: zona de ejercicio, huerto vertical, recolección de agua, área de sombra natural.',
            categoria: 'Arquitectura', dificultad: 'Avanzado', seccion: 'espacio',
        },
        {
            id: 'alto_urbano', emoji: '🏙️', titulo: 'Intervención urbana',
            descripcion: 'Propón mejoras a tu municipio: bancas, sombra, señalización peatonal, equipamiento deportivo público.',
            categoria: 'Urbanismo', dificultad: 'Avanzado', seccion: 'entorno',
        },
        {
            id: 'alto_ejercicio', emoji: '💪', titulo: 'Actividad física adaptada',
            descripcion: 'Crea una rutina de ejercicio en casa. Usa escaleras, haz caminatas cortas frecuentes y estira cada hora.',
            categoria: 'Ejercicio', dificultad: 'Fácil', seccion: 'espacio',
        },
    ],
};

export default function RecomendacionesScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    
    // Estados estrictamente necesarios para esta pantalla
    const [nivel, setNivel] = useState<string>('');
    const [accionesImpl, setAccionesImpl] = useState<string[]>([]);
    const [totalAcciones, setTotalAcciones] = useState(0);

    const cargarDatos = useCallback(async () => {
        if (!user) return;

        // 1. Cargar nivel de riesgo de forma segura
        const { data } = await supabase
            .from('perfiles_usuarios')
            .select('*, datos_territoriales(*)')
            .eq('id', user.id)
            .single();

        if (data?.datos_territoriales) {
            // Soporta tanto si Supabase devuelve objeto como arreglo
            const t = Array.isArray(data.datos_territoriales) 
                ? data.datos_territoriales[0] 
                : data.datos_territoriales;

            if (t) {
                const result = calcularIARRI({
                    av: Number(t.av || 0), 
                    ic: Number(t.ic || 0), 
                    ed: Number(t.ed || 0),
                    ear: Number(t.ear || 0), 
                    im: Number(t.im || 0),
                });
                setNivel(result.nivel); // Esto habilita que los tips se pinten
            }
        }

        // 2. Cargar progreso de los botones
        const { data: progData } = await supabase
            .from('progreso_gamificacion')
            .select('acciones_implementadas, acciones_detalle')
            .eq('id_usuario', user.id)
            .single();

        if (progData) {
            setTotalAcciones(progData.acciones_implementadas || 0);
            if (Array.isArray(progData.acciones_detalle)) {
                setAccionesImpl(progData.acciones_detalle as string[]);
            }
        }
    }, [user]);

    useEffect(() => {
        cargarDatos();
    }, [cargarDatos]);

    const marcarImplementada = async (id: string) => {
        if (!user) return;
        if (accionesImpl.includes(id)) return;

        const nuevas = [...accionesImpl, id];
        const { error } = await supabase
            .from('progreso_gamificacion')
            .update({
                acciones_implementadas: nuevas.length,
                acciones_detalle: nuevas,
                updated_at: new Date().toISOString(),
            })
            .eq('id_usuario', user.id);

        if (error) {
            const msg = 'No se pudo registrar la acción';
            Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
        } else {
            setAccionesImpl(nuevas);
            setTotalAcciones(nuevas.length);
            const msg = '¡Acción registrada! Sigue implementando mejoras en tu entorno.';
            Platform.OS === 'web' ? window.alert(`¡Bien hecho!\n\n${msg}`) : Alert.alert('¡Bien hecho! 🎉', msg);
        }
    };

    const recomendaciones = RECOMENDACIONES[nivel] || [];
    const entornoRecs = recomendaciones.filter(r => r.seccion === 'entorno');
    const espacioRecs = recomendaciones.filter(r => r.seccion === 'espacio');

    const getCategoryColor = (cat: string) => {
        const map: Record<string, string> = {
            'Espacio Verde': '#22C55E',
            'Movilidad': '#3B82F6',
            'Alimentación': '#F59E0B',
            'Ejercicio': '#EF4444',
            'Arquitectura': '#8B5CF6',
            'Urbanismo': '#EC4899',
            'General': '#6B7280',
        };
        return map[cat] || colors.tint;
    };

    const getDifficultyColor = (diff: string) => {
        switch (diff) {
            case 'Fácil': return '#22C55E';
            case 'Moderado': return '#F59E0B';
            case 'Avanzado': return '#EF4444';
            default: return '#6B7280';
        }
    };

    const renderRecCard = (rec: RecomendacionItem) => {
        const isImpl = accionesImpl.includes(rec.id);
        return (
            <View
                key={rec.id}
                style={[styles.recCard, {
                    backgroundColor: colors.surface,
                    borderColor: isImpl ? colors.success : colors.border,
                    opacity: isImpl ? 0.8 : 1,
                }]}
            >
                <View style={styles.recHeader}>
                    <Text style={styles.recEmoji}>{rec.emoji}</Text>
                    <View style={styles.recHeaderText}>
                        <Text style={[styles.recTitulo, { color: colors.text }]}>{rec.titulo}</Text>
                        <View style={styles.badgeRow}>
                            <View style={[styles.categoryTag, { backgroundColor: getCategoryColor(rec.categoria) + '20' }]}>
                                <Text style={[styles.categoryText, { color: getCategoryColor(rec.categoria) }]}>
                                    {rec.categoria}
                                </Text>
                            </View>
                            <View style={[styles.diffTag, { backgroundColor: getDifficultyColor(rec.dificultad) + '15' }]}>
                                <Text style={[styles.diffText, { color: getDifficultyColor(rec.dificultad) }]}>
                                    {rec.dificultad}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>
                <Text style={[styles.recDesc, { color: colors.textSecondary }]}>
                    {rec.descripcion}
                </Text>
                {isImpl ? (
                    <View style={[styles.implBadge, { backgroundColor: colors.success + '15' }]}>
                        <Text style={[styles.implText, { color: colors.success }]}>✓ Implementada</Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        style={[styles.implButton, { backgroundColor: colors.tint }]}
                        onPress={() => marcarImplementada(rec.id)}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.implButtonText}>Marcar como implementada</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}
        >
            <View style={styles.headerSection}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                    Recomendaciones
                </Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    Acciones arquitectónicas para tu territorio
                </Text>
            </View>

            {nivel ? (
                <>
                    <View style={[styles.nivelBanner, {
                        backgroundColor: nivel === 'Bajo' ? colors.riskLow + '15' :
                            nivel === 'Medio' ? colors.riskMedium + '15' :
                                colors.riskHigh + '15',
                        borderColor: nivel === 'Bajo' ? colors.riskLow :
                            nivel === 'Medio' ? colors.riskMedium :
                                colors.riskHigh,
                    }]}>
                        <View style={styles.nivelRow}>
                            <Text style={[styles.nivelText, {
                                color: nivel === 'Bajo' ? colors.riskLow :
                                    nivel === 'Medio' ? colors.riskMedium :
                                        colors.riskHigh,
                            }]}>
                                Nivel de riesgo: {nivel}
                            </Text>
                            <View style={[styles.accionesCounter, { backgroundColor: colors.tint }]}>
                                <Text style={styles.accionesCounterText}>{totalAcciones} hechas</Text>
                            </View>
                        </View>
                        <Text style={[styles.nivelDesc, { color: colors.textSecondary }]}>
                            {nivel === 'Bajo' && 'Tu zona tiene condiciones favorables. Mantén hábitos saludables.'}
                            {nivel === 'Medio' && 'Tu zona requiere atención. Sigue estas recomendaciones.'}
                            {nivel === 'Alto' && 'Tu zona necesita intervención. Estas acciones son prioritarias.'}
                        </Text>
                    </View>

                    {entornoRecs.length > 0 && (
                        <>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionEmoji}>🏙️</Text>
                                <View>
                                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                        Intervenciones en tu Entorno
                                    </Text>
                                    <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
                                        Acciones colectivas y urbanas
                                    </Text>
                                </View>
                            </View>
                            {entornoRecs.map(renderRecCard)}
                        </>
                    )}

                    {espacioRecs.length > 0 && (
                        <>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionEmoji}>🏠</Text>
                                <View>
                                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                        Rediseño de tu Espacio
                                    </Text>
                                    <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
                                        Acciones personales y domésticas
                                    </Text>
                                </View>
                            </View>
                            {espacioRecs.map(renderRecCard)}
                        </>
                    )}
                </>
            ) : (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.emptyEmoji}>🏘️</Text>
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                        Sin datos territoriales
                    </Text>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        Cuando tu perfil esté asociado a un municipio, recibirás recomendaciones arquitectónicas personalizadas.
                    </Text>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    headerSection: { marginBottom: 24 },
    headerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
    headerSubtitle: { fontSize: 15 },
    nivelBanner: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
    },
    nivelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    nivelText: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
    nivelDesc: { fontSize: 13, lineHeight: 18 },
    accionesCounter: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
    },
    accionesCounterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14,
        marginTop: 8,
    },
    sectionEmoji: { fontSize: 28 },
    sectionTitle: { fontSize: 18, fontWeight: '800' },
    sectionDesc: { fontSize: 12 },
    recCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
    },
    recHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    recEmoji: { fontSize: 32, marginRight: 12 },
    recHeaderText: { flex: 1 },
    recTitulo: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
    badgeRow: { flexDirection: 'row', gap: 6 },
    categoryTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    categoryText: { fontSize: 11, fontWeight: '700' },
    diffTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    diffText: { fontSize: 11, fontWeight: '700' },
    recDesc: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
    implButton: {
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
    },
    implButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
    implBadge: {
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
    },
    implText: { fontSize: 14, fontWeight: '700' },
    emptyCard: {
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
        borderWidth: 1,
    },
    emptyEmoji: { fontSize: 48, marginBottom: 16 },
    emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
    emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});