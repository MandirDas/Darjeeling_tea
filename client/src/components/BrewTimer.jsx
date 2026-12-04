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

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function BrewTimer({
  brewTimeMin,
  brewTempC,
  gramsPerCup,
  isTimeRef = false,
  isTempRef = false,
  isGramsRef = false,
  naLabel = 'Not available',
}) {
  const defaultSeconds = useMemo(() => parseSteepSeconds(brewTimeMin), [brewTimeMin]);
  const [expanded, setExpanded] = useState(false);
  const [remaining, setRemaining] = useState(defaultSeconds ?? 0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    setRunning(false);
    setDone(false);
    setExpanded(false);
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

  const progress = defaultSeconds > 0 ? remaining / defaultSeconds : 0;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  function handleStartButton() {
    setExpanded(true);
    if (done || remaining === 0) {
      setRemaining(defaultSeconds);
      setDone(false);
    }
    setRunning(true);
  }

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

  if (!expanded) {
    return (
      <div className="brew-timer-cta">
        <button type="button" className="btn btn-primary btn-large" onClick={handleStartButton}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ marginRight: '0.45rem' }}
          >
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2.5" />
            <path d="M9 2h6" />
          </svg>
          Start Brew Timer ({formatClock(defaultSeconds)}){isTimeRef ? ' · Flush Guide' : ''}
        </button>
      </div>
    );
  }

  return (
    <div className="brew-timer-card">
      <div className="circular-timer-wrap">
        <svg className="circular-timer-svg" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r={RADIUS} className="timer-ring-bg" />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            className="timer-ring-progress"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="circular-timer-center">
          <strong className="timer-clock">{formatClock(remaining)}</strong>
          <span className="timer-sub">
            {isTimeRef ? 'guide · ' : 'of '}
            {formatClock(defaultSeconds)}
          </span>
        </div>
      </div>

      <div className="timer-meta-pills">
        <span className="timer-meta-pill">
          Temp: {isUnverified(brewTempC) ? naLabel : `${isTempRef ? '~' : ''}${brewTempC}°C${isTempRef ? ' (Est.)' : ''}`}
        </span>
        <span className="timer-meta-pill">
          Amount: {isUnverified(gramsPerCup) ? naLabel : `${isGramsRef ? '~' : ''}${gramsPerCup} g${isGramsRef ? ' (Est.)' : ''}`}
        </span>
      </div>

      <div className="timer-actions-grid">
        <button type="button" className="btn btn-primary" onClick={handleStartPause}>
          {running ? 'Pause' : done ? 'Restart' : 'Resume'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleReset}>
          Reset
        </button>
      </div>

      {done && (
        <p className="timer-done" role="status">
          Steep complete! Strain your tea leaves and enjoy.
        </p>
      )}
    </div>
  );
}
