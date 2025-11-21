export type GameState = 'MENU' | 'PLAYING' | 'GAME_OVER';

export interface BalloonEntity {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100+ (starts > 100)
  speed: number;
  wobbleSpeed: number;
  wobbleMagnitude: number;
  color: string;
  scale: number;
  popped: boolean;
  createdAt: number;
}

export interface ParticleEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 1.0 to 0.0
  color: string;
}

export interface GameStats {
  score: number;
  missed: number;
  poppedCount: number;
  accuracy: number;
  history: { time: number; score: number }[]; // For the chart
}