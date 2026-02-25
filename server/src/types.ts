// === Client → Server Messages ===

export interface RegisterMessage {
  type: 'register';
  username: string;
}

export interface CallOfferMessage {
  type: 'call-offer';
  target: string;
  sdp: string;
}

export interface CallAnswerMessage {
  type: 'call-answer';
  target: string;
  sdp: string;
}

export interface IceCandidateMessage {
  type: 'ice-candidate';
  target: string;
  candidate: string;
}

export interface CallRejectMessage {
  type: 'call-reject';
  target: string;
}

export interface CallHangupMessage {
  type: 'call-hangup';
  target: string;
}

export type ClientMessage =
  | RegisterMessage
  | CallOfferMessage
  | CallAnswerMessage
  | IceCandidateMessage
  | CallRejectMessage
  | CallHangupMessage;

// === Server → Client Messages ===

export interface RegisteredMessage {
  type: 'registered';
  username: string;
}

export interface RegisterErrorMessage {
  type: 'register-error';
  reason: string;
}

export interface UserListMessage {
  type: 'user-list';
  users: string[];
}

export interface IncomingCallMessage {
  type: 'incoming-call';
  from: string;
  sdp: string;
}

export interface CallAnsweredMessage {
  type: 'call-answered';
  from: string;
  sdp: string;
}

export interface IceCandidateRelayMessage {
  type: 'ice-candidate';
  from: string;
  candidate: string;
}

export interface CallRejectedMessage {
  type: 'call-rejected';
  from: string;
}

export interface CallEndedMessage {
  type: 'call-ended';
  from: string;
}

export type ServerMessage =
  | RegisteredMessage
  | RegisterErrorMessage
  | UserListMessage
  | IncomingCallMessage
  | CallAnsweredMessage
  | IceCandidateRelayMessage
  | CallRejectedMessage
  | CallEndedMessage;
