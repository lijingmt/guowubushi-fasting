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
  const safeDuration =
    Number.isFinite(params.durationSec) && params.durationSec > 0 ? params.durationSec : 0;
  const rawElapsed =
    Number.isFinite(params.elapsedSec) && params.elapsedSec >= 0 ? params.elapsedSec : 0;
  const safeElapsed = safeDuration > 0 ? Math.min(safeDuration, rawElapsed) : rawElapsed;
  try {
    await nativeModule.updateNowPlaying(
      String(params.title || '').trim(),
      String(params.artist || '').trim(),
      safeDuration,
      safeElapsed,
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
  try {
    const emitter = new NativeEventEmitter(NativeModules.GuowuNowPlaying);
    const sub = emitter.addListener(
      'GuowuNowPlayingCommand',
      (event: { command?: NowPlayingCommandType }) => {
        if (event?.command) {
          try { handler(event.command); } catch {}
        }
      }
    );
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}
