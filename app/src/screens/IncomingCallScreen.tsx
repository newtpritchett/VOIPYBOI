import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Vibration } from 'react-native';
import { useCallStore } from '../stores';
import { CallService } from '../services/CallService';

export function IncomingCallScreen() {
  const { remoteUser } = useCallStore();

  useEffect(() => {
    // Vibrate pattern: vibrate 500ms, pause 500ms, repeat
    const pattern = [0, 500, 500];
    Vibration.vibrate(pattern, true);
    return () => Vibration.cancel();
  }, []);

  const handleAnswer = () => {
    CallService.getInstance().answerCall();
  };

  const handleReject = () => {
    CallService.getInstance().rejectCall();
  };

  return (
    <View style={styles.container}>
      <View style={styles.info}>
        <Text style={styles.label}>Incoming Call</Text>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>
            {remoteUser?.[0]?.toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={styles.callerName}>{remoteUser || 'Unknown'}</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.rejectButton} onPress={handleReject}>
          <Text style={styles.actionIcon}>✕</Text>
          <Text style={styles.actionLabel}>Reject</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.answerButton} onPress={handleAnswer}>
          <Text style={styles.actionIcon}>✓</Text>
          <Text style={styles.actionLabel}>Answer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    justifyContent: 'space-between',
    paddingVertical: 80,
  },
  info: {
    alignItems: 'center',
    marginTop: 40,
  },
  label: {
    fontSize: 18,
    color: '#aaa',
    marginBottom: 30,
  },
  avatarLarge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarText: {
    color: '#fff',
    fontSize: 48,
    fontWeight: 'bold',
  },
  callerName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: 40,
  },
  rejectButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
  },
  answerButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4caf50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
  actionLabel: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
});
