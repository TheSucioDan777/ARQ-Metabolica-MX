import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';

// Datos geográficos de simulación basados en el PDF del profesor
const MUNICIPIOS_SIMULADOS = [
    { id: 1, nombre: 'San Andrés Cholula', lat: 19.0535, lng: -98.2829, iarri: 0.37, riesgo: 'Medio' },
    { id: 2, nombre: 'San Pablo Xochimehuacan', lat: 19.0833, lng: -98.1833, iarri: 0.58, riesgo: 'Medio' },
    { id: 3, nombre: 'Cuautlancingo', lat: 19.0886, lng: -98.2589, iarri: 0.76, riesgo: 'Alto' },
    { id: 4, nombre: 'Puebla Centro', lat: 19.0414, lng: -98.2063, iarri: 0.25, riesgo: 'Bajo' }
];

export default function MapaScreen() {
    const colorScheme = useColorScheme() ?? 'light';
    const colors = Colors[colorScheme];
    const router = useRouter();
    const [selectedMuni, setSelectedMuni] = useState<typeof MUNICIPIOS_SIMULADOS[0] | null>(null);

    const getRiskColor = (riesgo: string) => {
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
                mapType="standard" 
            >
                {/* Capa obligatoria de OpenStreetMap solicitada en la rúbrica */}
                <UrlTile
                    urlTemplate="https://.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maximumZ={19}
                    flipY={false}
                />

                {/* Renderizado de Pines Metabólicos */}
                {MUNICIPIOS_SIMULADOS.map((muni) => (
                    <Marker
                        key={muni.id}
                        coordinate={{ latitude: muni.lat, longitude: muni.lng }}
                        onPress={() => setSelectedMuni(muni)}
                        pinColor={getRiskColor(muni.riesgo)}
                    />
                ))}
            </MapView>

            {/* Header Flotante */}
            <View style={[styles.floatingHeader, { backgroundColor: colors.surface }]}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Mapa Territorial</Text>
                <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                    Evaluación de Riesgo Metabólico
                </Text>
            </View>

            {/* Tarjeta Inferior de Detalles (Basada en el Wireframe) */}
            {selectedMuni && (
                <View style={[styles.bottomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.muniName, { color: colors.text }]}>{selectedMuni.nombre}</Text>
                        <Text style={[styles.iarriValue, { color: getRiskColor(selectedMuni.riesgo) }]}>
                            {selectedMuni.iarri}
                        </Text>
                    </View>
                    
                    <Text style={[styles.riskLabel, { color: colors.textSecondary }]}>
                        Nivel de Riesgo: <Text style={{ color: getRiskColor(selectedMuni.riesgo), fontWeight: '700' }}>{selectedMuni.riesgo}</Text>
                    </Text>

                    {/* Barra visual de riesgo (Bajo, Medio, Alto) */}
                    <View style={styles.riskBarContainer}>
                        <View style={[styles.riskSegment, { backgroundColor: '#10B981', opacity: selectedMuni.riesgo === 'Bajo' ? 1 : 0.3 }]} />
                        <View style={[styles.riskSegment, { backgroundColor: '#F59E0B', opacity: selectedMuni.riesgo === 'Medio' ? 1 : 0.3 }]} />
                        <View style={[styles.riskSegment, { backgroundColor: '#EF4444', opacity: selectedMuni.riesgo === 'Alto' ? 1 : 0.3 }]} />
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
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    muniName: { fontSize: 18, fontWeight: '700', flex: 1 },
    iarriValue: { fontSize: 24, fontWeight: '800' },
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