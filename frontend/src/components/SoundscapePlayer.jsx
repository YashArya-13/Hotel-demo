import React, { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, Sparkles, Wind, Droplets } from "lucide-react";

/**
 * Ultra-Luxury Ambient Soundscape Player
 * Uses Web Audio API synthesis for soothing natural stream & forest breeze white/pink noise.
 * Zero external audio downloads, instant playback, 100% offline-compatible.
 */
export default function SoundscapePlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [preset, setPreset] = useState("stream"); // "stream" | "breeze"
  const [volume, setVolume] = useState(0.3);
  const audioCtxRef = useRef(null);
  const gainNodeRef = useRef(null);
  const noiseSourceRef = useRef(null);
  const filterNodeRef = useRef(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  const startSound = (mode = preset) => {
    initAudio();
    const ctx = audioCtxRef.current;

    // Stop previous if active
    if (noiseSourceRef.current) {
      try {
        noiseSourceRef.current.stop();
        noiseSourceRef.current.disconnect();
      } catch (e) {}
    }

    // Generate 5-second buffer of soothing filtered pink noise (sounds like tranquil mountain river/breeze)
    const bufferSize = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    // Filter node for natural stream or mountain breeze tone
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(mode === "stream" ? 650 : 380, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    // Subtle LFO modulation to simulate flowing water pulses
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(mode === "stream" ? 0.35 : 0.15, ctx.currentTime);
    lfoGain.gain.setValueAtTime(mode === "stream" ? 180 : 100, ctx.currentTime);
    lfo.connect(filter.frequency);
    lfo.start();

    // Master volume gain
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);

    noiseSource.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    noiseSource.start();

    noiseSourceRef.current = noiseSource;
    gainNodeRef.current = gainNode;
    filterNodeRef.current = filter;
    setIsPlaying(true);
  };

  const stopSound = () => {
    if (noiseSourceRef.current) {
      try {
        noiseSourceRef.current.stop();
        noiseSourceRef.current.disconnect();
      } catch (e) {}
      noiseSourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const toggleSound = () => {
    if (isPlaying) {
      stopSound();
    } else {
      startSound(preset);
    }
  };

  const switchPreset = (newPreset) => {
    setPreset(newPreset);
    if (isPlaying) {
      startSound(newPreset);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (noiseSourceRef.current) {
        try {
          noiseSourceRef.current.stop();
          noiseSourceRef.current.disconnect();
        } catch (e) {}
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="luxury-soundscape-pill shadow-luxury">
      <div className="d-flex align-items-center gap-3">
        <button
          onClick={toggleSound}
          className={`sound-toggle-btn ${isPlaying ? "active" : ""}`}
          title={isPlaying ? "Mute Forest Ambience" : "Play Sanctuary Ambience"}
          aria-label="Toggle Sanctuary Soundscape"
        >
          {isPlaying ? (
            <div className="equalizer-bars">
              <span className="bar bar1"></span>
              <span className="bar bar2"></span>
              <span className="bar bar3"></span>
            </div>
          ) : (
            <VolumeX size={15} />
          )}
        </button>

        <div className="sound-info d-none d-sm-block">
          <div className="sound-title">
            <span>SOUNDS OF RAMNAGAR</span>
          </div>
          <div className="sound-presets d-flex gap-2 mt-1">
            <button
              className={`preset-btn ${preset === "stream" ? "active" : ""}`}
              onClick={() => switchPreset("stream")}
            >
              <Droplets size={11} className="me-1" />
              Kosi River
            </button>
            <button
              className={`preset-btn ${preset === "breeze" ? "active" : ""}`}
              onClick={() => switchPreset("breeze")}
            >
              <Wind size={11} className="me-1" />
              Sal Forest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
