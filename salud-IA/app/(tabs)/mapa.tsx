import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { obtenerMunicipiosConCoordenadas } from '@/lib/iarri';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';

interface MunicipioMapa {
    id: number;
    municipio: string;
    estado: string;
    iarri_calculado: number | null;
    nivel_riesgo: string | null;
    latitud: number | null;
    longitud: number | null;
}

export default function MapaScreen() {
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
            {/* Contenedor del Mapa a Pantalla Completa */}
            <MapView
                style={styles.map}
                initialRegion={{
                    latitude: 19.05,
                    longitude: -98.22,
                    latitudeDelta: 0.15,
                    longitudeDelta: 0.15,
                }}
                // Ocultar elementos nativos para que prevalezca OpenStreetMap
                showsBuildings={false}
                showsIndoors={false}
                mapType="none" 
            >
                {/* Capa obligatoria de OpenStreetMap solicitada en la rúbrica */}
                <UrlTile
                    urlTemplate="https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"
                    maximumZ={19}
                    flipY={false}
                />

                {/* Renderizado dinámico de Pines Metabólicos desde Supabase */}
                {municipios.map((muni) => (
                    muni.latitud && muni.longitud ? (
                        <Marker
                            key={muni.id}
                            coordinate={{ latitude: muni.latitud, longitude: muni.longitud }}
                            onPress={() => setSelectedMuni(muni)}
                            pinColor={getRiskColor(muni.nivel_riesgo)}
                        />
                    ) : null
                ))}
            </MapView>

            {/* Header Flotante */}
            <View style={[styles.floatingHeader, { backgroundColor: colors.surface }]}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Mapa Territorial</Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    {loading ? 'Cargando municipios...' : `${municipios.length} municipios · Datos de Supabase`}
                </Text>
            </View>

            {/* Indicador de carga */}
            {loading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color={colors.tint} />
                </View>
            )}

            {/* Leyenda de colores */}
            <View style={[styles.legendContainer, { backgroundColor: colors.surface }]}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Bajo</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Medio</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                    <Text style={[styles.legendText, { color: colors.textSecondary }]}>Alto</Text>
                </View>
            </View>

            {/* Tarjeta Inferior de Detalles (Basada en el Wireframe) */}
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

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    map: {
        width: width,
        height: height,
    },
    floatingHeader: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        padding: 16,
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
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
    },
    legendContainer: {
        position: 'absolute',
        top: 120,
        right: 20,
        flexDirection: 'column',
        padding: 10,
        borderRadius: 12,
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 11, fontWeight: '600' },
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