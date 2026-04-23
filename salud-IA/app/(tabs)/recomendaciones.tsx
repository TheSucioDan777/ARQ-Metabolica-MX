import React, { useEffect, useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
} from 'react-native';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { calcularIARRI, type IARRIResult } from '@/lib/iarri';

interface RecomendacionItem {
    emoji: string;
    titulo: string;
    descripcion: string;
    categoria: string;
}

const RECOMENDACIONES: Record<string, RecomendacionItem[]> = {
    Bajo: [
        {
            emoji: '',
            titulo: 'Mantén tus espacios verdes',
            descripcion: 'Tu zona tiene buen acceso a áreas verdes. Aprovecha para caminar al menos 30 minutos diarios en parques cercanos.',
            categoria: 'Espacio Verde',
        },
        {
            emoji: '',
            titulo: 'Movilidad activa',
            descripcion: 'Considera usar bicicleta o caminar para trayectos cortos. Tu colonia tiene buena caminabilidad.',
            categoria: 'Movilidad',
        },
        {
            emoji: '',
            titulo: 'Alimentación local',
            descripcion: 'Busca mercados locales con opciones frescas y saludables para complementar tu buena zona.',
            categoria: 'Alimentación',
        },
    ],
    Medio: [
        {
            emoji: '',
            titulo: 'Busca equipamiento deportivo',
            descripcion: 'Tu zona tiene equipamiento limitado. Busca gimnasios al aire libre o crea rutinas con peso corporal en casa.',
            categoria: 'Ejercicio',
        },
        {
            emoji: '',
            titulo: 'Microhuerto en casa',
            descripcion: 'Crea un microhuerto con hierbas aromáticas y vegetales. Mejora tu alimentación y crea un espacio verde personal.',
            categoria: 'Alimentación',
        },
        {
            emoji: '',
            titulo: 'Rutas alternativas',
            descripcion: 'Identifica rutas peatonales más seguras y arboladas. Evita avenidas principales para caminar.',
            categoria: 'Movilidad',
        },
        {
            emoji: '',
            titulo: 'Ventilación cruzada',
            descripcion: 'Optimiza la ventilación de tu hogar abriendo ventanas opuestas. Reduce la dependencia del aire acondicionado.',
            categoria: 'Arquitectura',
        },
    ],
    Alto: [
        {
            emoji: '',
            titulo: 'Plan de acción urgente',
            descripcion: 'Tu zona tiene alto riesgo metabólico. Es importante que tomes medidas preventivas inmediatas.',
            categoria: 'General',
        },
        {
            emoji: '',
            titulo: 'Rediseño del espacio habitable',
            descripcion: 'Adapta tu hogar: crea zonas de ejercicio, mejora la iluminación natural y añade plantas purificadoras.',
            categoria: 'Arquitectura',
        },
        {
            emoji: '',
            titulo: 'Microhuerto comunitario',
            descripcion: 'Organiza con vecinos un huerto comunitario. Mejora el acceso a alimentos frescos y crea comunidad.',
            categoria: 'Alimentación',
        },
        {
            emoji: '',
            titulo: 'Rutas peatonales seguras',
            descripcion: 'Mapea las rutas más seguras y arboladas de tu colonia. Compártelas con la comunidad.',
            categoria: 'Movilidad',
        },
        {
            emoji: '',
            titulo: 'Intervención urbana',
            descripcion: 'Propón mejoras a tu municipio: bancas, sombra, señalización peatonal, equipamiento deportivo público.',
            categoria: 'Urbanismo',
        },
        {
            emoji: '',
            titulo: 'Actividad física adaptada',
            descripcion: 'Crea una rutina de ejercicio en casa. Usa escaleras, haz caminatas cortas frecuentes y estira cada hora.',
            categoria: 'Ejercicio',
        },
    ],
};

export default function RecomendacionesScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const { user } = useAuth();
    const [nivel, setNivel] = useState<string>('');

    useEffect(() => {
        const cargar = async () => {
            if (!user) return;
            const { data } = await supabase
                .from('perfiles_usuarios')
                .select('datos_territoriales(av, ic, ed, ear, im)')
                .eq('id', user.id)
                .single();
            if (data?.datos_territoriales) {
                const t = data.datos_territoriales as any;
                const result = calcularIARRI({
                    av: Number(t.av), ic: Number(t.ic), ed: Number(t.ed),
                    ear: Number(t.ear), im: Number(t.im),
                });
                setNivel(result.nivel);
            }
        };
        cargar();
    }, [user]);

    const recomendaciones = RECOMENDACIONES[nivel] || [];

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
                    Acciones personalizadas para tu territorio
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
                        <Text style={[styles.nivelText, {
                            color: nivel === 'Bajo' ? colors.riskLow :
                                nivel === 'Medio' ? colors.riskMedium :
                                    colors.riskHigh,
                        }]}>
                            Nivel de riesgo: {nivel}
                        </Text>
                        <Text style={[styles.nivelDesc, { color: colors.textSecondary }]}>
                            {nivel === 'Bajo' && 'Tu zona tiene condiciones favorables. Mantén hábitos saludables.'}
                            {nivel === 'Medio' && 'Tu zona requiere atención. Sigue estas recomendaciones.'}
                            {nivel === 'Alto' && 'Tu zona necesita intervención. Estas acciones son prioritarias.'}
                        </Text>
                    </View>

                    {recomendaciones.map((rec, i) => (
                        <View
                            key={i}
                            style={[styles.recCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                        >
                            <View style={styles.recHeader}>
                                <Text style={styles.recEmoji}>{rec.emoji}</Text>
                                <View style={styles.recHeaderText}>
                                    <Text style={[styles.recTitulo, { color: colors.text }]}>{rec.titulo}</Text>
                                    <View style={[styles.categoryTag, { backgroundColor: getCategoryColor(rec.categoria) + '20' }]}>
                                        <Text style={[styles.categoryText, { color: getCategoryColor(rec.categoria) }]}>
                                            {rec.categoria}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <Text style={[styles.recDesc, { color: colors.textSecondary }]}>
                                {rec.descripcion}
                            </Text>
                        </View>
                    ))}
                </>
            ) : (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={styles.emptyEmoji}></Text>
                    <Text style={[styles.emptyTitle, { color: colors.text }]}>
                        Sin datos territoriales
                    </Text>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        Cuando tu perfil esté asociado a un municipio, recibirás recomendaciones personalizadas.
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
    nivelText: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
    nivelDesc: { fontSize: 13, lineHeight: 18 },
    recCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
    },
    recHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    recEmoji: { fontSize: 32, marginRight: 12 },
    recHeaderText: { flex: 1 },
    recTitulo: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
    categoryTag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    categoryText: { fontSize: 11, fontWeight: '700' },
    recDesc: { fontSize: 14, lineHeight: 20 },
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
