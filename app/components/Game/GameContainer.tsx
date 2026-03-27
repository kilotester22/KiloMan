'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import GameCanvas, { GameCanvasHandle } from './GameCanvas';
import UIOverlay from './UIOverlay';
import TouchControls from './TouchControls';
import { useTouchControls } from './useTouchControls';
import { GameStatus, CompletionData, HudData } from './types';

const LEVEL_WIDTH = 7000;
const BEST_TIME_KEY = 'kiloman_best_time';

function loadBestTime(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(BEST_TIME_KEY);
  if (!raw) return null;
  const n = parseFloat(raw);
  return isNaN(n) ? null : n;
}

function saveBestTime(time: number) {
  const prev = loadBestTime();
  if (prev === null || time < prev) {
    localStorage.setItem(BEST_TIME_KEY, time.toFixed(3));
  }
}

const GameContainer: React.FC = () => {
  const [gameState, setGameState] = useState<GameStatus>('start');
  const [jumpModifier, setJumpModifier] = useState<number>(1.0);
  const [completionData, setCompletionData] = useState<CompletionData | null>(null);
  const [hudData, setHudData] = useState<HudData | null>(null);
  const [bestTime, setBestTime] = useState<number | null>(null);

  const startTimeRef = useRef<number>(0);
  const hudRaf = useRef<number>(0);

  const canvasHandle = useRef<GameCanvasHandle>(null);

  // Touch controls — wired to the same keysRef as the canvas
  const dummyKeysRef = useRef<{ [key: string]: boolean }>({});
  const activeKeysRef = canvasHandle.current?.keysRef ?? dummyKeysRef;
  const { isTouchDevice, press, release } = useTouchControls(activeKeysRef);

  // Load best time on mount
  useEffect(() => {
    setBestTime(loadBestTime());
  }, []);

  // Calculate points (same formula as before)
  const calculatePoints = useCallback((timeInSeconds: number): number => {
    const basePoints = 10000;
    const pointsPerSecond = 100;
    return Math.max(1000, basePoints - Math.floor(timeInSeconds * pointsPerSecond));
  }, []);

  // Track game start time & HUD loop
  useEffect(() => {
    if (gameState === 'playing') {
      startTimeRef.current = Date.now();
      setCompletionData(null);

      const tick = () => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const playerX = canvasHandle.current?.getPlayerX() ?? 0;
        setHudData({
          elapsedTime: elapsed,
          score: calculatePoints(elapsed),
          progress: Math.min(1, Math.max(0, playerX / LEVEL_WIDTH)),
        });
        hudRaf.current = requestAnimationFrame(tick);
      };
      hudRaf.current = requestAnimationFrame(tick);

      return () => cancelAnimationFrame(hudRaf.current);
    } else {
      setHudData(null);
    }
  }, [gameState, calculatePoints]);

  // Calculate completion data when game is won
  useEffect(() => {
    if (gameState === 'won' && startTimeRef.current > 0) {
      const completionTime = (Date.now() - startTimeRef.current) / 1000;
      const points = calculatePoints(completionTime);
      setCompletionData({ completionTime, points });
      saveBestTime(completionTime);
      setBestTime(loadBestTime());
    }
  }, [gameState, calculatePoints]);

  const handleRestart = () => {
    setGameState('playing');
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <GameCanvas
        ref={canvasHandle}
        gameState={gameState}
        setGameState={setGameState}
        jumpModifier={jumpModifier}
      />
      <UIOverlay
        gameState={gameState}
        jumpModifier={jumpModifier}
        setJumpModifier={setJumpModifier}
        onRestart={handleRestart}
        completionData={completionData}
        hudData={hudData}
        bestTime={bestTime}
      />
      <TouchControls
        visible={isTouchDevice && gameState === 'playing'}
        press={press}
        release={release}
      />
    </div>
  );
};

export default GameContainer;
