export type CallState = 'idle' | 'calling' | 'ringing' | 'connected' | 'ended';

export interface CallInfo {
  remoteUser: string;
  state: CallState;
  isMuted: boolean;
  isSpeaker: boolean;
  startTime: number | null;
}
