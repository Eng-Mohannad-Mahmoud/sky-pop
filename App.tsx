import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  BalloonEntity, 
  ParticleEntity, 
  GameState, 
  GameStats 
} from './types';
import { 
  GAME_DURATION, 
  SPAWN_RATE_INITIAL, 
  SPAWN_RATE_MIN,
  BALLOON_COLORS, 
  BALLOON_COLORS_HEX,
  GRAVITY,
  PARTICLE_DRAG
} from './constants';
import { audioService } from './services/audioService';
import { Balloon } from './components/Balloon';
import GameOverModal from './components/GameOverModal';
import { Play, Volume2, VolumeX, Timer, Target, Cloud } from 'lucide-react';

const App: React.FC = () => {
  // React State for UI
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [muted, setMuted] = useState(false);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    missed: 0,
    poppedCount: 0,
    accuracy: 0,
    history: []
  });

  // Refs for Game Loop (Mutable state for performance)
  const balloonsRef = useRef<BalloonEntity[]>([]);
  const particlesRef = useRef<ParticleEntity[]>([]);
  
  const lastSpawnTimeRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<GameStats>({ score: 0, missed: 0, poppedCount: 0, accuracy: 0, history: [] });
  
  // Game State Ref to avoid closure staleness in RequestAnimationFrame
  const gameStateRef = useRef<GameState>('MENU');
  const lastTimerSecondsRef = useRef<number>(GAME_DURATION);

  // --- Engine ---

  // Helper to generate a single balloon data object
  const createBalloon = useCallback((overrideY?: number): BalloonEntity => {
    const id = Math.random().toString(36).substr(2, 9);
    const colorIndex = Math.floor(Math.random() * BALLOON_COLORS.length);
    const startX = 5 + Math.random() * 90; // 5% to 95% width
    
    // Calculate progress based on time elapsed since start
    const elapsed = startTimeRef.current > 0 ? (Date.now() - startTimeRef.current) / 1000 : 0;
    const progress = Math.min(1, elapsed / GAME_DURATION);
    
    // Faster as time progresses
    const speedMultiplier = 1 + (progress * 1.5);

    return {
      id,
      x: startX,
      y: overrideY ?? 115, // Default to just below screen (115%) if no override
      speed: (0.2 + Math.random() * 0.4) * speedMultiplier, // Slightly faster base speed
      wobbleSpeed: 1 + Math.random() * 2,
      wobbleMagnitude: 2 + Math.random() * 5,
      color: BALLOON_COLORS[colorIndex],
      scale: 0.8 + Math.random() * 0.4,
      popped: false,
      createdAt: Date.now(),
    };
  }, []);

  const spawnBalloon = useCallback(() => {
    balloonsRef.current.push(createBalloon());
  }, [createBalloon]);

  const createExplosion = (x: number, y: number, colorHex: string) => {
    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount;
      const speed = 5 + Math.random() * 5;
      particlesRef.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        color: colorHex
      });
    }
  };

  const updateGame = useCallback((timestamp: number) => {
    // Check Ref instead of State to avoid stale closure
    if (gameStateRef.current !== 'PLAYING') return;

    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    // 1. Update Timer
    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    const remaining = Math.max(0, GAME_DURATION - elapsed);
    
    if (remaining <= 0) {
      endGame();
      return;
    }
    
    // Update UI timer only when seconds integer changes to avoid excessive re-renders
    const currentCeilSeconds = Math.ceil(remaining);
    if (currentCeilSeconds !== lastTimerSecondsRef.current) {
      lastTimerSecondsRef.current = currentCeilSeconds;
      setTimeLeft(remaining);
      // Log history stats every second
      statsRef.current.history.push({ 
        time: GAME_DURATION - remaining, 
        score: statsRef.current.score 
      });
    }

    // 2. Spawn Logic
    const currentSpawnRate = Math.max(SPAWN_RATE_MIN, SPAWN_RATE_INITIAL - (elapsed * 10));
    if (timestamp - lastSpawnTimeRef.current > currentSpawnRate) {
      spawnBalloon();
      lastSpawnTimeRef.current = timestamp;
    }

    // 3. Update Balloons
    balloonsRef.current = balloonsRef.current.filter(b => {
      // Move Up
      b.y -= b.speed * (deltaTime / 16); // normalized to roughly 60fps

      // Check if missed (went off top)
      if (b.y < -20) {
        statsRef.current.missed += 1;
        setStats(prev => ({ ...prev, missed: prev.missed + 1 }));
        audioService.playMiss();
        return false; // Remove
      }
      return true; // Keep
    });

    // 4. Update Particles
    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += GRAVITY * (deltaTime / 16); // Gravity
      p.vx *= PARTICLE_DRAG;
      p.vy *= PARTICLE_DRAG;
      p.life -= 0.03 * (deltaTime / 16);
      return p.life > 0;
    });

    // Force render by updating a dummy state
    setTick(t => t + 1);

    animationFrameRef.current = requestAnimationFrame(updateGame);
  }, [spawnBalloon]); 

  // A simple counter to force re-render on every frame for smooth movement
  const [, setTick] = useState(0);

  const startGame = () => {
    audioService.init();
    audioService.startBGM();
    
    setGameState('PLAYING');
    gameStateRef.current = 'PLAYING'; // Sync ref immediately
    
    setScore(0);
    setTimeLeft(GAME_DURATION);
    lastTimerSecondsRef.current = GAME_DURATION;
    
    balloonsRef.current = [];
    particlesRef.current = [];
    statsRef.current = { score: 0, missed: 0, poppedCount: 0, accuracy: 0, history: [{time: 0, score: 0}] };
    setStats(statsRef.current);

    startTimeRef.current = Date.now();
    lastTimeRef.current = performance.now();
    lastSpawnTimeRef.current = performance.now();

    // Pre-populate the screen with balloons so it's not empty
    // Distribute 8 balloons randomly between 30% (upper screen) and 100% (bottom screen)
    for (let i = 0; i < 10; i++) {
        const randomY = 30 + Math.random() * 70;
        balloonsRef.current.push(createBalloon(randomY));
    }

    cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(updateGame);
  };

  const endGame = () => {
    setGameState('GAME_OVER');
    gameStateRef.current = 'GAME_OVER';
    audioService.stopBGM();
    cancelAnimationFrame(animationFrameRef.current);
  };

  const handlePop = useCallback((id: string, clientX: number, clientY: number) => {
    if (gameStateRef.current !== 'PLAYING') return;

    const balloonIndex = balloonsRef.current.findIndex(b => b.id === id);
    if (balloonIndex !== -1) {
      const balloon = balloonsRef.current[balloonIndex];
      
      // Calculate color for particles
      const colorIdx = BALLOON_COLORS.indexOf(balloon.color);
      const hexColor = BALLOON_COLORS_HEX[colorIdx] || '#fff';

      // Visuals
      createExplosion(clientX, clientY, hexColor);
      
      // Logic
      balloonsRef.current.splice(balloonIndex, 1);
      statsRef.current.score += 10;
      statsRef.current.poppedCount += 1;
      setScore(statsRef.current.score); // Update UI
      
      // Audio
      const pitch = 300 + (1 - balloon.scale) * 400; 
      audioService.playPop(pitch);
    }
  }, []);

  const toggleAudio = () => {
    const isMuted = audioService.toggleMute();
    setMuted(isMuted);
  };

  // Cleanup
  useEffect(() => {
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, []);

  // --- Render ---

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gradient-to-b from-sky-300 via-sky-200 to-blue-100 font-sans select-none">
      
      {/* Background Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
         {/* Static Clouds */}
        <div className="absolute top-[10%] left-[5%] text-white opacity-60"><Cloud size={120} fill="white" /></div>
        <div className="absolute top-[25%] right-[10%] text-white opacity-40"><Cloud size={80} fill="white" /></div>
        <div className="absolute top-[60%] left-[15%] text-white opacity-30"><Cloud size={100} fill="white" /></div>
      </div>

      {/* Game Layer */}
      <div ref={containerRef} className="absolute inset-0 z-10">
        {balloonsRef.current.map(b => (
          <Balloon key={b.id} data={b} onPop={handlePop} />
        ))}
        
        {/* Particles */}
        {particlesRef.current.map(p => (
           <div
             key={p.id}
             className="absolute rounded-full pointer-events-none"
             style={{
               left: p.x,
               top: p.y,
               width: '8px',
               height: '8px',
               backgroundColor: p.color,
               opacity: p.life,
               transform: `scale(${p.life})`
             }}
           />
        ))}
      </div>

      {/* HUD */}
      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-start max-w-4xl mx-auto w-full">
        
        {/* Score */}
        <div className="flex flex-col gap-2">
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-3 shadow-lg border border-white/50 flex items-center gap-3 w-fit transition-all hover:scale-105">
                <div className="bg-amber-400 p-2 rounded-xl text-white shadow-sm">
                    <Target size={24} strokeWidth={3} />
                </div>
                <div>
                    <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">Score</div>
                    <div className="text-3xl font-black text-slate-800 leading-none">{Math.round(score)}</div>
                </div>
            </div>
        </div>

        {/* Timer */}
        {gameState === 'PLAYING' && (
            <div className={`bg-white/80 backdrop-blur-md rounded-2xl p-3 shadow-lg border border-white/50 flex items-center gap-3 w-fit transition-all ${timeLeft < 10 ? 'scale-110 ring-4 ring-red-400/50 animate-pulse' : ''}`}>
                <div className={`${timeLeft < 10 ? 'bg-red-500' : 'bg-indigo-500'} p-2 rounded-xl text-white shadow-sm transition-colors duration-500`}>
                    <Timer size={24} strokeWidth={3} />
                </div>
                <div>
                     <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">Time</div>
                    <div className={`text-3xl font-black leading-none w-16 text-center ${timeLeft < 10 ? 'text-red-600' : 'text-slate-800'}`}>
                        {Math.ceil(timeLeft)}
                    </div>
                </div>
            </div>
        )}

        {/* Settings */}
        <button 
            onClick={toggleAudio}
            className="bg-white/80 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-white/50 text-slate-600 hover:text-indigo-600 hover:bg-white transition-colors"
        >
            {muted ? <VolumeX size={24} /> : <Volume2 size={24} />}
        </button>
      </div>

      {/* Start Screen Overlay */}
      {gameState === 'MENU' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
           <div className="bg-white/90 backdrop-blur-xl p-10 rounded-[2rem] shadow-2xl text-center max-w-md mx-4 border border-white transform transition-all hover:scale-[1.01]">
              <div className="mb-6 flex justify-center">
                 <div className="relative">
                    <div className="absolute -top-4 -right-4 animate-bounce delay-75">
                        <div className="w-8 h-10 bg-red-500 rounded-[50%] rounded-b-[55%] shadow-md"></div>
                    </div>
                    <div className="absolute -bottom-2 -left-6 animate-bounce">
                        <div className="w-10 h-12 bg-blue-500 rounded-[50%] rounded-b-[55%] shadow-md"></div>
                    </div>
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-pink-500 tracking-tight pb-2">
                        POP!
                    </h1>
                 </div>
              </div>
              
              <p className="text-slate-600 text-lg mb-8 font-medium leading-relaxed">
                  Pop as many balloons as you can before time runs out. Watch out for the tricky wobbly ones!
              </p>

              <button 
                onClick={startGame}
                className="group relative w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-2xl font-bold py-5 rounded-2xl shadow-xl shadow-indigo-300 transition-all transform hover:-translate-y-1 active:translate-y-0"
              >
                <span className="flex items-center justify-center gap-3">
                    <Play fill="currentColor" className="group-hover:scale-110 transition-transform" />
                    Start Game
                </span>
                <div className="absolute inset-0 rounded-2xl ring-4 ring-white/20 group-hover:ring-white/30 transition-all"></div>
              </button>
           </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {gameState === 'GAME_OVER' && (
        <GameOverModal stats={statsRef.current} onRestart={startGame} />
      )}
    </div>
  );
};

export default App;