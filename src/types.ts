/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameMode = 'menu' | 'playing' | 'gameover' | 'victory' | 'tutorial';
export type PlayerRole = 'hider' | 'seeker';
export type MapId = 'office' | 'warehouse' | 'cafe';

export interface Position {
  x: number;
  y: number;
}

export interface PropTemplate {
  id: string;
  name: string;
  emoji: string;
  color: string;
  bgColor: string;
  width: number;
  height: number;
  scoreValue: number;
  description: string;
}

export interface PlacedProp {
  id: string;
  templateId: string;
  x: number; // center x
  y: number; // center y
  rotation: number; // angle in radians
  isAI: boolean;
  role: PlayerRole; // if AI is seeker or hider, or if player is hider
  hp: number;
  maxHp: number;
  speed: number;
  isLocked: boolean; // locked in place (hiders only)
  
  // AI navigation properties
  targetX?: number;
  targetY?: number;
  aiState?: 'patrol' | 'alert' | 'chase' | 'hide' | 'relocate';
  stateTimer?: number;
  lastKnownPlayerX?: number;
  lastKnownPlayerY?: number;
  detectionLevel?: number; // 0 to 100
  
  // Custom graphics details
  wiggleAngle?: number;
  wiggleSpeed?: number;
}

export interface Decoy {
  id: string;
  templateId: string;
  x: number;
  y: number;
  rotation: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  type: 'smoke' | 'sparkle' | 'heart' | 'damage' | 'ring';
}

export interface GameMap {
  id: MapId;
  name: string;
  width: number; // grid dimensions inside canvas
  height: number;
  bgColor: string;
  wallColor: string;
  floorPatternColor: string;
  propsTemplates: PropTemplate[];
  walls: { x: number; y: number; w: number; h: number }[];
  spawnPoints: Position[];
  seekerSpawn: Position;
  description: string;
}

export interface Upgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  role: PlayerRole;
  iconName: string;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  role: PlayerRole;
  mapId: MapId;
  date: string;
  isPlayer: boolean;
}

export interface CyclePhase {
  name: string;
  emoji: string;
  colorClass: string;
  ambientColor: string;
  bgGradient: string;
  description: string;
  visibilityRange: number;
}

export function getDayNightCycle(secs: number): CyclePhase {
  if (secs > 90) {
    return {
      name: 'High Noon',
      emoji: '☀️',
      colorClass: 'text-amber-400',
      ambientColor: 'rgba(253, 224, 71, 0.02)',
      bgGradient: 'from-amber-500/20 to-yellow-500/10 text-amber-300 border-amber-500/20',
      description: 'Bright noon sunlight. Perfect visual conditions. Watch your corners!',
      visibilityRange: 9999
    };
  } else if (secs > 60) {
    return {
      name: 'Golden Sunset',
      emoji: '🌇',
      colorClass: 'text-orange-400',
      ambientColor: 'rgba(249, 115, 22, 0.12)',
      bgGradient: 'from-orange-500/20 to-red-500/10 text-orange-300 border-orange-500/20',
      description: 'Sundown transitions. Shadows lengthening. Hiding spots blend easier.',
      visibilityRange: 600
    };
  } else if (secs > 30) {
    return {
      name: 'Cosmic Twilight',
      emoji: '🌆',
      colorClass: 'text-purple-400',
      ambientColor: 'rgba(124, 58, 237, 0.22)',
      bgGradient: 'from-purple-500/20 to-indigo-500/10 text-purple-300 border-purple-500/20',
      description: 'Indie twilight gloom. Visual acuity falling. Flashlight sensors started.',
      visibilityRange: 280
    };
  } else {
    return {
      name: 'Deep Midnight',
      emoji: '🌙',
      colorClass: 'text-indigo-400',
      ambientColor: 'rgba(5, 5, 24, 0.82)',
      bgGradient: 'from-indigo-600/35 to-slate-900/40 text-indigo-200 border-indigo-500/30',
      description: 'Pitch-black midnight! Use narrow flashlights and sonic scans inside the dark.',
      visibilityRange: 130
    };
  }
}

