export type AudioChannelId = 'meditation' | 'listening' | 'audio_guide' | 'breathwork' | 'hunger_rescue';

type InterruptHandler = () => void | Promise<void>;

const registeredChannels = new Map<AudioChannelId, InterruptHandler>();
let activeChannel: AudioChannelId | null = null;
let claimGeneration = 0;

/**
 * Register a cleanup/stop callback for an audio-playing screen or modal.
 * When another channel claims focus via claimAudioChannel(), this callback runs
 * so two audio sources (e.g., Meditation and Listening) never overlap.
 */
export function registerAudioChannel(
  channel: AudioChannelId,
  onInterrupt: InterruptHandler
): () => void {
  registeredChannels.set(channel, onInterrupt);
  return () => {
    if (registeredChannels.get(channel) === onInterrupt) {
      registeredChannels.delete(channel);
      if (activeChannel === channel) {
        activeChannel = null;
      }
    }
  };
}

/**
 * Claim exclusive playback for `channel`, interrupting every other registered channel.
 * Returns `false` if another channel claimed focus while awaiting interruption cleanup.
 */
export async function claimAudioChannel(
  channel: AudioChannelId,
  interruptTimeoutMs = 2500
): Promise<boolean> {
  const myGen = ++claimGeneration;
  activeChannel = channel;
  const tasks: Array<Promise<void>> = [];
  for (const [otherChannel, handler] of Array.from(registeredChannels.entries())) {
    if (otherChannel === channel) continue;
    tasks.push(
      Promise.resolve()
        .then(() => handler())
        .catch(() => {})
    );
  }
  if (tasks.length > 0) {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const boundedMs =
        Number.isFinite(interruptTimeoutMs) && interruptTimeoutMs > 0
          ? interruptTimeoutMs
          : 2500;
      await Promise.race([
        Promise.allSettled(tasks),
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, boundedMs);
        }),
      ]);
    } finally {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }
  }
  return activeChannel === channel && claimGeneration === myGen;
}

/**
 * Release active ownership when `channel` stops cleanly on its own.
 */
export function releaseAudioChannel(
  channel: AudioChannelId,
  expectedGeneration?: number
): void {
  if (activeChannel !== channel) return;
  if (
    typeof expectedGeneration === 'number' &&
    Number.isFinite(expectedGeneration) &&
    expectedGeneration !== claimGeneration
  ) {
    return;
  }
  activeChannel = null;
}

export function getActiveAudioChannel(): AudioChannelId | null {
  return activeChannel;
}

export function getAudioClaimGeneration(): number {
  return claimGeneration;
}

export function resetAudioCoordinatorForTest(): void {
  registeredChannels.clear();
  activeChannel = null;
  claimGeneration = 0;
}
