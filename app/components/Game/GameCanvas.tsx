import React, { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { GameStatus, PlayerState, GameConfig, LevelEntity, MonsterState } from './types';
import { LEVEL_1 } from './levelData';

interface GameCanvasProps {
  gameState: GameStatus;
  setGameState: (status: GameStatus) => void;
  jumpModifier: number;
}

export interface GameCanvasHandle {
  keysRef: React.MutableRefObject<{ [key: string]: boolean }>;
  getPlayerX: () => number;
}

const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  ({ gameState, setGameState, jumpModifier }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>(0);
    const frameCountRef = useRef<number>(0);
    const [dimensions, setDimensions] = React.useState({ width: 800, height: 600 });

    useEffect(() => {
      const handleResize = () => {
        setDimensions({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      };
      handleResize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Game Constants
    const CONFIG: GameConfig = {
      gravity: 0.6,
      friction: 0.85,
      moveSpeed: 0.8,
      maxSpeed: 8.0,
      baseJumpForce: -14,
      levelWidth: 7000,
    };

    // Mutable Game State
    const playerRef = useRef<PlayerState>({
      x: 50,
      y: 350,
      vx: 0,
      vy: 0,
      width: 30,
      height: 50,
      isGrounded: false,
      facing: 1,
      frame: 0,
    });

    const cameraRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const monstersRef = useRef<MonsterState[]>([]);
    const keysRef = useRef<{ [key: string]: boolean }>({});
    const logoRef = useRef<HTMLImageElement | null>(null);

    // Expose keysRef + player position to parent
    useImperativeHandle(
      ref,
      () => ({
        keysRef,
        getPlayerX: () => playerRef.current.x,
      }),
      []
    );

    // Load Logo
    useEffect(() => {
      const img = new Image();
      img.src = '/KiloLogo.png';
      img.onload = () => {
        logoRef.current = img;
      };
    }, []);

    // Initialize Input Listeners
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        keysRef.current[e.code] = true;
        if (
          ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
            e.code
          )
        ) {
          e.preventDefault();
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        keysRef.current[e.code] = false;
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
      };
    }, []);

    // Reset Game State
    useEffect(() => {
      if (gameState === 'playing') {
        const startPos = LEVEL_1.find((e) => e.type === 'start');
        playerRef.current = {
          x: startPos ? startPos.x : 50,
          y: startPos ? startPos.y : 350,
          vx: 0,
          vy: 0,
          width: 30,
          height: 50,
          isGrounded: false,
          facing: 1,
          frame: 0,
        };
        cameraRef.current = { x: 0, y: 0 };

        // Initialize Monsters
        monstersRef.current = LEVEL_1.filter((e) => e.type === 'monster').map(
          (m) => ({
            id: m.id,
            x: m.x,
            y: m.y,
            w: m.w,
            h: m.h,
            vx: m.speed || 2,
            patrolStart: m.patrolStart || m.x - 100,
            patrolEnd: m.patrolEnd || m.x + 100,
            speed: m.speed || 2,
          })
        );
      }
    }, [gameState]);

    // --- RENDERING HELPERS ---

    const drawBackground = (
      ctx: CanvasRenderingContext2D,
      cameraX: number,
      cameraY: number
    ) => {
      const w = ctx.canvas.width;
      const h = ctx.canvas.height;

      // Sky Gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, '#87CEEB');
      gradient.addColorStop(0.7, '#B0E0E6');
      gradient.addColorStop(1, '#F0E68C');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Sun
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(w - 150, 100, 60, 0, Math.PI * 2);
      ctx.fill();

      // Sun rays
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(
          w - 150 + Math.cos(angle) * 70,
          100 + Math.sin(angle) * 70
        );
        ctx.lineTo(
          w - 150 + Math.cos(angle) * 100,
          100 + Math.sin(angle) * 100
        );
        ctx.stroke();
      }

      // Clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      const cloudPositions = [
        { x: 200 - cameraX * 0.05, y: 80 },
        { x: 500 - cameraX * 0.08, y: 120 },
        { x: 800 - cameraX * 0.06, y: 60 },
      ];

      cloudPositions.forEach((cloud) => {
        const cloudX = cloud.x % (w + 200);
        ctx.beginPath();
        ctx.arc(cloudX, cloud.y, 30, 0, Math.PI * 2);
        ctx.arc(cloudX + 25, cloud.y, 35, 0, Math.PI * 2);
        ctx.arc(cloudX + 50, cloud.y, 30, 0, Math.PI * 2);
        ctx.fill();
      });

      // Kilo Logo Background
      if (logoRef.current) {
        const logo = logoRef.current;
        const scale = 1.5;
        const scaledW = logo.width * scale;
        const scaledH = logo.height * scale;

        const parallaxX = cameraX * 0.05;
        const parallaxY = cameraY * 0.05;

        const x = w / 2 - scaledW / 2 - parallaxX;
        const y = h / 2 - scaledH / 2 - parallaxY;

        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.drawImage(logo, x, y, scaledW, scaledH);
        ctx.restore();
      }

      // Ocean waves in background (parallax)
      ctx.fillStyle = '#4682B4';
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= w; i += 50) {
        const offset = i + cameraX * 0.3 + frameCountRef.current * 2;
        const height = 150 + Math.sin(offset * 0.02) * 20;
        ctx.lineTo(i, h - height);
      }
      ctx.lineTo(w, h);
      ctx.fill();

      // Palm Trees (parallax background)
      const palmPositions = [
        300, 800, 1500, 2200, 3000, 3800, 4500, 5200, 6000,
      ];
      palmPositions.forEach((baseX) => {
        const x = baseX - cameraX * 0.4;
        if (x > -100 && x < w + 100) {
          drawPalmTree(ctx, x, h - 200);
        }
      });
    };

    const drawPalmTree = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number
    ) => {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x - 10, y, 20, 100);

      ctx.strokeStyle = '#654321';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x, y + i * 20, 12, 0, Math.PI);
        ctx.stroke();
      }

      ctx.fillStyle = '#228B22';
      ctx.strokeStyle = '#006400';
      ctx.lineWidth = 3;

      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI * 2) / 8;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(20, -10, 40, -30);
        ctx.quadraticCurveTo(50, -35, 60, -30);
        ctx.quadraticCurveTo(40, -25, 20, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    };

    const drawPlatform = (
      ctx: CanvasRenderingContext2D,
      entity: LevelEntity,
      cameraX: number,
      cameraY: number
    ) => {
      const x = entity.x - cameraX;
      const y = entity.y - cameraY;

      ctx.fillStyle = '#F4A460';
      ctx.fillRect(x, y, entity.w, 5);

      const gradient = ctx.createLinearGradient(x, y, x, y + entity.h);
      gradient.addColorStop(0, '#DEB887');
      gradient.addColorStop(1, '#D2691E');
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y + 5, entity.w, entity.h - 5);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      for (let i = 0; i < entity.w / 20; i++) {
        const dotX = x + i * 20 + Math.random() * 15;
        const dotY = y + Math.random() * entity.h;
        ctx.fillRect(dotX, dotY, 2, 2);
      }

      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, entity.w, entity.h);
    };

    const drawHumanoid = (
      ctx: CanvasRenderingContext2D,
      p: PlayerState,
      cameraX: number,
      cameraY: number
    ) => {
      const x = p.x - cameraX;
      const y = p.y - cameraY;
      const cx = x + p.width / 2;

      ctx.save();

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, y + p.height + 5, p.width * 1.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const bob =
        Math.sin(frameCountRef.current * 0.2) *
        (Math.abs(p.vx) > 0.1 ? 2 : 0.5);
      const tilt = Math.sin(frameCountRef.current * 0.15) * 3;

      // SURFBOARD
      ctx.save();
      ctx.translate(cx, y + p.height - 5);
      ctx.rotate(tilt * 0.02);

      ctx.fillStyle = '#00CED1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFD700';
      ctx.fillRect(-30, -2, 60, 4);

      ctx.strokeStyle = '#008B8B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 8, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // SURFER BODY
      ctx.fillStyle = '#FF6347';
      ctx.fillRect(cx - 8, y + 30 + bob, 6, 15);
      ctx.fillRect(cx + 2, y + 32 + bob, 6, 13);

      ctx.fillStyle = '#FFE4B5';
      ctx.fillRect(cx - 10, y + 15 + bob, 20, 18);

      ctx.strokeStyle = '#FFE4B5';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(cx - 10, y + 20 + bob);
      ctx.lineTo(cx - 20, y + 15 + bob);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 10, y + 20 + bob);
      ctx.lineTo(cx + 20, y + 15 + bob);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#FFE4B5';
      ctx.beginPath();
      ctx.arc(cx, y + 10 + bob, 10, 0, Math.PI * 2);
      ctx.fill();

      // Sunglasses
      ctx.fillStyle = '#000';
      ctx.fillRect(cx - 8, y + 9 + bob, 6, 3);
      ctx.fillRect(cx + 2, y + 9 + bob, 6, 3);
      ctx.fillRect(cx - 2, y + 10 + bob, 4, 1);

      // Hair
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.arc(cx - 3, y + 4 + bob, 6, 0, Math.PI);
      ctx.arc(cx + 3, y + 4 + bob, 6, 0, Math.PI);
      ctx.fill();

      ctx.restore();
    };

    const drawMonster = (
      ctx: CanvasRenderingContext2D,
      m: MonsterState,
      cameraX: number,
      cameraY: number
    ) => {
      const x = m.x - cameraX;
      const y = m.y - cameraY;
      const cx = x + m.w / 2;
      const cy = y + m.h / 2;
      const legWave =
        Math.sin(frameCountRef.current * 0.3 + m.x * 0.1) * 3;

      ctx.save();

      // CRAB BODY
      ctx.fillStyle = '#DC143C';
      ctx.beginPath();
      ctx.ellipse(cx, cy, m.w / 2.5, m.h / 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#8B0000';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Shell pattern
      ctx.fillStyle = '#B22222';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 3, 4, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy - 3, 4, 0, Math.PI * 2);
      ctx.arc(cx, cy + 3, 4, 0, Math.PI * 2);
      ctx.fill();

      // CLAWS
      ctx.fillStyle = '#DC143C';
      ctx.strokeStyle = '#8B0000';
      ctx.lineWidth = 2;

      // Left claw
      ctx.save();
      ctx.translate(cx - m.w / 3, cy);
      ctx.rotate(-0.3 + legWave * 0.02);
      ctx.fillRect(-8, -3, 12, 6);
      ctx.strokeRect(-8, -3, 12, 6);
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(-15, -8);
      ctx.lineTo(-12, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, 3);
      ctx.lineTo(-15, 8);
      ctx.lineTo(-12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Right claw
      ctx.save();
      ctx.translate(cx + m.w / 3, cy);
      ctx.rotate(0.3 - legWave * 0.02);
      ctx.fillRect(-4, -3, 12, 6);
      ctx.strokeRect(-4, -3, 12, 6);
      ctx.beginPath();
      ctx.moveTo(8, -3);
      ctx.lineTo(15, -8);
      ctx.lineTo(12, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 3);
      ctx.lineTo(15, 8);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // LEGS
      ctx.strokeStyle = '#DC143C';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      for (let i = 0; i < 4; i++) {
        const legY = cy - 8 + i * 5;
        const legLength = 12;
        ctx.beginPath();
        ctx.moveTo(cx - m.w / 4, legY);
        ctx.lineTo(cx - m.w / 4 - legLength, legY + 8 + legWave);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + m.w / 4, legY);
        ctx.lineTo(cx + m.w / 4 + legLength, legY + 8 - legWave);
        ctx.stroke();
      }

      // EYES
      ctx.fillStyle = '#DC143C';
      ctx.strokeStyle = '#8B0000';
      ctx.lineWidth = 2;

      // Left eye stalk
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - m.h / 3);
      ctx.lineTo(cx - 8, cy - m.h / 3 - 8);
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - m.h / 3 - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - m.h / 3 - 8, 2, 0, Math.PI * 2);
      ctx.fill();

      // Right eye stalk
      ctx.strokeStyle = '#8B0000';
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - m.h / 3);
      ctx.lineTo(cx + 8, cy - m.h / 3 - 8);
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - m.h / 3 - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8B0000';
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - m.h / 3 - 8, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // --- GAME LOOP ---

    const update = () => {
      if (gameState !== 'playing') return;

      const player = playerRef.current;
      const keys = keysRef.current;
      const monsters = monstersRef.current;

      frameCountRef.current++;

      // Horizontal Movement
      if (keys['ArrowLeft']) {
        player.vx -= CONFIG.moveSpeed;
        player.facing = -1;
      }
      if (keys['ArrowRight']) {
        player.vx += CONFIG.moveSpeed;
        player.facing = 1;
      }

      // Friction & Limits
      player.vx *= CONFIG.friction;
      if (player.vx > CONFIG.maxSpeed) player.vx = CONFIG.maxSpeed;
      if (player.vx < -CONFIG.maxSpeed) player.vx = -CONFIG.maxSpeed;

      // Gravity
      player.vy += CONFIG.gravity;

      // Jumping
      if (keys['Space'] && player.isGrounded) {
        player.vy = CONFIG.baseJumpForce * jumpModifier;
        player.isGrounded = false;
      }

      // Apply Velocity
      player.x += player.vx;
      player.y += player.vy;

      // Monster Logic
      monsters.forEach((m) => {
        m.x += m.vx;
        if (m.x <= m.patrolStart) {
          m.x = m.patrolStart;
          m.vx = Math.abs(m.speed);
        } else if (m.x >= m.patrolEnd) {
          m.x = m.patrolEnd;
          m.vx = -Math.abs(m.speed);
        }
      });

      // Collision Detection
      player.isGrounded = false;

      if (player.x < 0) {
        player.x = 0;
        player.vx = 0;
      }
      if (player.x > CONFIG.levelWidth) {
        player.x = CONFIG.levelWidth;
        player.vx = 0;
      }
      if (player.y > 800) {
        setGameState('lost');
        return;
      }

      for (const entity of LEVEL_1) {
        if (entity.type === 'monster') continue;

        if (
          player.x < entity.x + entity.w &&
          player.x + player.width > entity.x &&
          player.y < entity.y + entity.h &&
          player.y + player.height > entity.y
        ) {
          if (entity.type === 'hazard') {
            setGameState('lost');
            return;
          }
          if (entity.type === 'goal') {
            setGameState('won');
            return;
          }

          if (entity.type === 'platform') {
            const overlapX =
              (player.width + entity.w) / 2 -
              Math.abs(
                player.x + player.width / 2 - (entity.x + entity.w / 2)
              );
            const overlapY =
              (player.height + entity.h) / 2 -
              Math.abs(
                player.y + player.height / 2 - (entity.y + entity.h / 2)
              );

            if (overlapX < overlapY) {
              if (player.vx > 0) player.x = entity.x - player.width;
              else player.x = entity.x + entity.w;
              player.vx = 0;
            } else {
              if (player.vy > 0) {
                player.y = entity.y - player.height;
                player.isGrounded = true;
                player.vy = 0;
              } else {
                player.y = entity.y + entity.h;
                player.vy = 0;
              }
            }
          }
        }
      }

      // Monster Collision
      for (const m of monsters) {
        if (
          player.x < m.x + m.w &&
          player.x + player.width > m.x &&
          player.y < m.y + m.h &&
          player.y + player.height > m.y
        ) {
          setGameState('lost');
          return;
        }
      }

      // Camera Update
      const canvas = canvasRef.current;
      if (canvas) {
        let targetX = player.x - canvas.width / 2 + player.width / 2;
        if (targetX < 0) targetX = 0;
        if (targetX > CONFIG.levelWidth - canvas.width)
          targetX = CONFIG.levelWidth - canvas.width;

        const groundLevel = 600;
        const idealCameraY = groundLevel - canvas.height + 50;
        let targetY = idealCameraY;

        if (player.y < groundLevel - canvas.height * 0.6) {
          targetY = player.y - canvas.height * 0.4;
        }
        if (player.y > groundLevel + 100) {
          targetY = player.y - canvas.height * 0.8;
        }

        const lowestPoint = 800;
        const maxCameraY = lowestPoint - canvas.height;
        if (targetY > maxCameraY) targetY = maxCameraY;

        cameraRef.current.x += (targetX - cameraRef.current.x) * 0.1;
        cameraRef.current.y += (targetY - cameraRef.current.y) * 0.05;
      }
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
      const cameraX = cameraRef.current.x;
      const cameraY = cameraRef.current.y;

      drawBackground(ctx, cameraX, cameraY);

      LEVEL_1.forEach((entity) => {
        if (entity.type === 'start' || entity.type === 'monster') return;

        if (entity.type === 'platform') {
          drawPlatform(ctx, entity, cameraX, cameraY);
        } else if (entity.type === 'hazard') {
          const x = entity.x - cameraX;
          const y = entity.y - cameraY;
          const urchinSize = 15;
          const urchins = entity.w / (urchinSize * 2);

          for (let i = 0; i < urchins; i++) {
            const urchinX = x + i * urchinSize * 2 + urchinSize;
            const urchinY = y + entity.h / 2;

            ctx.fillStyle = '#8B008B';
            ctx.beginPath();
            ctx.arc(urchinX, urchinY, urchinSize / 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#4B0082';
            ctx.lineWidth = 2;
            for (let j = 0; j < 12; j++) {
              const angle = (j * Math.PI * 2) / 12;
              ctx.beginPath();
              ctx.moveTo(urchinX, urchinY);
              ctx.lineTo(
                urchinX + Math.cos(angle) * urchinSize,
                urchinY + Math.sin(angle) * urchinSize
              );
              ctx.stroke();
            }
          }
        } else if (entity.type === 'goal') {
          const x = entity.x - cameraX;
          const y = entity.y - cameraY;

          ctx.strokeStyle = '#8B4513';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + entity.w / 2, y + entity.h);
          ctx.lineTo(x + entity.w / 2, y);
          ctx.stroke();

          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.moveTo(x + entity.w / 2, y);
          ctx.lineTo(x + entity.w / 2 + 30, y + 10);
          ctx.lineTo(x + entity.w / 2, y + 20);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#FFA500';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#8B4513';
          ctx.fillRect(x + 5, y + entity.h - 20, entity.w - 10, 20);
          ctx.fillStyle = '#A0522D';
          ctx.fillRect(x + 5, y + entity.h - 25, entity.w - 10, 8);

          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.arc(x + entity.w / 2 - 5, y + entity.h - 12, 3, 0, Math.PI * 2);
          ctx.arc(x + entity.w / 2 + 5, y + entity.h - 12, 3, 0, Math.PI * 2);
          ctx.arc(x + entity.w / 2, y + entity.h - 8, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      monstersRef.current.forEach((m) => {
        drawMonster(ctx, m, cameraX, cameraY);
      });

      drawHumanoid(ctx, playerRef.current, cameraX, cameraY);
    };

    const loop = () => {
      update();

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          draw(ctx);
        }
      }

      requestRef.current = requestAnimationFrame(loop);
    };

    useEffect(() => {
      requestRef.current = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(requestRef.current);
    });

    return (
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="block bg-black"
      />
    );
  }
);

GameCanvas.displayName = 'GameCanvas';

export default GameCanvas;
