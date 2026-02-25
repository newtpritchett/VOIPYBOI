import { create } from 'zustand';
import { CallState } from '../types';

interface CallStoreState {
  callState: CallState;
  remoteUser: string | null;
  isMuted: boolean;
  isSpeaker: boolean;
  startTime: number | null;
  incomingSdp: string | null;

  setCallState: (state: CallState) => void;
  setRemoteUser: (user: string | null) => void;
  setMuted: (muted: boolean) => void;
  setSpeaker: (speaker: boolean) => void;
  setStartTime: (time: number | null) => void;
  setIncomingSdp: (sdp: string | null) => void;
  startCall: (remoteUser: string) => void;
  incomingCall: (from: string, sdp: string) => void;
  callConnected: () => void;
  endCall: () => void;
}

export const useCallStore = create<CallStoreState>((set) => ({
  callState: 'idle',
  remoteUser: null,
  isMuted: false,
  isSpeaker: false,
  startTime: null,
  incomingSdp: null,

  setCallState: (callState) => set({ callState }),
  setRemoteUser: (remoteUser) => set({ remoteUser }),
  setMuted: (isMuted) => set({ isMuted }),
  setSpeaker: (isSpeaker) => set({ isSpeaker }),
  setStartTime: (startTime) => set({ startTime }),
  setIncomingSdp: (incomingSdp) => set({ incomingSdp }),

  startCall: (remoteUser) =>
    set({
      callState: 'calling',
      remoteUser,
      isMuted: false,
      isSpeaker: false,
      startTime: null,
      incomingSdp: null,
    }),

  incomingCall: (from, sdp) =>
    set({
      callState: 'ringing',
      remoteUser: from,
      incomingSdp: sdp,
      isMuted: false,
      isSpeaker: false,
      startTime: null,
    }),

  callConnected: () =>
    set({
      callState: 'connected',
      startTime: Date.now(),
    }),

  endCall: () =>
    set({
      callState: 'idle',
      remoteUser: null,
      isMuted: false,
      isSpeaker: false,
      startTime: null,
      incomingSdp: null,
    }),
}));
