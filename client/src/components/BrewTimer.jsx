import { useEffect, useMemo, useRef, useState } from 'react';
import { isUnverified } from '../utils/format.js';

function parseSteepSeconds(brewTimeMin) {
  if (isUnverified(brewTimeMin)) return null;
  if (typeof brewTimeMin === 'number' && Number.isFinite(brewTimeMin) && brewTimeMin > 0) {
    return Math.round(brewTimeMin * 60);
  }
  const str = String(brewTimeMin).trim();
  const rangeMatch = str.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
  if (rangeMatch) {
    const low = Number(rangeMatch[1]);
    const high = Number(rangeMatch[2]);
    if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
      return Math.round(((low + high) / 2) * 60);
    }
  }
  const single = Number(str);
  if (Number.isFinite(single) && single > 0) {
    return Math.round(single * 60);
  }
  return null;
}

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playGentleChime() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([180, 90, 180]);
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.6);
    });
  } catch {
    // Ignore audio/vibration restrictions
  }
}

export default function BrewTimer({ brewTimeMin }) {
  const defaultSeconds = useMemo(() => parseSteepSeconds(brewTimeMin), [brewTimeMin]);
  const [remaining, setRemaining] = useState(defaultSeconds ?? 0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setRunning(false);
    setDone(false);
    setRemaining(defaultSeconds ?? 0);
  }, [defaultSeconds]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          setDone(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  if (!defaultSeconds) return null;

  function handleStartPause() {
    if (done) {
      setRemaining(defaultSeconds);
      setDone(false);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  }

  function handleReset() {
    setRunning(false);
    setDone(false);
    setRemaining(defaultSeconds);
  }

  return (
    <div className="brew-timer">
      <div className="timer-top">
        <div>
          <span className="field-label">Steep Timer</span>
          <strong className="timer-clock">{formatClock(remaining)}</strong>
        </div>
        <div className="timer-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleStartPause}>
            {running ? 'Pause' : done ? 'Restart' : 'Start'}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>
      {done && (
        <p className="timer-done" role="status">
          Steep complete! Strain your tea leaves and enjoy.
        </p>
      )}
    </div>
  );
}
