import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useCallStore } from '../stores';
import { CallService } from '../services/CallService';

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export function CallScreen() {
  const { callState, remoteUser, isMuted, isSpeaker, startTime } = useCallStore();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (callState !== 'connected' || !startTime) {
      setElapsed(0);
      return;
    }
    const interval = setInterval(() => {
      setElapsed(Date.now() - startTime);
    }, 1000);
    return () => clearInterval(interval);
  }, [callState, startTime]);

  const handleToggleMute = () => {
    CallService.getInstance().toggleMute();
  };

  const handleToggleSpeaker = () => {
    CallService.getInstance().toggleSpeaker();
  };

  const handleHangup = () => {
    CallService.getInstance().hangup();
  };

  const getStatusText = () => {
    switch (callState) {
      case 'calling':
        return 'Calling...';
      case 'connected':
        return formatDuration(elapsed);
      case 'ended':
        return 'Call Ended';
      default:
        return '';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.info}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>
            {remoteUser?.[0]?.toUpperCase() || '?'}
          </Text>
        </View>
        <Text style={styles.remoteName}>{remoteUser || 'Unknown'}</Text>
        <Text style={styles.status}>{getStatusText()}</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, isMuted && styles.controlActive]}
          onPress={handleToggleMute}>
          <Text style={styles.controlIcon}>{isMuted ? '🔇' : '🎤'}</Text>
          <Text style={styles.controlLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.hangupButton]}
          onPress={handleHangup}>
          <Text style={styles.controlIcon}>📵</Text>
          <Text style={styles.controlLabel}>Hang Up</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, isSpeaker && styles.controlActive]}
          onPress={handleToggleSpeaker}>
          <Text style={styles.controlIcon}>{isSpeaker ? '🔊' : '🔈'}</Text>
          <Text style={styles.controlLabel}>Speaker</Text>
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
    paddingVertical: 60,
  },
  info: {
    alignItems: 'center',
    marginTop: 60,
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarText: {
    color: '#fff',
    fontSize: 40,
    fontWeight: 'bold',
  },
  remoteName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  status: {
    fontSize: 18,
    color: '#aaa',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  controlButton: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#16213e',
    minWidth: 80,
  },
  controlActive: {
    backgroundColor: '#0f3460',
    borderWidth: 2,
    borderColor: '#e94560',
  },
  hangupButton: {
    backgroundColor: '#e94560',
  },
  controlIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  controlLabel: {
    color: '#fff',
    fontSize: 12,
  },
});
