/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Game states and configurations
export type GameState = 'welcome' | 'playing' | 'paused' | 'gameover' | 'level_clear' | 'victory';

export interface LevelConfig {
  id: number;
  name: string;
  description: string;
  jungleMode: boolean; // true = jungle (Level 1), false = coast (Level 2)
  targetLeaves: number; // leaves needed to advance
  windSpeed: number; // level baseline wind speed (0 for Level 1, 60+ for Level 2)
  obstacleSpawnRate: number; // obstacle spawn weight
  difficultySpeed: number; // scrolling road speed
  primaryColor: string; // Tailwind styling accent color
}

export interface Obstacle {
  id: string;
  type: 'boulder' | 'log' | 'cone' | 'monkey' | 'sandpile' | 'box' | 'swinging_vine' | 'pitfall' | 'rogue_wave' | 'sand_trap';
  x: number; // 0 to 100 representing lane progress or center screen offset
  y: number; // vertical progress (0 = horizon, 600 = bottom of screen)
  lane: number; // target lane (-1 = left, 0 = center, 1 = right)
  width: number;
  height: number;
  speedMultiplier: number;
  scoreDeduction: number;
}

export interface PowerUp {
  id: string;
  type: 'boost' | 'shield';
  x: number;
  y: number;
  lane: number;
  width: number;
  height: number;
  pulseState: number;
  isCollected: boolean;
}

export interface GoldenLeaf {
  id: string;
  x: number;
  y: number;
  lane: number;
  width: number;
  height: number;
  pulseState: number; // for animated scale
  isCollected: boolean;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  type: 'dust' | 'smoke' | 'spark' | 'leaf_splash' | 'wind_str';
  decay: number;
}

export interface PlayerStats {
  score: number;
  leavesCollected: number;
  comboCount: number;
  maxCombo: number;
  health: number; // start at 100% or 3 lives
  distanceTraveled: number;
  timeElapsed: number; // in seconds
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  leavesCollected: number;
  levelName: string;
  distanceTraveled: number;
  timeElapsed: number;
  date: string;
}

