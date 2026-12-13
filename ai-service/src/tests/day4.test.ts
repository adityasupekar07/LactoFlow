import assert from "node:assert/strict";
import http from "node:http";
import { resetEnvCacheForTest } from "../config/env.js";
import { GroqWhisperSttProvider } from "../providers/stt/groq.provider.js";
import { GoogleCloudTtsProvider } from "../providers/tts/google.provider.js";
import { createApp } from "../server.js";
import { formatTextForSpeech } from "../services/chat.service.js";
import { getAudioForTenant, storeAudioForTenant } from "../services/speech.service.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/smart_dairy?schema=ai_assistant";
process.env.APP_SECURITY_API_KEY = "test-api-key-at-least-16-chars";
process.env.AI_INTERNAL_TOKEN_SECRET = "test-internal-hmac-secret-at-least-32-chars-long";
process.env.GROQ_API_KEY = "dummy-groq-key";
process.env.GOOGLE_TTS_API_KEY = "dummy-google-tts-key";
process.env.STT_MODEL = "whisper-large-v3-turbo";
resetEnvCacheForTest();

const mockMp3Bytes = Buffer.from("ID3\x03\x00\x00mock-mp3-audio");

const mockProviderServer = http.createServer(async (req, res) => {
  if (req.url?.startsWith("/groq/transcriptions")) {
    assert.equal(req.headers.authorization, "Bearer dummy-groq-key");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        text: "आजचे दूध संकलन किती आहे?",
        language: "mr",
        confidence: 0.96,
      })
    );
    return;
  }

  if (req.url?.startsWith("/google/synthesize")) {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    assert.equal(body.voice.languageCode, "hi-IN");
    assert.equal(body.audioConfig.audioEncoding, "MP3");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ audioContent: mockMp3Bytes.toString("base64") }));
    return;
  }

  res.writeHead(404);
  res.end();
});

await new Promise<void>((resolve) => mockProviderServer.listen(0, "127.0.0.1", resolve));
const mockAddr = mockProviderServer.address();
assert.ok(mockAddr && typeof mockAddr === "object");

const app = createApp();
const appServer = app.listen(0);
const appAddr = appServer.address();
assert.ok(appAddr && typeof appAddr === "object");

try {
  // 1. Groq Whisper STT provider test
  const stt = new GroqWhisperSttProvider(
    "whisper-large-v3-turbo",
    `http://127.0.0.1:${mockAddr.port}/groq/transcriptions`
  );
  const sttResult = await stt.transcribe(Buffer.from("RIFF\x24\x00\x00\x00WAVE"), {
    language: "mr",
    filename: "test.wav",
    mimetype: "audio/wav",
  });
  assert.equal(sttResult.transcript, "आजचे दूध संकलन किती आहे?");
  assert.equal(sttResult.detectedLanguage, "mr");
  assert.equal(sttResult.provider, "groq");

  // 2. Google Cloud TTS provider test
  const tts = new GoogleCloudTtsProvider(`http://127.0.0.1:${mockAddr.port}/google/synthesize`);
  const ttsResult = await tts.synthesize("आज का दूध संग्रह 120 लीटर है।", { language: "hi" });
  assert.equal(ttsResult.audioFormat, "mp3");
  assert.equal(ttsResult.audioBuffer.toString("utf8"), mockMp3Bytes.toString("utf8"));

  // 3. Tenant-isolated audio cache + HTTP streaming test
  const audioId = "audio-test-123";
  await storeAudioForTenant("dairy-1", audioId, mockMp3Bytes);

  const fetched = await getAudioForTenant("dairy-1", audioId);
  assert.equal(fetched.length, mockMp3Bytes.length);

  await assert.rejects(
    () => getAudioForTenant("dairy-2", audioId),
    (err: any) => err?.statusCode === 404 && err?.code === "AUDIO_NOT_FOUND"
  );

  const baseUrl = `http://127.0.0.1:${appAddr.port}`;
  const audioOk = await fetch(`${baseUrl}/api/assistant/speech/audio/${audioId}`, {
    headers: {
      "X-API-KEY": process.env.APP_SECURITY_API_KEY!,
      "X-DAIRY-ID": "dairy-1",
    },
  });
  assert.equal(audioOk.status, 200);
  assert.equal(audioOk.headers.get("content-type"), "audio/mpeg");
  assert.equal(Buffer.from(await audioOk.arrayBuffer()).length, mockMp3Bytes.length);

  const audioForbiddenTenant = await fetch(`${baseUrl}/api/assistant/speech/audio/${audioId}`, {
    headers: {
      "X-API-KEY": process.env.APP_SECURITY_API_KEY!,
      "X-DAIRY-ID": "dairy-2",
    },
  });
  assert.equal(audioForbiddenTenant.status, 404);

  // 4. Input validation on /voice and /speech
  const missingAudioRes = await fetch(`${baseUrl}/api/assistant/voice`, {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.APP_SECURITY_API_KEY!,
      "X-DAIRY-ID": "dairy-1",
    },
  });
  assert.equal(missingAudioRes.status, 400);

  const emptySpeechRes = await fetch(`${baseUrl}/api/assistant/speech`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": process.env.APP_SECURITY_API_KEY!,
      "X-DAIRY-ID": "dairy-1",
    },
    body: JSON.stringify({ text: "   " }),
  });
  assert.equal(emptySpeechRes.status, 400);

  // 5. Speech summary formatter strips mobile/parentheticals/trailing zeros
  const spokenSummary = formatTextForSpeech(
    "Here are the collection details for Farmer #1 (Name: ad) for today (2026-12-13):\nToday's Collection Quantity: 0.000 Litres\nMobile: 8987798797\nPending: ₹4,354.20"
  );
  assert.ok(!spokenSummary.includes("8987798797"), "Should strip mobile number from speech");
  assert.ok(!spokenSummary.includes("0.000"), "Should simplify 0.000 to 0");
  assert.ok(spokenSummary.includes("4,354.20 rupees"), "Should format rupee amount naturally");

  console.log("✅ ai-service Day 4 tests passed all assertions");
} finally {
  mockProviderServer.close();
  appServer.close();
}
