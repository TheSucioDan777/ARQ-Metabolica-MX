import React, { useEffect, useState, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Alert,
    Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

interface Reto {
    id: string;
    titulo: string;
    descripcion: string;
    emoji: string;
    campo: string; // campo en progreso_gamificacion
    meta: string;
    puntos: number;
    color: string;
}

const RETOS: Reto[] = [
    {
        id: 'caminar',
        titulo: 'Camina 5,000 pasos',
        descripcion: 'Camina 5,000 pasos en tu colonia para mejorar tu salud cardiovascular y conocer el entorno urbano.',
        emoji: '🚶',
        campo: 'reto_caminar_completado',
        meta: '5,000 pasos',
        puntos: 100,
        color: '#22C55E',
    },
    {
        id: 'redisena',
        titulo: 'Rediseña tu espacio',
        descripcion: 'Identifica un espacio en tu colonia que podría mejorarse y propón un diseño de intervención urbana.',
        emoji: '🏗️',
        campo: 'reto_redisena_completado',
        meta: '1 propuesta',
        puntos: 150,
        color: '#8B5CF6',
    },
    {
        id: 'comida',
        titulo: 'Registra 3 comidas saludables',
        descripcion: 'Durante una semana, registra al menos 3 comidas preparadas con ingredientes frescos y locales.',
        emoji: '🥗',
        campo: 'reto_comida_completado',
        meta: '3 comidas',
        puntos: 80,
        color: '#F59E0B',
    },
    {
        id: 'verde',
        titulo: 'Visita un área verde',
        descripcion: 'Visita un parque, jardín o área verde cercana a tu zona y pasa al menos 30 minutos ahí.',
        emoji: '🌳',
        campo: 'reto_verde_completado',
        meta: '30 minutos',
        puntos: 60,
        color: '#10B981',
    },
    {
        id: 'documento',
        titulo: 'Documenta un problema urbano',
        descripcion: 'Identifica y documenta un problema urbano en tu colonia (banqueta rota, falta de sombra, basura, etc.).',
        emoji: '📸',
        campo: 'reto_documento_completado',
        meta: '1 reporte',
        puntos: 120,
        color: '#EC4899',
    },
];

const INSIGNIAS = [
    {
        nombre: 'Arquitecto Bioactivo',
        emoji: '🏅',
        campo: 'arquitecto_bioactivo',
        descripcion: 'Completa el microcurso sobre resistencia a la insulina con al menos 3/5 aciertos en el quiz.',
        color: '#8B5CF6',
        requisito: 'Microcurso completado',
    },
    {
        nombre: 'Diseñador Preventivo',
        emoji: '🛡️',
        campo: 'disenador_preventivo',
        descripcion: 'Completa todos los retos activos disponibles. Demuestra tu compromiso con la salud territorial.',
        color: '#3B82F6',
        requisito: '5/5 retos completados',
    },
    {
        nombre: 'Agente Metabólico',
        emoji: '⚡',
        campo: 'agente_metabolico',
        descripcion: 'Completa el programa completo de ARQ Metabólica: microcurso, todos los retos y al menos 3 acciones.',
        color: '#22C55E',
        requisito: 'Programa completo',
    },
];

export default function RetosScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const router = useRouter();
    const [progreso, setProgreso] = useState<any>(null);

    const cargarProgreso = useCallback(async () => {
        if (!user) return;
        const { data } = await supabase
            .from('progreso_gamificacion')
            .select('*')
            .eq('id_usuario', user.id)
            .single();
        if (data) setProgreso(data);
    }, [user]);

    useEffect(() => {
        cargarProgreso();
    }, [cargarProgreso]);

    const completarReto = async (reto: Reto) => {
        if (!user || !progreso) return;

        const puntosActuales = progreso.puntos_totales || 0;
        const nuevosPuntos = puntosActuales + reto.puntos;

        // Verificar si con este reto se completan todos
        const retosCompletados = RETOS.filter(r => {
            if (r.id === reto.id) return true;
            return progreso[r.campo] === true;
        }).length;

        const todosRetos = retosCompletados === RETOS.length;
        const cursoCompletado = progreso.curso_insulina_completado === true;
        const accionesImpl = progreso.acciones_implementadas || 0;

        const updates: Record<string, any> = {
            [reto.campo]: true,
            puntos_totales: nuevosPuntos,
            updated_at: new Date().toISOString(),
        };

        // Desbloquear insignias automáticamente
        if (todosRetos) {
            updates.disenador_preventivo = true;
        }
        if (todosRetos && cursoCompletado && accionesImpl >= 3) {
            updates.agente_metabolico = true;
        }

        const { error } = await supabase
            .from('progreso_gamificacion')
            .update(updates)
            .eq('id_usuario', user.id);

        if (error) {
            const msg = 'No se pudo actualizar el reto';
            Platform.OS === 'web' ? window.alert(msg) : Alert.alert('Error', msg);
        } else {
            let mensaje = `Has completado: ${reto.titulo}\n+${reto.puntos} puntos`;
            if (todosRetos) mensaje += '\n\n🛡️ ¡Insignia "Diseñador Preventivo" desbloqueada!';
            Platform.OS === 'web'
                ? window.alert(`¡Felicidades!\n\n${mensaje}`)
                : Alert.alert('¡Felicidades! 🎉', mensaje);
            cargarProgreso();
        }
    };

    const isCompleted = (campo: string) => progreso?.[campo] === true;
    const totalPuntos = progreso?.puntos_totales || 0;
    const retosCompletados = RETOS.filter(r => isCompleted(r.campo)).length;

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}
        >
            <View style={styles.headerSection}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                    Retos Activos
                </Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    Completa retos para ganar puntos e insignias
                </Text>
            </View>

            {/* Puntos y progreso */}
            <View style={[styles.pointsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.pointsRow}>
                    <View style={styles.pointsCol}>
                        <Text style={[styles.pointsValue, { color: colors.tint }]}>{totalPuntos}</Text>
                        <Text style={[styles.pointsLabel, { color: colors.textSecondary }]}>Puntos</Text>
                    </View>
                    <View style={[styles.pointsDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.pointsCol}>
                        <Text style={[styles.pointsValue, { color: colors.text }]}>{retosCompletados}/{RETOS.length}</Text>
                        <Text style={[styles.pointsLabel, { color: colors.textSecondary }]}>Retos</Text>
                    </View>
                </View>
                {/* Progress bar */}
                <View style={[styles.retosProgressBar, { backgroundColor: colors.border }]}>
                    <View style={[styles.retosProgressFill, {
                        width: `${(retosCompletados / RETOS.length) * 100}%`,
                        backgroundColor: retosCompletados === RETOS.length ? colors.success : colors.tint,
                    }]} />
                </View>
            </View>

            {/* Microcurso Card */}
            <TouchableOpacity
                style={[styles.microcursoCard, { backgroundColor: colors.tint }]}
                onPress={() => router.push('/microcursos')}
                activeOpacity={0.8}
            >
                <Text style={styles.microcursoEmoji}>📖</Text>
                <View style={styles.microcursoText}>
                    <Text style={styles.microcursoTitle}>Microcurso: Resistencia a la Insulina</Text>
                    <Text style={styles.microcursoDesc}>
                        {progreso?.curso_insulina_completado
                            ? `✓ Completado · ${progreso?.quiz_score || 0}/5`
                            : '4 lecciones + quiz · +100 pts'}
                    </Text>
                </View>
                <Text style={styles.microcursoArrow}>→</Text>
            </TouchableOpacity>

            {/* Retos */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Retos Semanales</Text>

            {RETOS.map((reto) => {
                const completed = isCompleted(reto.campo);
                return (
                    <View
                        key={reto.id}
                        style={[
                            styles.retoCard,
                            {
                                backgroundColor: colors.surface,
                                borderColor: completed ? reto.color : colors.border,
                            },
                        ]}
                    >
                        <View style={styles.retoHeader}>
                            <View style={[styles.retoEmojiContainer, { backgroundColor: reto.color + '15' }]}>
                                <Text style={styles.retoEmoji}>{reto.emoji}</Text>
                            </View>
                            <View style={styles.retoHeaderText}>
                                <Text style={[styles.retoTitulo, { color: colors.text }]}>
                                    {reto.titulo}
                                </Text>
                                <View style={styles.retoMetaRow}>
                                    <Text style={[styles.retoMeta, { color: colors.textSecondary }]}>
                                        🎯 {reto.meta}
                                    </Text>
                                    <Text style={[styles.retoPuntos, { color: reto.color }]}>
                                        +{reto.puntos} pts
                                    </Text>
                                </View>
                            </View>
                        </View>
                        <Text style={[styles.retoDesc, { color: colors.textSecondary }]}>
                            {reto.descripcion}
                        </Text>

                        {/* Estado */}
                        {completed ? (
                            <View style={[styles.completedBadge, { backgroundColor: reto.color + '15' }]}>
                                <Text style={[styles.completedText, { color: reto.color }]}>
                                    ✓ Completado · +{reto.puntos} pts
                                </Text>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={[styles.retoButton, { backgroundColor: reto.color }]}
                                onPress={() => completarReto(reto)}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.retoButtonText}>Marcar como completado</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                );
            })}

            {/* Insignias */}
            <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 8 }]}>
                Insignias
            </Text>
            <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
                Se desbloquean automáticamente al cumplir los requisitos
            </Text>

            {INSIGNIAS.map((badge, i) => {
                const unlocked = progreso?.[badge.campo] === true;
                return (
                    <View
                        key={i}
                        style={[
                            styles.badgeCard,
                            {
                                backgroundColor: unlocked ? badge.color + '08' : colors.surface,
                                borderColor: unlocked ? badge.color : colors.border,
                            },
                        ]}
                    >
                        <View style={[
                            styles.badgeIconWrap,
                            { backgroundColor: unlocked ? badge.color + '20' : colors.surfaceSecondary },
                        ]}>
                            <Text style={[styles.badgeEmoji, { opacity: unlocked ? 1 : 0.3 }]}>
                                {badge.emoji}
                            </Text>
                        </View>
                        <View style={styles.badgeInfo}>
                            <Text style={[styles.badgeName, { color: unlocked ? colors.text : colors.textSecondary }]}>
                                {badge.nombre}
                            </Text>
                            <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
                                {unlocked ? '¡Desbloqueada!' : badge.descripcion}
                            </Text>
                            {!unlocked && (
                                <View style={[styles.badgeReqTag, { backgroundColor: badge.color + '10' }]}>
                                    <Text style={[styles.badgeReqText, { color: badge.color }]}>
                                        {badge.requisito}
                                    </Text>
                                </View>
                            )}
                        </View>
                        {unlocked && (
                            <Text style={[styles.unlockedCheck, { color: badge.color }]}>✓</Text>
                        )}
                    </View>
                );
            })}

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20, paddingTop: 60 },
    headerSection: { marginBottom: 20 },
    headerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
    headerSubtitle: { fontSize: 15 },
    // Points card
    pointsCard: {
        borderRadius: 18,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
    },
    pointsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    pointsCol: { flex: 1, alignItems: 'center' },
    pointsDivider: { width: 1, height: 40 },
    pointsValue: { fontSize: 32, fontWeight: '800' },
    pointsLabel: { fontSize: 13, fontWeight: '600', marginTop: 2 },
    retosProgressBar: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    retosProgressFill: {
        height: '100%',
        borderRadius: 4,
    },
    // Microcurso
    microcursoCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 24,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    microcursoEmoji: { fontSize: 32 },
    microcursoText: { flex: 1 },
    microcursoTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
    microcursoDesc: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
    microcursoArrow: { color: '#fff', fontSize: 22, fontWeight: '700' },
    // Section
    sectionTitle: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
    sectionDesc: { fontSize: 13, marginBottom: 14 },
    // Retos
    retoCard: {
        borderRadius: 16,
        padding: 18,
        marginBottom: 12,
        borderWidth: 1.5,
    },
    retoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    retoEmojiContainer: {
        width: 50,
        height: 50,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    retoEmoji: { fontSize: 26 },
    retoHeaderText: { flex: 1 },
    retoTitulo: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
    retoMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    retoMeta: { fontSize: 13, fontWeight: '500' },
    retoPuntos: { fontSize: 14, fontWeight: '800' },
    retoDesc: { fontSize: 14, lineHeight: 20, marginBottom: 14 },
    completedBadge: {
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
    },
    completedText: { fontSize: 14, fontWeight: '700' },
    retoButton: {
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
    },
    retoButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    // Badges
    badgeCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    badgeIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeEmoji: { fontSize: 30 },
    badgeInfo: { flex: 1 },
    badgeName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
    badgeDesc: { fontSize: 12, lineHeight: 16, marginBottom: 4 },
    badgeReqTag: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        marginTop: 2,
    },
    badgeReqText: { fontSize: 11, fontWeight: '700' },
    unlockedCheck: { fontSize: 24, fontWeight: '800' },
});
