import type { ModelMessage, ToolSet } from "ai";

export interface LlmTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface LlmGenerateRequest {
  system?: string;
  messages: ModelMessage[];
  tools?: ToolSet;
  maxSteps?: number;
  timeoutMs?: number;
  maxRetries?: number;
  abortSignal?: AbortSignal;
}

export interface LlmGenerateResult {
  text: string;
  usage: LlmTokenUsage;
  finishReason: string;
  provider: string;
  model: string;
}

export interface LlmProvider {
  readonly providerName: string;
  readonly modelName: string;
  generate(request: LlmGenerateRequest): Promise<LlmGenerateResult>;
  stream(request: LlmGenerateRequest): ReturnType<typeof import("ai").streamText>;
}

export interface SttTranscribeOptions {
  language?: "en" | "hi" | "mr" | "auto";
  filename?: string;
  mimetype?: string;
  timeoutMs?: number;
}

export interface SttTranscribeResult {
  transcript: string;
  detectedLanguage: string;
  confidence?: number;
  provider: string;
  model: string;
}

export interface SttProvider {
  readonly providerName: string;
  readonly modelName: string;
  transcribe(audioBuffer: Buffer, options?: SttTranscribeOptions): Promise<SttTranscribeResult>;
}

export interface TtsSynthesizeOptions {
  language: "en" | "hi" | "mr";
  voice?: string;
  timeoutMs?: number;
}

export interface TtsSynthesizeResult {
  audioBuffer: Buffer;
  audioFormat: "mp3";
  language: string;
  voice: string;
  provider: string;
}

export interface TtsProvider {
  readonly providerName: string;
  synthesize(text: string, options: TtsSynthesizeOptions): Promise<TtsSynthesizeResult>;
}
