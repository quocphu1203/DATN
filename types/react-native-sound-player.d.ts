declare module 'react-native-sound-player' {
  export type SoundPlayerEvent =
    | 'FinishedLoading'
    | 'FinishedLoadingURL'
    | 'FinishedLoadingFile'
    | 'FinishedPlaying'
    | 'Progress';

  export type EventHandler = (data: any) => void;

  type Subscription = { remove: () => void };

  const SoundPlayer: {
    play: () => void;
    pause: () => void;
    stop: () => void;
    seek: (time: number) => void;
    loadUrl: (url: string) => Promise<void> | void;
    addEventListener: (
      event: SoundPlayerEvent,
      handler: EventHandler,
    ) => Subscription;
  };

  export default SoundPlayer;
}
