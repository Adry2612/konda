import type {
  ChangeEvent,
  KeyboardEvent,
  RefObject,
} from "react";

export type VideoPlayerState = {
  playing: boolean;
  muted: boolean;
  currentTime: number;
  duration: number;
  loading: boolean;
  error: boolean;
  fullscreen: boolean;
  settingsOpen: boolean;
  playbackRate: number;
  safeDuration: number;
  progress: number;
  controlsVisibility: string;
};

export type VideoPlayerActions = {
  togglePlay: () => void;
  toggleMute: () => void;
  toggleFullscreen: () => Promise<void>;
  toggleSettings: () => void;
  seekBy: (delta: number) => void;
  handleSeek: (event: ChangeEvent<HTMLInputElement>) => void;
  changeSpeed: (speed: number) => void;
  handleKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
};

export type VideoPlayerHandlers = {
  onCanPlay: () => void;
  onDurationChange: (duration: number) => void;
  onEnded: () => void;
  onError: () => void;
  onLoadedMetadata: (duration: number) => void;
  onPause: () => void;
  onPlay: () => void;
  onPlaying: () => void;
  onTimeUpdate: (currentTime: number) => void;
  onWaiting: () => void;
};

export type VideoPlayerResult = {
  state: VideoPlayerState;
  actions: VideoPlayerActions;
  handlers: VideoPlayerHandlers;
  wrapperRef: RefObject<HTMLDivElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
};
