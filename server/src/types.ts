export interface SpeakerConsent {
  adult: boolean;
  recording: boolean;
  research: boolean;
  cloning: boolean;
}

export interface Speaker {
  id: string;
  languages: string[];
  consent: SpeakerConsent;
  createdAt: Date | string;
}

export interface Clip {
  id: string;
  speakerId: string;
  promptId: string | null;
  durationMs: number | null;
  label: "real" | "ai";
  generator: string | null;
  createdAt: Date | string;
}

export interface Prompt {
  id: string;
  text: string;
}