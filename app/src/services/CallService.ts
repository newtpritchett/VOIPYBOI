import { Platform } from 'react-native';
import { WebSocketService } from './WebSocketService';
import { WebRTCService } from './WebRTCService';
import { useAuthStore } from '../stores/authStore';
import { useUsersStore } from '../stores/usersStore';
import { useCallStore } from '../stores/callStore';
import { ServerMessage } from '../types';
import InCallManager from 'react-native-incall-manager';

const SERVER_URL = Platform.select({
  ios: 'ws://localhost:3000',
  android: 'ws://10.0.2.2:3000',
  default: 'ws://localhost:3000',
});

const CALL_TIMEOUT = 30_000;

export class CallService {
  private static instance: CallService;
  private wsService = WebSocketService.getInstance();
  private webrtcService: WebRTCService | null = null;
  private unsubscribeMessage: (() => void) | null = null;
  private unsubscribeDisconnect: (() => void) | null = null;
  private callTimeoutTimer: ReturnType<typeof setTimeout> | null = null;

  static getInstance(): CallService {
    if (!CallService.instance) {
      CallService.instance = new CallService();
    }
    return CallService.instance;
  }

  async connect(username: string): Promise<void> {
    // Set up message handler
    this.unsubscribeMessage = this.wsService.onMessage(
      this.handleServerMessage.bind(this),
    );
    this.unsubscribeDisconnect = this.wsService.onDisconnect(() => {
      useAuthStore.getState().setConnected(false);
    });

    await this.wsService.connect(SERVER_URL!);

    // Register with server
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Registration timed out'));
      }, 10_000);

      const unsub = this.wsService.onMessage((msg) => {
        if (msg.type === 'registered') {
          clearTimeout(timeout);
          unsub();
          useAuthStore.getState().setUsername(msg.username);
          useAuthStore.getState().setConnected(true);
          resolve();
        } else if (msg.type === 'register-error') {
          clearTimeout(timeout);
          unsub();
          useAuthStore.getState().setError(msg.reason);
          reject(new Error(msg.reason));
        }
      });

      this.wsService.send({ type: 'register', username });
    });
  }

  disconnect(): void {
    this.cleanup();
    this.wsService.disconnect();
    useAuthStore.getState().logout();
    useUsersStore.getState().setOnlineUsers([]);
    useCallStore.getState().endCall();
  }

  async startCall(target: string): Promise<void> {
    const callStore = useCallStore.getState();
    if (callStore.callState !== 'idle') return;

    callStore.startCall(target);

    try {
      this.webrtcService = new WebRTCService();
      this.setupWebRTCCallbacks(target);
      await this.webrtcService.initialize();

      const sdp = await this.webrtcService.createOffer();
      this.wsService.send({ type: 'call-offer', target, sdp });

      InCallManager.start({ media: 'audio' });

      // Start call timeout
      this.callTimeoutTimer = setTimeout(() => {
        const state = useCallStore.getState();
        if (state.callState === 'calling') {
          this.hangup();
        }
      }, CALL_TIMEOUT);
    } catch (error) {
      console.error('[CallService] Failed to start call:', error);
      callStore.endCall();
      this.webrtcService?.destroy();
      this.webrtcService = null;
    }
  }

  async answerCall(): Promise<void> {
    const callStore = useCallStore.getState();
    if (callStore.callState !== 'ringing' || !callStore.incomingSdp) return;

    const remoteUser = callStore.remoteUser!;

    try {
      this.webrtcService = new WebRTCService();
      this.setupWebRTCCallbacks(remoteUser);
      await this.webrtcService.initialize();

      const answerSdp = await this.webrtcService.handleOffer(callStore.incomingSdp);
      this.wsService.send({
        type: 'call-answer',
        target: remoteUser,
        sdp: answerSdp,
      });

      callStore.callConnected();
      InCallManager.start({ media: 'audio' });
      InCallManager.stopRingtone();
    } catch (error) {
      console.error('[CallService] Failed to answer call:', error);
      callStore.endCall();
      this.webrtcService?.destroy();
      this.webrtcService = null;
    }
  }

  rejectCall(): void {
    const callStore = useCallStore.getState();
    if (callStore.callState !== 'ringing') return;

    this.wsService.send({
      type: 'call-reject',
      target: callStore.remoteUser!,
    });

    InCallManager.stopRingtone();
    callStore.endCall();
  }

  hangup(): void {
    const callStore = useCallStore.getState();
    if (callStore.callState === 'idle') return;

    if (callStore.remoteUser) {
      this.wsService.send({
        type: 'call-hangup',
        target: callStore.remoteUser,
      });
    }

    this.clearCallTimeout();
    InCallManager.stop();
    this.webrtcService?.destroy();
    this.webrtcService = null;
    callStore.endCall();
  }

  toggleMute(): void {
    const callStore = useCallStore.getState();
    const newMuted = !callStore.isMuted;
    callStore.setMuted(newMuted);
    this.webrtcService?.setMute(newMuted);
  }

  toggleSpeaker(): void {
    const callStore = useCallStore.getState();
    const newSpeaker = !callStore.isSpeaker;
    callStore.setSpeaker(newSpeaker);
    InCallManager.setSpeakerphoneOn(newSpeaker);
  }

  private setupWebRTCCallbacks(target: string): void {
    if (!this.webrtcService) return;

    this.webrtcService.setOnIceCandidate((candidate) => {
      this.wsService.send({
        type: 'ice-candidate',
        target,
        candidate,
      });
    });

    this.webrtcService.setOnConnectionStateChange((state) => {
      console.log('[CallService] WebRTC connection state:', state);
      if (state === 'connected') {
        this.clearCallTimeout();
        const callStore = useCallStore.getState();
        if (callStore.callState === 'calling') {
          callStore.callConnected();
        }
      } else if (state === 'disconnected' || state === 'failed') {
        this.hangup();
      }
    });
  }

  private handleServerMessage(message: ServerMessage): void {
    switch (message.type) {
      case 'user-list':
        useUsersStore.getState().setOnlineUsers(message.users);
        break;

      case 'incoming-call':
        this.handleIncomingCall(message.from, message.sdp);
        break;

      case 'call-answered':
        this.handleCallAnswered(message.sdp);
        break;

      case 'ice-candidate':
        this.handleRemoteIceCandidate(message.candidate);
        break;

      case 'call-rejected':
        this.handleCallRejected();
        break;

      case 'call-ended':
        this.handleCallEnded();
        break;
    }
  }

  private handleIncomingCall(from: string, sdp: string): void {
    const callStore = useCallStore.getState();
    if (callStore.callState !== 'idle') {
      // Already in a call, auto-reject
      this.wsService.send({ type: 'call-reject', target: from });
      return;
    }

    callStore.incomingCall(from, sdp);
    InCallManager.startRingtone('_DEFAULT_', [1000, 500], 'playback', 30);

    // Auto-reject after timeout
    this.callTimeoutTimer = setTimeout(() => {
      const state = useCallStore.getState();
      if (state.callState === 'ringing') {
        this.rejectCall();
      }
    }, CALL_TIMEOUT);
  }

  private async handleCallAnswered(sdp: string): Promise<void> {
    const callStore = useCallStore.getState();
    if (callStore.callState !== 'calling') return;

    try {
      await this.webrtcService?.handleAnswer(sdp);
      this.clearCallTimeout();
      callStore.callConnected();
    } catch (error) {
      console.error('[CallService] Failed to handle answer:', error);
      this.hangup();
    }
  }

  private async handleRemoteIceCandidate(candidate: string): Promise<void> {
    try {
      await this.webrtcService?.addIceCandidate(candidate);
    } catch (error) {
      console.error('[CallService] Failed to add ICE candidate:', error);
    }
  }

  private handleCallRejected(): void {
    this.clearCallTimeout();
    InCallManager.stop();
    this.webrtcService?.destroy();
    this.webrtcService = null;
    useCallStore.getState().endCall();
  }

  private handleCallEnded(): void {
    this.clearCallTimeout();
    InCallManager.stop();
    InCallManager.stopRingtone();
    this.webrtcService?.destroy();
    this.webrtcService = null;
    useCallStore.getState().endCall();
  }

  private clearCallTimeout(): void {
    if (this.callTimeoutTimer) {
      clearTimeout(this.callTimeoutTimer);
      this.callTimeoutTimer = null;
    }
  }

  private cleanup(): void {
    this.clearCallTimeout();
    this.unsubscribeMessage?.();
    this.unsubscribeDisconnect?.();
    this.unsubscribeMessage = null;
    this.unsubscribeDisconnect = null;
  }
}
