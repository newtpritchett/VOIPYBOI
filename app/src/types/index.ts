export * from './signaling';
export * from './call';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Call: undefined;
  IncomingCall: { from: string };
};
