export type AudioChannelId = 'meditation' | 'listening' | 'audio_guide' | 'breathwork';

type InterruptHandler = () => void | Promise<void>;

const registeredChannels = new Map<AudioChannelId, InterruptHandler>();
let activeChannel: AudioChannelId | null = null;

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
    }
    if (activeChannel === channel) {
      activeChannel = null;
    }
  };
}

/**
 * Claim exclusive playback for `channel`, interrupting every other registered channel.
 */
export async function claimAudioChannel(channel: AudioChannelId): Promise<void> {
  activeChannel = channel;
  const tasks: Array<Promise<void>> = [];
  for (const [otherChannel, handler] of registeredChannels.entries()) {
    if (otherChannel === channel) continue;
    tasks.push(
      Promise.resolve()
        .then(() => handler())
        .catch(() => {})
    );
  }
  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

/**
 * Release active ownership when `channel` stops cleanly on its own.
 */
export function releaseAudioChannel(channel: AudioChannelId): void {
  if (activeChannel === channel) {
    activeChannel = null;
  }
}

export function getActiveAudioChannel(): AudioChannelId | null {
  return activeChannel;
}

export function resetAudioCoordinatorForTest(): void {
  registeredChannels.clear();
  activeChannel = null;
}
