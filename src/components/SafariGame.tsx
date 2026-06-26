/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, RotateCcw, Volume2, VolumeX, ArrowLeft, ArrowRight, 
  Wind, Award, Compass, Heart, Sparkles, BookOpen, ExternalLink, Linkedin, Info, Flame, Lightbulb, Gamepad2, Zap, Shield
} from 'lucide-react';
import { gameAudio } from '../audio';
import { GameState, LevelConfig, Obstacle, GoldenLeaf, Particle, PlayerStats, PowerUp, LeaderboardEntry } from '../types';

// Let's load the generated image path
import rafiHeroImg from '../assets/images/rafi_motorbike_1782229032417.jpg';

// Level configurations
const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: "Level 1: Serengeti Jungle",
    description: "Navigate through the lush Serengeti undergrowth. Dodge rogue boulders and fallen tree logs while harvesting fresh Golden Acacia leaves.",
    jungleMode: true,
    targetLeaves: 15,
    windSpeed: 0,
    obstacleSpawnRate: 0.015,
    difficultySpeed: 4.5,
    primaryColor: "emerald-500",
  },
  {
    id: 2,
    name: "Level 2: Windy Coastal Loop",
    description: "Cruise alongside the rocky coastline mountains! Beware of extremely heavy crosswind drafts which physically push your bike off the road.",
    jungleMode: false,
    targetLeaves: 25,
    windSpeed: 85, // Significant crosswind!
    obstacleSpawnRate: 0.022,
    difficultySpeed: 6.0,
    primaryColor: "sky-500",
  },
  {
    id: 3,
    name: "Level 3: Kalahari Desert Mirage",
    description: "Race through hot golden desert sand dunes under a blistering sun. Dodge swift sandstorms, sand piles, and quicksand traps!",
    jungleMode: false,
    targetLeaves: 35,
    windSpeed: 30, // moderate warm breeze
    obstacleSpawnRate: 0.028,
    difficultySpeed: 7.5, // fast!
    primaryColor: "amber-500",
  }
];

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { id: '1', playerName: 'GIRAFFE_PRO', score: 15450, leavesCollected: 38, levelName: 'Desert Mirage', distanceTraveled: 680, timeElapsed: 44, date: '2026-06-21' },
  { id: '2', playerName: 'RAFI_FAN', score: 10200, leavesCollected: 25, levelName: 'Coastal Loop', distanceTraveled: 490, timeElapsed: 52, date: '2026-06-23' },
  { id: '3', playerName: 'LONG_NECK', score: 7500, leavesCollected: 18, levelName: 'Serengeti Jungle', distanceTraveled: 350, timeElapsed: 42, date: '2026-06-24' },
  { id: '4', playerName: 'ACACIA_KING', score: 5200, leavesCollected: 13, levelName: 'Serengeti Jungle', distanceTraveled: 280, timeElapsed: 45, date: '2026-06-25' },
  { id: '5', playerName: 'WHEELIE_G', score: 3100, leavesCollected: 8, levelName: 'Serengeti Jungle', distanceTraveled: 180, timeElapsed: 38, date: '2026-06-26' },
];

