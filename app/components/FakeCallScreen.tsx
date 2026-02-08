import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Audio } from 'expo-av';
import { useStore } from '../store/useStore';
import { audioService } from '../services/audioService';
import { elevenLabsService } from '../services/elevenLabsService';

const { width } = Dimensions.get('window');

export const FakeCallScreen = () => {
    const { setFakeCallActive, setIsRecording } = useStore();
    const [callStatus, setCallStatus] = useState<'incoming' | 'connected'>('incoming');

    useEffect(() => {
        let soundObject: Audio.Sound | null = null;

        async function playSound() {
            try {
                const { sound } = await Audio.Sound.createAsync(
                    require('../../assets/cellphone_vibrate.mp3'),
                    { shouldPlay: true, isLooping: true }
                );
                soundObject = sound;
            } catch (error) {
                console.error('Error playing sound', error);
            }
        }

        if (callStatus === 'incoming') {
            playSound();
        }

        return () => {
            if (soundObject) {
                soundObject.stopAsync();
                soundObject.unloadAsync();
            }
        };
    }, [callStatus]);

    const handleAccept = () => {
        setCallStatus('connected');
    };

    const handleDecline = async () => {
        setFakeCallActive(false);
        setCallStatus('incoming');

        // Stop monitoring
        await audioService.stopRecording();
        elevenLabsService.disconnect();
        setIsRecording(false);
    };

    if (callStatus === 'connected') {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.callerName}>Mom</Text>
                    <Text style={styles.callStatus}>00:05</Text>
                </View>
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.endCallButton} onPress={handleDecline}>
                        <Text style={styles.iconText}>End</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.callerSub}>Incoming Call</Text>
                <Text style={styles.callerName}>Mom</Text>
            </View>

            <View style={styles.actionContainer}>
                <TouchableOpacity style={styles.declineButton} onPress={handleDecline}>
                    <Text style={styles.buttonText}>Decline</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.acceptButton} onPress={handleAccept}>
                    <Text style={styles.buttonText}>Accept</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#0f1c2e', // Dark blue-ish black
        justifyContent: 'space-between',
        paddingVertical: 80,
        paddingHorizontal: 40,
        zIndex: 9999,
    },
    header: {
        alignItems: 'center',
        marginTop: 40,
    },
    callerSub: {
        color: '#rgba(255,255,255,0.7)',
        fontSize: 20,
        marginBottom: 10,
    },
    callerName: {
        color: 'white',
        fontSize: 42,
        fontWeight: 'bold',
    },
    callStatus: {
        color: 'white',
        fontSize: 20,
        marginTop: 10,
    },
    actionContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 40,
    },
    declineButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#ff3b30',
        justifyContent: 'center',
        alignItems: 'center',
    },
    acceptButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#34c759',
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    endCallButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#ff3b30',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconText: {
        color: 'white',
        fontWeight: 'bold',
    }
});
