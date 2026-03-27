'use client';

import React, { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  life: number;
  maxLife: number;
}

interface ParticlesProps {
  type: 'confetti' | 'debris';
  active: boolean;
}

const CONFETTI_COLORS = [
  '#FFD700', '#FF6347', '#00CED1', '#FF69B4', '#7CFC00',
  '#FF8C00', '#BA55D3', '#00FF7F', '#FF1493', '#1E90FF',
];

const DEBRIS_COLORS = [
  '#8B4513', '#A0522D', '#654321', '#D2691E', '#4B0082',
  '#2F2F2F', '#555555',
];

function createParticle(type: 'confetti' | 'debris', width: number, height: number): Particle {
  const colors = type === 'confetti' ? CONFETTI_COLORS : DEBRIS_COLORS;
  if (type === 'confetti') {
    return {
      x: Math.random() * width,
      y: -10 - Math.random() * 100,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 2 + 1,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10,
      life: 0,
      maxLife: 200 + Math.random() * 100,
    };
  }
  // debris: falls from above with more weight
  return {
    x: Math.random() * width,
    y: -10 - Math.random() * 60,
    vx: (Math.random() - 0.5) * 2,
    vy: Math.random() * 3 + 2,
    size: Math.random() * 6 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 8,
    life: 0,
    maxLife: 150 + Math.random() * 80,
  };
}

const Particles: React.FC<ParticlesProps> = ({ type, active }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animRef = useRef<number>(0);
  const [dims, setDims] = useState({ w: 800, h: 600 });

  useEffect(() => {
    const update = () => {
      setDims({ w: window.innerWidth, h: window.innerHeight });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (!active) {
      particlesRef.current = [];
      return;
    }

    // Seed initial particles
    const initial: Particle[] = [];
    const count = type === 'confetti' ? 80 : 50;
    for (let i = 0; i < count; i++) {
      initial.push(createParticle(type, dims.w, dims.h));
    }
    particlesRef.current = initial;

    let spawnCounter = 0;

    const tick = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, dims.w, dims.h);

      // Spawn new particles over time
      spawnCounter++;
      if (spawnCounter % 3 === 0 && particlesRef.current.length < 150) {
        particlesRef.current.push(createParticle(type, dims.w, dims.h));
      }

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life++;
        if (p.life > p.maxLife) return false;

        p.x += p.vx;
        p.y += p.vy;
        if (type === 'confetti') {
          p.vx += (Math.random() - 0.5) * 0.3; // drift
          p.vy += 0.02; // gentle gravity
        } else {
          p.vy += 0.08; // heavier gravity for debris
        }
        p.rotation += p.rotationSpeed;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;

        if (type === 'confetti') {
          // rectangles for confetti
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          // irregular shapes for debris
          ctx.beginPath();
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 3);
          ctx.lineTo(-p.size / 2, p.size / 2);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
        return true;
      });

      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [active, type, dims.w, dims.h]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      width={dims.w}
      height={dims.h}
      className="absolute inset-0 pointer-events-none z-10"
    />
  );
};

export default Particles;