export default function SafariGame() {
  // Theme state: 'dark' (default) or 'colorful'
  const [theme, setTheme] = useState<'dark' | 'colorful'>('dark');
  
  // Game state
  const [gameState, setGameState] = useState<GameState>('welcome');
  const [currentLevelIdx, setCurrentLevelIdx] = useState<number>(0);
  const currentLevel = LEVELS[currentLevelIdx];
  const [isMuted, setIsMuted] = useState<boolean>(true); // Start muted to abide by browser autoplay restrictions
  
  // Stats
  const [stats, setStats] = useState<PlayerStats>({
    score: 0,
    leavesCollected: 0,
    comboCount: 0,
    maxCombo: 0,
    health: 5, // 5 lives
    distanceTraveled: 0,
    timeElapsed: 0,
  });

  // Leaderboard states
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [playerNameInput, setPlayerNameInput] = useState<string>('');
  const [isScoreSubmitted, setIsScoreSubmitted] = useState<boolean>(false);
  const [welcomeTab, setWelcomeTab] = useState<'menu' | 'leaderboard'>('menu');

  // Screen shake and CSS particles state
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [showFlash, setShowFlash] = useState<boolean>(false);
  const [cssParticles, setCssParticles] = useState<{
    id: string;
    pctX: number;
    pctY: number;
    vx: number;
    vy: number;
    color: string;
    size: number;
    rotation: number;
  }[]>([]);

  // Trigger tactile CSS animations and particle explosions
  const triggerCrashEffects = useCallback((obstacleType: string) => {
    setIsShaking(true);
    setShowFlash(true);

    // X is bike position percentage, Y is bike line level (roughly 82% of height)
    const pctX = (bikeX.current / 800) * 100;
    const pctY = 82;

    const newParticles = Array.from({ length: 24 }).map((_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120; // travel distance
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - (30 + Math.random() * 30); // upwards weight bias
      const size = 5 + Math.random() * 9;
      const rotation = (Math.random() - 0.5) * 720;

      // Color coding particles by obstacle type
      let color = '#ef4444'; // default red
      if (obstacleType === 'rogue_wave') color = '#38bdf8'; // water splash blue
      else if (obstacleType === 'log') color = '#b45309'; // wood amber
      else if (obstacleType === 'boulder') color = '#64748b'; // stone gray
      else if (obstacleType === 'pitfall') color = '#1e293b'; // deep asphalt/void
      else if (obstacleType === 'swinging_vine') color = '#22c55e'; // vine green

      return {
        id: `css-p-${Date.now()}-${i}-${Math.random()}`,
        pctX,
        pctY,
        vx,
        vy,
        color,
        size,
        rotation
      };
    });

    setCssParticles(prev => [...prev.slice(-40), ...newParticles]);

    // Clean up particles and overlays
    setTimeout(() => {
      setIsShaking(false);
    }, 400);

    setTimeout(() => {
      setShowFlash(false);
    }, 400);

    setTimeout(() => {
      setCssParticles(prev => prev.filter(p => !newParticles.some(np => np.id === p.id)));
    }, 1000);
  }, []);


  // Keyboard controls status helper
  const [controlsState, setControlsState] = useState({
    Left: false,
    Right: false,
    Throttle: false, // W / Accelerate
    Brake: false, // S / Slow
  });

  // Refs for the loop and canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const levelElapsedTimeRef = useRef<number>(0);
  
  // Physics properties
  const bikeX = useRef<number>(400); // 120 (left) to 680 (right) bounds on 800px width
  const bikeVx = useRef<number>(0);
  const playerTargetSpeed = useRef<number>(4.5); // adjustable by player W/S keys
  const playerSpeed = useRef<number>(4.5);
  const windSway = useRef<number>(0); // dynamic wind fluctuations
  
  // High score state loaded from localStorage
  const [highScores, setHighScores] = useState({
    score: 12490,
    leaves: 42,
    distance: 350
  });

  // Power-up active states and timers
  const boostActive = useRef<boolean>(false);
  const boostTimer = useRef<number>(0);
  const shieldActive = useRef<boolean>(false);
  const shieldTimer = useRef<number>(0);
  
  const [boostDuration, setBoostDuration] = useState<number>(0);
  const [shieldDuration, setShieldDuration] = useState<number>(0);

  // Entities lists in references for high frequency updates within loop
  const obstacles = useRef<Obstacle[]>([]);
  const leaves = useRef<GoldenLeaf[]>([]);
  const powerUps = useRef<PowerUp[]>([]);
  const particles = useRef<Particle[]>([]);
  const roadOffset = useRef<number>(0);
  const gameFrameCount = useRef<number>(0);

  // Safe localStorage helper to prevent SecurityError in sandbox iframes
  const getSafeItem = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("Storage access blocked by sandbox:", e);
      return null;
    }
  };

  const setSafeItem = (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage write blocked by sandbox:", e);
    }
  };

  // Load high scores on mount
  useEffect(() => {
    const savedScore = getSafeItem('rafi_high_score');
    const savedLeaves = getSafeItem('rafi_high_leaves');
    const savedDistance = getSafeItem('rafi_high_distance');
    
    setHighScores({
      score: savedScore ? parseInt(savedScore, 10) : 12490,
      leaves: savedLeaves ? parseInt(savedLeaves, 10) : 42,
      distance: savedDistance ? Math.round(parseFloat(savedDistance)) : 350
    });

    const savedLeaderboard = getSafeItem('rafi_leaderboard');
    if (savedLeaderboard) {
      try {
        setLeaderboard(JSON.parse(savedLeaderboard));
      } catch (e) {
        console.warn("Failed to parse leaderboard, using default", e);
        setLeaderboard(DEFAULT_LEADERBOARD);
      }
    } else {
      setLeaderboard(DEFAULT_LEADERBOARD);
      setSafeItem('rafi_leaderboard', JSON.stringify(DEFAULT_LEADERBOARD));
    }
  }, []);

  // Update/compare high scores
  const checkAndUpdateHighScore = useCallback((finalStats: PlayerStats) => {
    const currentSavedScore = getSafeItem('rafi_high_score');
    const currentSavedLeaves = getSafeItem('rafi_high_leaves');
    const currentSavedDistance = getSafeItem('rafi_high_distance');

    const oldScore = currentSavedScore ? parseInt(currentSavedScore, 10) : 12490;
    const oldLeaves = currentSavedLeaves ? parseInt(currentSavedLeaves, 10) : 42;
    const oldDistance = currentSavedDistance ? parseFloat(currentSavedDistance) : 350;

    const newScore = Math.max(oldScore, finalStats.score);
    const newLeaves = Math.max(oldLeaves, finalStats.leavesCollected);
    const newDistance = Math.max(oldDistance, finalStats.distanceTraveled);

    setSafeItem('rafi_high_score', newScore.toString());
    setSafeItem('rafi_high_leaves', newLeaves.toString());
    setSafeItem('rafi_high_distance', newDistance.toString());

    setHighScores({
      score: newScore,
      leaves: newLeaves,
      distance: Math.round(newDistance)
    });
  }, []);

  const qualifiesForLeaderboard = useCallback((score: number) => {
    if (score <= 0) return false;
    if (leaderboard.length < 10) return true;
    return score > leaderboard[leaderboard.length - 1].score;
  }, [leaderboard]);

  const handleAddLeaderboardEntry = (playerName: string, finalStats: PlayerStats) => {
    const trimmedName = playerName.trim().toUpperCase().slice(0, 12) || 'ANONYMOUS';
    const newEntry: LeaderboardEntry = {
      id: Math.random().toString(),
      playerName: trimmedName,
      score: finalStats.score,
      leavesCollected: finalStats.leavesCollected,
      levelName: LEVELS[currentLevelIdx].name.split(':')[0]?.trim() || LEVELS[currentLevelIdx].name,
      distanceTraveled: Math.round(finalStats.distanceTraveled),
      timeElapsed: finalStats.timeElapsed,
      date: new Date().toISOString().split('T')[0],
    };

    setLeaderboard(prev => {
      const updated = [...prev, newEntry]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10); // Keep top 10
      setSafeItem('rafi_leaderboard', JSON.stringify(updated));
      return updated;
    });

    setIsScoreSubmitted(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize Audio with user interaction callback
  const initAudioAndPlay = () => {
    gameAudio.init();
    gameAudio.setMute(isMuted);
  };

  // Switch sound mute state
  const handleToggleMute = () => {
    const nextState = !isMuted;
    setIsMuted(nextState);
    gameAudio.setMute(nextState);
  };

  // Keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default page scroll on Arrow keys or Spacebar
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameState !== 'playing') return;
      
      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') {
        setControlsState(prev => ({ ...prev, Left: true }));
      }
      if (key === 'd' || e.key === 'ArrowRight') {
        setControlsState(prev => ({ ...prev, Right: true }));
      }
      if (key === 'w' || e.key === 'ArrowUp') {
        setControlsState(prev => ({ ...prev, Throttle: true }));
      }
      if (key === 's' || e.key === 'ArrowDown') {
        setControlsState(prev => ({ ...prev, Brake: true }));
      }
      
      // Pause shortcut
      if (e.key === 'p' || e.key === 'Escape') {
        setGameState('paused');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') {
        setControlsState(prev => ({ ...prev, Left: false }));
      }
      if (key === 'd' || e.key === 'ArrowRight') {
        setControlsState(prev => ({ ...prev, Right: false }));
      }
      if (key === 'w' || e.key === 'ArrowUp') {
        setControlsState(prev => ({ ...prev, Throttle: false }));
      }
      if (key === 's' || e.key === 'ArrowDown') {
        setControlsState(prev => ({ ...prev, Brake: false }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  // Restart level
  const handleReset = useCallback((levelIndex: number = currentLevelIdx) => {
    initAudioAndPlay();
    bikeX.current = 400;
    bikeVx.current = 0;
    playerSpeed.current = LEVELS[levelIndex].difficultySpeed;
    playerTargetSpeed.current = LEVELS[levelIndex].difficultySpeed;
    obstacles.current = [];
    leaves.current = [];
    powerUps.current = [];
    particles.current = [];
    boostActive.current = false;
    boostTimer.current = 0;
    shieldActive.current = false;
    shieldTimer.current = 0;
    setBoostDuration(0);
    setShieldDuration(0);
    roadOffset.current = 0;
    gameFrameCount.current = 0;
    
    levelElapsedTimeRef.current = 0;
    setIsScoreSubmitted(false);
    setPlayerNameInput('');
    
    setStats({
      score: 0,
      leavesCollected: 0,
      comboCount: 0,
      maxCombo: 0,
      health: 5, // 5 lives
      distanceTraveled: 0,
      timeElapsed: 0,
    });
    
    setCurrentLevelIdx(levelIndex);
    setGameState('playing');
  }, [currentLevelIdx]);

  // Handle game finish / transition
  const triggerLevelClear = (finalStats: PlayerStats) => {
    setGameState('level_clear');
    gameAudio.playLevelClear();
    
    // Calculate time bonus
    const secondsElapsed = finalStats.timeElapsed;
    const targetSeconds = currentLevel.id === 1 ? 45 : currentLevel.id === 2 ? 60 : 75;
    const timeBonus = Math.max(0, (targetSeconds - secondsElapsed) * 150);
    
    const upgradedStats = {
      ...finalStats,
      score: finalStats.score + timeBonus,
    };
    
    setStats(upgradedStats);
    checkAndUpdateHighScore(upgradedStats);
    
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  };

  const triggerGameOver = (finalStats: PlayerStats) => {
    setGameState('gameover');
    gameAudio.playCrash();
    checkAndUpdateHighScore(finalStats);
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  };

  // Core Game Loop and Rendering Logic
  useEffect(() => {
    if (gameState !== 'playing') {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localStats = { ...stats };

    const updateAndRender = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const deltaTime = Math.min(timestamp - lastTimeRef.current, 100); // capped at 10hz to avoid lag bursts
      lastTimeRef.current = timestamp;
      
      levelElapsedTimeRef.current += deltaTime;
      localStats.timeElapsed = Math.floor(levelElapsedTimeRef.current / 1000);
      
      gameFrameCount.current += 1;

      // ─── 1. SIMULATE SPEED THROTTLE/BRAKE ───
      const baselineSpeed = currentLevel.difficultySpeed;

      // Tick down active power-ups
      if (boostActive.current) {
        boostTimer.current -= deltaTime;
        if (boostTimer.current <= 0) {
          boostActive.current = false;
          boostTimer.current = 0;
        }
      }
      if (shieldActive.current) {
        shieldTimer.current -= deltaTime;
        if (shieldTimer.current <= 0) {
          shieldActive.current = false;
          shieldTimer.current = 0;
        }
      }
      
      // Update react states for UI
      if (gameFrameCount.current % 10 === 0) {
        setBoostDuration(boostActive.current ? Math.max(0, Math.min(100, (boostTimer.current / 6000) * 100)) : 0);
        setShieldDuration(shieldActive.current ? Math.max(0, Math.min(100, (shieldTimer.current / 8000) * 100)) : 0);
      }

      if (boostActive.current) {
        playerTargetSpeed.current = baselineSpeed * 2.0; // Boosted speed!
      } else if (controlsState.Throttle) {
        playerTargetSpeed.current = baselineSpeed * 1.5;
      } else if (controlsState.Brake) {
        playerTargetSpeed.current = baselineSpeed * 0.5;
      } else {
        playerTargetSpeed.current = baselineSpeed;
      }

      // Check sand traps on road to slow player down
      let isOnSandTrap = false;
      obstacles.current.forEach(obs => {
        if (obs.type === 'sand_trap' && obs.y > 360 && obs.y < 460) {
          const dx = obs.x - bikeX.current;
          if (Math.abs(dx) < 50) {
            isOnSandTrap = true;
          }
        }
      });

      if (isOnSandTrap) {
        // Slow down to 45% of target speed if stuck in sand trap
        playerTargetSpeed.current *= 0.45;
      }

      // smoothly interpolate speed
      playerSpeed.current += (playerTargetSpeed.current - playerSpeed.current) * 0.1;
      gameAudio.updateEnginePitch((playerSpeed.current - baselineSpeed * 0.5) / (baselineSpeed * 1.5));

      // ─── 2. SIMULATE STEERING AND WIND PHYSICS ───
      let steeringForce = 0;
      if (controlsState.Left) steeringForce -= 0.65;
      if (controlsState.Right) steeringForce += 0.65;

      if (isOnSandTrap) {
        // Sand trap reduces steering response (makes it slippery)
        steeringForce *= 0.35;
        // spawn sandy dust particles behind rear tire
        if (gameFrameCount.current % 3 === 0) {
          spawnParticle(bikeX.current, 430, (Math.random() - 0.5) * 4, -1, 'dust', '#ca8a04');
        }
      }

      // Rogue wave side push force
      let wavePushForce = 0;
      obstacles.current.forEach(obs => {
        if (obs.type === 'rogue_wave' && obs.y > 300 && obs.y < 460) {
          const dx = obs.x - bikeX.current;
          if (Math.abs(dx) < 95) {
            // waves flowing push player's bike sideways!
            const direction = (parseInt(obs.id.slice(-3), 16) % 2 === 0) ? 1 : -1;
            wavePushForce += 0.42 * direction * (1 - Math.abs(dx) / 95);
          }
        }
      });

      // Compute wind draft force in Level 2
      let windForce = 0;
      if (currentLevel.windSpeed > 0) {
        // Wind gusts cycle over time via sine waves
        const timeFactor = timestamp * 0.0012;
        windSway.current = Math.sin(timeFactor) * 0.5 + Math.sin(timeFactor * 0.23) * 0.4 + 0.1; // oscillating drift shape [-1, 1]
        
        // Multiplied by level wind speed, pulling left-to-right (positive force)
        windForce = (currentLevel.windSpeed / 100) * windSway.current * 0.35;
        gameAudio.updateWindIntensity(currentLevel.windSpeed * (0.6 + Math.abs(windSway.current) * 0.4));
      } else {
        gameAudio.updateWindIntensity(0);
      }

      // Apply steering + wind draft + wave push to velocity
      bikeVx.current += steeringForce + windForce + wavePushForce;
      bikeVx.current *= 0.84; // friction
      bikeX.current += bikeVx.current;

      // Bound player to active tarmac road lines inside canvas
      if (bikeX.current < 160) {
        bikeX.current = 160;
        bikeVx.current = 0;
        // spawn spark particles hitting shoulder
        if (Math.random() < 0.25) {
          spawnParticle(160, 420, -2, -1, 'spark', '#fbbf24');
        }
      }
      if (bikeX.current > 640) {
        bikeX.current = 640;
        bikeVx.current = 0;
        if (Math.random() < 0.25) {
          spawnParticle(640, 420, 2, -1, 'spark', '#fbbf24');
        }
      }

      // Add distance
      localStats.distanceTraveled += playerSpeed.current * 0.05;

      // ─── 3. SPAWN ENTITIES (OBSTACLES & LEAVES) ───
      // Every few frames, attempt to spawn leaves or obstacles
      if (gameFrameCount.current % 45 === 0) {
        // Randomly pick unique roads lane: -1 (Left), 0 (Center), 1 (Right)
        const lane = Math.floor(Math.random() * 3) - 1;
        
        // Leaf Spawn (45% probability)
        if (Math.random() < 0.45) {
          leaves.current.push({
            id: Math.random().toString(),
            x: 400, // Spawn centered at horizon
            y: 120, // Horizon line Y
            lane,
            width: 14,
            height: 14,
            pulseState: 0,
            isCollected: false,
          });
        }
        
        // Obstacle Spawn (Spawn speed depend on config spawn rate)
        if (Math.random() < currentLevel.obstacleSpawnRate * 35) {
          let obsTypes: Obstacle['type'][] = [];
          if (currentLevel.jungleMode) {
            obsTypes = ['boulder', 'log', 'cone', 'monkey', 'swinging_vine', 'pitfall'];
          } else if (currentLevel.id === 3) {
            obsTypes = ['boulder', 'sandpile', 'box', 'sand_trap', 'cone'];
          } else {
            obsTypes = ['boulder', 'cone', 'sandpile', 'box', 'rogue_wave', 'sand_trap'];
          }
          
          const type = obsTypes[Math.floor(Math.random() * obsTypes.length)];
          const obsLane = Math.floor(Math.random() * 3) - 1;
          
          // Prevent spawning leaf and obstacle in identical lanes simultaneously
          const overlappingLeaf = leaves.current.find(l => l.lane === obsLane && l.y < 200);
          if (!overlappingLeaf) {
            obstacles.current.push({
              id: Math.random().toString(),
              type,
              x: 400,
              y: 120,
              lane: obsLane,
              width: type === 'monkey' ? 22 
                   : type === 'log' ? 45 
                   : type === 'swinging_vine' ? 30 
                   : type === 'pitfall' ? 40 
                   : type === 'rogue_wave' ? 45 
                   : type === 'sand_trap' ? 48 
                   : 28,
              height: type === 'log' ? 20 
                    : type === 'pitfall' ? 16 
                    : type === 'sand_trap' ? 20 
                    : type === 'rogue_wave' ? 32 
                    : 28,
              speedMultiplier: type === 'monkey' ? 1.3 
                             : type === 'rogue_wave' ? 1.25 
                             : type === 'sand_trap' ? 0.95 
                             : 1.0,
              scoreDeduction: type === 'monkey' ? 150 
                            : type === 'pitfall' ? 250 
                            : type === 'rogue_wave' ? 200 
                            : type === 'swinging_vine' ? 120 
                            : type === 'sand_trap' ? 50 
                            : 100,
            });
          }
        }

        // Power-Up Spawn (15% probability if no power-ups currently on screen)
        if (Math.random() < 0.15 && powerUps.current.length === 0 && !boostActive.current && !shieldActive.current) {
          const type = Math.random() < 0.5 ? 'boost' : 'shield';
          powerUps.current.push({
            id: Math.random().toString(),
            type,
            x: 400,
            y: 120,
            lane,
            width: 16,
            height: 16,
            pulseState: 0,
            isCollected: false,
          });
        }
      }

      // ─── 4. ENTITIES COORDINATES PROPAGATION (Horizon Perspective Projection) ───
      roadOffset.current = (roadOffset.current + playerSpeed.current) % 80;

      // Advance Golden Leaves
      leaves.current.forEach(leaf => {
        // Leaves speed mimics the relative pacing
        leaf.y += playerSpeed.current * 0.95;
        
        // Perspective mapping: scale width/height as coordinate nears bottom
        const pct = (leaf.y - 120) / (500 - 120); // 0 at horizon, 1 at bottom
        leaf.width = 12 + pct * 24;
        leaf.height = 12 + pct * 24;
        leaf.pulseState += 0.15;

        // Horizontally calculate perspective position based on lane
        // Lane is -1 (left), 0 (center), 1 (right)
        // Road spreads outwards toward bottom: width is ~100px at horizon, is ~540px at bottom
        const activeRoadWidth = 100 + pct * 420;
        const laneOffsetWidth = (activeRoadWidth / 3) * leaf.lane;
        leaf.x = 400 + laneOffsetWidth;
      });

      // Filter out off-screen leaves
      leaves.current = leaves.current.filter(l => l.y < 520 && !l.isCollected);

      // Advance Obstacles
      obstacles.current.forEach(obs => {
        // Some obstacles like running monkeys can sway horizontally
        if (obs.type === 'monkey') {
          obs.lane += Math.sin(timestamp * 0.007) * 0.015;
          if (obs.lane < -1) obs.lane = -1;
          if (obs.lane > 1) obs.lane = 1;
        } else if (obs.type === 'swinging_vine') {
          // swinging vine sways across lanes gracefully
          obs.lane = obs.lane + Math.sin(timestamp * 0.006) * 0.025;
          if (obs.lane < -1.1) obs.lane = -1.1;
          if (obs.lane > 1.1) obs.lane = 1.1;
        } else if (obs.type === 'rogue_wave') {
          // rogue wave physically moves across the shoreline road
          const direction = (parseInt(obs.id.slice(-3), 16) % 2 === 0) ? 1 : -1;
          obs.lane += 0.018 * direction;
          if (obs.lane < -1.2) obs.lane = 1.2;
          if (obs.lane > 1.2) obs.lane = -1.2;
        }

        obs.y += playerSpeed.current * obs.speedMultiplier;
        
        const pct = (obs.y - 120) / (500 - 120);
        const itemScale = 12 + pct * 45;
        // logs and custom shapes scale differently
        obs.width = obs.type === 'log' ? itemScale * 1.8 
                  : obs.type === 'rogue_wave' ? itemScale * 1.6 
                  : obs.type === 'pitfall' ? itemScale * 1.45
                  : obs.type === 'sand_trap' ? itemScale * 1.7
                  : itemScale;
        obs.height = obs.type === 'log' ? itemScale * 0.9 
                   : obs.type === 'pitfall' ? itemScale * 0.45 
                   : obs.type === 'sand_trap' ? itemScale * 0.5
                   : obs.type === 'rogue_wave' ? itemScale * 1.1
                   : itemScale * 0.9;
        
        const activeRoadWidth = 100 + pct * 420;
        const laneOffsetWidth = (activeRoadWidth / 3) * obs.lane;
        obs.x = 400 + laneOffsetWidth;
      });

      // Filter offscreen obstacles
      obstacles.current = obstacles.current.filter(o => o.y < 520);

      // Advance Power-ups
      powerUps.current.forEach(pw => {
        pw.y += playerSpeed.current * 0.95;
        
        const pct = (pw.y - 120) / (500 - 120);
        pw.width = 14 + pct * 24;
        pw.height = 14 + pct * 24;
        pw.pulseState += 0.15;
        
        const activeRoadWidth = 100 + pct * 420;
        const laneOffsetWidth = (activeRoadWidth / 3) * pw.lane;
        pw.x = 400 + laneOffsetWidth;
      });

      // Filter offscreen/collected power-ups
      powerUps.current = powerUps.current.filter(pw => pw.y < 520 && !pw.isCollected);

      // Update particles
      particles.current.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        // apply slight gravity to sparks or dust
        if (p.type === 'spark') p.vy += 0.08;
      });
      particles.current = particles.current.filter(p => p.alpha > 0);

      // ─── 5. COLLISION DETECTION ───
      const bikeBoundingBox = {
        x: bikeX.current - 18,
        y: 400, // Rafi sits around Y = 400
        width: 36,
        height: 60
      };

      // Leaves Collection
      leaves.current.forEach(leaf => {
        if (leaf.y > 380 && leaf.y < 450) {
          // simple circle-to-box hit
          const dx = leaf.x - bikeX.current;
          const dy = leaf.y - 410;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 38) {
            leaf.isCollected = true;
            localStats.leavesCollected += 1;
            localStats.comboCount += 1;
            if (localStats.comboCount > localStats.maxCombo) {
              localStats.maxCombo = localStats.comboCount;
            }
            localStats.score += 50 * (1 + Math.floor(localStats.comboCount / 5));
            gameAudio.playLeafCollect();
            
            // Spawn splash stars
            for (let i = 0; i < 8; i++) {
              spawnParticle(
                leaf.x, leaf.y, 
                (Math.random() - 0.5) * 5, 
                (Math.random() - 0.7) * 4, 
                'leaf_splash', 
                '#fcd34d'
              );
            }
          }
        }
      });

      // Power-Up Collection
      powerUps.current.forEach(pw => {
        if (pw.y > 380 && pw.y < 450) {
          const dx = pw.x - bikeX.current;
          const dy = pw.y - 410;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 38) {
            pw.isCollected = true;
            if (pw.type === 'boost') {
              boostActive.current = true;
              boostTimer.current = 6000; // 6 seconds
              gameAudio.playPowerUpBoost();
              for (let i = 0; i < 12; i++) {
                spawnParticle(pw.x, pw.y, (Math.random() - 0.5) * 8, (Math.random() - 0.7) * 6, 'spark', '#38bdf8');
              }
            } else if (pw.type === 'shield') {
              shieldActive.current = true;
              shieldTimer.current = 8000; // 8 seconds
              gameAudio.playPowerUpShield();
              for (let i = 0; i < 12; i++) {
                spawnParticle(pw.x, pw.y, (Math.random() - 0.5) * 6, (Math.random() - 0.7) * 6, 'spark', '#fbbf24');
              }
            }
          }
        }
      });

      // Obstacles Crash
      obstacles.current.forEach(obs => {
        if (obs.y > 385 && obs.y < 445) {
          const dx = obs.x - bikeX.current;
          
          // Sand traps do NOT trigger a crash collision or damage
          if (obs.type === 'sand_trap') {
            return;
          }
          
          const targetDist = obs.type === 'log' ? 45 
                           : obs.type === 'rogue_wave' ? 42 
                           : obs.type === 'pitfall' ? 36 
                           : 30;
          
          if (Math.abs(dx) < targetDist) {
            if (shieldActive.current) {
              // Shield absorbs impact!
              obs.y = 999;
              for (let i = 0; i < 8; i++) {
                spawnParticle(obs.x, obs.y, (Math.random() - 0.5) * 6, (Math.random() - 0.7) * 5, 'spark', '#38bdf8');
              }
              return;
            }

            // CRASH IMPACT!
            obs.y = 999; // trigger displacement, vanish obstacle
            
            // Deduct exactly 1 life per collision
            localStats.health -= 1;
            
            if (obs.type === 'pitfall') {
              // pitfall slows bike to a crawl and jerks handlebar
              playerSpeed.current = 0.8;
              playerTargetSpeed.current = 0.8;
              bikeVx.current = (Math.random() > 0.5 ? -15 : 15);
            } else if (obs.type === 'rogue_wave') {
              // wave pushes player severely sideways
              bikeVx.current = (parseInt(obs.id.slice(-2), 16) % 2 === 0 ? 16 : -16);
            } else if (obs.type === 'swinging_vine') {
              // vine entangles steering slightly
              bikeVx.current += (Math.random() - 0.5) * 8;
            }

            localStats.comboCount = 0;
            localStats.score = Math.max(0, localStats.score - obs.scoreDeduction);
            gameAudio.playCrash();
            triggerCrashEffects(obs.type);
            
            // Spawn dramatic explosion sparks and dust cloud
            for (let i = 0; i < 15; i++) {
              spawnParticle(
                bikeX.current, 410, 
                (Math.random() - 0.5) * 10, 
                (Math.random() - 0.6) * 8 - 2, 
                'spark', 
                obs.type === 'rogue_wave' ? '#38bdf8' : '#f97316'
              );
              spawnParticle(
                bikeX.current, 420, 
                (Math.random() - 0.5) * 6, 
                (Math.random() - 0.5) * 4, 
                'dust', 
                '#78350f'
              );
            }

            // screen vibration effect handled visually
            ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.fillRect(0, 0, 800, 500);

            if (localStats.health <= 0) {
              setStats({ ...localStats });
              triggerGameOver(localStats);
              return;
            }
          }
        }
      });

      // Sync React state periodically (throttled to avoid heavy re-render lag)
      if (gameFrameCount.current % 12 === 0) {
        setStats({ ...localStats });
      }

      // Check level clear target condition
      if (localStats.leavesCollected >= currentLevel.targetLeaves) {
        setStats({ ...localStats });
        triggerLevelClear(localStats);
        return;
      }

      // ─── 6. DRAWING CANVAS SCENE ───
      ctx.clearRect(0, 0, 800, 500);

      // A. Drawing Sky / Horizon Gradient
      const isDark = theme === 'dark';
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 300);
      if (isDark) {
        // Cosmic slate / obsidian starry scene
        skyGrad.addColorStop(0, '#090d16');
        skyGrad.addColorStop(0.4, '#0f172a');
        skyGrad.addColorStop(1, '#1e1b4b');
      } else if (currentLevel.id === 3) {
        // Blistering warm sunset/sunrise desert sky
        skyGrad.addColorStop(0, '#f97316'); // hot orange
        skyGrad.addColorStop(0.6, '#facc15'); // warm yellow
        skyGrad.addColorStop(1, '#fef08a'); // glowing sun yellow
      } else {
        // Artistic Flair sky gradient: Blue to Cyan
        skyGrad.addColorStop(0, '#4facfe');
        skyGrad.addColorStop(1, '#00f2fe');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 800, 500);

      // Draw distant hills/mountains with simple bezier curves
      ctx.fillStyle = isDark ? '#05070f' : '#EDC9AF'; // --sand color from design HTML
      ctx.beginPath();
      ctx.moveTo(0, 150);
      ctx.quadraticCurveTo(200, 90, 400, 130);
      ctx.quadraticCurveTo(600, 80, 800, 160);
      ctx.lineTo(800, 500);
      ctx.lineTo(0, 500);
      ctx.fill();

      // Draw sea or jungle foliage on horizon blocks
      if (currentLevel.jungleMode) {
        // Draw layers of lush foliage silhouette
        ctx.fillStyle = isDark ? '#06200f' : '#2D5A27'; // --jungle-green color from design HTML
        ctx.beginPath();
        ctx.moveTo(0, 150);
        for (let i = 0; i <= 800; i += 40) {
          ctx.lineTo(i, 130 + Math.sin(i * 0.05 + timestamp * 0.001) * 8);
        }
        ctx.lineTo(800, 500);
        ctx.lineTo(0, 500);
        ctx.fill();
      } else if (currentLevel.id === 3) {
        // Desert Level 3: Draw grand sand dunes instead of ocean!
        const sandGrad = ctx.createLinearGradient(0, 120, 0, 180);
        sandGrad.addColorStop(0, isDark ? '#78350f' : '#f59e0b'); // amber desert crests
        sandGrad.addColorStop(1, isDark ? '#451a03' : '#b45309'); // deep warm sand
        ctx.fillStyle = sandGrad;
        
        ctx.beginPath();
        ctx.moveTo(0, 140);
        // Dune 1
        ctx.quadraticCurveTo(150, 90, 350, 135);
        // Dune 2
        ctx.quadraticCurveTo(500, 160, 650, 115);
        // Dune 3
        ctx.quadraticCurveTo(720, 95, 800, 145);
        ctx.lineTo(800, 500);
        ctx.lineTo(0, 500);
        ctx.closePath();
        ctx.fill();

        // Draw a hot blistery sun / neon disk in sky
        ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(680, 60, 45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDark ? '#d97706' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(680, 60, 30, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Coast side panel is Ocean on left side
        const oceanGrad = ctx.createLinearGradient(0, 140, 250, 400);
        oceanGrad.addColorStop(0, isDark ? '#083344' : '#115e59');
        oceanGrad.addColorStop(1, isDark ? '#0369a1' : '#0d9488');
        ctx.fillStyle = oceanGrad;
        ctx.beginPath();
        ctx.moveTo(0, 140);
        ctx.bezierCurveTo(150, 150, 200, 240, 240, 500);
        ctx.lineTo(0, 500);
        ctx.closePath();
        ctx.fill();

        // Ocean crest ripples waving over time
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        for (let r = 0; r < 5; r++) {
          const ry = 180 + r * 60;
          const rx = 40 + Math.sin(timestamp * 0.001 + r) * 35;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 60 - r * 5, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Winding Road (3D Perspective Projection)
      // Horizon road is narrow, bottom road is wide
      const horizonY = 120;
      const roadBottomY = 500;
      
      // Paint asphalt highway outline
      const asphaltGrad = ctx.createLinearGradient(400, horizonY, 400, roadBottomY);
      asphaltGrad.addColorStop(0, isDark ? '#1e293b' : '#334155');
      asphaltGrad.addColorStop(1, isDark ? '#0f172a' : '#1e293b');
      ctx.fillStyle = asphaltGrad;

      ctx.beginPath();
      ctx.moveTo(350, horizonY); // center size at horizon is 100px (350 to 450)
      ctx.lineTo(450, horizonY);
      ctx.lineTo(760, roadBottomY); // center size at bottom is 640px (80 to 720)
      ctx.lineTo(40, roadBottomY);
      ctx.closePath();
      ctx.fill();

      // Yellow glowing shoulder safety lines
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#f59e0b';
      
      // Left shoulder line
      ctx.beginPath();
      ctx.moveTo(350, horizonY);
      ctx.lineTo(40, roadBottomY);
      ctx.stroke();

      // Right shoulder line
      ctx.beginPath();
      ctx.moveTo(450, horizonY);
      ctx.lineTo(760, roadBottomY);
      ctx.stroke();

      // Dynamic White Dashed Lane Dividers (with movement offset scroll animation)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      const totalDashSteps = 12;
      for (let s = 0; s < totalDashSteps; s++) {
        // segment coordinate calculations using exponential spacing to project depth
        const depthPct = ((s * 10 + (roadOffset.current / 80) * 10) % 100) / 100;
        const dashY = horizonY + depthPct * (roadBottomY - horizonY);
        
        const activeRoadW = 100 + depthPct * 620;
        const halfRoadW = activeRoadW / 2;
        const laneW = activeRoadW / 3;
        
        const dashLength = 1 + depthPct * 22;
        ctx.lineWidth = 1 + depthPct * 4;

        // Draw Left Lane Divider line
         ctx.beginPath();
         ctx.moveTo(400 - halfRoadW + laneW, dashY);
         ctx.lineTo(400 - halfRoadW + laneW, dashY + dashLength);
         ctx.stroke();

         // Draw Right Lane Divider line
         ctx.beginPath();
         ctx.moveTo(400 + halfRoadW - laneW, dashY);
         ctx.lineTo(400 + halfRoadW - laneW, dashY + dashLength);
         ctx.stroke();
      }

      // Draw Jungle roadside trees, Desert cacti, or Coastal guard rails
      if (currentLevel.jungleMode) {
        // Left & Right jungle palms on side limits
        for (let t = 0; t < 6; t++) {
          const depthPct = ((t * 20 + (roadOffset.current / 80) * 20) % 100) / 100;
          const itemY = horizonY + depthPct * (roadBottomY - horizonY);
          const itemScale = 15 + depthPct * 60;
          
          // Left tree
          const roadWidthAtY = 100 + depthPct * 620;
          const leftX = 400 - (roadWidthAtY / 2) - 15 - (depthPct * 65);
          drawSafariTree(ctx, leftX, itemY, itemScale, '#065f46');

          // Right tree
          const rightX = 400 + (roadWidthAtY / 2) + 15 + (depthPct * 65);
          drawSafariTree(ctx, rightX, itemY, itemScale, '#064e3b');
        }
      } else if (currentLevel.id === 3) {
        // Left & Right desert cacti
        for (let t = 0; t < 6; t++) {
          const depthPct = ((t * 20 + (roadOffset.current / 80) * 20) % 100) / 100;
          const itemY = horizonY + depthPct * (roadBottomY - horizonY);
          const itemScale = 15 + depthPct * 60;
          
          // Left cactus
          const roadWidthAtY = 100 + depthPct * 620;
          const leftX = 400 - (roadWidthAtY / 2) - 15 - (depthPct * 65);
          drawDesertCactus(ctx, leftX, itemY, itemScale, '#15803d'); // green-700

          // Right cactus
          const rightX = 400 + (roadWidthAtY / 2) + 15 + (depthPct * 65);
          drawDesertCactus(ctx, rightX, itemY, itemScale, '#166534'); // green-800
        }
      } else {
        // Coastal guard rails (posts and cables) on the road left cliffside
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        for (let g = 0; g < 10; g++) {
          const depthPct = ((g * 12 + (roadOffset.current / 80) * 12) % 100) / 100;
          const py = horizonY + depthPct * (roadBottomY - horizonY);
          const activeWidth = 100 + depthPct * 620;
          const px = 400 - (activeWidth / 2);
          
          // Post drawing
          const postH = 8 + depthPct * 28;
          ctx.strokeStyle = '#64748b';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py - postH);
          ctx.stroke();
          
          // Wire connection lines to prev post
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(px, py - postH, 2 + depthPct * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // B. Draw Golden Acacia Leaves
      leaves.current.forEach(leaf => {
        ctx.save();
        ctx.translate(leaf.x, leaf.y);
        
        // Beautiful breathing scaling pulse animation
        const pulse = 1 + Math.sin(leaf.pulseState) * 0.12;
        ctx.scale(pulse, pulse);
        
        // Golden glowing drop shadow circle
        const radGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, leaf.width * 0.7);
        radGrad.addColorStop(0, 'rgba(251, 191, 36, 0.9)');
        radGrad.addColorStop(0.3, 'rgba(245, 158, 11, 0.4)');
        radGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(0, 0, leaf.width * 0.9, 0, Math.PI * 2);
        ctx.fill();

        // Drawn shining heart-shaped custom Acacia leaf vector
        ctx.beginPath();
        ctx.moveTo(0, -leaf.height * 0.45);
        ctx.bezierCurveTo(leaf.width * 0.5, -leaf.height * 0.8, leaf.width * 0.8, -leaf.height * 0.1, 0, leaf.height * 0.4);
        ctx.bezierCurveTo(-leaf.width * 0.8, -leaf.height * 0.1, -leaf.width * 0.5, -leaf.height * 0.8, 0, -leaf.height * 0.45);
        ctx.closePath();
        
        // Inner leaf color split
        const colorGrad = ctx.createLinearGradient(-leaf.width * 0.3, -leaf.height * 0.3, leaf.width * 0.3, leaf.height * 0.3);
        colorGrad.addColorStop(0, '#fef08a'); // yellow-200
        colorGrad.addColorStop(0.7, '#fbbf24'); // amber-400
        colorGrad.addColorStop(1, '#d97706'); // amber-600
        ctx.fillStyle = colorGrad;
        ctx.fill();

        // draw leaf stem line
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -leaf.height * 0.45);
        ctx.lineTo(0, leaf.height * 0.5);
        ctx.stroke();

        ctx.restore();
      });

      // B2. Draw Power-Ups on Road
      powerUps.current.forEach(pw => {
        ctx.save();
        ctx.translate(pw.x, pw.y);
        
        const pulse = 1 + Math.sin(pw.pulseState) * 0.15;
        ctx.scale(pulse, pulse);
        
        // Draw glowing circular indicator
        const isBoost = pw.type === 'boost';
        const outerColor = isBoost ? 'rgba(56, 189, 248, 0.4)' : 'rgba(251, 191, 36, 0.4)';
        const innerColor = isBoost ? 'rgba(14, 165, 233, 0.85)' : 'rgba(217, 119, 6, 0.85)';
        
        const rGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, pw.width * 0.8);
        rGrad.addColorStop(0, innerColor);
        rGrad.addColorStop(0.5, outerColor);
        rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rGrad;
        ctx.beginPath();
        ctx.arc(0, 0, pw.width * 0.9, 0, Math.PI * 2);
        ctx.fill();

        // Draw shape design representing boost or shield
        if (isBoost) {
          // Double arrow chevron pointing forward/up
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-pw.width * 0.3, pw.height * 0.2);
          ctx.lineTo(0, -pw.height * 0.25);
          ctx.lineTo(pw.width * 0.3, pw.height * 0.2);
          
          ctx.moveTo(-pw.width * 0.3, pw.height * 0.45);
          ctx.lineTo(0, 0);
          ctx.lineTo(pw.width * 0.3, pw.height * 0.45);
          ctx.stroke();
        } else {
          // Solid crest badge shield shape
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -pw.height * 0.4);
          ctx.lineTo(pw.width * 0.35, -pw.height * 0.2);
          ctx.lineTo(pw.width * 0.35, pw.height * 0.15);
          ctx.quadraticCurveTo(pw.width * 0.35, pw.height * 0.4, 0, pw.height * 0.5);
          ctx.quadraticCurveTo(-pw.width * 0.35, pw.height * 0.4, -pw.width * 0.35, pw.height * 0.15);
          ctx.lineTo(-pw.width * 0.35, -pw.height * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      });

      // C. Draw Road Obstacles
      obstacles.current.forEach(obs => {
        ctx.save();
        ctx.translate(obs.x, obs.y);

        if (obs.type === 'boulder') {
          // Boulder drawing: textured, cracked polygonal rock
          ctx.fillStyle = '#4b5563';
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.4, 0);
          ctx.lineTo(-obs.width * 0.5, -obs.height * 0.5);
          ctx.lineTo(-obs.width * 0.1, -obs.height * 0.95);
          ctx.lineTo(obs.width * 0.4, -obs.height * 0.8);
          ctx.lineTo(obs.width * 0.5, -obs.height * 0.3);
          ctx.lineTo(obs.width * 0.3, 0);
          ctx.closePath();
          ctx.fill();
          
          // Hilights and cracks
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#374151';
          ctx.stroke();

          ctx.strokeStyle = '#1f2937';
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.1, -obs.height * 0.95);
          ctx.lineTo(0, -obs.height * 0.3);
          ctx.lineTo(obs.width * 0.3, 0);
          ctx.stroke();

          // Highlight shadow face
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.1, -obs.height * 0.95);
          ctx.lineTo(obs.width * 0.4, -obs.height * 0.8);
          ctx.lineTo(obs.width * 0.5, -obs.height * 0.3);
          ctx.lineTo(0, -obs.height * 0.3);
          ctx.closePath();
          ctx.fill();

        } else if (obs.type === 'log') {
          // Fallen wood log
          const logGrad = ctx.createLinearGradient(-obs.width * 0.5, 0, obs.width * 0.5, 0);
          logGrad.addColorStop(0, '#78350f');
          logGrad.addColorStop(0.5, '#92400e');
          logGrad.addColorStop(1, '#78350f');
          
          ctx.fillStyle = logGrad;
          ctx.beginPath();
          ctx.roundRect(-obs.width * 0.45, -obs.height * 0.8, obs.width * 0.9, obs.height * 0.8, obs.height * 0.2);
          ctx.fill();

          // Drawn Rings on end edges of the logs
          ctx.fillStyle = '#b45309';
          ctx.beginPath();
          ctx.ellipse(-obs.width * 0.42, -obs.height * 0.4, obs.width * 0.05, obs.height * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#451a03';
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(obs.width * 0.42, -obs.height * 0.4, obs.width * 0.05, obs.height * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // bark stripes
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.2, -obs.height * 0.6);
          ctx.lineTo(obs.width * 0.2, -obs.height * 0.6);
          ctx.moveTo(-obs.width * 0.3, -obs.height * 0.2);
          ctx.lineTo(obs.width * 0.3, -obs.height * 0.2);
          ctx.stroke();

        } else if (obs.type === 'cone') {
          // Construction roadblock cones (Orange / White split)
          ctx.fillStyle = '#ea580c'; // orange
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.2, -obs.height);
          ctx.lineTo(obs.width * 0.2, -obs.height);
          ctx.lineTo(obs.width * 0.45, 0);
          ctx.lineTo(-obs.width * 0.45, 0);
          ctx.closePath();
          ctx.fill();

          // white stripes
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-obs.width * 0.25, -obs.height * 0.62, obs.width * 0.5, obs.height * 0.22);
          
          // Base plate
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.roundRect(-obs.width * 0.55, -obs.height * 0.12, obs.width * 1.1, obs.height * 0.15, 2);
          ctx.fill();

        } else if (obs.type === 'monkey') {
          // Cute wild crossing monkey head & fur body shape
          ctx.fillStyle = '#78350f';
          // Body tail
          ctx.beginPath();
          ctx.arc(obs.width * 0.2, -obs.height * 0.2, obs.width * 0.2, 0, Math.PI * 2);
          ctx.fill();
          
          // Head
          ctx.beginPath();
          ctx.arc(0, -obs.height * 0.6, obs.width * 0.4, 0, Math.PI * 2);
          ctx.fill();

          // Ears
          ctx.beginPath();
          ctx.arc(-obs.width * 0.4, -obs.height * 0.7, obs.width * 0.15, 0, Math.PI * 2);
          ctx.arc(obs.width * 0.4, -obs.height * 0.7, obs.width * 0.15, 0, Math.PI * 2);
          ctx.fill();
          
          // Face plate (peach)
          ctx.fillStyle = '#fbcfe8';
          ctx.beginPath();
          ctx.ellipse(0, -obs.height * 0.55, obs.width * 0.28, obs.width * 0.23, 0, 0, Math.PI * 2);
          ctx.fill();

          // Cheerful black eyes
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(-obs.width * 0.09, -obs.height * 0.58, 2.5, 0, Math.PI * 2);
          ctx.arc(obs.width * 0.09, -obs.height * 0.58, 2.5, 0, Math.PI * 2);
          ctx.fill();

        } else if (obs.type === 'sandpile') {
          // Coast sand heap
          ctx.fillStyle = '#ca8a04'; // gold sand-600
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.5, 0);
          ctx.quadraticCurveTo(0, -obs.height * 1.05, obs.width * 0.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#eab308'; // golden highlight 500
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.2, 0);
          ctx.quadraticCurveTo(0, -obs.height * 0.75, obs.width * 0.3, 0);
          ctx.closePath();
          ctx.fill();

        } else if (obs.type === 'box') {
          // All-Terrain cargo box/crate roadblock
          ctx.fillStyle = '#a16207'; // yellow-700
          ctx.fillRect(-obs.width * 0.45, -obs.height * 0.9, obs.width * 0.9, obs.height * 0.9);
          // wooden crossbars
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-obs.width * 0.4, -obs.height * 0.85, obs.width * 0.8, obs.height * 0.8);
          // cross line
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.4, -obs.height * 0.85);
          ctx.lineTo(obs.width * 0.4, -obs.height * 0.05);
          ctx.stroke();

        } else if (obs.type === 'swinging_vine') {
          // Dangling wild green jungle vine
          ctx.strokeStyle = '#15803d'; // green-700
          ctx.lineWidth = Math.max(1.5, obs.width * 0.12);
          ctx.beginPath();
          ctx.moveTo(0, -obs.y * 0.85); // starts at horizon/sky level
          ctx.bezierCurveTo(-15, -obs.y * 0.4, 15, -obs.y * 0.15, 0, 0);
          ctx.stroke();
          
          // Draw hanging leaves at the bottom end
          ctx.fillStyle = '#22c55e'; // green-500
          ctx.beginPath();
          ctx.ellipse(0, 0, obs.width * 0.4, obs.height * 0.6, 0, 0, Math.PI * 2);
          ctx.ellipse(-obs.width * 0.3, -obs.height * 0.2, obs.width * 0.25, obs.height * 0.35, Math.PI/4, 0, Math.PI * 2);
          ctx.ellipse(obs.width * 0.3, -obs.height * 0.2, obs.width * 0.25, obs.height * 0.35, -Math.PI/4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#166534';
          ctx.lineWidth = 1;
          ctx.stroke();

        } else if (obs.type === 'pitfall') {
          // Deep dark void crater/pit in the road
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.ellipse(0, 0, obs.width * 0.55, obs.height * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.ellipse(0, 0, obs.width * 0.45, obs.height * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
            const rx = obs.width * (0.42 + Math.sin(angle * 5) * 0.05) * Math.cos(angle);
            const ry = obs.height * (0.28 + Math.cos(angle * 3) * 0.04) * Math.sin(angle);
            if (angle === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          ctx.stroke();

        } else if (obs.type === 'rogue_wave') {
          // Splashing blue wave rolling across road
          const waveGrad = ctx.createLinearGradient(0, -obs.height, 0, 0);
          waveGrad.addColorStop(0, '#38bdf8');
          waveGrad.addColorStop(0.5, '#0284c7');
          waveGrad.addColorStop(1, 'rgba(30, 58, 138, 0.6)');
          
          ctx.fillStyle = waveGrad;
          ctx.beginPath();
          ctx.moveTo(-obs.width * 0.5, 0);
          ctx.bezierCurveTo(-obs.width * 0.25, -obs.height * 1.3, obs.width * 0.25, -obs.height * 0.9, obs.width * 0.5, 0);
          ctx.closePath();
          ctx.fill();
          
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(-obs.width * 0.1, -obs.height * 0.8, obs.width * 0.15, 0, Math.PI * 2);
          ctx.arc(obs.width * 0.15, -obs.height * 0.7, obs.width * 0.12, 0, Math.PI * 2);
          ctx.arc(-obs.width * 0.3, -obs.height * 0.6, obs.width * 0.1, 0, Math.PI * 2);
          ctx.fill();

        } else if (obs.type === 'sand_trap') {
          // Warning sand patch
          ctx.fillStyle = 'rgba(217, 119, 6, 0.45)';
          ctx.beginPath();
          ctx.ellipse(0, 0, obs.width * 0.55, obs.height * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
          ctx.beginPath();
          ctx.ellipse(-obs.width * 0.15, -obs.height * 0.05, obs.width * 0.3, obs.height * 0.2, 0, 0, Math.PI * 2);
          ctx.ellipse(obs.width * 0.2, obs.height * 0.05, obs.width * 0.22, obs.height * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.ellipse(0, 0, obs.width * 0.58, obs.height * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.restore();
      });

      // D. Draw Particles system
      particles.current.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // E. DRAW RAFI THE GIRAFFE ON HIS BLUE MOTORBIKE!
      // Sitting vertically at Y range [360, 470] centered on current bikeX
      ctx.save();
      ctx.translate(bikeX.current, 410);

      // Bike sway angle mimicking steering velocity
      const steeringTilt = Math.min(Math.max(bikeVx.current * 0.018, -0.16), 0.16);
      ctx.rotate(steeringTilt);

      // Rear tire (drawn thick on the tarmac pavement)
      ctx.fillStyle = '#0f172a'; // ultra-dark slate grey
      ctx.beginPath();
      ctx.roundRect(-16, 5, 32, 28, 6);
      ctx.fill();
      
      // Rear tire tread ridges
      ctx.fillStyle = '#334155';
      ctx.fillRect(-16, 12, 32, 4);
      ctx.fillRect(-16, 22, 32, 4);

      // Sleek Cruiser Blue Bike Frame, Fuel Tank, Chrome Engine block
      // 1. Sleek metallic cruiser chrome engine block
      ctx.fillStyle = '#94a3b8'; // silver chrome
      ctx.fillRect(-12, -22, 24, 25);
      ctx.fillStyle = '#cbd5e1'; // shinier chrome panel
      ctx.fillRect(-8, -19, 16, 11);
      // Engine exhaust lines
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      for (let ey = -16; ey <= -11; ey += 3) {
        ctx.beginPath();
        ctx.moveTo(-10, ey);
        ctx.lineTo(10, ey);
        ctx.stroke();
      }

      // Exhaust Tailpipe emitting dynamic exhaust smoke particles
      const exhaustX = 14;
      const exhaustY = 4;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(exhaustX, -4, 4, 18);
      
      // Exhaust particles spawning depending on engine throttle/speed
      if (gameFrameCount.current % (controlsState.Throttle ? 4 : 8) === 0) {
        spawnParticle(
          bikeX.current + exhaustX + (steeringTilt * 12), 
          410 + exhaustY + 6, 
          0.8 + (Math.random() * 0.5), 
          1.2 + (Math.random() * 0.8), 
          'smoke', 
          'rgba(203, 213, 225, 0.5)'
        );
      }

      // 2. Shiny blue cruiser fuel body fender
      const fuelGrad = ctx.createLinearGradient(-13, -25, 13, -25);
      const isColorful = theme === 'colorful';
      fuelGrad.addColorStop(0, isColorful ? '#FF6B35' : '#1d4ed8'); // var(--accent) or classic metallic royal blue
      fuelGrad.addColorStop(0.5, isColorful ? '#FFD700' : '#60a5fa'); // var(--gold)
      fuelGrad.addColorStop(1, isColorful ? '#FF6B35' : '#1d4ed8');
      
      ctx.fillStyle = fuelGrad;
      ctx.beginPath();
      ctx.ellipse(0, -25, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear Red Taillight block
      ctx.fillStyle = '#ef4444'; // glowing red LED
      ctx.shadowColor = '#f87171';
      ctx.shadowBlur = Math.sin(timestamp * 0.012) * 5 + 8;
      ctx.fillRect(-6, -6, 12, 6);
      ctx.shadowBlur = 0; // reset glow shadow
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-4, -5, 8, 2);

      // Handlebars and rearview mirrors
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-12, -35);
      ctx.lineTo(-24, -38);
      ctx.lineTo(-26, -34);
      ctx.moveTo(12, -35);
      ctx.lineTo(24, -38);
      ctx.lineTo(26, -34);
      ctx.stroke();

      // Rearview mirror circles
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(-26, -38, 4, 0, Math.PI * 2);
      ctx.arc(26, -38, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Handlebar rubber grips
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-27, -35, 6, 3);
      ctx.fillRect(21, -35, 6, 3);

      // RAFI GIRAFFE - Long yellow giraffe body, spots, neck, head, and cute racing goggles!
      ctx.fillStyle = '#f59e0b'; // golden amber-500 giraffe fur skin
      // Rafi's lower body/back sitting in the seat
      ctx.beginPath();
      ctx.roundRect(-8, -26, 16, 14, 5);
      ctx.fill();

      // Giraffe spots on back
      ctx.fillStyle = '#78350f'; // mahogany-800 spots
      ctx.beginPath();
      ctx.arc(-5, -23, 2, 0, Math.PI * 2);
      ctx.arc(4, -22, 1.8, 0, Math.PI * 2);
      ctx.arc(-2, -18, 1.6, 0, Math.PI * 2);
      ctx.arc(5, -16, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // ─── RAFI'S EXTRA LONG GIRAFFE NECK stretching straight up! ───
      const neckWidth = 7;
      const neckHeight = 56;
      const neckYOffset = -26;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-neckWidth / 2, neckYOffset - neckHeight, neckWidth, neckHeight);

      // Spots all along the gorgeous neck
      ctx.fillStyle = '#78350f';
      const spotsCount = 6;
      for (let sp = 0; sp < spotsCount; sp++) {
        const spotY = neckYOffset - 8 - (sp * 8.6);
        const spotX = (sp % 2 === 0 ? -1.8 : 1.8);
        ctx.beginPath();
        ctx.arc(spotX, spotY, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // ─── RAFI'S HEAD ───
      const headY = neckYOffset - neckHeight;
      ctx.fillStyle = '#f59e0b'; // golden-giraffe head
      ctx.beginPath();
      ctx.ellipse(0, headY - 4, 8, 7, -0.05, 0, Math.PI * 2);
      ctx.fill();
      // cute snout extending forward slightly from perspective (top-rear looking forward)
      ctx.beginPath();
      ctx.ellipse(2, headY - 8, 4, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Elegant cute ears pointing sideways
      ctx.beginPath();
      ctx.ellipse(-9, headY - 5, 4, 1.8, -Math.PI / 8, 0, Math.PI * 2);
      ctx.ellipse(9, headY - 5, 4, 1.8, Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();
      // pink inner ears
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.ellipse(-8, headY - 5, 2.5, 1.0, -Math.PI / 8, 0, Math.PI * 2);
      ctx.ellipse(8, headY - 5, 2.5, 1.0, Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();

      // Rafi horns (Ossicones) on head
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-3, headY - 11);
      ctx.lineTo(-4, headY - 16);
      ctx.moveTo(3, headY - 11);
      ctx.lineTo(4, headY - 16);
      ctx.stroke();

      ctx.fillStyle = '#78350f'; // mahogany tips
      ctx.beginPath();
      ctx.arc(-4, headY - 16, 1.8, 0, Math.PI * 2);
      ctx.arc(4, headY - 16, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // ─── THE ADORABLE RACING GOGGLES ───
      ctx.strokeStyle = '#1e293b'; // black strap around rear of head
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-7, headY - 4);
      ctx.lineTo(7, headY - 4);
      ctx.stroke();

      // Chrome rimmed aviator style lens cups on ears sides
      ctx.fillStyle = '#0284c7'; // shiny turquoise sky glass lens
      ctx.beginPath();
      ctx.arc(-4, headY - 4, 3, 0, Math.PI * 2);
      ctx.arc(4, headY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0'; // silver frame
      ctx.lineWidth = 1;
      ctx.stroke();
      
      // Lens glass glare star
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(-5, -5 + headY, 1.5, 1.5);
      ctx.fillRect(3, -5 + headY, 1.5, 1.5);

      // ─── RED SCARF FLUTTERING WILDLY ───
      // Waving in back-left direction dynamically driven by wind, velocity, and time!
      ctx.strokeStyle = '#ef4444'; // red-500
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      
      const waveFreq = timestamp * 0.024;
      const waveLength = 18;
      const windDriftScale = currentLevel.windSpeed > 0 ? (windSway.current * 18) : 0;
      
      ctx.beginPath();
      // tied around neck base point
      ctx.moveTo(0, neckYOffset);
      
      // wave points
      const waveOffset1 = Math.sin(waveFreq) * 5 + windDriftScale;
      const waveOffset2 = Math.cos(waveFreq * 0.7) * 7 + windDriftScale * 1.5;
      
      ctx.bezierCurveTo(
        -8, neckYOffset + 2 + (waveOffset1 * 0.3), 
        -15 - (playerSpeed.current * 0.8), neckYOffset + 6 + waveOffset1, 
        -25 - (playerSpeed.current * 1.5), neckYOffset + 4 + waveOffset2
      );
      ctx.stroke();

      // Draw scarf tassles
      ctx.fillStyle = '#b91c1c'; // dark red
      ctx.beginPath();
      ctx.arc(-25 - (playerSpeed.current * 1.5), neckYOffset + 4 + waveOffset2, 3, 0, Math.PI * 2);
      ctx.fill();

      // If shield is active, draw glowing translucent blue bubble around Rafi's bike
      if (shieldActive.current) {
        ctx.save();
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 15 + Math.sin(timestamp * 0.01) * 5;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 3;
        
        // gradient for inner fill glow
        const shieldGrad = ctx.createRadialGradient(0, -35, 10, 0, -35, 75);
        shieldGrad.addColorStop(0, 'rgba(56, 189, 248, 0.1)');
        shieldGrad.addColorStop(0.85, 'rgba(56, 189, 248, 0.25)');
        shieldGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        
        ctx.fillStyle = shieldGrad;
        ctx.beginPath();
        ctx.arc(0, -35, 75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // draw futuristic shield arcs inside
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -35, 65, -Math.PI / 4, Math.PI / 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -35, 65, Math.PI * 0.75, Math.PI * 1.25);
        ctx.stroke();
        
        ctx.restore();
      }

      ctx.restore();

      // F. Draw visual screen-level wind gusts blowing horizontally (Level 2)
      if (currentLevel.windSpeed > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.5;
        
        // multiple ambient thin blowing wind lines
        for (let w = 0; w < 4; w++) {
          const windY = 130 + w * 90 + Math.sin(timestamp * 0.002 + w) * 20;
          const windStartX = ((timestamp * 0.45 + w * 250) % 1100) - 200;
          
          ctx.beginPath();
          ctx.moveTo(windStartX, windY);
          // length of line matching wind direction intensity
          ctx.lineTo(windStartX + 120 + Math.abs(windSway.current) * 80, windY);
          ctx.stroke();
        }
      }

      // Continue animating
      requestRef.current = requestAnimationFrame(updateAndRender);
    };

    // Helper to spawn nice particles
    const spawnParticle = (
      x: number, y: number, 
      vx: number, vy: number, 
      type: Particle['type'], 
      color: string
    ) => {
      particles.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx,
        vy,
        size: type === 'smoke' ? 5 + Math.random() * 8 : type === 'spark' ? 2 + Math.random() * 2 : 3 + Math.random() * 4,
        color,
        alpha: 1.0,
        type,
        decay: type === 'smoke' ? 0.015 : type === 'spark' ? 0.04 : 0.035,
      });
    };

    requestRef.current = requestAnimationFrame(updateAndRender);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [gameState, currentLevelIdx, theme, controlsState, stats]);

  // Handle Level switching directly
  const handleLevelSelect = (levelIdx: number) => {
    setCurrentLevelIdx(levelIdx);
    handleReset(levelIdx);
  };

  // Tree drawing drawing helper
  const drawSafariTree = (
    ctx: CanvasRenderingContext2D, 
    x: number, y: number, 
    scale: number, 
    leafColor: string
  ) => {
    ctx.save();
    ctx.translate(x, y);
    
    // trunk
    ctx.fillStyle = '#451a03'; // brown-900
    ctx.fillRect(-scale * 0.1, -scale * 0.6, scale * 0.2, scale * 0.6);
    
    // leaf bundles
    ctx.fillStyle = leafColor;
    ctx.beginPath();
    ctx.arc(0, -scale * 0.6, scale * 0.35, 0, Math.PI * 2);
    ctx.arc(-scale * 0.2, -scale * 0.78, scale * 0.28, 0, Math.PI * 2);
    ctx.arc(scale * 0.2, -scale * 0.78, scale * 0.28, 0, Math.PI * 2);
    ctx.arc(0, -scale * 0.98, scale * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Cactus drawing helper
  const drawDesertCactus = (
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    scale: number,
    color: string
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;

    // Main trunk
    const w = scale * 0.22;
    const h = scale * 0.95;
    
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h, w, h, w / 4);
      ctx.fill();

      // Left arm
      ctx.beginPath();
      ctx.roundRect(-w * 1.5, -h * 0.6, w * 1.5, w * 0.9, w / 4);
      ctx.roundRect(-w * 1.5, -h * 0.85, w * 0.9, h * 0.35, w / 4);
      ctx.fill();

      // Right arm
      ctx.beginPath();
      ctx.roundRect(0, -h * 0.45, w * 1.5, w * 0.9, w / 4);
      ctx.roundRect(w * 0.6, -h * 0.75, w * 0.9, h * 0.4, w / 4);
      ctx.fill();
    } else {
      ctx.fillRect(-w / 2, -h, w, h);
      ctx.fillRect(-w * 1.5, -h * 0.6, w * 1.5, w * 0.9);
      ctx.fillRect(-w * 1.5, -h * 0.85, w * 0.9, h * 0.35);
      ctx.fillRect(0, -h * 0.45, w * 1.5, w * 0.9);
      ctx.fillRect(w * 0.6, -h * 0.75, w * 0.9, h * 0.4);
    }

    ctx.restore();
  };

  return (
    <div className={`min-h-screen py-6 px-4 transition-all duration-500 font-sans leading-relaxed relative ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'art-jungle-bg text-slate-950'
    }`} id="main-frame-safari">
      
      {/* BACKGROUND DECORATION ELEMENT: Soft ambient mesh gradient */}
      <div className="absolute inset-0 max-h-screen overflow-hidden pointer-events-none z-0">
        <div className={`absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full filter blur-[140px] opacity-25 mix-blend-screen ${
          theme === 'dark' ? 'bg-indigo-900' : 'bg-amber-300/40'
        }`} />
        <div className={`absolute bottom-1/4 right-1/4 w-[450px] h-[450px] rounded-full filter blur-[130px] opacity-20 mix-blend-multiply ${
          theme === 'dark' ? 'bg-emerald-950' : 'bg-orange-300/40'
        }`} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10 space-y-6">
        
        {/* TOP LEVEL BAR: Custom Glassmorphic Header */}
        <header className={`rounded-2xl p-4 md:px-6 flex items-center justify-between border-3 md:border-4 transition-all duration-300 ${
          theme === 'dark' 
            ? 'bg-slate-900/95 border-slate-950 shadow-[4px_4px_0_0_#000] text-slate-100' 
            : 'bg-[#F3CA40] border-black shadow-[4px_4px_0_0_#000] text-black font-display'
        }`} id="app-header-safari">
          <div className="flex items-center space-x-3">
            <span className="text-3xl" role="img" aria-label="Giraffe">🦒</span>
            <div>
              <h1 className="text-lg md:text-xl font-black font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-500">
                Rafi's Motorbike Adventure
              </h1>
              <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-800'} font-bold`}>Noam Gold AI 2026 Game Studio</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Audio Toggle button */}
            <button
              onClick={handleToggleMute}
              className={`p-2.5 rounded-xl border-2 transition-all duration-300 cursor-pointer ${
                theme === 'dark' 
                  ? 'border-slate-950 bg-slate-800 hover:bg-slate-750 text-white shadow-[2px_2px_0_0_#000]' 
                  : 'border-black bg-white hover:bg-amber-100 text-black shadow-[2px_2px_0_0_#000]'
              }`}
              title={isMuted ? "Unmute Engine & Music" : "Mute Sound"}
              id="audio-toggle-btn"
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-red-500" /> : <Volume2 className="w-5 h-5 text-emerald-600" />}
            </button>

            {/* Theme Switcher Toggle */}
            <button
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'colorful' : 'dark'))}
              className={`px-3 py-2 text-xs font-black rounded-xl border-2 transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
                theme === 'dark'
                  ? 'border-slate-950 bg-slate-800 hover:bg-slate-750 hover:text-amber-400 text-white shadow-[2px_2px_0_0_#000]'
                  : 'border-black bg-[#FF6B35] hover:bg-[#ff8558] text-black shadow-[2px_2px_0_0_#000]'
              }`}
              id="toggle-theme-btn"
            >
              <Compass className="w-4 h-4 animate-spin-slow" />
              <span>{theme === 'dark' ? 'COSMIC DARK' : 'COLORFUL SAFARI'}</span>
            </button>
          </div>
        </header>

        {/* MAIN USER BENTO GRID SYSTEM LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="bento-box-grid">
          
          {/* ────── BENTO BOX CARD 1: MAIN GAMEPLAY FIELD (8 Columns) ────── */}
          <section className="lg:col-span-8 flex flex-col space-y-4" id="main-game-stage-card">
            
            <div className={`rounded-3xl border-[4px] overflow-hidden relative transition-colors duration-300 ${isShaking ? 'animate-screen-shake' : ''} ${
              theme === 'dark' ? 'bg-slate-900/95 border-slate-950 shadow-[6px_6px_0_0_#000]' : 'bg-white border-black shadow-[8px_8px_0_0_#000]'
            }`}>
              
              {/* Active Wind Overlay Indicator Bar (shown playing inside level 2) */}
              {gameState === 'playing' && (
                <div className="absolute top-3 left-3 px-3 py-1.5 bg-black/85 border-2 border-white text-white font-black text-xs z-20 font-display shadow-[2px_2px_0_0_#000]" style={{ transform: 'skewX(-10deg)' }} id="wind-overlay-strip">
                  <div className="flex items-center space-x-2">
                    <Wind className={`w-4 h-4 text-[#00f2fe] ${currentLevel.windSpeed > 0 ? 'animate-bounce' : ''}`} />
                    <span>
                      WIND: {currentLevel.windSpeed > 0 
                        ? `${Math.round(currentLevel.windSpeed + windSway.current * 8)} KTS` 
                        : "CALM"}
                    </span>
                    {currentLevel.windSpeed > 0 && (
                      <span className="text-[14px] text-[#00f2fe] drop-shadow-[0_0_8px_#fff]" style={{ transform: `rotate(${windSway.current > 0 ? 0 : 180}deg)`, display: 'inline-block' }}>➔</span>
                    )}
                  </div>
                </div>
              )}

              {/* Active Power-up Progress HUD indicators */}
              {gameState === 'playing' && (boostDuration > 0 || shieldDuration > 0) && (
                <div className="absolute top-16 left-3 space-y-2 z-20 flex flex-col font-mono" id="active-powerups-hud">
                  {boostDuration > 0 && (
                    <div className="px-2.5 py-1.5 bg-slate-900/95 border border-sky-500/50 rounded-lg text-sky-400 font-extrabold text-[10px] flex items-center space-x-2 shadow-[2px_2px_0_0_rgba(14,165,233,0.3)]">
                      <Zap className="w-3.5 h-3.5 text-sky-400 fill-current animate-bounce" />
                      <span className="tracking-tight">BOOST:</span>
                      <div className="w-14 h-1.5 rounded bg-slate-950 overflow-hidden">
                        <div className="h-full bg-sky-400" style={{ width: `${boostDuration}%` }} />
                      </div>
                    </div>
                  )}
                  {shieldDuration > 0 && (
                    <div className="px-2.5 py-1.5 bg-slate-900/95 border border-amber-500/50 rounded-lg text-amber-400 font-extrabold text-[10px] flex items-center space-x-2 shadow-[2px_2px_0_0_rgba(245,158,11,0.3)]">
                      <Shield className="w-3.5 h-3.5 text-amber-400 fill-current animate-pulse" />
                      <span className="tracking-tight">SHIELD:</span>
                      <div className="w-14 h-1.5 rounded bg-slate-950 overflow-hidden">
                        <div className="h-full bg-amber-400" style={{ width: `${shieldDuration}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ACTIVE HUD OVERLAYS */}
              {gameState === 'playing' && (
                <div className="absolute top-3 right-3 flex items-center space-x-2.5 text-xs font-display z-20" id="hud-score-widget">
                  {/* Combos ticker */}
                  {stats.comboCount > 2 && (
                    <motion.div 
                      initial={{ scale: 0.5 }} 
                      animate={{ scale: 1 }}
                      className="px-2.5 py-1 bg-[#FF6B35] text-black border-2 border-black rounded font-black flex items-center gap-1 text-[11px] shadow-[2px_2px_0_0_#000]"
                      style={{ transform: 'skewX(-10deg)' }}
                    >
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      <span>{stats.comboCount}X COMBO</span>
                    </motion.div>
                  )}

                  <div className="px-3 py-1 bg-black border-2 border-white text-white font-black flex items-center space-x-1 shadow-[2px_2px_0_0_#000]" style={{ transform: 'skewX(-10deg)' }}>
                    <span className="text-[#FFD700]">SCORE:</span>
                    <span className="text-[#FFD700]">{stats.score}</span>
                  </div>

                  <div className="px-3 py-1 bg-black border-2 border-white text-white font-black flex items-center space-x-1 shadow-[2px_2px_0_0_#000]" style={{ transform: 'skewX(-10deg)' }}>
                    <span className="text-[#FFD700]">LEAVES:</span>
                    <span>{stats.leavesCollected} / {currentLevel.targetLeaves}</span>
                  </div>

                  <div className="px-3 py-1 bg-black border-2 border-white text-white font-black flex items-center space-x-1 shadow-[2px_2px_0_0_#000]" style={{ transform: 'skewX(-10deg)' }}>
                    <span className="text-[#38bdf8]">TIME:</span>
                    <span>{formatTime(stats.timeElapsed)}</span>
                  </div>
                </div>
              )}

              {/* GAME SCREEN VIEWS CONTAINER */}
              <div className="relative aspect-[16/10] w-full min-h-[300px] md:min-h-[460px] bg-slate-950 flex items-center justify-center overflow-hidden">
                
                {/* 1. Welcome Splash view */}
                {gameState === 'welcome' && (
                  <div className="absolute inset-0 flex flex-col justify-between p-6 z-30" id="welcome-screen-overlay">
                    
                    {/* Background Hero illustration image */}
                    <img 
                      src={rafiHeroImg} 
                      alt="Rafi the Giraffe riding a Motorcycle through coast highway" 
                      className="absolute inset-0 w-full h-full object-cover brightness-40 saturate-125 select-none pointer-events-none"
                      referrerPolicy="no-referrer"
                    />

                    {/* Gradient backing to keep layout highly readable */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-900/90 z-0" />
                    
                    {/* Corner badges */}
                    <div className="relative z-10 flex justify-between items-start">
                      <span className="px-3 py-1 text-[10px] font-black font-mono tracking-widest bg-[#FFD700] text-slate-950 rounded border border-black shadow">
                        GIRAFFE MOTOR ACADEMY
                      </span>
                      <span className="px-2.5 py-1 text-[10px] font-black font-mono text-slate-300">
                        VER: 1.2.6-2026
                      </span>
                    </div>

                    {/* Centered Tilted Comic-Book Panel */}
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
                      <div className="w-[92%] max-w-[480px] bg-[#F3CA40] p-1 border-[4px] md:border-[8px] border-black rotate-[-1.5deg] shadow-[6px_6px_0_0_#000]">
                        <div className="bg-white p-4 md:p-5 border-3 md:border-4 border-black text-black flex flex-col items-center text-center space-y-2.5">
                          
                          {/* TAB SWITCHER */}
                          <div className="flex w-full border-b-2 border-black font-display text-[10px] md:text-xs">
                            <button
                              onClick={() => setWelcomeTab('menu')}
                              className={`flex-1 py-1.5 font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${welcomeTab === 'menu' ? 'bg-black text-white' : 'bg-[#EDC9AF] text-black hover:bg-amber-100'}`}
                            >
                              <span>🕹️</span> PLAY RIDE
                            </button>
                            <button
                              onClick={() => setWelcomeTab('leaderboard')}
                              className={`flex-1 py-1.5 font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${welcomeTab === 'leaderboard' ? 'bg-black text-white' : 'bg-[#EDC9AF] text-black hover:bg-amber-100'}`}
                            >
                              <span>🏆</span> CHAMPIONS
                            </button>
                          </div>

                          {welcomeTab === 'menu' ? (
                            <>
                              {/* Circle 🦒 badge */}
                              <div className="w-12 h-12 md:w-16 md:h-16 bg-[#FF6B35] rounded-full border-4 border-black flex items-center justify-center overflow-hidden">
                                <span className="text-3xl md:text-4xl">🦒</span>
                              </div>

                              <h2 className="text-xl md:text-3xl font-black italic tracking-tighter leading-none text-black font-display">
                                RAFI RIDER
                              </h2>
                              <p className="font-black uppercase text-[9px] md:text-xs text-gray-800 tracking-wider font-display">
                                Jungle Sprint • Coastal Chaos • Acacia Hunt
                              </p>

                              <p className="text-[10px] md:text-xs text-slate-700 leading-tight font-sans font-bold">
                                Ride alongside Rafi on his custom high-chassis bike! Swap levels, dodge obstacles, and harvest fresh Golden Acacia leaves.
                              </p>

                              {/* Large play button */}
                              <button
                                onClick={() => handleReset(0)}
                                className="w-full bg-black text-white py-2 md:py-3 font-black text-sm md:text-base border-b-4 border-gray-700 active:border-b-0 hover:bg-gray-800 active:translate-y-1 transition-all cursor-pointer font-display"
                                id="play-button"
                              >
                                PLAY ADVENTURE NOW
                              </button>

                              {/* Level buttons embedded */}
                              <div className="grid grid-cols-3 gap-1.5 w-full pt-0.5">
                                {LEVELS.map((lvl, index) => (
                                  <button
                                    key={lvl.id}
                                    onClick={() => handleReset(index)}
                                    className="p-1.5 border-2 border-black bg-[#EDC9AF] hover:bg-amber-100 transition-all text-left text-[9px] font-black text-black cursor-pointer font-display"
                                  >
                                    <div className="flex justify-between items-center font-black">
                                      <span>{lvl.name.split(':')[0]}</span>
                                      <span className="text-[8px] text-[#FF6B35]">🌿{lvl.targetLeaves}</span>
                                    </div>
                                    <p className="text-[8px] text-gray-700 truncate font-sans font-semibold leading-none mt-0.5">{lvl.name.split(':')[1]}</p>
                                  </button>
                                ))}
                              </div>

                              <div className="flex flex-col gap-1 w-full text-left font-mono border-t border-slate-200 pt-2 text-[9px] md:text-xs text-slate-500">
                                <div className="flex justify-between font-bold">
                                  <p>HIGH SCORE: {highScores.score.toLocaleString()} PTS</p>
                                  <p>V 1.2.6</p>
                                </div>
                                <div className="flex justify-between text-[8px] md:text-[10px] font-semibold text-slate-400">
                                  <p>MOST LEAVES: 🌿 {highScores.leaves}</p>
                                  <p>RECORD DISTANCE: 🏁 {Math.round(highScores.distance)}M</p>
                                </div>
                              </div>
                            </>
                          ) : (
                            <div className="w-full flex flex-col space-y-2 py-1 text-left">
                              <div className="flex items-center justify-center space-x-2 pb-1 border-b-2 border-dashed border-black">
                                <span className="text-xl">🏆</span>
                                <h3 className="text-base md:text-lg font-black italic tracking-tight font-display text-black">SERENGETI CHAMPIONS</h3>
                              </div>
                              
                              <div className="space-y-1 font-mono text-[9px] md:text-[11px]">
                                <div className="grid grid-cols-12 gap-1 font-black uppercase text-gray-500 border-b border-black pb-0.5 mb-1 text-[8px] md:text-[10px]">
                                  <span className="col-span-2">RANK</span>
                                  <span className="col-span-4">RIDER</span>
                                  <span className="col-span-3 text-right">🌿 LEAVES</span>
                                  <span className="col-span-3 text-right">SCORE</span>
                                </div>
                                
                                <div className="max-h-[140px] md:max-h-[170px] overflow-y-auto space-y-0.5 pr-1" id="leaderboard-scroll-container">
                                  {leaderboard.map((entry, idx) => (
                                    <div 
                                      key={entry.id} 
                                      className={`grid grid-cols-12 gap-1 py-0.5 px-1 rounded border border-transparent ${idx === 0 ? 'bg-amber-100 border-amber-300 font-bold' : ''}`}
                                    >
                                      <span className="col-span-2 font-black">{idx + 1}.</span>
                                      <span className="col-span-4 truncate font-black text-gray-800">{entry.playerName}</span>
                                      <span className="col-span-3 text-right font-semibold text-emerald-600">🌿 {entry.leavesCollected}</span>
                                      <span className="col-span-3 text-right font-black text-[#FF6B35]">{entry.score.toLocaleString()}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              
                              <div className="border-t border-slate-200 pt-2 text-[8px] md:text-[9px] text-slate-500 flex justify-between font-mono">
                                <span>Saves automatically between sessions</span>
                                <button 
                                  onClick={() => {
                                    if (confirm("Are you sure you want to reset the local leaderboard to default champions?")) {
                                      setLeaderboard(DEFAULT_LEADERBOARD);
                                      setSafeItem('rafi_leaderboard', JSON.stringify(DEFAULT_LEADERBOARD));
                                    }
                                  }}
                                  className="text-[#FF6B35] underline font-bold hover:text-red-500 cursor-pointer"
                                >
                                  RESET BOARD
                                </button>
                              </div>
                            </div>
                          )}

                        </div>
                      </div>
                    </div>

                  </div>
                )}

                {/* 2. Pause Overlay Screen */}
                {gameState === 'paused' && (
                  <div className="absolute inset-0 bg-black/60 z-30 flex items-center justify-center p-6" id="pause-screen-overlay">
                    <div className="w-[90%] max-w-[350px] bg-[#F3CA40] p-1 border-4 border-black rotate-[1deg] shadow-[4px_4px_0_0_#000]">
                      <div className="bg-white p-6 border-3 border-black text-black flex flex-col items-center text-center space-y-3">
                        <div className="w-14 h-14 rounded-full bg-white border-3 border-black flex items-center justify-center shadow-[2px_2px_0_0_#000]">
                          <Pause className="w-6 h-6 text-[#FF6B35] fill-current" />
                        </div>
                        
                        <h3 className="text-xl font-black font-display text-black">RIDE PAUSED</h3>
                        <p className="text-xs text-slate-700 leading-snug font-bold">Take a short breath! Press resume to restart Rafi's steering engine.</p>

                        <div className="flex flex-col gap-2 w-full pt-1 font-display">
                          <button
                            onClick={() => setGameState('playing')}
                            className="w-full bg-[#FF6B35] text-black py-2.5 font-black text-sm border-2 border-black shadow-[2px_2px_0_0_#000] hover:bg-[#ff8558] cursor-pointer"
                            id="resume-btn"
                          >
                            RESUME RIDE
                          </button>
                          <button
                            onClick={() => handleReset(currentLevelIdx)}
                            className="w-full bg-white text-black py-2 font-black text-xs border-2 border-black hover:bg-slate-100 cursor-pointer"
                            id="restart-pause-btn"
                          >
                            RESTART LEVEL
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Level Finished / Clear Overlay Screen */}
                {theme === 'colorful' ? (
                  gameState === 'level_clear' && (
                    <div className="absolute inset-0 bg-black/60 z-30 flex items-center justify-center p-4" id="level-clear-overlay">
                      <div className="w-[90%] max-w-[400px] bg-[#F3CA40] p-1 border-4 border-black rotate-[-1.5deg] shadow-[6px_6px_0_0_#000]">
                        <div className="bg-white p-6 border-3 border-black text-black flex flex-col items-center text-center space-y-3">
                          <div className="w-16 h-16 rounded-full bg-[#10B981] border-4 border-black text-white flex items-center justify-center text-3xl shadow-[3px_3px_0_0_#000]">
                            🎉
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-black tracking-widest text-[#10B981] uppercase font-display">
                              LEVEL COMPLETE!
                            </span>
                            <h3 className="text-2xl font-black font-display text-black">
                              GREAT JOB, RAFI!
                            </h3>
                            <p className="text-xs text-slate-700 leading-tight font-bold font-sans">
                              Successfully gathered all {currentLevel.targetLeaves} Golden Acacia Leaves!
                            </p>
                          </div>

                          {/* Stats summary list */}
                          <div className="bg-[#EDC9AF] border-2 border-black p-3 grid grid-cols-2 gap-2 text-left w-full text-[11px] font-display font-black text-black shadow-[2px_2px_0_0_#000]">
                            <div>
                              <p className="text-gray-800 text-[9px]">LEAVES Collected:</p>
                              <p className="text-[#2D5A27] text-xs">🌿 {stats.leavesCollected}</p>
                            </div>
                            <div>
                              <p className="text-gray-800 text-[9px]">MAX COMBO STRING:</p>
                              <p className="text-[#FF6B35] text-xs">🔥 {stats.maxCombo}X</p>
                            </div>
                            <div>
                              <p className="text-gray-800 text-[9px]">TIME / TARGET TIME:</p>
                              <p className="text-blue-800 text-xs">⏱️ {stats.timeElapsed}s / {currentLevel.id === 1 ? 45 : currentLevel.id === 2 ? 60 : 75}s</p>
                            </div>
                            <div>
                              <p className="text-gray-800 text-[9px]">SPEED TIME BONUS:</p>
                              <p className="text-yellow-600 text-xs">⏱️ +{Math.max(0, ((currentLevel.id === 1 ? 45 : currentLevel.id === 2 ? 60 : 75) - stats.timeElapsed) * 150)} PTS</p>
                            </div>
                            <div className="col-span-2 border-t border-black/25 pt-1 mt-1 flex justify-between items-center">
                              <span className="text-gray-800 text-[9px]">ACCUMULATED SCORE:</span>
                              <span className="text-base text-black font-black">✨ {stats.score}</span>
                            </div>
                          </div>

                          {/* Leaderboard Submission Box */}
                          {qualifiesForLeaderboard(stats.score) && (
                            <div className="w-full bg-[#EDC9AF] border-2 border-black p-3 flex flex-col space-y-1.5 shadow-[2px_2px_0_0_#000] text-left">
                              <p className="text-[9px] font-black uppercase text-gray-800 tracking-wider">🏆 SERENGETI CHAMPIONS LEADERBOARD!</p>
                              <p className="text-[9px] text-gray-700 leading-tight">You qualified for the top 10! Enter your name to immortalize your ride:</p>
                              {!isScoreSubmitted ? (
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    maxLength={12}
                                    value={playerNameInput}
                                    onChange={(e) => setPlayerNameInput(e.target.value)}
                                    placeholder="RIDER_NAME"
                                    className="flex-1 px-2 py-1 border-2 border-black font-mono text-[11px] text-black uppercase"
                                  />
                                  <button
                                    onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                    className="px-3 py-1 bg-black text-white text-[10px] font-black hover:bg-gray-800 cursor-pointer"
                                  >
                                    SUBMIT
                                  </button>
                                </div>
                              ) : (
                                <div className="bg-emerald-100 border border-emerald-500 text-emerald-800 p-1.5 text-[9px] font-black rounded text-center">
                                  ✓ Score submitted! Visit the main menu tab to see your rank.
                                </div>
                              )}
                            </div>
                          )}

                          <div className="w-full pt-1">
                            {currentLevelIdx < LEVELS.length - 1 ? (
                              <button
                                onClick={() => handleReset(currentLevelIdx + 1)}
                                className="w-full bg-[#10B981] text-black py-3 font-black text-sm border-2 border-black shadow-[3px_3px_0_0_#000] hover:bg-emerald-500 hover:text-black cursor-pointer font-display"
                                id="next-level-btn"
                              >
                                ADVANCE TO {LEVELS[currentLevelIdx + 1].name.split(':')[0].toUpperCase()} ➜
                              </button>
                            ) : (
                              <button
                                onClick={() => setGameState('victory')}
                                className="w-full bg-[#FF6B35] text-black py-3 font-black text-sm border-2 border-black shadow-[3px_3px_0_0_#000] hover:bg-[#ff8558] cursor-pointer font-display"
                                id="victory-end-btn"
                              >
                                VIEW GRAND FINALE 👑
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  gameState === 'level_clear' && (
                    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-30 flex flex-col items-center justify-center p-6 space-y-5" id="level-clear-overlay">
                      <motion.div
                        initial={{ scale: 0.5, y: -20 }}
                        animate={{ scale: 1, y: 0 }}
                        className="w-16 h-16 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-3xl shadow-neon-emerald"
                      >
                        🎉
                      </motion.div>

                      <div className="text-center space-y-1.5">
                        <span className="text-[10px] font-black tracking-widest text-emerald-400 uppercase font-mono">
                          LEVEL SATISFIED!
                        </span>
                        <h3 className="text-3xl font-black font-display text-white">
                          GREAT JOB, GIRAFFE!
                        </h3>
                        <p className="text-xs text-slate-300 max-w-sm">
                          Rafi successfully gathered all {currentLevel.targetLeaves} Golden Acacia Leaves in {currentLevel.name.split(':')[0]}!
                        </p>
                      </div>

                      {/* Stats summary list */}
                      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 grid grid-cols-2 gap-3 text-left max-w-xs w-full text-xs font-mono">
                        <div>
                          <p className="text-slate-400">Leaves Harvested:</p>
                          <p className="font-bold text-base text-emerald-400">🌿 {stats.leavesCollected}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Max String Combo:</p>
                          <p className="font-bold text-base text-amber-500">🔥 {stats.maxCombo}x</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Time / Target Time:</p>
                          <p className="font-bold text-slate-300">⏱️ {stats.timeElapsed}s / {currentLevel.id === 1 ? 45 : currentLevel.id === 2 ? 60 : 75}s</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Speed Time Bonus:</p>
                          <p className="font-bold text-[#FF6B35]">⏱️ +{Math.max(0, ((currentLevel.id === 1 ? 45 : currentLevel.id === 2 ? 60 : 75) - stats.timeElapsed) * 150)} pts</p>
                        </div>
                        <div className="col-span-2 border-t border-slate-800 pt-2 flex justify-between items-center mt-1">
                          <p className="text-slate-400">Accumulated Score:</p>
                          <p className="font-black text-lg text-yellow-400">✨ {stats.score}</p>
                        </div>
                      </div>

                      {/* Leaderboard Submission Box */}
                      {qualifiesForLeaderboard(stats.score) && (
                        <div className="w-full bg-slate-900 border border-slate-800 p-4 flex flex-col space-y-2 max-w-xs rounded-xl text-left font-mono">
                          <p className="text-xs font-black text-amber-400 tracking-wider flex items-center gap-1.5">🏆 NEW HIGH RECORD RUN!</p>
                          <p className="text-[10px] text-slate-400 leading-tight">Your score qualified for the Top 10! Enter your ride name:</p>
                          {!isScoreSubmitted ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={12}
                                value={playerNameInput}
                                onChange={(e) => setPlayerNameInput(e.target.value)}
                                placeholder="RIDER_NAME"
                                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white uppercase focus:outline-none focus:ring-1 focus:ring-amber-400"
                              />
                              <button
                                onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-lg hover:bg-amber-400 cursor-pointer transition"
                              >
                                SUBMIT
                              </button>
                            </div>
                          ) : (
                            <div className="bg-emerald-950/40 border border-emerald-800 text-emerald-400 p-2 text-[10px] font-bold rounded-lg text-center">
                              ✓ Score logged in the archives!
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex space-x-3 w-full max-w-xs">
                        {currentLevelIdx < LEVELS.length - 1 ? (
                          <button
                            onClick={() => handleReset(currentLevelIdx + 1)}
                            className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs rounded-xl shadow-neon-emerald text-center transform hover:scale-105 active:scale-95 duration-200 cursor-pointer"
                            id="next-level-btn"
                          >
                            ADVANCE TO {LEVELS[currentLevelIdx + 1].name.split(':')[0].toUpperCase()} ➜
                          </button>
                        ) : (
                          <button
                            onClick={() => setGameState('victory')}
                            className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs rounded-xl shadow-neon-amber text-center transform hover:scale-105 duration-200 cursor-pointer"
                            id="victory-end-btn"
                          >
                            VIEW GRAND FINALE 👑
                          </button>
                        )}
                      </div>
                    </div>
                  )
                )}

                {/* 4. Grand Victory Finale Screen */}
                {theme === 'colorful' ? (
                  gameState === 'victory' && (
                    <div className="absolute inset-0 bg-black/70 z-30 flex items-center justify-center p-4" id="victory-screen-overlay">
                      <div className="w-[90%] max-w-[420px] bg-[#F3CA40] p-1 border-4 border-black rotate-[1.5deg] shadow-[6px_6px_0_0_#000]">
                        <div className="bg-white p-6 border-3 border-black text-black flex flex-col items-center text-center space-y-4">
                          <span className="text-5xl" role="img" aria-label="Crown">🏆</span>
                          
                          <div className="space-y-1">
                            <h3 className="text-2xl md:text-3xl font-black font-display text-black leading-none">
                              VICTORY SECURED!
                            </h3>
                            <p className="text-xs text-slate-700 leading-tight font-bold font-sans">
                              Conquered the Serengeti Jungle & weathered the heavy coastal winds with extreme motor skills!
                            </p>
                          </div>

                          <div className="bg-[#EDC9AF] border-2 border-black p-4 w-full text-center space-y-1 font-display font-black text-black shadow-[2px_2px_0_0_#000]">
                            <p className="text-[#2D5A27]">🌿 TOTAL LEAVES HARVESTED: {stats.leavesCollected}</p>
                            <p className="text-[#FF6B35]">✨ FINAL RECORD SCORE: {stats.score} PTS</p>
                            <p className="text-xs text-slate-800 uppercase tracking-widest mt-2">★ CONGRATULATIONS ★</p>
                          </div>

                          {/* Leaderboard Submission Box */}
                          {qualifiesForLeaderboard(stats.score) && (
                            <div className="w-full bg-[#EDC9AF] border-2 border-black p-3 flex flex-col space-y-1.5 shadow-[2px_2px_0_0_#000] text-left">
                              <p className="text-[9px] font-black uppercase text-gray-800 tracking-wider">🏆 SERENGETI CHAMPIONS LEADERBOARD!</p>
                              <p className="text-[9px] text-gray-700 leading-tight">You qualified for the top 10! Enter your name to immortalize your ride:</p>
                              {!isScoreSubmitted ? (
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    maxLength={12}
                                    value={playerNameInput}
                                    onChange={(e) => setPlayerNameInput(e.target.value)}
                                    placeholder="RIDER_NAME"
                                    className="flex-1 px-2 py-1 border-2 border-black font-mono text-[11px] text-black uppercase"
                                  />
                                  <button
                                    onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                    className="px-3 py-1 bg-black text-white text-[10px] font-black hover:bg-gray-800 cursor-pointer"
                                  >
                                    SUBMIT
                                  </button>
                                </div>
                              ) : (
                                <div className="bg-emerald-100 border border-emerald-500 text-emerald-800 p-1.5 text-[9px] font-black rounded text-center">
                                  ✓ Score submitted! Visit the main menu tab to see your rank.
                                </div>
                              )}
                            </div>
                          )}

                          <button
                            onClick={() => handleReset(0)}
                            className="w-full bg-black text-white py-3.5 font-black text-base border-2 border-black shadow-[3px_3px_0_0_#000] hover:bg-gray-800 cursor-pointer font-display"
                            id="play-again-btn"
                          >
                            PLAY ADVENTURE AGAIN ↺
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  gameState === 'victory' && (
                    <div className="absolute inset-0 bg-slate-950/90 z-30 flex flex-col items-center justify-center p-6 space-y-5" id="victory-screen-overlay">
                      <img 
                        src={rafiHeroImg} 
                        alt="Rafi riding motorbike victory pose" 
                        className="absolute inset-0 w-full h-full object-cover brightness-20 blur-sm pointer-events-none"
                        referrerPolicy="no-referrer"
                      />

                      <div className="text-center space-y-2 relative z-10">
                        <span className="text-5xl" role="img" aria-label="Crown">🏆</span>
                        <h3 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 font-display">
                          GRAND FINALE CHAMPION!
                        </h3>
                        <p className="text-sm text-slate-300 max-w-md mx-auto">
                          Incredible custom motorbike balance! Rafi conquered the Serengeti Jungle and braved the heavy coastal winds with style.
                        </p>
                      </div>

                      <div className="bg-slate-900/80 border border-slate-700/50 p-4 rounded-2xl max-w-xs w-full text-center space-y-1 relative z-10 font-mono text-xs text-yellow-300">
                        <p className="text-slate-400">Total Leaves: <b>{stats.leavesCollected} Collected</b></p>
                        <p className="text-slate-400">Final Record Score: <b>{stats.score} Pts</b></p>
                        <p className="font-bold mt-2">✨ CONGRATULATIONS! ✨</p>
                      </div>

                      {/* Leaderboard Submission Box */}
                      {qualifiesForLeaderboard(stats.score) && (
                        <div className="w-full bg-slate-900 border border-slate-800 p-4 flex flex-col space-y-2 max-w-xs rounded-xl text-left font-mono relative z-10">
                          <p className="text-xs font-black text-amber-400 tracking-wider flex items-center gap-1.5">🏆 NEW HIGH RECORD RUN!</p>
                          <p className="text-[10px] text-slate-400 leading-tight">Your grand adventure qualified for the Top 10! Enter your name:</p>
                          {!isScoreSubmitted ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={12}
                                value={playerNameInput}
                                onChange={(e) => setPlayerNameInput(e.target.value)}
                                placeholder="RIDER_NAME"
                                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white uppercase focus:outline-none focus:ring-1 focus:ring-amber-400"
                              />
                              <button
                                onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-lg hover:bg-amber-400 cursor-pointer transition"
                              >
                                SUBMIT
                              </button>
                            </div>
                          ) : (
                            <div className="bg-emerald-950/40 border border-emerald-800 text-emerald-400 p-2 text-[10px] font-bold rounded-lg text-center">
                              ✓ Score logged in the archives!
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex space-x-3 relative z-10 w-full max-w-xs">
                        <button
                          onClick={() => handleReset(0)}
                          className="flex-1 py-3 bg-white text-slate-950 font-black text-xs rounded-xl hover:bg-slate-100 transition shadow-lg cursor-pointer"
                          id="play-again-btn"
                        >
                          PLAY AGAIN ↺
                        </button>
                      </div>
                    </div>
                  )
                )}

                {/* 5. Game Over Screen */}
                {theme === 'colorful' ? (
                  gameState === 'gameover' && (
                    <div className="absolute inset-0 bg-black/60 z-30 flex items-center justify-center p-4" id="gameover-screen-overlay">
                      <div className="w-[90%] max-w-[360px] bg-[#F3CA40] p-1 border-4 border-black rotate-[1.5deg] shadow-[6px_6px_0_0_#000]">
                        <div className="bg-white p-6 border-3 border-black text-black flex flex-col items-center text-center space-y-3">
                          <div className="w-16 h-16 rounded-full bg-[#EF4444] border-4 border-black text-white flex items-center justify-center text-3xl shadow-[3px_3px_0_0_#000]">
                            💥
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-2xl font-black font-display text-black">BIKE CRASHED!</h3>
                            <p className="text-xs text-slate-700 leading-snug font-bold font-sans">
                              Rafi hit too many road debris and obstacles. Keep steady on the lanes!
                            </p>
                          </div>

                          <div className="bg-[#EDC9AF] border-2 border-black p-3 grid grid-cols-2 gap-3 text-left w-full text-xs font-display font-black text-black shadow-[2px_2px_0_0_#000]">
                            <div>
                              <p className="text-gray-800 text-[10px]">LEAVES COLLECTED:</p>
                              <p className="text-slate-900">🌿 {stats.leavesCollected}</p>
                            </div>
                            <div>
                              <p className="text-gray-800 text-[10px]">CRITICAL SCORE:</p>
                              <p className="text-[#FF6B35]">✨ {stats.score}</p>
                            </div>
                          </div>

                          {/* Leaderboard Submission Box */}
                          {qualifiesForLeaderboard(stats.score) && (
                            <div className="w-full bg-[#EDC9AF] border-2 border-black p-2.5 flex flex-col space-y-1.5 shadow-[2px_2px_0_0_#000] text-left">
                              <p className="text-[9px] font-black uppercase text-gray-800 tracking-wider">🏆 SERENGETI CHAMPIONS LEADERBOARD!</p>
                              <p className="text-[9px] text-gray-700 leading-tight">Crash qualifier! Enter your name to record your score:</p>
                              {!isScoreSubmitted ? (
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    maxLength={12}
                                    value={playerNameInput}
                                    onChange={(e) => setPlayerNameInput(e.target.value)}
                                    placeholder="RIDER_NAME"
                                    className="flex-1 px-2 py-1 border-2 border-black font-mono text-[11px] text-black uppercase"
                                  />
                                  <button
                                    onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                    className="px-3 py-1 bg-black text-white text-[10px] font-black hover:bg-gray-800 cursor-pointer"
                                  >
                                    SUBMIT
                                  </button>
                                </div>
                              ) : (
                                <div className="bg-emerald-100 border border-emerald-500 text-emerald-800 p-1.5 text-[9px] font-black rounded text-center">
                                  ✓ Score submitted! Visit the main menu tab to see your rank.
                                </div>
                              )}
                            </div>
                          )}

                          <button
                            onClick={() => handleReset(currentLevelIdx)}
                            className="w-full bg-[#EF4444] text-white py-3 font-black text-sm border-2 border-black shadow-[3px_3px_0_0_#000] hover:bg-red-500 cursor-pointer font-display"
                            id="retry-level-btn"
                          >
                            RETRY THIS LEVEL ↺
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  gameState === 'gameover' && (
                    <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 space-y-5" id="gameover-screen-overlay">
                      <div className="w-16 h-16 rounded-full bg-red-600/30 border-2 border-red-500 text-red-500 flex items-center justify-center text-3xl animate-bounce">
                        💥
                      </div>
                      <div className="text-center space-y-1.5">
                        <h3 className="text-3xl font-black font-display text-white">BIKE CRASHED!</h3>
                        <p className="text-xs text-slate-400 max-w-xs">
                          Rafi hit too many logs and boulders. Keep your eyes on the lane shadows and steady your grip!
                        </p>
                      </div>

                      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex justify-between space-x-8 text-left text-xs font-mono">
                        <div>
                          <p className="text-slate-500">Collected Leaves:</p>
                          <p className="font-bold text-slate-200">🌿 {stats.leavesCollected}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Final Score:</p>
                          <p className="font-bold text-yellow-400">✨ {stats.score}</p>
                        </div>
                      </div>

                      {/* Leaderboard Submission Box */}
                      {qualifiesForLeaderboard(stats.score) && (
                        <div className="w-full bg-slate-900 border border-slate-800 p-4 flex flex-col space-y-2 max-w-xs rounded-xl text-left font-mono">
                          <p className="text-xs font-black text-amber-400 tracking-wider flex items-center gap-1.5">🏆 NEW HIGH RECORD RUN!</p>
                          <p className="text-[10px] text-slate-400 leading-tight">Crash qualifier! Enter your name to register your score:</p>
                          {!isScoreSubmitted ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={12}
                                value={playerNameInput}
                                onChange={(e) => setPlayerNameInput(e.target.value)}
                                placeholder="RIDER_NAME"
                                className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white uppercase focus:outline-none focus:ring-1 focus:ring-amber-400"
                              />
                              <button
                                onClick={() => handleAddLeaderboardEntry(playerNameInput, stats)}
                                className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-lg hover:bg-amber-400 cursor-pointer transition"
                              >
                                SUBMIT
                              </button>
                            </div>
                          ) : (
                            <div className="bg-emerald-950/40 border border-emerald-800 text-emerald-400 p-2 text-[10px] font-bold rounded-lg text-center">
                              ✓ Score logged in the archives!
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex space-x-3 w-full max-w-xs">
                        <button
                          onClick={() => handleReset(currentLevelIdx)}
                          className="flex-1 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white font-black text-xs rounded-xl shadow-lg transform hover:scale-105 active:scale-95 duration-200 cursor-pointer"
                          id="retry-level-btn"
                        >
                          RETRY THIS LEVEL ↺
                        </button>
                      </div>
                    </div>
                  )
                )}

                {/* CSS IMPACT FLASH OVERLAY */}
                {showFlash && (
                  <div className="absolute inset-0 bg-red-600/35 pointer-events-none animate-impact-flash z-20" />
                )}

                {/* CSS COLLISION PARTICLES EXPLOSION */}
                {cssParticles.map((p) => (
                  <div
                    key={p.id}
                    className="absolute css-particle-burst pointer-events-none rounded"
                    style={{
                      left: `${p.pctX}%`,
                      top: `${p.pctY}%`,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.color,
                      transform: 'translate(-50%, -50%)',
                      '--tx': `${p.vx}px`,
                      '--ty': `${p.vy}px`,
                      '--rot': `${p.rotation}deg`,
                      zIndex: 25,
                    } as React.CSSProperties}
                  />
                ))}

                {/* REAL GAME WORK CANVAS */}
                <canvas
                  ref={canvasRef}
                  width={800}
                  height={500}
                  className="w-full h-full block bg-slate-950"
                  id="safari-game-canvas"
                />

              </div>

              {/* ACTION CONTROL ROW (Bottom of Gamecard) - Including Pause & Reset */}
              <div className="p-3 bg-slate-950 border-t border-slate-900 flex items-center justify-between gap-4 flex-wrap text-xs font-mono text-slate-400 z-10" id="controls-toolbar">
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
                    <span className="text-slate-300 font-bold font-mono text-[11px] mr-1">LIVES:</span>
                    <div className="flex items-center space-x-1">
                      {[1, 2, 3, 4, 5].map((heartIndex) => {
                        const isFilled = stats.health >= heartIndex;
                        return (
                          <Heart
                            key={heartIndex}
                            className={`w-3.5 h-3.5 transition-all duration-300 ${
                              isFilled 
                                ? 'text-red-500 fill-current drop-shadow-[0_0_4px_rgba(239,68,68,0.5)] scale-110' 
                                : 'text-slate-800'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-[10px] text-red-400 font-bold ml-1">{stats.health}/5</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {gameState === 'playing' ? (
                    <button
                      onClick={() => setGameState('paused')}
                      className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-100 hover:bg-slate-800 flex items-center space-x-1.5"
                      id="toolbar-pause-btn"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>PAUSE GAME</span>
                    </button>
                  ) : gameState === 'paused' ? (
                    <button
                      onClick={() => setGameState('playing')}
                      className="px-3 py-1.5 bg-amber-500/25 border border-amber-500/40 rounded-lg text-amber-300 hover:bg-amber-500/40 flex items-center space-x-1.5"
                      id="toolbar-resume-btn"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>RESUME</span>
                    </button>
                  ) : null}

                  <button
                    onClick={() => handleReset(currentLevelIdx)}
                    className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-slate-100 flex items-center space-x-1.5"
                    id="toolbar-reset-btn"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>RESET LEVEL</span>
                  </button>
                </div>
              </div>

            </div>

            {/* DYNAMIC WASD MOBILE TOUCH CONTROLS (Rendered full width but hidden on desktop) */}
            <div className="md:hidden glass-panel rounded-2xl p-4 flex justify-between items-center bg-slate-900/20" id="mobile-touch-controller">
              
              {/* Steer buttons */}
              <div className="flex gap-4 items-center">
                <button
                  onTouchStart={() => setControlsState(prev => ({ ...prev, Left: true }))}
                  onTouchEnd={() => setControlsState(prev => ({ ...prev, Left: false }))}
                  onMouseDown={() => setControlsState(prev => ({ ...prev, Left: true }))}
                  onMouseUp={() => setControlsState(prev => ({ ...prev, Left: false }))}
                  onMouseLeave={() => setControlsState(prev => ({ ...prev, Left: false }))}
                  className="w-14 h-14 bg-slate-800/80 active:bg-amber-500 active:text-slate-950 border border-slate-700/80 active:border-amber-400 rounded-2xl flex items-center justify-center text-slate-100 font-extrabold text-xl shadow select-none leading-none touch-none"
                  title="Steer Left (A)"
                >
                  ◀
                </button>
                <div className="text-center font-mono text-[9px] text-slate-500 flex flex-col">
                  <span>STEERING</span>
                  <span>TOUCH/HOLD</span>
                </div>
                <button
                  onTouchStart={() => setControlsState(prev => ({ ...prev, Right: true }))}
                  onTouchEnd={() => setControlsState(prev => ({ ...prev, Right: false }))}
                  onMouseDown={() => setControlsState(prev => ({ ...prev, Right: true }))}
                  onMouseUp={() => setControlsState(prev => ({ ...prev, Right: false }))}
                  onMouseLeave={() => setControlsState(prev => ({ ...prev, Right: false }))}
                  className="w-14 h-14 bg-slate-800/80 active:bg-amber-500 active:text-slate-950 border border-slate-700/80 active:border-amber-400 rounded-2xl flex items-center justify-center text-slate-100 font-extrabold text-xl shadow select-none leading-none touch-none"
                  title="Steer Right (D)"
                >
                  ▶
                </button>
              </div>

              {/* Speed buttons (Throttle vs Brake) */}
              <div className="flex gap-3.5 items-center">
                <button
                  onTouchStart={() => setControlsState(prev => ({ ...prev, Brake: true }))}
                  onTouchEnd={() => setControlsState(prev => ({ ...prev, Brake: false }))}
                  onMouseDown={() => setControlsState(prev => ({ ...prev, Brake: true }))}
                  onMouseUp={() => setControlsState(prev => ({ ...prev, Brake: false }))}
                  onMouseLeave={() => setControlsState(prev => ({ ...prev, Brake: false }))}
                  className="w-11 h-11 bg-slate-800/60 active:bg-red-500/40 border border-slate-700/60 rounded-xl flex items-center justify-center text-slate-300 font-bold text-xs select-none touch-none"
                  title="Brake / Slow (S)"
                >
                  SLOW
                </button>
                <button
                  onTouchStart={() => setControlsState(prev => ({ ...prev, Throttle: true }))}
                  onTouchEnd={() => setControlsState(prev => ({ ...prev, Throttle: false }))}
                  onMouseDown={() => setControlsState(prev => ({ ...prev, Throttle: true }))}
                  onMouseUp={() => setControlsState(prev => ({ ...prev, Throttle: false }))}
                  onMouseLeave={() => setControlsState(prev => ({ ...prev, Throttle: false }))}
                  className="w-12 h-12 bg-slate-800/80 active:bg-emerald-500 active:text-slate-950 border border-slate-700/80 rounded-xl flex items-center justify-center text-slate-100 font-bold text-xs select-none touch-none"
                  title="Gas / Speed Up (W)"
                >
                  GAS
                </button>
              </div>

            </div>

          </section>

          {/* ────── BENTO BOX CARDS 2 & 3 & 4: GENERAL DASHBOARD PANELS (4 Columns) ────── */}
          <div className="lg:col-span-4 flex flex-col space-y-6" id="bento-box-right-sidebar">
            
            {/* Level Selector Bento Card */}
            <div className={`p-5 rounded-3xl border space-y-3.5 shadow transition-all hover:translate-y-[-2px] duration-300 flex-1 ${
              theme === 'dark' ? 'glass-panel' : 'bg-white border-amber-200/50 shadow'
            }`} id="level-selector-bento">
              <div className="flex items-center space-x-2 text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-600 font-bold font-display tracking-tight">
                <Compass className="w-5 h-5 text-amber-500" />
                <h3 className="text-base uppercase tracking-wider">Level Course Selector</h3>
              </div>
              <p className="text-xs text-slate-400">Select safari landscapes to practice unique motorbike handling parameters:</p>
              
              <div className="space-y-3" id="level-list-group">
                {LEVELS.map((level, idx) => {
                  const isActive = currentLevelIdx === idx;
                  return (
                    <button
                      key={level.id}
                      onClick={() => handleLevelSelect(idx)}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-all relative ${
                        isActive 
                          ? `bg-${level.primaryColor}/10 border-${level.primaryColor}/50 shadow-sm shadow-${level.primaryColor}/10 text-slate-200` 
                          : 'border-slate-800 bg-slate-900/30 hover:bg-slate-800/50 hover:border-slate-700 text-slate-400'
                      }`}
                      id={`level-btn-${level.id}`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-slate-200">{level.name}</span>
                        {isActive && <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping absolute right-3.5 top-3.5" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 lines-clamp-2">{level.description}</p>
                      
                      <div className="mt-2.5 flex items-center space-x-4 text-[10px] font-mono">
                        <span className="flex items-center space-x-1">
                          <Wind className="w-3 h-3 text-cyan-400" />
                          <span>Wind: {level.windSpeed > 0 ? `${level.windSpeed} km/h` : "Calm"}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span>🌿</span>
                          <span>Goal: {level.targetLeaves} Leaves</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Keyboard & Physics Specifications Bento Card */}
            <div className={`p-5 rounded-3xl border space-y-4 shadow transition-all duration-300 ${
              theme === 'dark' ? 'glass-panel' : 'bg-white border-amber-200/50 shadow'
            }`} id="physics-specifications-bento">
              <div className="flex items-center space-x-2 text-slate-100 font-bold font-display tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-amber-600">
                <Gamepad2 className="w-5 h-5 text-amber-500" />
                <h3 className="text-base uppercase tracking-wider">Handling Controls</h3>
              </div> a custom layout details keys to play:
              
              <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono text-slate-300" id="keys-panel">
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <span className="block text-amber-400 font-bold text-sm">A / ◀</span>
                  <p className="text-[10px] text-slate-500 mt-1">STEER LEFT</p>
                </div>
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <span className="block text-amber-400 font-bold text-sm">D / ▶</span>
                  <p className="text-[10px] text-slate-500 mt-1">STEER RIGHT</p>
                </div>
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <span className="block text-slate-200 font-bold text-sm">W / ▲</span>
                  <p className="text-[10px] text-slate-500 mt-1">ACCELERATE</p>
                </div>
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <span className="block text-slate-200 font-bold text-sm">S / ▼</span>
                  <p className="text-[10px] text-slate-500 mt-1">BRAKE/SLOW</p>
                </div>
              </div>

              {/* Dynamic wind explanation block */}
              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-2xl flex items-start space-x-2 text-xs">
                <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-slate-200">Wind Draft Mechanics</span>
                  <p className="text-[11px] text-slate-400">
                    In <b>Level 2 Coast</b>, a strong crosswind pushes Rafi sideways. Counter-steer continuously (hold Left when wind pulls right, or right when wind pulls left) to stay securely centered!
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* BOTTOM METRICS/GUIDELINE FOOTER BANNER */}
        <footer className={`rounded-2xl p-6 border ${
          theme === 'dark' ? 'glass-panel text-slate-300' : 'bg-white border-amber-200 shadow-sm text-slate-600'
        }`} id="developer-footer-grid">
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left space-y-1">
              <p className="text-sm font-bold tracking-tight">Rafi Giraffe Motorbike Ride &copy; Noam Gold AI 2026</p>
              <p className="text-xs text-slate-400">
                An exceptional HTML5 Physics gaming project designed with fluid steering calculations, real-time Web Audio synths, and robust touch responsive layouts.
              </p>
            </div>

            {/* Quick Links */}
            <div className="flex items-center space-x-4 flex-wrap justify-center text-xs text-amber-500 font-semibold" id="footer-links-group">
              <a 
                href="https://www.linkedin.com/in/noamgold" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center space-x-1 hover:text-amber-400 transition"
              >
                <Linkedin className="w-4 h-4 text-slate-400" />
                <span>LINKEDIN</span>
              </a>
              <span className="text-slate-700">|</span>
              <a 
                href="https://noamgoldai.vercel.app/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center space-x-1 hover:text-amber-400 transition"
              >
                <ExternalLink className="w-4.5 h-4.5 text-slate-400" />
                <span>MORE</span>
              </a>
              <span className="text-slate-700">|</span>
              <a 
                href="https://noam-gold-games.vercel.app/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center space-x-2 hover:text-amber-400 transition"
              >
                <Gamepad2 className="w-4 h-4 text-slate-400" />
                <span>MORE GAMES</span>
              </a>
              <span className="text-slate-700">|</span>
              <a 
                href="mailto:goldnoamai@gmail.com"
                className="flex items-center space-x-1 hover:text-amber-400 transition"
                title="Send feedback and comments to goldnoamai@gmail.com"
                id="feedback-footer-email"
              >
                <span>SEND FEEDBACK: goldnoamai@gmail.com</span>
              </a>
            </div>
          </div>

        </footer>

      </div>

    </div>
  );
}
