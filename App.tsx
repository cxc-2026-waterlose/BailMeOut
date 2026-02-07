import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Button, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { useStore } from './app/store/useStore';
import { audioService } from './app/services/audioService';
import { elevenLabsService } from './app/services/elevenLabsService';
import { geminiService } from './app/services/geminiService';
import { FakeCallScreen } from './app/components/FakeCallScreen';

export default function App() {
  const { isRecording, transcript, isFakeCallActive, setSafeword, safeword } = useStore();
  const [elevenLabsKey, setElevenLabsKey] = useState(process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY || '');
  const [geminiKey, setGeminiKey] = useState(process.env.EXPO_PUBLIC_GEMINI_API_KEY || '');
  const [showSettings, setShowSettings] = useState(true);

  const toggleRecording = async () => {
    if (isRecording) {
      await audioService.stopRecording();
      elevenLabsService.disconnect();
    } else {
      if (!elevenLabsKey || !geminiKey) {
        alert('Please enter API Keys first');
        return;
      }

      // Initialize services
      elevenLabsService.setApiKey(elevenLabsKey);
      elevenLabsService.connect();
      geminiService.initialize(geminiKey);

      await audioService.startRecording();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {isFakeCallActive && <FakeCallScreen />}

      <View style={styles.content}>
        <Text style={styles.title}>BailMeOut</Text>
        <Text style={styles.subtitle}>Safety Companion</Text>

        <View style={styles.statusContainer}>
          <View style={[styles.indicator, { backgroundColor: isRecording ? '#ff3b30' : '#34c759' }]} />
          <Text style={styles.statusText}>{isRecording ? 'Listening...' : 'Idle'}</Text>
        </View>

        {showSettings ? (
          <View style={styles.settingsContainer}>
            <Text style={styles.label}>ElevenLabs API Key</Text>
            <TextInput
              style={styles.input}
              value={elevenLabsKey}
              onChangeText={setElevenLabsKey}
              placeholder="Enter Key"
              placeholderTextColor="#666"
              secureTextEntry
            />

            <Text style={styles.label}>Gemini API Key</Text>
            <TextInput
              style={styles.input}
              value={geminiKey}
              onChangeText={setGeminiKey}
              placeholder="Enter Key"
              placeholderTextColor="#666"
              secureTextEntry
            />

            <Text style={styles.label}>Safeword</Text>
            <TextInput
              style={styles.input}
              value={safeword}
              onChangeText={setSafeword}
              placeholder="e.g. Help"
              placeholderTextColor="#666"
            />

            <TouchableOpacity onPress={() => setShowSettings(false)}>
              <Text style={styles.linkText}>Hide Settings</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setShowSettings(true)}>
            <Text style={styles.linkText}>Show Settings</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.mainButton, { backgroundColor: isRecording ? '#ff3b30' : '#34c759' }]}
          onPress={toggleRecording}
        >
          <Text style={styles.mainButtonText}>{isRecording ? 'Stop Monitoring' : 'Start Monitoring'}</Text>
        </TouchableOpacity>

        <Text style={styles.sectionHeader}>Live Transcript</Text>
        <ScrollView style={styles.transcriptContainer}>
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
    backgroundColor: '#121212',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginBottom: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  indicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statusText: {
    color: 'white',
    fontSize: 18,
  },
  settingsContainer: {
    backgroundColor: '#1e1e1e',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  label: {
    color: '#aaa',
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#333',
    color: 'white',
    padding: 10,
    borderRadius: 5,
  },
  linkText: {
    color: '#0a84ff',
    marginTop: 15,
    textAlign: 'center',
  },
  mainButton: {
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  mainButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  sectionHeader: {
    color: 'white',
    fontSize: 18,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  transcriptContainer: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    borderRadius: 10,
    padding: 10,
  },
  transcriptText: {
    color: '#eee',
    marginBottom: 5,
  }
});
