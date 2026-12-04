import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export type NowPlayingCommandType = 'play' | 'pause' | 'toggle' | 'next' | 'previous';

interface GuowuNowPlayingNative {
  updateNowPlaying(
    title: string,
    artist: string,
    durationSec: number,
    elapsedSec: number,
    isPlaying: boolean
  ): Promise<boolean>;
  clearNowPlaying(): Promise<boolean>;
}

const nativeModule = NativeModules.GuowuNowPlaying as GuowuNowPlayingNative | undefined;

export async function updateNowPlayingInfo(params: {
  title: string;
  artist: string;
  durationSec: number;
  elapsedSec: number;
  isPlaying: boolean;
}): Promise<void> {
  if (Platform.OS !== 'ios' || !nativeModule?.updateNowPlaying) return;
  try {
    await nativeModule.updateNowPlaying(
      params.title,
      params.artist,
      params.durationSec,
      params.elapsedSec,
      params.isPlaying
    );
  } catch {
    // Ignore errors in simulator or unsupported environments
  }
}

export async function clearNowPlayingInfo(): Promise<void> {
  if (Platform.OS !== 'ios' || !nativeModule?.clearNowPlaying) return;
  try {
    await nativeModule.clearNowPlaying();
  } catch {
    // Ignore cleanup errors
  }
}

export function subscribeNowPlayingCommands(
  handler: (command: NowPlayingCommandType) => void
): () => void {
  if (Platform.OS !== 'ios' || !NativeModules.GuowuNowPlaying) {
    return () => {};
  }
  const emitter = new NativeEventEmitter(NativeModules.GuowuNowPlaying);
  const sub = emitter.addListener(
    'GuowuNowPlayingCommand',
    (event: { command?: NowPlayingCommandType }) => {
      if (event?.command) {
        handler(event.command);
      }
    }
  );
  return () => sub.remove();
}
