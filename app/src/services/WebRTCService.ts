import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  mediaDevices,
  MediaStream,
} from 'react-native-webrtc';

const ICE_SERVERS = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

type IceCandidateCallback = (candidate: string) => void;

export class WebRTCService {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private onIceCandidate: IceCandidateCallback | null = null;
  private onConnectionStateChange: ((state: string) => void) | null = null;
  private pendingCandidates: RTCIceCandidate[] = [];
  private hasRemoteDescription = false;

  setOnIceCandidate(callback: IceCandidateCallback): void {
    this.onIceCandidate = callback;
  }

  setOnConnectionStateChange(callback: (state: string) => void): void {
    this.onConnectionStateChange = callback;
  }

  async initialize(): Promise<void> {
    this.hasRemoteDescription = false;
    this.pendingCandidates = [];

    // Get local audio stream
    this.localStream = await mediaDevices.getUserMedia({
      audio: true,
      video: false,
    }) as MediaStream;

    // Create peer connection
    this.pc = new RTCPeerConnection(ICE_SERVERS);

    // Add local tracks to peer connection
    this.localStream.getTracks().forEach((track) => {
      if (this.pc && this.localStream) {
        this.pc.addTrack(track, this.localStream);
      }
    });

    // Handle ICE candidates
    (this.pc as any).onicecandidate = (event: any) => {
      if (event.candidate && this.onIceCandidate) {
        this.onIceCandidate(JSON.stringify(event.candidate));
      }
    };

    // Handle connection state changes
    (this.pc as any).onconnectionstatechange = () => {
      if (this.pc && this.onConnectionStateChange) {
        this.onConnectionStateChange(this.pc.connectionState);
      }
    };
  }

  async createOffer(): Promise<string> {
    if (!this.pc) throw new Error('PeerConnection not initialized');

    const offer = await this.pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: false,
    } as any);
    await this.pc.setLocalDescription(offer);
    return JSON.stringify(offer);
  }

  async handleOffer(sdp: string): Promise<string> {
    if (!this.pc) throw new Error('PeerConnection not initialized');

    const offer = new RTCSessionDescription(JSON.parse(sdp));
    await this.pc.setRemoteDescription(offer);
    this.hasRemoteDescription = true;

    // Flush pending candidates
    for (const candidate of this.pendingCandidates) {
      await this.pc.addIceCandidate(candidate);
    }
    this.pendingCandidates = [];

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return JSON.stringify(answer);
  }

  async handleAnswer(sdp: string): Promise<void> {
    if (!this.pc) throw new Error('PeerConnection not initialized');

    const answer = new RTCSessionDescription(JSON.parse(sdp));
    await this.pc.setRemoteDescription(answer);
    this.hasRemoteDescription = true;

    // Flush pending candidates
    for (const candidate of this.pendingCandidates) {
      await this.pc.addIceCandidate(candidate);
    }
    this.pendingCandidates = [];
  }

  async addIceCandidate(candidateStr: string): Promise<void> {
    const candidate = new RTCIceCandidate(JSON.parse(candidateStr));

    if (this.pc && this.hasRemoteDescription) {
      await this.pc.addIceCandidate(candidate);
    } else {
      // Queue candidate until remote description is set
      this.pendingCandidates.push(candidate);
    }
  }

  setMute(muted: boolean): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
  }

  destroy(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    this.hasRemoteDescription = false;
    this.pendingCandidates = [];
    this.onIceCandidate = null;
    this.onConnectionStateChange = null;
  }
}
