import React, { useEffect, useState } from 'react';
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

export default function ProgresoScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const [progreso, setProgreso] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);

    const cargarProgreso = async () => {
        if (!user) return;
        const { data } = await supabase
            .from('progreso_gamificacion')
            .select('*')
            .eq('id_usuario', user.id)
            .single();
        if (data) setProgreso(data);
    };

    useEffect(() => {
        cargarProgreso();
    }, [user]);

    const onRefresh = async () => {
        setRefreshing(true);
        await cargarProgreso();
        setRefreshing(false);
    };

    const insignias = [
        {
            nombre: 'Arquitecto Bioactivo',
            emoji: '',
            campo: 'arquitecto_bioactivo',
            descripcion: 'Completa el microcurso sobre resistencia a la insulina.',
            color: '#8B5CF6',
        },
        {
            nombre: 'Diseñador Preventivo',
            emoji: '',
            campo: 'disenador_preventivo',
            descripcion: 'Completa todos los retos activos.',
            color: '#3B82F6',
        },
        {
            nombre: 'Agente Metabólico',
            emoji: '',
            campo: 'agente_metabolico',
            descripcion: 'Completa el programa completo de ARQ Metabólica.',
            color: '#22C55E',
        },
    ];

    const totalInsignias = insignias.filter(b => progreso?.[b.campo] === true).length;
    const retosCompletados = [
        progreso?.reto_caminar_completado,
        progreso?.reto_redisena_completado,
    ].filter(Boolean).length;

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

            {/* Stats Overview */}
            <View style={styles.statsRow}>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}></Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {progreso?.pasos_caminados?.toLocaleString() || '0'}
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Pasos</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}></Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {retosCompletados}/2
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Retos</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.statEmoji}></Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                        {totalInsignias}/3
                    </Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Insignias</Text>
                </View>
            </View>

            {/* Quiz score */}
            <View style={[styles.quizCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.quizHeader}>
                    <Text style={styles.quizEmoji}></Text>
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

            {/* Insignias detalladas */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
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
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
    headerSection: { marginBottom: 24 },
    headerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
    headerSubtitle: { fontSize: 15 },
    statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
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
    quizCard: {
        borderRadius: 16,
        padding: 18,
        marginBottom: 24,
        borderWidth: 1,
    },
    quizHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    quizEmoji: { fontSize: 36 },
    quizTitle: { fontSize: 17, fontWeight: '700' },
    quizSubtitle: { fontSize: 13 },
    quizStatus: { alignItems: 'center' },
    quizScore: { fontSize: 16, fontWeight: '700' },
    quizScoreDetail: { fontSize: 13, marginTop: 2 },
    sectionTitle: { fontSize: 22, fontWeight: '800', marginBottom: 16 },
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
