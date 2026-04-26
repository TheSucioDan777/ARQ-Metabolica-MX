import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { obtenerMunicipiosConCoordenadas } from '@/lib/iarri';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface MunicipioMapa {
    id: number;
    municipio: string;
    estado: string;
    iarri_calculado: number | null;
    nivel_riesgo: string | null;
    latitud: number | null;
    longitud: number | null;
}

export default function MapaWebScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const router = useRouter();
    const [municipios, setMunicipios] = useState<MunicipioMapa[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedMuni, setSelectedMuni] = useState<MunicipioMapa | null>(null);

    useEffect(() => {
        const cargarMunicipios = async () => {
            setLoading(true);
            try {
                const data = await obtenerMunicipiosConCoordenadas();
                setMunicipios(data as MunicipioMapa[]);
            } catch (e) {
                console.error('Error cargando municipios:', e);
            } finally {
                setLoading(false);
            }
        };
        cargarMunicipios();
    }, []);

    const getRiskColor = (riesgo: string | null) => {
        switch (riesgo) {
            case 'Bajo': return '#10B981'; // Verde
            case 'Medio': return '#F59E0B'; // Amarillo/Naranja
            case 'Alto': return '#EF4444'; // Rojo
            default: return '#6B7280';
        }
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={[styles.floatingHeader, { backgroundColor: colors.surface }]}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Mapa Territorial (Versión Web)</Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    {loading ? 'Cargando municipios...' : `${municipios.length} municipios · Selecciona uno de la lista`}
                </Text>
            </View>

            {/* Indicador de carga */}
            {loading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={colors.tint} />
                </View>
            )}

            {/* Lista de Municipios como reemplazo del mapa en Web */}
            <ScrollView contentContainerStyle={styles.listContainer}>
                {municipios.map((muni) => (
                    <TouchableOpacity
                        key={muni.id}
                        style={[
                            styles.listItem,
                            { 
                                backgroundColor: selectedMuni?.id === muni.id ? colors.tint + '15' : colors.surface,
                                borderColor: selectedMuni?.id === muni.id ? colors.tint : colors.border
                            }
                        ]}
                        onPress={() => setSelectedMuni(muni)}
                    >
                        <View style={[styles.riskDot, { backgroundColor: getRiskColor(muni.nivel_riesgo) }]} />
                        <View style={styles.listTextContainer}>
                            <Text style={[styles.listTitle, { color: colors.text }]}>{muni.municipio}</Text>
                            <Text style={[styles.listSubtitle, { color: colors.textSecondary }]}>{muni.estado}</Text>
                        </View>
                        <Text style={[styles.listIarri, { color: getRiskColor(muni.nivel_riesgo) }]}>
                            {muni.iarri_calculado?.toFixed(3) || '—'}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Tarjeta Inferior de Detalles */}
            {selectedMuni && (
                <View style={[styles.bottomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setSelectedMuni(null)}
                    >
                        <Text style={[styles.closeText, { color: colors.textSecondary }]}>✕</Text>
                    </TouchableOpacity>

                    <View style={styles.cardHeader}>
                        <Text style={[styles.muniName, { color: colors.text }]}>{selectedMuni.municipio}</Text>
                        <Text style={[styles.iarriValue, { color: getRiskColor(selectedMuni.nivel_riesgo) }]}>
                            {selectedMuni.iarri_calculado != null
                                ? Number(selectedMuni.iarri_calculado).toFixed(3)
                                : '—'}
                        </Text>
                    </View>
                    
                    <Text style={[styles.estadoText, { color: colors.textSecondary }]}>
                        {selectedMuni.estado}
                    </Text>

                    <Text style={[styles.riskLabel, { color: colors.textSecondary }]}>
                        Nivel de Riesgo: <Text style={{ color: getRiskColor(selectedMuni.nivel_riesgo), fontWeight: '700' }}>{selectedMuni.nivel_riesgo || 'Sin datos'}</Text>
                    </Text>

                    {/* Barra visual de riesgo (Bajo, Medio, Alto) */}
                    <View style={styles.riskBarContainer}>
                        <View style={[styles.riskSegment, { backgroundColor: '#10B981', opacity: selectedMuni.nivel_riesgo === 'Bajo' ? 1 : 0.3 }]} />
                        <View style={[styles.riskSegment, { backgroundColor: '#F59E0B', opacity: selectedMuni.nivel_riesgo === 'Medio' ? 1 : 0.3 }]} />
                        <View style={[styles.riskSegment, { backgroundColor: '#EF4444', opacity: selectedMuni.nivel_riesgo === 'Alto' ? 1 : 0.3 }]} />
                    </View>
                    <View style={styles.riskLabelsContainer}>
                        <Text style={styles.tinyLabel}>Bajo</Text>
                        <Text style={styles.tinyLabel}>Medio</Text>
                        <Text style={styles.tinyLabel}>Alto</Text>
                    </View>

                    <TouchableOpacity 
                        style={[styles.evaluateButton, { backgroundColor: '#0F4C3A' }]}
                        onPress={() => router.push('/')}
                    >
                        <Text style={styles.evaluateButtonText}>Ver Evaluación {'>'}</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    listContainer: {
        paddingTop: 120,
        paddingBottom: 250,
        paddingHorizontal: 20,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
    },
    riskDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 16,
    },
    listTextContainer: {
        flex: 1,
    },
    listTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    listSubtitle: {
        fontSize: 13,
        marginTop: 2,
    },
    listIarri: {
        fontSize: 16,
        fontWeight: '800',
    },
    floatingHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingTop: 50,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
        zIndex: 10,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    headerTitle: { fontSize: 20, fontWeight: '800' },
    headerSubtitle: { fontSize: 13, marginTop: 2 },
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.1)',
        zIndex: 20,
    },
    bottomCard: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        right: 20,
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 10,
        zIndex: 15,
    },
    closeButton: {
        position: 'absolute',
        top: 12,
        right: 16,
        zIndex: 1,
        padding: 4,
    },
    closeText: { fontSize: 18, fontWeight: '600' },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    muniName: { fontSize: 18, fontWeight: '700', flex: 1 },
    iarriValue: { fontSize: 24, fontWeight: '800' },
    estadoText: { fontSize: 13, marginBottom: 8 },
    riskLabel: { fontSize: 14, marginBottom: 16 },
    riskBarContainer: {
        flexDirection: 'row',
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        gap: 4,
        marginBottom: 8,
    },
    riskSegment: {
        flex: 1,
        borderRadius: 4,
    },
    riskLabelsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
        marginBottom: 20,
    },
    tinyLabel: {
        fontSize: 11,
        color: '#6B7280',
        fontWeight: '600',
    },
    evaluateButton: {
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    evaluateButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
});
