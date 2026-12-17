import { GoogleGenAI, InteractionWebRTCTransport } from '@google/genai';
import { createRollingCaptions } from '../domain/rollingCaptions.js';
import { createCharacterMotionController } from '../domain/characterMotion.js';

/**
 * Real gemini-live-duplex-1 WebRTC client.
 * - Requests interaction-scoped authToken from /api/live-token (AI Studio server secret or BYOK header)
 * - Connects via InteractionWebRTCTransport (AEC + NS + AGC + 1 FPS optional camera)
 * - Drives 3-state viseme lip-sync from real remote audio RMS via Web Audio AnalyserNode
 * - Processes overlapping Rolling Captions events on the DataChannel
 * - Handles iOS Safari safe camera swap (track.stop() -> getUserMedia -> replaceTrack)
 */
export async function requestLiveToken({
  tier,
  memory,
  voice = 'Fola',
  thinkingLevel = 'low',
  byokApiKey = null,
  tokenEndpoint = '/api/live-token',
}) {
  const headers = { 'Content-Type': 'application/json' };
  if (byokApiKey) headers['x-gemini-api-key'] = byokApiKey;

  const res = await fetch(tokenEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ tier, memory, voice, thinkingLevel }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || `HTTP_${res.status}`);
    err.code = data.error || `HTTP_${res.status}`;
    throw err;
  }
  return data;
}

export async function startDuplexLiveCall({
  tier,
  memory,
  audioElement,
  videoElement = null,
  byokApiKey = null,
  enableCamera = true,
  facingMode = 'user',
  reducedMotion = false,
  onCaptionsChange = () => {},
  onMotionChange = () => {},
  onStatusChange = () => {},
  onError = () => {},
}) {
  onStatusChange('connecting');
  const { interactionId, authToken } = await requestLiveToken({ tier, memory, byokApiKey });

  const mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: enableCamera
      ? { facingMode, width: 640, height: 360, frameRate: 1 }
      : false,
  });

  if (videoElement && enableCamera) {
    videoElement.srcObject = mediaStream;
  }

  const clientAi = new GoogleGenAI({ apiKey: authToken, apiVersion: 'v1beta' });
  const transport = new InteractionWebRTCTransport({ mediaStream, audioElement });
  const session = await clientAi.interactions.connect(
    interactionId,
    { transport, api_version: 'v1beta' },
    { timeout_ms: 30_000 },
  );

  const captions = createRollingCaptions();
  const motionCtrl = createCharacterMotionController({ reducedMotion });

  // Live audio RMS -> 3-state viseme lip-sync loop
  let audioCtx = null;
  let rafId = null;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx && audioElement?.srcObject) {
      audioCtx = new Ctx();
      const source = audioCtx.createMediaStreamSource(audioElement.srcObject);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      const pump = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i += 1) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / buf.length);
        onMotionChange(motionCtrl.updateAudioRms(rms));
        rafId = requestAnimationFrame(pump);
      };
      rafId = requestAnimationFrame(pump);
    }
  } catch (_) {
    // Non-fatal: fallback to caption-driven animation
  }

  let closed = false;
  onStatusChange('connected');

  (async () => {
    try {
      for await (const event of session.receive()) {
        if (closed) break;
        if (event.event_type === 'error') {
          onError(event.error);
          continue;
        }
        if (event.event_type === 'interaction.requires_reconnection') {
          onStatusChange('reconnecting');
          continue;
        }
        if (
          event.event_type === 'output.transcript.start' ||
          event.event_type === 'output.transcript.delta' ||
          event.event_type === 'output.transcript.stop'
        ) {
          const rows = captions.handleEvent(event);
          onCaptionsChange(rows);
        }
      }
    } catch (err) {
      if (!closed) onError(err);
    }
  })();

  return {
    interactionId,
    mediaStream,
    setMuted(muted) {
      session.transport.setAudioEnabled(!muted);
    },
    async switchCamera(nextFacingMode, targetVideoEl = null) {
      // iOS Safari requirement: stop old video track before acquiring opposite camera
      const oldVideoTracks = mediaStream.getVideoTracks();
      oldVideoTracks.forEach((t) => {
        t.stop();
        mediaStream.removeTrack(t);
      });
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacingMode, width: 640, height: 360, frameRate: 1 },
        audio: false,
      });
      const newTrack = nextStream.getVideoTracks()[0];
      if (newTrack) {
        mediaStream.addTrack(newTrack);
        const pc = session.transport?.peerConnection;
        if (pc) {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) await sender.replaceTrack(newTrack);
        }
        if (targetVideoEl) targetVideoEl.srcObject = mediaStream;
      }
      return mediaStream;
    },
    async stop() {
      closed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (audioCtx) {
        try { await audioCtx.close(); } catch (_) {}
      }
      try {
        await session.complete();
      } catch (_) {}
      mediaStream.getTracks().forEach((t) => t.stop());
      onStatusChange('disconnected');
    },
  };
}
