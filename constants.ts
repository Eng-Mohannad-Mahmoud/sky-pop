import { LucideIcon, Cloud, Sun, Wind } from 'lucide-react';

// Game Settings
export const GAME_DURATION = 60; // seconds
export const SPAWN_RATE_INITIAL = 800; // ms
export const SPAWN_RATE_MIN = 300; // ms
export const GRAVITY = 0.05;
export const PARTICLE_DRAG = 0.95;

// Visuals
export const BALLOON_COLORS = [
  'bg-red-500',
  'bg-orange-400',
  'bg-amber-400',
  'bg-green-500',
  'bg-emerald-400',
  'bg-teal-400',
  'bg-cyan-400',
  'bg-blue-500',
  'bg-indigo-500',
  'bg-violet-500',
  'bg-purple-500',
  'bg-fuchsia-500',
  'bg-pink-500',
  'bg-rose-500',
];

export const BALLOON_COLORS_HEX = [
  '#ef4444', '#fb923c', '#fbbf24', '#22c55e', '#34d399',
  '#2dd4bf', '#22d3ee', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#d946ef', '#ec4899', '#f43f5e'
];

export const BACKGROUND_VARIANTS = [
  'from-sky-300 via-sky-200 to-blue-100',
  'from-indigo-300 via-purple-200 to-pink-100',
  'from-teal-300 via-emerald-200 to-green-100'
];