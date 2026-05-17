import { Audio, AudioListener, AudioLoader } from "three";
import type { SoundController, SoundControllerOptions, ThreeRuntime } from "./types";
import { addRuntimeCleanup } from "./cleanup";

export function attachSound(runtime: ThreeRuntime): void {
  const audioListener = new AudioListener();
  runtime.camera.add(audioListener);

  const audioLoader = new AudioLoader();
  const pendingAudioStarts = new Set<() => void>();
  const soundBuffers: Record<string, AudioBuffer> = {};

  const flushPendingAudioStarts = () => {
    const pending = [...pendingAudioStarts];
    pendingAudioStarts.clear();
    for (const start of pending) {
      start();
    }
  };

  const unlockAudioContext = () => {
    if (audioListener.context.state === "running") {
      flushPendingAudioStarts();
      return;
    }

    void audioListener.context.resume().then(() => {
      flushPendingAudioStarts();
    });
  };

  runtime.renderer.domElement.addEventListener("pointerdown", unlockAudioContext);
  const liveAudio = new Set<Audio>();

  runtime.world.assets.audioListener = audioListener;
  runtime.world.assets.soundBuffers = soundBuffers;
  runtime.world.assets.loadSoundAssets = async (urls: Record<string, string>) => {
    await Promise.all(
      Object.entries(urls).map(async ([name, url]) => {
        soundBuffers[name] = await audioLoader.loadAsync(url);
      }),
    );
  };

  runtime.world.assets.createSoundController = (
    soundName: string,
    options: SoundControllerOptions = {},
  ): SoundController => {
    const buffer = soundBuffers[soundName];
    if (!buffer) {
      throw new Error(`Unknown sound: ${soundName}`);
    }

    const audio = new Audio(audioListener);
    liveAudio.add(audio);
    audio.setBuffer(buffer);
    audio.setLoop(options.loop === true);
    audio.setVolume(Math.max(0, Math.min(1, options.volume ?? 1)));

    const initialSpeed = Math.max(
      0.01,
      (options.speed ?? 1) * Math.pow(2, (options.detune ?? 0) / 1200),
    );
    audio.setPlaybackRate?.(initialSpeed);

    const clampTime = (seconds: number) => {
      const duration = audio.buffer?.duration ?? 0;
      if (duration <= 0) return Math.max(0, seconds);
      return Math.max(0, Math.min(seconds, duration));
    };

    const controller: SoundController & {
      __paused: boolean;
      __speed: number;
      __offset: number;
      __startedAt: number;
      __currentTime(): number;
      __restartPlayback(): void;
    } = {
      audio,
      label: soundName,
      persisted: false,
      __paused: options.paused === true,
      __speed: initialSpeed,
      __offset: 0,
      __startedAt: 0,
      __currentTime() {
        if (controller.__paused || !audio.isPlaying) {
          return controller.__offset;
        }
        return clampTime(
          controller.__offset +
            (audio.context.currentTime - controller.__startedAt) * controller.__speed,
        );
      },
      __restartPlayback() {
        audio.stop?.();
        audio.offset = controller.__offset;
        const startPlayback = () => {
          audio.play();
          controller.__startedAt = audio.context.currentTime;
          controller.__paused = false;
        };

        if (audio.context.state !== "running") {
          pendingAudioStarts.add(startPlayback);
          return;
        }

        startPlayback();
      },
      get paused() {
        return controller.__paused;
      },
      set paused(value: boolean) {
        if (value === true) {
          controller.__offset = controller.__currentTime();
          audio.pause?.();
          controller.__paused = true;
        } else if (controller.__paused) {
          controller.__restartPlayback();
        }
      },
      get volume() {
        return audio.getVolume?.() ?? 1;
      },
      set volume(value: number) {
        audio.setVolume(Math.max(0, Math.min(1, value)));
      },
      get speed() {
        return controller.__speed;
      },
      set speed(value: number) {
        controller.__offset = controller.__currentTime();
        controller.__speed = Math.max(0.01, value);
        audio.setPlaybackRate?.(controller.__speed);
        if (!controller.__paused && audio.isPlaying) {
          controller.__restartPlayback();
        }
      },
      time() {
        return controller.__currentTime();
      },
      duration() {
        return audio.buffer?.duration ?? 0;
      },
      seek(seconds: number) {
        controller.__offset = clampTime(seconds);
        if (!controller.__paused && audio.isPlaying) {
          controller.__restartPlayback();
        }
      },
      setLabel(label: string, persist?: boolean) {
        controller.label = label;
        controller.persisted = persist === true;
      },
    };

    audio.onEnded = () => {
      if (audio.getLoop?.()) return;
      controller.__offset = 0;
      controller.__paused = true;
    };

    if (options.paused !== true) {
      controller.__restartPlayback();
    }

    return controller;
  };

  addRuntimeCleanup(runtime, () => {
    runtime.renderer.domElement.removeEventListener("pointerdown", unlockAudioContext);
    pendingAudioStarts.clear();
    for (const audio of liveAudio) {
      audio.stop?.();
      audio.disconnect?.();
    }
    liveAudio.clear();
    runtime.camera.remove(audioListener);
    runtime.world.assets.audioListener = undefined;
    runtime.world.assets.soundBuffers = undefined;
    runtime.world.assets.createSoundController = undefined;
    runtime.world.assets.loadSoundAssets = undefined;
  });
}
