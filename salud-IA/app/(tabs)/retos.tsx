import React, { useEffect, useState } from 'react';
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

interface Reto {
    id: string;
    titulo: string;
    descripcion: string;
    emoji: string;
    campo: string; // campo en progreso_gamificacion
    meta?: string;
}

const RETOS: Reto[] = [
    {
        id: 'caminar',
        titulo: 'Camina 5,000 pasos',
        descripcion: 'Camina 5,000 pasos en tu colonia para mejorar tu salud cardiovascular y conocer el entorno.',
        emoji: '',
        campo: 'reto_caminar_completado',
        meta: '5,000 pasos',
    },
    {
        id: 'redisena',
        titulo: 'Rediseña tu espacio',
        descripcion: 'Identifica un espacio en tu colonia que podría mejorarse y propón un diseño de intervención urbana.',
        emoji: '',
        campo: 'reto_redisena_completado',
    },
];

export default function RetosScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const router = useRouter();
    const [progreso, setProgreso] = useState<any>(null);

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

    const completarReto = async (reto: Reto) => {
        if (!user) return;

        const { error } = await supabase
            .from('progreso_gamificacion')
            .update({ [reto.campo]: true, updated_at: new Date().toISOString() })
            .eq('id_usuario', user.id);

        if (error) {
            Alert.alert('Error', 'No se pudo actualizar el reto');
        } else {
            Alert.alert('¡Felicidades!', `Has completado el reto: ${reto.titulo}`);
            cargarProgreso();
        }
    };

    const isCompleted = (campo: string) => progreso?.[campo] === true;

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
                    Completa retos para desbloquear insignias
                </Text>
            </View>

            {/* Microcurso Card */}
            <TouchableOpacity
                style={[styles.microcursoCard, { backgroundColor: colors.tint }]}
                onPress={() => router.push('/microcursos')}
                activeOpacity={0.8}
            >
                <Text style={styles.microcursoEmoji}></Text>
                <View style={styles.microcursoText}>
                    <Text style={styles.microcursoTitle}>Microcurso: Resistencia a la Insulina</Text>
                    <Text style={styles.microcursoDesc}>
                        {progreso?.curso_insulina_completado
                            ? 'Completado'
                            : '4 lecciones + quiz'}
                    </Text>
                </View>
                <Text style={styles.microcursoArrow}>→</Text>
            </TouchableOpacity>

            {/* Retos */}
            {RETOS.map((reto) => {
                const completed = isCompleted(reto.campo);
                return (
                    <View
                        key={reto.id}
                        style={[
                            styles.retoCard,
                            {
                                backgroundColor: colors.surface,
                                borderColor: completed ? colors.success : colors.border,
                                opacity: completed ? 0.85 : 1,
                            },
                        ]}
                    >
                        <View style={styles.retoHeader}>
                            <Text style={styles.retoEmoji}>{reto.emoji}</Text>
                            <View style={styles.retoHeaderText}>
                                <Text style={[styles.retoTitulo, { color: colors.text }]}>
                                    {reto.titulo}
                                </Text>
                                {reto.meta && (
                                    <Text style={[styles.retoMeta, { color: colors.tintSecondary }]}>
                                        Meta: {reto.meta}
                                    </Text>
                                )}
                            </View>
                            {completed && <Text style={styles.completedBadge}>Completado</Text>}
                        </View>
                        <Text style={[styles.retoDesc, { color: colors.textSecondary }]}>
                            {reto.descripcion}
                        </Text>
                        {!completed && (
                            <TouchableOpacity
                                style={[styles.retoButton, { backgroundColor: colors.tint }]}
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
            <View style={styles.badgesSection}>
                <Text style={[styles.badgesTitle, { color: colors.text }]}>
                    Insignias
                </Text>
                <View style={styles.badgesGrid}>
                    {[
                        { nombre: 'Arquitecto Bioactivo', emoji: '', campo: 'arquitecto_bioactivo', desc: 'Completa el microcurso' },
                        { nombre: 'Diseñador Preventivo', emoji: '', campo: 'disenador_preventivo', desc: 'Completa todos los retos' },
                        { nombre: 'Agente Metabolico', emoji: '', campo: 'agente_metabolico', desc: 'Completa todo el programa' },
                    ].map((badge, i) => {
                        const unlocked = progreso?.[badge.campo] === true;
                        return (
                            <View
                                key={i}
                                style={[
                                    styles.badgeCard,
                                    {
                                        backgroundColor: unlocked ? colors.accent + '15' : colors.surfaceSecondary,
                                        borderColor: unlocked ? colors.accent : colors.border,
                                    },
                                ]}
                            >
                                <Text style={[styles.badgeEmoji, { opacity: unlocked ? 1 : 0.3 }]}>
                                    {badge.emoji}
                                </Text>
                                <Text
                                    style={[
                                        styles.badgeName,
                                        { color: unlocked ? colors.text : colors.textSecondary },
                                    ]}
                                >
                                    {badge.nombre}
                                </Text>
                                <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
                                    {unlocked ? '¡Desbloqueada!' : badge.desc}
                                </Text>
                            </View>
                        );
                    })}
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 20, paddingTop: 60 },
    headerSection: { marginBottom: 24 },
    headerTitle: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
    headerSubtitle: { fontSize: 15 },
    retoCard: {
        borderRadius: 16,
        padding: 20,
        marginBottom: 12,
        borderWidth: 1,
    },
    retoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    retoEmoji: { fontSize: 36, marginRight: 12 },
    retoHeaderText: { flex: 1 },
    retoTitulo: { fontSize: 18, fontWeight: '700' },
    retoMeta: { fontSize: 13, fontWeight: '500', marginTop: 2 },
    completedBadge: { fontSize: 24 },
    retoDesc: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
    retoButton: {
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
    },
    retoButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    microcursoCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    microcursoEmoji: { fontSize: 32 },
    microcursoText: { flex: 1 },
    microcursoTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
    microcursoDesc: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
    microcursoArrow: { color: '#fff', fontSize: 22, fontWeight: '700' },
    badgesSection: { marginTop: 20, marginBottom: 40 },
    badgesTitle: { fontSize: 22, fontWeight: '800', marginBottom: 16 },
    badgesGrid: { gap: 10 },
    badgeCard: {
        borderRadius: 14,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        gap: 12,
    },
    badgeEmoji: { fontSize: 32 },
    badgeName: { fontSize: 15, fontWeight: '700', flex: 1 },
    badgeDesc: { fontSize: 12 },
});
