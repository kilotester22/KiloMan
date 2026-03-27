'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { GameStatus, CompletionData, HudData } from './types';
import Particles from './Particles';

interface UIOverlayProps {
  gameState: GameStatus;
  jumpModifier: number;
  setJumpModifier: (val: number) => void;
  onRestart: () => void;
  completionData: CompletionData | null;
  hudData: HudData | null;
  bestTime: number | null;
}

/* ─── helpers ─── */

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s * 100) % 100);
  return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

/* ─── component ─── */

const UIOverlay: React.FC<UIOverlayProps> = ({
  gameState,
  jumpModifier,
  setJumpModifier,
  onRestart,
  completionData,
  hudData,
  bestTime,
}) => {
  /* animated "Press START" blink */
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setBlink((b) => !b), 600);
    return () => clearInterval(id);
  }, []);

  /* animated title offset for wave/bounce */
  const [titleOffset, setTitleOffset] = useState(0);
  useEffect(() => {
    let raf: number;
    let t = 0;
    const tick = () => {
      t += 0.04;
      setTitleOffset(Math.sin(t) * 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* animate text scale-in on win / loss */
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    if (gameState === 'won' || gameState === 'lost') {
      setShowResult(false);
      const id = setTimeout(() => setShowResult(true), 80);
      return () => clearTimeout(id);
    }
  }, [gameState]);

  /* per-letter wave offsets for title */
  const titleLetters = 'KILO MAN'.split('');

  /* score breakdown for win screen */
  const scoreBreakdown = useMemo(() => {
    if (!completionData) return null;
    const timeBonus = Math.max(0, 5000 - Math.floor(completionData.completionTime * 50));
    const completionBonus = 5000;
    const total = timeBonus + completionBonus;
    return { timeBonus, completionBonus, total };
  }, [completionData]);

  return (
    <>
      {/* ─── PARTICLE EFFECTS ─── */}
      <Particles type="confetti" active={gameState === 'won'} />
      <Particles type="debris" active={gameState === 'lost'} />

      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
        {/* ─── IN-GAME HUD ─── */}
        {gameState === 'playing' && hudData && (
          <div className="flex justify-between items-start p-3 gap-2 pointer-events-auto">
            {/* Left cluster: Timer + Score */}
            <div className="bg-black/60 border border-yellow-500/70 rounded-lg px-4 py-2 font-mono text-yellow-400 flex flex-col gap-1 min-w-[160px]">
              <div className="flex justify-between text-sm">
                <span className="text-yellow-500/70">TIME</span>
                <span>{formatTime(hudData.elapsedTime)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-yellow-500/70">SCORE</span>
                <span>{hudData.score.toLocaleString()}</span>
              </div>
            </div>

            {/* Center: Progress bar */}
            <div className="flex-1 max-w-xs mx-auto mt-1">
              <div className="bg-black/60 border border-yellow-500/70 rounded-full h-5 overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, hudData.progress * 100)}%`,
                    background:
                      'linear-gradient(90deg, #FFD700, #FFA500)',
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-white/80 font-bold">
                  {Math.floor(hudData.progress * 100)}%
                </span>
              </div>
            </div>

            {/* Right: Jump slider */}
            <div className="bg-black/60 border border-yellow-500/70 rounded-lg px-4 py-2 font-mono text-yellow-400 text-sm flex flex-col gap-1 min-w-[150px]">
              <label htmlFor="jump-slider" className="text-yellow-500/70 text-xs">
                JUMP {(jumpModifier * 100).toFixed(0)}%
              </label>
              <input
                id="jump-slider"
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={jumpModifier}
                onChange={(e) => setJumpModifier(parseFloat(e.target.value))}
                className="accent-yellow-500 w-full"
              />
            </div>
          </div>
        )}

        {/* ─── START SCREEN ─── */}
        {gameState === 'start' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
            {/* semi-transparent backdrop (game canvas draws the beach behind) */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/80" />

            <div className="relative z-10 text-center flex flex-col items-center gap-6 px-4">
              {/* Logo */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/KiloLogo.png"
                alt="Kilo Logo"
                className="w-28 h-28 sm:w-36 sm:h-36 drop-shadow-[0_0_20px_rgba(255,215,0,0.5)]"
              />

              {/* Animated Title */}
              <h1 className="flex gap-1 sm:gap-2" aria-label="KILO MAN">
                {titleLetters.map((ch, i) => (
                  <span
                    key={i}
                    className="text-5xl sm:text-7xl font-extrabold text-yellow-400 drop-shadow-[0_2px_8px_rgba(255,215,0,0.6)]"
                    style={{
                      transform: `translateY(${Math.sin((titleOffset / 6) * Math.PI + i * 0.5) * 8}px)`,
                      transition: 'transform 0.1s ease-out',
                    }}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </span>
                ))}
              </h1>

              {/* Pulsing "Press START" */}
              <button
                onClick={onRestart}
                className={`text-2xl sm:text-3xl font-bold font-mono py-4 px-10 rounded-lg border-2 border-yellow-500 bg-yellow-500/20 text-yellow-300 transition-all hover:bg-yellow-500 hover:text-black ${
                  blink ? 'opacity-100' : 'opacity-40'
                }`}
              >
                ▶ PRESS START
              </button>

              {/* Controls info */}
              <div className="bg-black/50 border border-yellow-500/40 rounded-lg px-6 py-3 font-mono text-sm text-yellow-200/80 flex flex-col gap-1">
                <p>🏄 Arrow Keys &mdash; Move</p>
                <p>🌊 Space &mdash; Jump</p>
                <p>🦀 Dodge the crabs, reach the treasure!</p>
              </div>

              {bestTime !== null && (
                <p className="text-yellow-500/70 font-mono text-sm">
                  🏆 Best Time: {formatTime(bestTime)}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ─── WIN / LOSS SCREEN ─── */}
        {(gameState === 'won' || gameState === 'lost') && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 pointer-events-auto z-20">
            <div
              className={`bg-black/90 border-2 rounded-xl p-8 text-center max-w-md transition-all duration-500 ${
                showResult ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
              } ${gameState === 'won' ? 'border-yellow-400' : 'border-red-500'}`}
            >
              <h2
                className={`text-5xl font-extrabold mb-4 ${
                  gameState === 'won' ? 'text-yellow-400' : 'text-red-500'
                }`}
              >
                {gameState === 'won' ? '🏆 MISSION COMPLETE' : '💀 GAME OVER'}
              </h2>

              {gameState === 'won' && scoreBreakdown && completionData && (
                <div className="mb-6 space-y-3">
                  <div className="bg-yellow-500/10 border border-yellow-500/50 rounded-lg p-4 font-mono text-left text-sm text-yellow-300 space-y-2">
                    <div className="flex justify-between">
                      <span>⏱ Time</span>
                      <span>{formatTime(completionData.completionTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>🕐 Time Bonus</span>
                      <span>{scoreBreakdown.timeBonus.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>✅ Completion</span>
                      <span>{scoreBreakdown.completionBonus.toLocaleString()}</span>
                    </div>
                    <hr className="border-yellow-500/30" />
                    <div className="flex justify-between text-lg text-yellow-400 font-bold">
                      <span>TOTAL</span>
                      <span>{scoreBreakdown.total.toLocaleString()}</span>
                    </div>
                  </div>

                  {bestTime !== null && (
                    <p className="text-yellow-500/60 font-mono text-xs">
                      🏆 Best Time: {formatTime(bestTime)}
                      {completionData.completionTime <= bestTime && (
                        <span className="text-green-400 ml-2">⭐ NEW RECORD!</span>
                      )}
                    </p>
                  )}
                </div>
              )}

              <p className="text-white/80 mb-6 font-mono text-sm">
                {gameState === 'won'
                  ? 'Excellent work, Kilo Man. The objective has been secured.'
                  : 'Kilo Man has fallen. The mission is compromised.'}
              </p>

              <button
                onClick={onRestart}
                className={`font-bold py-3 px-8 rounded-lg font-mono transition-colors text-lg ${
                  gameState === 'won'
                    ? 'bg-yellow-500 hover:bg-yellow-400 text-black'
                    : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                {gameState === 'won' ? 'PLAY AGAIN' : 'RETRY MISSION'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default UIOverlay;
