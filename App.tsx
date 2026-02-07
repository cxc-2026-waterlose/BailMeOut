import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Button, ScrollView, SafeAreaView, TouchableOpacity, Alert, Image } from 'react-native';
import { useStore } from './app/store/useStore';
import { audioService } from './app/services/audioService';
import { elevenLabsService } from './app/services/elevenLabsService';
import { geminiService } from './app/services/geminiService';
import { FakeCallScreen } from './app/components/FakeCallScreen';
import { ELEVEN_LABS_API_KEY, GEMINI_API_KEY } from '@env';

export default function App() {
  const isRecording = useStore((state) => state.isRecording);
  const transcript = useStore((state) => state.transcript);
  const partialTranscript = useStore((state) => state.partialTranscript);
  const isFakeCallActive = useStore((state) => state.isFakeCallActive);
  const setSafeword = useStore((state) => state.setSafeword);
  const setPartialTranscript = useStore((state) => state.setPartialTranscript);
  const safeword = useStore((state) => state.safeword);
  const clearTranscript = useStore((state) => state.clearTranscript);
  const triggerContext = useStore((state) => state.triggerContext);
  const setTriggerContext = useStore((state) => state.setTriggerContext);
  const [showSettings, setShowSettings] = useState(true);

  const toggleRecording = async () => {
    if (isRecording) {
      await audioService.stopRecording();
      elevenLabsService.disconnect();
    } else {
      if (!ELEVEN_LABS_API_KEY || !GEMINI_API_KEY) {
        Alert.alert('Missing API Keys', 'Please check your .env file.', [{ text: 'OK' }]);
        return;
      }

      // Initialize services
      elevenLabsService.setApiKey(ELEVEN_LABS_API_KEY);
      elevenLabsService.connect();
      geminiService.initialize(GEMINI_API_KEY);

      await audioService.startRecording();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      {isFakeCallActive && <FakeCallScreen />}

      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Image
            source={require('./assets/logo_phone.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.title}>BailMeOut</Text>
            <Text style={styles.subtitle}>Safety Companion</Text>
          </View>
        </View>

        <View style={styles.statusContainer}>
          <View style={[styles.indicator, { backgroundColor: isRecording ? '#ff3b30' : '#34c759' }]} />
          <Text style={styles.statusText}>{isRecording ? 'Listening...' : 'Idle'}</Text>
        </View>

        {showSettings ? (
          <View style={styles.settingsContainer}>
            <Text style={styles.label}>Safeword</Text>
            <TextInput
              style={styles.input}
              value={safeword}
              onChangeText={setSafeword}
              placeholder="e.g. Help"
              placeholderTextColor="#8E8E93"
            />

            <Text style={styles.label}>Trigger Context</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              value={triggerContext}
              onChangeText={setTriggerContext}
              placeholder="e.g. uncomfortable situation, harassment"
              placeholderTextColor="#8E8E93"
              multiline
            />

            <TouchableOpacity onPress={() => setShowSettings(false)}>
              <Text style={styles.linkText}>Hide Settings</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.hiddenSettingsContainer}>
            <TouchableOpacity onPress={() => setShowSettings(true)}>
              <Text style={styles.linkText}>Show Settings</Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[styles.mainButton, { backgroundColor: isRecording ? '#ff3b30' : '#34c759' }]}
          onPress={toggleRecording}
        >
          <Text style={styles.mainButtonText}>{isRecording ? 'Stop Monitoring' : 'Start Monitoring'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.clearButton}
          onPress={() => { setPartialTranscript(''); clearTranscript(); }}
        >
          <Text style={styles.clearButtonText}>Clear Transcript</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHeader}>Live Transcript</Text>
        <ScrollView style={styles.transcriptContainer}>
          {partialTranscript ? (
            <Text style={styles.partialTranscriptText}>{partialTranscript}</Text>
          ) : null}
          {transcript.map((t, i) => (
            <Text key={i} style={styles.transcriptText}>{t}</Text>
          ))}
        </ScrollView>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0EAD6', // Mellow Rice/Eggshell background
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1C1C1E', // Dark text
  },
  subtitle: {
    fontSize: 16,
    color: '#48484A', // Secondary dark text
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  logo: {
    width: 50,
    height: 50,
    marginRight: 0,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    marginLeft: 15,
  },
  indicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statusText: {
    color: '#1C1C1E',
    fontSize: 18,
  },
  settingsContainer: {
    backgroundColor: '#E6DFCC', // Darker mellow cream
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  hiddenSettingsContainer: {
    backgroundColor: '#E6DFCC',
    padding: 5,
    borderRadius: 10,
    marginBottom: 20,
  },
  label: {
    color: '#48484A',
    marginBottom: 5,
    marginTop: 5,
  },
  input: {
    backgroundColor: '#DCD5C0', // Even darker cream for inputs
    color: '#1C1C1E',
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  linkText: {
    color: '#007AFF', // Blue for links/actions
    marginTop: 5,
    marginBottom: 5,
    textAlign: 'center',
  },
  mainButton: {
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  mainButtonText: {
    color: 'white', // White text on colored button
    fontSize: 20,
    fontWeight: 'bold',
  },
  clearButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#A19D90', // Mellow border
  },
  clearButtonText: {
    color: '#48484A',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionHeader: {
    color: '#1C1C1E',
    fontSize: 18,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  transcriptContainer: {
    flex: 1,
    backgroundColor: '#E6DFCC',
    borderRadius: 10,
    padding: 10,
  },
  transcriptText: {
    color: '#1C1C1E',
    marginBottom: 5,
  },
  partialTranscriptText: {
    color: '#007AFF',
    marginBottom: 8,
    fontStyle: 'italic',
  },
});
