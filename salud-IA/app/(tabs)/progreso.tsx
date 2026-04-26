import React, { useEffect, useState, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    RefreshControl,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

const TOTAL_RETOS = 5;
const TOTAL_INSIGNIAS = 3;
const TOTAL_CURSOS = 1;

interface ModuloProgreso {
    nombre: string;
    emoji: string;
    completados: number;
    total: number;
    color: string;
}

export default function ProgresoScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const [progreso, setProgreso] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);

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

    const onRefresh = async () => {
        setRefreshing(true);
        await cargarProgreso();
        setRefreshing(false);
    };

    // Cálculos de progreso
    const retosCompletados = [
        progreso?.reto_caminar_completado,
        progreso?.reto_redisena_completado,
        progreso?.reto_comida_completado,
        progreso?.reto_verde_completado,
        progreso?.reto_documento_completado,
    ].filter(Boolean).length;

    const insigniasDesbloqueadas = [
        progreso?.arquitecto_bioactivo,
        progreso?.disenador_preventivo,
        progreso?.agente_metabolico,
    ].filter(Boolean).length;

    const cursoCompletado = progreso?.curso_insulina_completado ? 1 : 0;
    const accionesImpl = progreso?.acciones_implementadas || 0;
    const puntosTotales = progreso?.puntos_totales || 0;

    // Porcentaje global: Curso(20%) + Retos(40%) + Acciones(20%) + Insignias(20%)
    const pctCurso = cursoCompletado / TOTAL_CURSOS;
    const pctRetos = retosCompletados / TOTAL_RETOS;
    const pctInsignias = insigniasDesbloqueadas / TOTAL_INSIGNIAS;
    const pctAcciones = Math.min(1, accionesImpl / 5); // Meta: 5 acciones
    const porcentajeGlobal = Math.round(
        (pctCurso * 0.20 + pctRetos * 0.40 + pctAcciones * 0.20 + pctInsignias * 0.20) * 100
    );

    const modulos: ModuloProgreso[] = [
        {
            nombre: 'Educación',
            emoji: '📖',
            completados: cursoCompletado,
            total: TOTAL_CURSOS,
            color: '#8B5CF6',
        },
        {
            nombre: 'Retos',
            emoji: '🎯',
            completados: retosCompletados,
            total: TOTAL_RETOS,
            color: '#3B82F6',
        },
        {
            nombre: 'Acciones',
            emoji: '🏗️',
            completados: Math.min(accionesImpl, 5),
            total: 5,
            color: '#F59E0B',
        },
        {
            nombre: 'Insignias',
            emoji: '🏅',
            completados: insigniasDesbloqueadas,
            total: TOTAL_INSIGNIAS,
            color: '#22C55E',
        },
    ];

    const insignias = [
        {
            nombre: 'Arquitecto Bioactivo',
            emoji: '🏅',
            campo: 'arquitecto_bioactivo',
            descripcion: 'Completa el microcurso sobre resistencia a la insulina.',
            color: '#8B5CF6',
        },
        {
            nombre: 'Diseñador Preventivo',
            emoji: '🛡️',
            campo: 'disenador_preventivo',
            descripcion: 'Completa todos los retos activos.',
            color: '#3B82F6',
        },
        {
            nombre: 'Agente Metabólico',
            emoji: '⚡',
            campo: 'agente_metabolico',
            descripcion: 'Completa el programa completo de ARQ Metabólica.',
            color: '#22C55E',
        },
    ];

    // Logros recientes
    const logrosRecientes: { emoji: string; texto: string; color: string }[] = [];
    if (progreso?.curso_insulina_completado)
        logrosRecientes.push({ emoji: '📖', texto: `Microcurso completado (${progreso?.quiz_score || 0}/5)`, color: '#8B5CF6' });
    if (progreso?.reto_caminar_completado)
        logrosRecientes.push({ emoji: '🚶', texto: 'Reto: Camina 5,000 pasos', color: '#22C55E' });
    if (progreso?.reto_redisena_completado)
        logrosRecientes.push({ emoji: '🏗️', texto: 'Reto: Rediseña tu espacio', color: '#8B5CF6' });
    if (progreso?.reto_comida_completado)
        logrosRecientes.push({ emoji: '🥗', texto: 'Reto: Comidas saludables', color: '#F59E0B' });
    if (progreso?.reto_verde_completado)
        logrosRecientes.push({ emoji: '🌳', texto: 'Reto: Área verde visitada', color: '#10B981' });
    if (progreso?.reto_documento_completado)
        logrosRecientes.push({ emoji: '📸', texto: 'Reto: Problema documentado', color: '#EC4899' });
    if (progreso?.arquitecto_bioactivo)
        logrosRecientes.push({ emoji: '🏅', texto: 'Insignia: Arquitecto Bioactivo', color: '#8B5CF6' });
    if (progreso?.disenador_preventivo)
        logrosRecientes.push({ emoji: '🛡️', texto: 'Insignia: Diseñador Preventivo', color: '#3B82F6' });
    if (progreso?.agente_metabolico)
        logrosRecientes.push({ emoji: '⚡', texto: 'Insignia: Agente Metabólico', color: '#22C55E' });

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            <View style={styles.headerSection}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>
                    Mi Progreso
                </Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    Tu avance en el programa ARQ Metabólica
                </Text>
            </View>

            {/* Círculo de progreso principal */}
            <View style={[styles.circleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.circleContainer}>
                    {/* Semicircle progress visualization using segments */}
                    <View style={styles.circleOuter}>
                        <View style={[styles.circleBg, { borderColor: colors.border }]} />
                        <View style={[styles.circleProgress, {
                            borderColor: porcentajeGlobal >= 66 ? colors.success :
                                         porcentajeGlobal >= 33 ? colors.warning : colors.tint,
                        }]} />
                        <View style={styles.circleInner}>
                            <Text style={[styles.circlePercent, { color: colors.text }]}>
                                {porcentajeGlobal}%
                            </Text>
                            <Text style={[styles.circleLabel, { color: colors.textSecondary }]}>
                                completado
                            </Text>
                        </View>
                    </View>
                </View>
                <Text style={[styles.circlePuntos, { color: colors.tint }]}>
                    {puntosTotales} puntos acumulados
                </Text>
            </View>

            {/* Stats Overview */}
            <View style={styles.statsRow}>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}>🚶</Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {progreso?.pasos_caminados?.toLocaleString() || '0'}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Pasos</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}>🎯</Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {retosCompletados}/{TOTAL_RETOS}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Retos</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}>🏅</Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {insigniasDesbloqueadas}/{TOTAL_INSIGNIAS}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Insignias</Text>
                </View>
            </View>

            {/* Progreso por módulo */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Progreso por Módulo
            </Text>
            {modulos.map((mod, i) => {
                const pct = mod.total > 0 ? (mod.completados / mod.total) * 100 : 0;
                return (
                    <View key={i} style={[styles.moduloCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <View style={styles.moduloHeader}>
                            <Text style={styles.moduloEmoji}>{mod.emoji}</Text>
                            <Text style={[styles.moduloName, { color: colors.text }]}>{mod.nombre}</Text>
                            <Text style={[styles.moduloCount, { color: mod.color }]}>
                                {mod.completados}/{mod.total}
                            </Text>
                        </View>
                        <View style={[styles.moduloBar, { backgroundColor: colors.border }]}>
                            <View style={[styles.moduloBarFill, {
                                width: `${pct}%`,
                                backgroundColor: mod.color,
                            }]} />
                        </View>
                    </View>
                );
            })}

            {/* Quiz score */}
            <View style={[styles.quizCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.quizHeader}>
                    <Text style={styles.quizEmoji}>📝</Text>
                    <View>
                        <Text style={[styles.quizTitle, { color: colors.text }]}>Microcurso</Text>
                        <Text style={[styles.quizSubtitle, { color: colors.textSecondary }]}>
                            Resistencia a la Insulina
                        </Text>
                    </View>
                </View>
                <View style={styles.quizStatus}>
                    {progreso?.curso_insulina_completado ? (
                        <>
                            <Text style={[styles.quizScore, { color: colors.success }]}>
                                Completado ✓
                            </Text>
                            <Text style={[styles.quizScoreDetail, { color: colors.textSecondary }]}>
                                Puntuación: {progreso?.quiz_score || 0}/5
                            </Text>
                        </>
                    ) : (
                        <Text style={[styles.quizScore, { color: colors.textSecondary }]}>
                            No completado
                        </Text>
                    )}
                </View>
            </View>

            {/* Logros Recientes */}
            {logrosRecientes.length > 0 && (
                <>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        Logros Obtenidos
                    </Text>
                    {logrosRecientes.map((logro, i) => (
                        <View key={i} style={[styles.logroRow, { borderBottomColor: colors.border }]}>
                            <View style={[styles.logroDot, { backgroundColor: logro.color }]} />
                            <Text style={styles.logroEmoji}>{logro.emoji}</Text>
                            <Text style={[styles.logroText, { color: colors.text }]}>{logro.texto}</Text>
                        </View>
                    ))}
                </>
            )}

            {/* Insignias detalladas */}
            <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 8 }]}>
                Insignias
            </Text>
            {insignias.map((badge, i) => {
                const unlocked = progreso?.[badge.campo] === true;
                return (
                    <View
                        key={i}
                        style={[
                            styles.badgeCard,
                            {
                                backgroundColor: unlocked ? badge.color + '10' : colors.surface,
                                borderColor: unlocked ? badge.color : colors.border,
                            },
                        ]}
                    >
                        <View style={[
                            styles.badgeIconWrapper,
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
    content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    headerSection: { marginBottom: 20 },
    headerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
    headerSubtitle: { fontSize: 15 },
    // Circle progress
    circleCard: {
        borderRadius: 20,
        padding: 24,
        marginBottom: 16,
        borderWidth: 1,
        alignItems: 'center',
    },
    circleContainer: { alignItems: 'center', marginBottom: 12 },
    circleOuter: {
        width: 140,
        height: 140,
        justifyContent: 'center',
        alignItems: 'center',
    },
    circleBg: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 10,
    },
    circleProgress: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 10,
        borderLeftColor: 'transparent',
        borderBottomColor: 'transparent',
        transform: [{ rotate: '-45deg' }],
    },
    circleInner: {
        width: 110,
        height: 110,
        borderRadius: 55,
        justifyContent: 'center',
        alignItems: 'center',
    },
    circlePercent: { fontSize: 36, fontWeight: '800' },
    circleLabel: { fontSize: 13, fontWeight: '500' },
    circlePuntos: { fontSize: 15, fontWeight: '700' },
    // Stats
    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
    statCard: {
        flex: 1,
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
    },
    statEmoji: { fontSize: 28, marginBottom: 6 },
    statValue: { fontSize: 24, fontWeight: '800' },
    statLabel: { fontSize: 12, fontWeight: '500', marginTop: 2 },
    // Module progress
    sectionTitle: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
    moduloCard: {
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
    },
    moduloHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8,
    },
    moduloEmoji: { fontSize: 22 },
    moduloName: { fontSize: 15, fontWeight: '700', flex: 1 },
    moduloCount: { fontSize: 15, fontWeight: '800' },
    moduloBar: {
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    moduloBarFill: {
        height: '100%',
        borderRadius: 4,
    },
    // Quiz
    quizCard: {
        borderRadius: 16,
        padding: 18,
        marginBottom: 20,
        marginTop: 12,
        borderWidth: 1,
    },
    quizHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    quizEmoji: { fontSize: 36 },
    quizTitle: { fontSize: 17, fontWeight: '700' },
    quizSubtitle: { fontSize: 13 },
    quizStatus: { alignItems: 'center' },
    quizScore: { fontSize: 16, fontWeight: '700' },
    quizScoreDetail: { fontSize: 13, marginTop: 2 },
    // Logros
    logroRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        gap: 10,
    },
    logroDot: { width: 8, height: 8, borderRadius: 4 },
    logroEmoji: { fontSize: 20 },
    logroText: { fontSize: 14, flex: 1 },
    // Badges
    badgeCard: {
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    badgeIconWrapper: {
        width: 52,
        height: 52,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    badgeEmoji: { fontSize: 28 },
    badgeInfo: { flex: 1 },
    badgeName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
    badgeDesc: { fontSize: 12, lineHeight: 16 },
    unlockedCheck: { fontSize: 22, fontWeight: '800' },
});
