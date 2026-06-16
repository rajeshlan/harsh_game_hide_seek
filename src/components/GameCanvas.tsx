/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { GameMap, PlayerRole, PlacedProp, Position, Particle, Decoy, PropTemplate, Upgrade, MapId, getDayNightCycle } from '../types';
import { MAPS } from '../maps';
import { sfx } from '../audio';

interface GameCanvasProps {
  id?: string;
  role: PlayerRole;
  mapId: MapId;
  upgrades: Upgrade[];
  onGameComplete: (victory: boolean, score: number, coinsEarned: number, matchEvents?: any) => void;
  onUpdateStats: (
    hp: number,
    maxHp: number,
    hidersAlive: number,
    score: number,
    isLocked: boolean,
    decoysLeft: number,
    currentProp: PropTemplate | null,
    playerPos?: Position,
    aiProps?: any[]
  ) => void;
  onSetTickerMessage: (msg: string) => void;
  
  // Game session triggers passed from App
  triggerTauntRef: React.MutableRefObject<(() => void) | null>;
  triggerDecoyRef: React.MutableRefObject<(() => void) | null>;
  triggerLockRef: React.MutableRefObject<(() => void) | null>;
  triggerSonarRef: React.MutableRefObject<(() => void) | null>;
}

export default function GameCanvas({
  id = 'game-canvas',
  role,
  mapId,
  upgrades,
  onGameComplete,
  onUpdateStats,
  onSetTickerMessage,
  triggerTauntRef,
  triggerDecoyRef,
  triggerLockRef,
  triggerSonarRef
}: GameCanvasProps) {
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const activeMap = MAPS[mapId];

  // Upgrades values cache
  const speedUpgradeLevel = upgrades.find(u => u.role === role && u.id.includes('speed'))?.level || 0;
  const decoyUpgradeLevel = upgrades.find(u => u.role === role && u.id.includes('decoy'))?.level || 0;
  const hpUpgradeLevel = upgrades.find(u => u.role === role && u.id.includes('hp'))?.level || 0;
  const cooldownUpgradeLevel = upgrades.find(u => u.role === role && u.id.includes('cooldown'))?.level || 0;

  // Derive initial player parameters based on role and upgrades
  const playerMaxHp = role === 'hider' ? 3 + hpUpgradeLevel : 3 + hpUpgradeLevel; // Hiders have 3 HP, Seekers have 3 Hearts
  const basePlayerSpeed = role === 'hider' ? 4.0 : 4.4;
  const modifierPlayerSpeed = basePlayerSpeed * (1 + speedUpgradeLevel * 0.12);
  const maxDecoyLimit = 1 + decoyUpgradeLevel;

  // React session state to coordinate with App overlay
  const [sessionScore, setSessionScore] = useState(0);

  // References for mutable game loop state to handle high-frequency requestAnimationFrame safely without staleness
  const gameStateRef = useRef({
    score: 0,
    timeRemaining: 120, // 2 minutes
    lastTime: 0,
    playerHp: playerMaxHp,
    playerPos: { x: 0, y: 0 } as Position,
    playerSpeed: modifierPlayerSpeed,
    playerAngle: 0, // forward angle in radians
    playerTargetProp: null as PropTemplate | null, // hider active prop
    playerIsLocked: false,
    
    // Controls triggers
    keys: {} as Record<string, boolean>,
    mouseTarget: null as Position | null,

    // Entities
    staticProps: [] as { id: string; templateId: string; x: number; y: number; rotation: number; shape: PropTemplate }[],
    aiProps: [] as PlacedProp[], // either seekers or hiders depending on role
    decoys: [] as Decoy[],
    particles: [] as Particle[],

    // Ability timers
    decoysRemaining: maxDecoyLimit,
    tauntTimer: 0,
    decoyTimer: 0,
    sonarTimer: 0,

    // Active abilities effects triggers
    activeSonarRadius: 0,
    sonarPulseCenter: { x: 0, y: 0 } as Position,
    sonarActive: false,

    // Seeker search specifics
    activeHidersLeft: 0,
    totalHidersCount: 0,

    // Game complete status
    isCompleted: false,

    // Hovered target elements for interaction HUD
    closestInteractableProp: null as { id: string; templateId: string; x: number; y: number; shape: PropTemplate } | null,

    // Match events tracker
    matchEventTracker: {
      firstDiscoveryTime: null as number | null,
      longestHidingDuration: 0,
      currentHidingStreak: 0,
      decoysPlaced: 0,
      transformCount: 0,
      tauntsFired: 0,
      radarScans: 0,
      incorrectGuesses: 0,
      damageSustained: 0,
      nearMisses: 0,
      totalHidersWhacked: 0,
    }
  });

  // Track key events
  useEffect(() => {
    const state = gameStateRef.current;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      state.keys[key] = true;
      state.mouseTarget = null; // Keyboard overrides tap moves

      // Interactive controls triggers
      if (key === ' ') {
        e.preventDefault();
        toggleLock();
      } else if (key === 'e') {
        mimicHoveredProp();
      } else if (key === 'q') {
        activateTaunt();
      } else if (key === 'f') {
        activateDecoy();
      } else if (key === 'r') {
        activateSonar();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      state.keys[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [mapId, role, upgrades]);

  // Bind direct React triggers for hud clicks from parent
  useEffect(() => {
    triggerTauntRef.current = activateTaunt;
    triggerDecoyRef.current = activateDecoy;
    triggerLockRef.current = toggleLock;
    triggerSonarRef.current = activateSonar;

    return () => {
      triggerTauntRef.current = null;
      triggerDecoyRef.current = null;
      triggerLockRef.current = null;
      triggerSonarRef.current = null;
    };
  }, []);

  // Helper selectors
  const toggleLock = () => {
    const state = gameStateRef.current;
    if (role !== 'hider' || state.isCompleted) return;
    state.playerIsLocked = !state.playerIsLocked;
    
    if (state.playerIsLocked) {
      sfx.playClick();
      // Snap to nearest 15 degrees angle
      state.playerAngle = Math.round(state.playerAngle / (Math.PI / 4)) * (Math.PI / 4);
      onSetTickerMessage("🔒 Form Locked. Rotational wiggles suppressed.");
      spawnSparkleParticles(state.playerPos.x, state.playerPos.y, '#eab308', 12);
    } else {
      sfx.playClick();
      onSetTickerMessage("🔓 Form Unlocked. Freely movable.");
    }
  };

  const mimicHoveredProp = () => {
    const state = gameStateRef.current;
    if (role !== 'hider' || state.isCompleted) return;
    
    if (state.closestInteractableProp) {
      const selected = state.closestInteractableProp.shape;
      state.playerTargetProp = selected;
      sfx.playTransform();
      onSetTickerMessage(`🎭 Transformed into: ${selected.name}!`);
      
      // Spawn magic transform smoke
      spawnDustParticles(state.playerPos.x, state.playerPos.y, 16);
      
      // Points for transforming first time
      state.score += 50;
      setSessionScore(state.score);
      state.matchEventTracker.transformCount += 1;
    }
  };

  const activateTaunt = () => {
    const state = gameStateRef.current;
    if (role !== 'hider' || state.tauntTimer > 0 || state.isCompleted) return;

    // Trigger local audio and textual whistle
    const randomTauntId = Math.floor(Math.random() * 3);
    sfx.playTaunt(randomTauntId);
    
    const taunts = ["📢 'Hey over here!'", "🎵 *Whistles Sarcastic tune*", "🤪 'Nice flashlight, hunter!'", "🎺 *Honk Honk*", "👀 'Is that all you got?'"];
    const textStr = taunts[Math.floor(Math.random() * taunts.length)];
    onSetTickerMessage(textStr);

    // Spawn dramatic taunt concentric shock ring particles on canvas
    spawnRingParticles(state.playerPos.x, state.playerPos.y, '#6366f1');

    // Grant points based on risk tier of active mimicry (smaller is riskier, so awards more points!)
    const multiplier = state.playerTargetProp ? Math.ceil(400 / state.playerTargetProp.scoreValue) : 1;
    const gained = 150 * multiplier;
    state.score += gained;
    setSessionScore(state.score);
    state.matchEventTracker.tauntsFired += 1;

    // Alert nearby AI Seekers of taunt coordinates!
    state.aiProps.forEach(sec => {
      if (sec.role === 'seeker') {
        const dist = getDistance(sec, state.playerPos);
        if (dist < 550) {
          sec.aiState = 'alert';
          sec.targetX = state.playerPos.x + (Math.random() * 40 - 20);
          sec.targetY = state.playerPos.y + (Math.random() * 40 - 20);
          sec.stateTimer = 4.0; // 4 seconds inspecting taunt origin
        }
      }
    });

    // Reset cooldown based on upgrade level
    const cooldownFactor = 1 - (cooldownUpgradeLevel * 0.18);
    state.tauntTimer = 8 * cooldownFactor; // 8 seconds default
  };

  const activateDecoy = () => {
    const state = gameStateRef.current;
    if (role !== 'hider' || state.decoysRemaining <= 0 || state.decoyTimer > 0 || state.isCompleted) return;

    if (!state.playerTargetProp) {
      onSetTickerMessage("❌ Cannot drop a decoy while still in human form!");
      return;
    }

    // Spawn decoy
    const newDecoyId = 'decoy_' + Math.random().toString(36).substr(2, 9);
    state.decoys.push({
      id: newDecoyId,
      templateId: state.playerTargetProp.id,
      x: state.playerPos.x,
      y: state.playerPos.y,
      rotation: state.playerAngle,
      life: 25.0, // Decoys live 25 seconds
      maxLife: 25.0
    });

    sfx.playSmoke();
    spawnDustParticles(state.playerPos.x, state.playerPos.y, 10);
    state.decoysRemaining -= 1;
    onSetTickerMessage("💨 Decoy deployed! Match physics simulated.");
    state.matchEventTracker.decoysPlaced += 1;

    // Cooldown
    state.decoyTimer = 4.0;
  };

  const activateSonar = () => {
    const state = gameStateRef.current;
    if (role !== 'seeker' || state.sonarTimer > 0 || state.isCompleted) return;

    sfx.playRadar();
    state.sonarActive = true;
    state.activeSonarRadius = 0;
    state.sonarPulseCenter = { ...state.playerPos };
    onSetTickerMessage("📡 Sonar scanner pulse launched! Proximity anomalies queried.");
    state.matchEventTracker.radarScans += 1;

    // Sound cooldown reduction with upgrade level
    const cooldownFactor = 1 - (cooldownUpgradeLevel * 0.18);
    state.sonarTimer = 10.0 * cooldownFactor; // 10 seconds default
  };

  // Geometry algorithms
  const getDistance = (p1: Position, p2: Position) => {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  };

  const checkCircleCollision = (c1: Position, r1: number, c2: Position, r2: number) => {
    return getDistance(c1, c2) < r1 + r2;
  };

  // Particle builders
  const spawnDustParticles = (x: number, y: number, count: number) => {
    const state = gameStateRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 1.5;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: `rgba(226, 232, 240, ${0.4 + Math.random() * 0.4})`, // soft dusty white/cloud
        size: 8 + Math.random() * 12,
        life: 0.8 + Math.random() * 0.6,
        maxLife: 1.4,
        type: 'smoke'
      });
    }
  };

  const spawnSparkleParticles = (x: number, y: number, color: string, count: number) => {
    const state = gameStateRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 2.0;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 3 + Math.random() * 4,
        life: 0.6 + Math.random() * 0.5,
        maxLife: 1.1,
        type: 'sparkle'
      });
    }
  };

  const spawnRingParticles = (x: number, y: number, color: string) => {
    const state = gameStateRef.current;
    state.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      color,
      size: 15, // representing expanding ring radius
      life: 0.7,
      maxLife: 0.7,
      type: 'ring'
    });
  };

  const spawnDamageParticles = (x: number, y: number, color: string, count: number) => {
    const state = gameStateRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.0;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 4 + Math.random() * 6,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        type: 'damage'
      });
    }
  };

  // Main bootstrap file loader
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Match dimensions to canvas internal resolution
    canvas.width = activeMap.width;
    canvas.height = activeMap.height;

    const state = gameStateRef.current;

    // Reset simulation session parameters
    state.score = 0;
    state.timeRemaining = 120;
    state.playerHp = playerMaxHp;
    state.playerIsLocked = false;
    state.isCompleted = false;
    state.decoysRemaining = maxDecoyLimit;
    state.tauntTimer = 0;
    state.decoyTimer = 0;
    state.sonarTimer = 0;
    state.activeSonarRadius = 0;
    state.sonarActive = false;
    setSessionScore(0);

    // Initial positionings based on Map
    if (role === 'hider') {
      state.playerPos = { x: activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)].x, y: activeMap.spawnPoints[0].y };
      state.playerTargetProp = null; // start as human
    } else {
      state.playerPos = { ...activeMap.seekerSpawn };
      state.playerTargetProp = null;
    }

    // 1. GENERATE STATIC ENVIRONMENT PROPS
    state.staticProps = [];
    const templateList = activeMap.propsTemplates;
    
    // Scatter about 35-45 random natural props on the floor
    const idealPropsCount = 38;
    let placedCount = 0;
    let attempts = 0;
    
    while (placedCount < idealPropsCount && attempts < 180) {
      attempts++;
      const design = templateList[Math.floor(Math.random() * templateList.length)];
      const randX = 60 + Math.random() * (activeMap.width - 120);
      const randY = 60 + Math.random() * (activeMap.height - 120);
      
      const boundingRadius = Math.max(design.width, design.height) / 2;
      
      // Let's ensure they don't intersect walls or spawn blocks
      const collidesWall = activeMap.walls.some(w => {
        return (randX + boundingRadius > w.x && randX - boundingRadius < w.x + w.w &&
                randY + boundingRadius > w.y && randY - boundingRadius < w.y + w.h);
      });

      const collidesSeekerSpawn = getDistance({ x: randX, y: randY }, activeMap.seekerSpawn) < 140;

      const collidesExisting = state.staticProps.some(ep => {
        return getDistance({ x: randX, y: randY }, ep) < (boundingRadius + Math.max(ep.shape.width, ep.shape.height)/2 + 20);
      });

      if (!collidesWall && !collidesSeekerSpawn && !collidesExisting) {
        state.staticProps.push({
          id: `prop_${placedCount}`,
          templateId: design.id,
          x: randX,
          y: randY,
          rotation: (Math.floor(Math.random() * 4) * Math.PI) / 2, // Snap naturally to 90deg increments
          shape: design
        });
        placedCount++;
      }
    }

    // 2. BOOTSTRAP AI ENTITIES
    state.aiProps = [];
    
    if (role === 'hider') {
      // PLAYING AS HIDER: Put 4 other cooperative AI Hider props, and 3 AI Seekers (hunters) searching the map!
      state.totalHidersCount = 5; // User + 4 AI Cooperatives
      state.activeHidersLeft = 5;

      // Create AI Cooperatives
      for (let i = 0; i < 4; i++) {
        const pTemplate = templateList[Math.floor(Math.random() * templateList.length)];
        const spawnP = activeMap.spawnPoints[(i + 1) % activeMap.spawnPoints.length];
        
        state.aiProps.push({
          id: `ai_hider_${i}`,
          templateId: pTemplate.id,
          x: spawnP.x + (Math.random() * 40 - 20),
          y: spawnP.y + (Math.random() * 40 - 20),
          rotation: (Math.floor(Math.random() * 4) * Math.PI) / 2,
          isAI: true,
          role: 'hider',
          hp: 2,
          maxHp: 2,
          speed: 3.2,
          isLocked: true,
          aiState: 'hide',
          stateTimer: 5 + Math.random() * 10
        });
      }

      // Create AI Seekers (Hunters)
      const seekerNames = ["Sherlock", "Fletcher", "Scout"];
      for (let i = 0; i < 3; i++) {
        state.aiProps.push({
          id: `ai_seeker_${seekerNames[i]}`,
          templateId: '', // Seekers are humans, no template prop
          x: activeMap.seekerSpawn.x + (Math.random() * 50 - 25),
          y: activeMap.seekerSpawn.y + (Math.random() * 50 - 25),
          rotation: Math.random() * Math.PI * 2,
          isAI: true,
          role: 'seeker',
          hp: 1, // irrelevant for seeking AI
          maxHp: 1,
          speed: 2.8 + (Math.random() * 0.4),
          isLocked: false,
          aiState: 'patrol',
          targetX: activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)].x,
          targetY: activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)].y,
          stateTimer: 2.0
        });
      }

    } else {
      // PLAYING AS SEEKER: Put 5 AI Hiders hiding around the map in disguises!
      state.totalHidersCount = 5;
      state.activeHidersLeft = 5;

      for (let i = 0; i < 5; i++) {
        const pTemplate = templateList[Math.floor(Math.random() * templateList.length)];
        // Spawn AI hiders inside natural spots
        const staticAnchor = state.staticProps[Math.floor(Math.random() * state.staticProps.length)];
        
        // Let's spawn them near alternative spots so they blend perfectly.
        const spawnX = staticAnchor.x + (Math.random() * 80 - 40);
        const spawnY = staticAnchor.y + (Math.random() * 80 - 40);

        state.aiProps.push({
          id: `ai_hider_${i}`,
          templateId: pTemplate.id,
          x: Math.max(40, Math.min(activeMap.width - 40, spawnX)),
          y: Math.max(40, Math.min(activeMap.height - 40, spawnY)),
          rotation: (Math.floor(Math.random() * 4) * Math.PI) / 2,
          isAI: true,
          role: 'hider',
          hp: pTemplate.scoreValue > 200 ? 1 : 2, // smaller templates have 1 HP, bulkier have 2
          maxHp: 2,
          speed: 3.5,
          isLocked: true,
          aiState: 'hide',
          stateTimer: 4 + Math.random() * 10
        });
      }
    }

    // Set first stats updates
    onUpdateStats(
      state.playerHp,
      playerMaxHp,
      state.activeHidersLeft,
      state.score,
      state.playerIsLocked,
      state.decoysRemaining,
      state.playerTargetProp
    );

    // Initial alert ticker
    onSetTickerMessage(
      role === 'hider'
        ? "🎬 Round Started! Walk close to furniture, press E/Click to mimic, and lock orientation!"
        : "🎬 Round Started! Patrol with your flashlight. Tap suspicious furniture to weed out hiders!"
    );

    // 3. SECURE RENDER LOOP
    let animFrameId: number;
    state.lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - state.lastTime) / 1000, 0.1); // Safe dt cap to prevent frame skips during window un-focus
      state.lastTime = time;

      if (!state.isCompleted) {
        updateGame(dt);
      }
      renderGame(canvas.getContext('2d')!);
      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);

    // Click handler for mouse target routing (helps with touch screens and clicking on map items to transform)
    const handleCanvasClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
      
      const targetPos: Position = { x: clickX, y: clickY };

      if (state.isCompleted) return;

      if (role === 'hider') {
        // If clicking close to closest Interactable prop, transform immediately
        if (state.closestInteractableProp && getDistance(targetPos, state.closestInteractableProp) < 60) {
          mimicHoveredProp();
          return;
        }

        // Otherwise set keyboard override goal
        state.mouseTarget = targetPos;
      } else {
        // HUNTER ROLE: Whack the location!
        state.mouseTarget = null;
        whackLocation(targetPos);
      }
    };

    canvas.addEventListener('click', handleCanvasClick);

    return () => {
      cancelAnimationFrame(animFrameId);
      canvas.removeEventListener('click', handleCanvasClick);
    };
  }, [mapId, role, upgrades]);

  // Seeker action: Whack weapon at location
  const whackLocation = (pos: Position) => {
    const state = gameStateRef.current;
    if (state.isCompleted || role !== 'seeker') return;

    // Swing sword animation cue
    sfx.playWhack();
    spawnSparkleParticles(state.playerPos.x, state.playerPos.y, '#e7e5e4', 5);

    // Establish hunter forward direction based on tap coordinates
    const dx = pos.x - state.playerPos.x;
    const dy = pos.y - state.playerPos.y;
    state.playerAngle = Math.atan2(dy, dx);

    // Set reach threshold (e.g., 90 units range)
    const strikeRange = 90;
    const isClose = getDistance(state.playerPos, pos) < strikeRange;

    if (!isClose) {
      onSetTickerMessage("💨 Out of range! Stand closer to whack props.");
      return;
    }

    // Spawn swing puff
    const strikeX = state.playerPos.x + Math.cos(state.playerAngle) * 50;
    const strikeY = state.playerPos.y + Math.sin(state.playerAngle) * 50;
    spawnDustParticles(strikeX, strikeY, 4);

    // Check interaction with AI Hiders first
    const hitAiIndex = state.aiProps.findIndex(ai => {
      if (ai.role !== 'hider' || ai.hp <= 0) return false;
      const boundingRadius = ai.templateId 
        ? Math.max(activeMap.propsTemplates.find(t => t.id === ai.templateId)?.width || 32, 24) / 2 + 10
        : 18;
      return getDistance(pos, ai) < (boundingRadius + 15);
    });

    if (hitAiIndex !== -1) {
      // SUCCESS! Hurt AI Hider
      const targetAi = state.aiProps[hitAiIndex];
      targetAi.hp -= 1;
      sfx.playDamage();
      spawnDamageParticles(targetAi.x, targetAi.y, '#f43f5e', 14); // rich candy red splash

      // Stats tracking
      state.matchEventTracker.totalHidersWhacked += 1;
      if (state.matchEventTracker.firstDiscoveryTime === null) {
        state.matchEventTracker.firstDiscoveryTime = Math.round(120 - state.timeRemaining);
      }

      if (targetAi.hp <= 0) {
        // ELIMINATED!
        sfx.playVictory();
        spawnSparkleParticles(targetAi.x, targetAi.y, '#3b82f6', 22);
        
        state.activeHidersLeft = Math.max(0, state.activeHidersLeft - 1);
        state.score += 500; // Big bonus for capturing!
        setSessionScore(state.score);
        
        onSetTickerMessage(`💥 Captured Sneaky Hider disguised as ${activeMap.propsTemplates.find(t => t.id === targetAi.templateId)?.name || 'it'}! (+500 pts)`);

        // Remove from list or trigger state dead
        state.aiProps.splice(hitAiIndex, 1);
      } else {
        // Just whacked. Push them to Panic state to run elsewhere!
        targetAi.isLocked = false;
        targetAi.aiState = 'chase'; // run away from hunter
        targetAi.targetX = targetAi.x + (Math.random() * 320 - 160);
        targetAi.targetY = targetAi.y + (Math.random() * 320 - 160);
        targetAi.stateTimer = 5.0; // sprint for 5 seconds
        onSetTickerMessage("⚡ Bullseye! The disguised prop is fleeing! Get them!");
      }

      // Sync stats overlay
      onUpdateStats(
        state.playerHp,
        playerMaxHp,
        state.activeHidersLeft,
        state.score,
        state.playerIsLocked,
        state.decoysRemaining,
        state.playerTargetProp,
        state.playerPos,
        state.aiProps.map(ai => ({ x: ai.x, y: ai.y, role: ai.role, hp: ai.hp }))
      );

      // Check Seeker Victory Goal!
      if (state.activeHidersLeft <= 0) {
        triggerVictory();
      }
      return;
    }

    // Check hit Decoys
    const hitDecoyIndex = state.decoys.findIndex(dec => {
      const rad = 25;
      return getDistance(pos, dec) < rad;
    });

    if (hitDecoyIndex !== -1) {
      sfx.playClonk();
      spawnDustParticles(state.decoys[hitDecoyIndex].x, state.decoys[hitDecoyIndex].y, 15);
      state.decoys.splice(hitDecoyIndex, 1);
      onSetTickerMessage("💨 Aha! It was a fake decoy prop! Fooled ya!");
      return;
    }

    // Check hit close Static Props
    const hitStaticIndex = state.staticProps.findIndex(sp => {
      const boundRad = Math.max(sp.shape.width, sp.shape.height) / 2 + 10;
      return getDistance(pos, sp) < boundRad;
    });

    if (hitStaticIndex !== -1) {
      // OUCH! Hunter guessed wrong! Whacked a real piece of furniture!
      sfx.playClonk();
      state.playerHp -= 1;
      state.matchEventTracker.incorrectGuesses += 1;
      
      const wrongPropName = state.staticProps[hitStaticIndex].shape.name;
      onSetTickerMessage(`🚫 Ow! That's just a regular ${wrongPropName}! (-1 Mind Life)`);
      
      onUpdateStats(
        state.playerHp,
        playerMaxHp,
        state.activeHidersLeft,
        state.score,
        state.playerIsLocked,
        state.decoysRemaining,
        state.playerTargetProp
      );

      // Sparkle dust on target hit
      const targetS = state.staticProps[hitStaticIndex];
      spawnSparkleParticles(targetS.x, targetS.y, '#78350f', 8);

      // Check Seeker defeat
      if (state.playerHp <= 0) {
        triggerDefeat();
      }
    }
  };

  // Victory triggering
  const triggerVictory = () => {
    const state = gameStateRef.current;
    if (state.isCompleted) return;
    
    state.isCompleted = true;
    sfx.playVictory();
    
    // Calculate rewards
    const victoryCoins = Math.ceil(state.score / 6);
    
    // Append context metadata of game
    const finalStats = {
      ...state.matchEventTracker,
      role,
      mapId,
      victory: true,
      timeRemaining: Math.round(state.timeRemaining)
    };
    onGameComplete(true, state.score, victoryCoins, finalStats);
  };

  // Defeat triggering
  const triggerDefeat = () => {
    const state = gameStateRef.current;
    if (state.isCompleted) return;

    state.isCompleted = true;
    sfx.playGameOver();

    const defeatCoins = Math.ceil(state.score / 15);
    
    // Append context metadata of game
    const finalStats = {
      ...state.matchEventTracker,
      role,
      mapId,
      victory: false,
      timeRemaining: Math.round(state.timeRemaining)
    };
    onGameComplete(false, state.score, defeatCoins, finalStats);
  };

  // UPDATE ENGINE STEP
  const updateGame = (dt: number) => {
    const state = gameStateRef.current;

    // 1. TIMERS REDUCTION
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    
    // Deduct Cooldown percentage representations
    if (state.tauntTimer > 0) state.tauntTimer = Math.max(0, state.tauntTimer - dt);
    if (state.decoyTimer > 0) state.decoyTimer = Math.max(0, state.decoyTimer - dt);
    if (state.sonarTimer > 0) state.sonarTimer = Math.max(0, state.sonarTimer - dt);

    // Sync HUD percentage state
    const tCooldown = state.tauntTimer > 0 ? (state.tauntTimer / 8) * 100 : 0;
    const dCooldown = state.decoyTimer > 0 ? (state.decoyTimer / 4) * 100 : 0;
    const sCooldown = state.sonarTimer > 0 ? (state.sonarTimer / 10) * 100 : 0;

    // Trigger tick checks
    if (state.timeRemaining <= 0) {
      if (role === 'hider') {
        // Hider survived! WINNER!
        state.score += 1500; // Large reward for core timing defense
        setSessionScore(state.score);
        triggerVictory();
      } else {
        // Seeker failed to catch props in time. LOSE!
        triggerDefeat();
      }
      return;
    }

    // Survival ticks score for hider
    if (role === 'hider') {
      const divisor = 5; // award points every 2 seconds
      if (Math.round(state.timeRemaining * 10) % (divisor * 10) === 0) {
        state.score += 5; // incremental points
        setSessionScore(state.score);
      }
    }

    // 2. MOVEMENT VECTOR CALCS FOR PLAYER
    let moveX = 0;
    let moveY = 0;

    if (state.keys['w'] || state.keys['arrowup']) moveY -= 1;
    if (state.keys['s'] || state.keys['arrowdown']) moveY += 1;
    if (state.keys['a'] || state.keys['arrowleft']) moveX -= 1;
    if (state.keys['d'] || state.keys['arrowright']) moveX += 1;

    // Mouse tap coordinates check
    if (state.mouseTarget) {
      const dx = state.mouseTarget.x - state.playerPos.x;
      const dy = state.mouseTarget.y - state.playerPos.y;
      
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        moveX = dx / dist;
        moveY = dy / dist;
      } else {
        state.mouseTarget = null; // reached target
      }
    }

    // Update hiding streak stats for hider
    if (role === 'hider') {
      const isStill = (moveX === 0 && moveY === 0) && state.playerTargetProp !== null;
      if (isStill) {
        state.matchEventTracker.currentHidingStreak += dt;
        if (state.matchEventTracker.currentHidingStreak > state.matchEventTracker.longestHidingDuration) {
          state.matchEventTracker.longestHidingDuration = Math.round(state.matchEventTracker.currentHidingStreak);
        }
      } else {
        state.matchEventTracker.currentHidingStreak = 0;
      }
    }

    // Normalize diagonal velocity
    if (moveX !== 0 || moveY !== 0) {
      if (state.playerIsLocked && role === 'hider') {
        // Hider cannot move while oriented lock is engaged
      } else {
        const length = Math.hypot(moveX, moveY);
        const vx = (moveX / length) * state.playerSpeed;
        const vy = (moveY / length) * state.playerSpeed;

        // Apply axis positioning
        const nextX = state.playerPos.x + vx;
        const nextY = state.playerPos.y + vy;

        // Calculate player collision radius based on prop status
        const halfWidth = state.playerTargetProp ? state.playerTargetProp.width / 2 : 16;
        const halfHeight = state.playerTargetProp ? state.playerTargetProp.height / 2 : 16;
        const radius = Math.max(halfWidth, halfHeight);

        // Slide collision checks with inner walls
        let collideX = false;
        let collideY = false;

        // Map wall constraints
        activeMap.walls.forEach(w => {
          // X-axis check
          if (nextX + radius > w.x && nextX - radius < w.x + w.w &&
              state.playerPos.y + radius > w.y && state.playerPos.y - radius < w.y + w.h) {
            collideX = true;
          }
          // Y-axis check
          if (state.playerPos.x + radius > w.x && state.playerPos.x - radius < w.x + w.w &&
              nextY + radius > w.y && nextY - radius < w.y + w.h) {
            collideY = true;
          }
        });

        // Map outer coordinates boundaries
        if (nextX - radius < 0 || nextX + radius > activeMap.width) collideX = true;
        if (nextY - radius < 0 || nextY + radius > activeMap.height) collideY = true;

        if (!collideX) state.playerPos.x = nextX;
        if (!collideY) state.playerPos.y = nextY;

        // Update look angle
        state.playerAngle = Math.atan2(vy, vx);

        // Spawn runner footprints/dust trails
        if (Math.random() < 0.15) {
          spawnDustParticles(state.playerPos.x, state.playerPos.y, 1);
        }
      }
    }

    // 3. SEARCH CLOSEST INTERACTABLE PROPS FOR HIDER TUTORIAL PROTRACTING
    if (role === 'hider') {
      let bestProp = null;
      let bestDist = 55; // interaction sweep threshold
      
      state.staticProps.forEach(sp => {
        const dist = getDistance(state.playerPos, sp);
        if (dist < bestDist) {
          bestDist = dist;
          bestProp = sp;
        }
      });

      state.closestInteractableProp = bestProp;
    }

    // 4. UPDATE RADAR PULSE CONCENTRICS
    if (state.sonarActive) {
      state.activeSonarRadius += 280 * dt; // pulse expansion speed
      
      // Stop pulse after reaching radar limit
      const sonarLimit = 420;
      if (state.activeSonarRadius > sonarLimit) {
        state.sonarActive = false;
      } else {
        // Trigger blinking radar highlights on target AI hiders inside pulse zone
        state.aiProps.forEach(ai => {
          if (ai.role === 'hider' && ai.hp > 0) {
            const dist = getDistance(state.sonarPulseCenter, ai);
            if (Math.abs(dist - state.activeSonarRadius) < 15 && Math.random() < 0.4) {
              spawnSparkleParticles(ai.x, ai.y, '#10b981', 4); // radar emerald splash
            }
          }
        });
      }
    }

    // 5. UPDATE DECOYS EXPIRY TIMERS
    state.decoys.forEach((dec, idx) => {
      dec.life -= dt;
      if (dec.life <= 0) {
        // Expired
        spawnDustParticles(dec.x, dec.y, 6);
        state.decoys.splice(idx, 1);
      }
    });

    // 6. UPDATE PARTICLES SIMULATION
    state.particles.forEach((part, idx) => {
      part.life -= dt;
      if (part.life <= 0) {
        state.particles.splice(idx, 1);
      } else {
        part.x += part.vx;
        part.y += part.vy;
        
        if (part.type === 'ring') {
          part.size += 140 * dt; // expand ring
        }
      }
    });

    // 7. MULTIPLEX AI ROUTING LOOPS
    state.aiProps.forEach(ai => {
      if (ai.hp <= 0) return;

      // Ensure AI stays clamped inside bounds
      ai.x = Math.max(20, Math.min(activeMap.width - 20, ai.x));
      ai.y = Math.max(20, Math.min(activeMap.height - 20, ai.y));

      if (ai.role === 'seeker') {
        // AI HUNTER ARTIFICIAL BRAINS
        if (!ai.targetX || !ai.targetY || getDistance(ai, { x: ai.targetX, y: ai.targetY }) < 30) {
          // Relocate to a new logical waypoint
          const nextTarget = activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)];
          ai.targetX = nextTarget.x + (Math.random() * 80 - 40);
          ai.targetY = nextTarget.y + (Math.random() * 80 - 40);
          ai.aiState = 'patrol';
          ai.stateTimer = 1.0 + Math.random() * 3.0;
        }

        // Field of View Alert scan: Check if they spot Player
        const dist = getDistance(ai, state.playerPos);
        const withinAlertRadius = dist < 280;
        
        // Calculate angle between hunter looking direction and vector pointing to player
        const angleToPlayer = Math.atan2(state.playerPos.y - ai.y, state.playerPos.x - ai.x);
        let diffAngle = Math.abs(ai.rotation - angleToPlayer);
        // Normalize angle difference
        while (diffAngle > Math.PI) diffAngle = Math.PI * 2 - diffAngle;

        const inVisionCone = diffAngle < (Math.PI / 4.5); // 80 degree field cone

        // Is there any wall blocking vision?
        let visionBlocked = false;
        activeMap.walls.forEach(w => {
          // Simple ray checking - if wall bounds intersect player line
          const playerMidX = (ai.x + state.playerPos.x) / 2;
          const playerMidY = (ai.y + state.playerPos.y) / 2;
          if (playerMidX > w.x && playerMidX < w.x + w.w &&
              playerMidY > w.y && playerMidY < w.y + w.h) {
            visionBlocked = true;
          }
        });

        // Player detection logic: if running, easily spotted. If locked inside camouflage, extremely hard to spot!
        let detectionChance = false;
        if (withinAlertRadius && !visionBlocked) {
          if (state.playerTargetProp === null) {
            // Human shape: spotted instantly within vision cone
            detectionChance = inVisionCone || dist < 120;
          } else if (state.playerIsLocked) {
            // Perfect disguised lock: Only found if standing extremely close (e.g. 50 px)
            detectionChance = dist < 50;
          } else {
            // Camouflaged but moving: spotted easily
            detectionChance = inVisionCone;
          }
        }

        if (detectionChance) {
          // SPOTTED! Chase player!
          if (ai.aiState !== 'chase') {
            ai.aiState = 'chase';
            sfx.playTaunt(2); // alert screech
            onSetTickerMessage(`🚨 ALERT! Hunter AI ${ai.id.split('_')[2]} spotted your movement! Break visual to lose chase!`);
            spawnSparkleParticles(ai.x, ai.y, '#ef4444', 8);
          }
          ai.targetX = state.playerPos.x;
          ai.targetY = state.playerPos.y;
          ai.rotation = angleToPlayer;
          ai.stateTimer = 3.0; // keep chasing for at least 3 seconds
        } else {
          // Slowly loose interest if player got out of reach
          if (ai.aiState === 'chase') {
            ai.stateTimer = (ai.stateTimer || 1) - dt;
            if (ai.stateTimer <= 0) {
              ai.aiState = 'patrol';
              onSetTickerMessage("🌿 Escaped! The AI seeker lost track of you.");
            } else {
              // Guessing target trajectory
              ai.targetX = state.playerPos.x;
              ai.targetY = state.playerPos.y;
            }
          }
        }

        // Periodic strike attack if close
        if (ai.aiState === 'chase' && dist < 42) {
          // WHACK!
          sfx.playDamage();
          state.playerHp = Math.max(0, state.playerHp - 1);
          spawnDamageParticles(state.playerPos.x, state.playerPos.y, '#f43f5e', 15);
          onSetTickerMessage("💔 Ouch! Guard Hunter whacked your prop form! Escape!");
          
          // Stats tracking
          state.matchEventTracker.damageSustained += 1;
          if (state.matchEventTracker.firstDiscoveryTime === null) {
            state.matchEventTracker.firstDiscoveryTime = Math.round(120 - state.timeRemaining);
          }
          
          // Re-shove AI back so hunter doesn't stick on top of player permanently
          const pushAngle = angleToPlayer + Math.PI;
          ai.x += Math.cos(pushAngle) * 50;
          ai.y += Math.sin(pushAngle) * 50;
          ai.aiState = 'patrol';

          // Update stats
          onUpdateStats(
            state.playerHp,
            playerMaxHp,
            state.activeHidersLeft,
            state.score,
            state.playerIsLocked,
            state.decoysRemaining,
            state.playerTargetProp
          );

          if (state.playerHp <= 0) {
            triggerDefeat();
          }
        }

        // Simple movement translation for hunter
        const dX = (ai.targetX || 0) - ai.x;
        const dY = (ai.targetY || 0) - ai.y;
        const totalW = Math.hypot(dX, dY);
        
        if (totalW > 8) {
          const moveSpeed = ai.aiState === 'chase' ? ai.speed * 1.3 : ai.speed;
          const aVx = (dX / totalW) * moveSpeed;
          const aVy = (dY / totalW) * moveSpeed;

          // Wall checking for AI Seekers
          let aiCollideX = false;
          let aiCollideY = false;
          activeMap.walls.forEach(w => {
            if (ai.x + aVx + 16 > w.x && ai.x + aVx - 16 < w.x + w.w &&
                ai.y + 16 > w.y && ai.y - 16 < w.y + w.h) {
              aiCollideX = true;
            }
            if (ai.x + 16 > w.x && ai.x - 16 < w.x + w.w &&
                ai.y + aVy + 16 > w.y && ai.y + aVy - 16 < w.y + w.h) {
              aiCollideY = true;
            }
          });

          if (!aiCollideX) {
            ai.x += aVx;
          } else {
            // recalculate path direction
            ai.targetX = activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)].x;
          }
          if (!aiCollideY) {
            ai.y += aVy;
          }

          if (ai.aiState !== 'chase') {
            ai.rotation = Math.atan2(aVy, aVx);
          }
        }

        // Randomly swing at suspect props in path for realistic search behaviors
        if (ai.aiState === 'patrol' && Math.random() < 0.004) {
          state.staticProps.forEach(sp => {
            if (getDistance(ai, sp) < 65) {
              sfx.playWhack();
              spawnDustParticles(sp.x, sp.y, 4);
            }
          });
        }

      } else {
        // AI COOPERATIVE HIDER STATE (when user is Hunter, or other bots hiding with user)
        if (ai.aiState === 'chase') {
          // AI fleeing!
          ai.stateTimer = (ai.stateTimer || 0) - dt;
          
          if (!ai.targetX || !ai.targetY || getDistance(ai, { x: ai.targetX, y: ai.targetY }) < 30) {
            // Relocate further
            const dest = activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)];
            ai.targetX = dest.x;
            ai.targetY = dest.y;
          }

          const dX = ai.targetX - ai.x;
          const dY = ai.targetY - ai.y;
          const len = Math.hypot(dX, dY);
          
          if (len > 10) {
            ai.x += (dX / len) * ai.speed;
            ai.y += (dY / len) * ai.speed;
            ai.rotation = Math.atan2(dY, dX);
          }

          if (ai.stateTimer <= 0) {
            ai.aiState = 'hide';
            ai.isLocked = true;
            sfx.playTransform();
            spawnDustParticles(ai.x, ai.y, 8);
          }
        } else {
          // Hiding state: wiggles mimic lock status
          if (role === 'seeker') {
            // Spot panic checks: if Player is seeking and close, start panicking!
            const distToPlayer = getDistance(ai, state.playerPos);
            if (distToPlayer < 90 && Math.random() < 0.08) {
              // Panic break camouflage!
              ai.aiState = 'chase';
              ai.isLocked = false;
              ai.stateTimer = 5.0;
              const escapePt = activeMap.spawnPoints[Math.floor(Math.random() * activeMap.spawnPoints.length)];
              ai.targetX = escapePt.x;
              ai.targetY = escapePt.y;
              sfx.playTransform();
              spawnDustParticles(ai.x, ai.y, 10);
              onSetTickerMessage("👀 Visual anomaly discovered! A hidden prop broke disguise and is fleeing!");
            }
          }

          // Random co-op AI Hider taunts to spice up play for user hunters!
          if (Math.random() < 0.0006) {
            sfx.playTaunt(0);
            spawnRingParticles(ai.x, ai.y, '#3b82f6');
            onSetTickerMessage("🎵 *Squeak!* A disguised AI prop taunted nearby!");
          }
        }
      }
    });

    // Sync metrics overlay continuously
    onUpdateStats(
      state.playerHp,
      playerMaxHp,
      state.activeHidersLeft,
      state.score,
      state.playerIsLocked,
      state.decoysRemaining,
      state.playerTargetProp,
      state.playerPos,
      state.aiProps.map(ai => ({ x: ai.x, y: ai.y, role: ai.role, hp: ai.hp }))
    );
  };

  const drawDayNightCycleAndLighting = (ctx: CanvasRenderingContext2D) => {
    const state = gameStateRef.current;
    if (state.isCompleted) return;

    const phase = getDayNightCycle(state.timeRemaining);

    // 1. Paint Ambient Tint across the screen
    ctx.save();
    ctx.fillStyle = phase.ambientColor;
    ctx.fillRect(0, 0, activeMap.width, activeMap.height);
    ctx.restore();

    // 2. Midnight / Twilight Dark Masking (limited visibility range)
    if (phase.name === 'Cosmic Twilight' || phase.name === 'Deep Midnight') {
      ctx.save();
      const sizeW = activeMap.width;
      const sizeH = activeMap.height;

      // Dark dense atmosphere alpha
      const darkAlpha = phase.name === 'Deep Midnight' ? 0.90 : 0.60;

      const mask = document.createElement('canvas');
      mask.width = sizeW;
      mask.height = sizeH;
      const mctx = mask.getContext('2d')!;

      // Background fill dark
      mctx.fillStyle = `rgba(5, 5, 20, ${darkAlpha})`;
      mctx.fillRect(0, 0, sizeW, sizeH);

      // Subtractive punch-out circular perimeter around the player
      mctx.globalCompositeOperation = 'destination-out';
      mctx.fillStyle = 'rgba(255, 255, 255, 1)';
      mctx.beginPath();
      const viewRadius = phase.name === 'Deep Midnight' ? 70 : 130;
      mctx.arc(state.playerPos.x, state.playerPos.y, viewRadius, 0, Math.PI * 2);
      mctx.fill();

      // Subtractive punch-out Flashlight cone inside the dark shroud
      const coneAngleRange = Math.PI / 4.5; // 80 deg total
      const leftAngle = state.playerAngle - coneAngleRange / 2;
      const rightAngle = state.playerAngle + coneAngleRange / 2;
      
      // Seeker flashlight goes further than Hider flashlight in the pitch dark!
      const flashlightReach = role === 'seeker' 
        ? (phase.name === 'Deep Midnight' ? 280 : 340)
        : (phase.name === 'Deep Midnight' ? 180 : 240);

      mctx.beginPath();
      mctx.moveTo(state.playerPos.x, state.playerPos.y);
      mctx.arc(
        state.playerPos.x,
        state.playerPos.y,
        flashlightReach,
        leftAngle,
        rightAngle,
        false
      );
      mctx.closePath();
      mctx.fill();

      // Paint subtractive mask
      ctx.drawImage(mask, 0, 0);
      ctx.restore();

      // Apply beam glow
      ctx.save();
      const grad = ctx.createRadialGradient(
        state.playerPos.x, state.playerPos.y, viewRadius,
        state.playerPos.x, state.playerPos.y, flashlightReach
      );
      grad.addColorStop(0, 'rgba(234, 179, 8, 0.35)'); // cozy amber rays
      grad.addColorStop(0.3, 'rgba(234, 179, 8, 0.1)');
      grad.addColorStop(1, 'rgba(234, 179, 8, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(state.playerPos.x, state.playerPos.y);
      ctx.arc(
        state.playerPos.x,
        state.playerPos.y,
        flashlightReach,
        state.playerAngle - coneAngleRange / 2,
        state.playerAngle + coneAngleRange / 2,
        false
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // In daylight (High Noon / Golden Sunset), seekers STILL have their flashlight cone (subtle bright beam effect)
      if (role === 'seeker') {
        ctx.save();
        const coneAngleRange = Math.PI / 4.5;
        const beamReach = 320;
        const grad = ctx.createRadialGradient(
          state.playerPos.x, state.playerPos.y, 40,
          state.playerPos.x, state.playerPos.y, beamReach
        );
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.2)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(state.playerPos.x, state.playerPos.y);
        ctx.arc(
          state.playerPos.x,
          state.playerPos.y,
          beamReach,
          state.playerAngle - coneAngleRange / 2,
          state.playerAngle + coneAngleRange / 2,
          false
        );
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // CANVAS DRAWING ENGINE
  const renderGame = (ctx: CanvasRenderingContext2D) => {
    const state = gameStateRef.current;
    
    // Clear
    ctx.clearRect(0, 0, activeMap.width, activeMap.height);

    // 1. DRAW TILE/BG GRID PATTERN
    ctx.fillStyle = activeMap.bgColor;
    ctx.fillRect(0, 0, activeMap.width, activeMap.height);

    // Minor decorative dots for retro floor
    ctx.fillStyle = activeMap.floorPatternColor;
    const dotSpacing = 50;
    for (let x = dotSpacing; x < activeMap.width; x += dotSpacing) {
      for (let y = dotSpacing; y < activeMap.height; y += dotSpacing) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // 2. DRAW STATS / SPAWN ZONE CIRCLES
    ctx.fillStyle = 'rgba(79, 70, 229, 0.04)'; // indigo-600 circle
    ctx.beginPath();
    ctx.arc(activeMap.seekerSpawn.x, activeMap.seekerSpawn.y, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(79, 70, 229, 0.15)';
    ctx.font = '9px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText("HUNTER GATE", activeMap.seekerSpawn.x, activeMap.seekerSpawn.y + 4);

    // 3. DRAW MAP WALLS (WITH LUX COVALENT SHADOWS)
    activeMap.walls.forEach(w => {
      // 3D side drop shadow
      ctx.fillStyle = '#94a3b8'; // darker edge slate
      ctx.fillRect(w.x + 4, w.y + 4, w.w, w.h);

      // Main face
      ctx.fillStyle = activeMap.wallColor;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      // Bevel trim border
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    });

    // 4. DRAW DECOYS
    state.decoys.forEach(dec => {
      const design = activeMap.propsTemplates.find(t => t.id === dec.templateId);
      if (design) {
        drawGenericPropEmoji(ctx, dec.x, dec.y, dec.rotation, design, true);
      }
    });

    // 5. DRAW STATIC COSY PROPS
    state.staticProps.forEach(sp => {
      drawGenericPropEmoji(ctx, sp.x, sp.y, sp.rotation, sp.shape);
    });

    // 6. DRAW ACTIVE INTERACTABLE HOVER OUTLINE FOR HIDER
    if (role === 'hider' && state.closestInteractableProp && !state.isCompleted) {
      const sp = state.closestInteractableProp;
      ctx.strokeStyle = '#6366f1'; // bright indigo
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, Math.max(sp.shape.width, sp.shape.height)/1.4 + 4, 0, Math.PI * 2);
      ctx.stroke();

      // Mini billboard label
      ctx.fillStyle = '#6366f1';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[E] MIMIC`, sp.x, sp.y - Math.max(sp.shape.width, sp.shape.height)/1.3 - 6);
    }

    // 7. DRAW AI BOTS / HUNTERS
    state.aiProps.forEach(ai => {
      if (ai.hp <= 0) return;

      if (ai.role === 'seeker') {
        // AI SEEKER HUNTER DRAWING
        drawHunterCharacter(ctx, ai.x, ai.y, ai.rotation, ai.id.split('_')[2], ai.aiState === 'chase');
      } else {
        // AI DYNAMIC HIDER PROPS
        const design = activeMap.propsTemplates.find(t => t.id === ai.templateId);
        if (design) {
          // If Hunter - props are hidden, UNLESS in flashlight FOV or whacked!
          const isPlayerHunter = role === 'seeker';
          let shouldDraw = !isPlayerHunter; // Seekers can't see them initially

          if (isPlayerHunter) {
            // Inside light cone or within short vicinity
            const dist = getDistance(state.playerPos, ai);
            const inFov = isWithinFlashlightCone(state.playerPos, state.playerAngle, ai);
            if (inFov || dist < 60) {
              shouldDraw = true;
            }
          }

          if (shouldDraw) {
            // Little playful wiggles if moving
            const isWiggling = ai.aiState === 'chase';
            drawGenericPropEmoji(ctx, ai.x, ai.y, ai.rotation, design, false, isWiggling);
          }
        }
      }
    });

    // 8. DRAW PLAYER CHARACTER (Hider vs Seeker)
    if (!state.isCompleted) {
      if (role === 'hider') {
        if (state.playerTargetProp) {
          // Disguised prop shape!
          drawGenericPropEmoji(ctx, state.playerPos.x, state.playerPos.y, state.playerAngle, state.playerTargetProp, false, !state.playerIsLocked);
        } else {
          // Human form
          drawHumanCharacter(ctx, state.playerPos.x, state.playerPos.y, state.playerAngle, "You (Hider)");
        }
      } else {
        // Seeker Mode
        drawHunterCharacter(ctx, state.playerPos.x, state.playerPos.y, state.playerAngle, "You (Hunter)", false);
      }
    }

    // 9. DRAW DYNAMIC DAY/NIGHT LIGHTING OVERLAYS & SIGHT CONES
    drawDayNightCycleAndLighting(ctx);

    // Draw active AI Seekers FOV cones (for Hider defensive steering)
    if (role === 'hider' && !state.isCompleted) {
      state.aiProps.forEach(ai => {
        if (ai.role === 'seeker') {
          drawAILightCone(ctx, ai, ai.rotation);
        }
      });
    }

    // 10. DRAW RADAR SONAR PULSE EFFECT
    if (state.sonarActive) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)'; // emerald light scan outline
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(state.sonarPulseCenter.x, state.sonarPulseCenter.y, state.activeSonarRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(16, 185, 129, 0.03)';
      ctx.beginPath();
      ctx.arc(state.sonarPulseCenter.x, state.sonarPulseCenter.y, state.activeSonarRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 11. DRAW PARTICLES
    state.particles.forEach(part => {
      ctx.fillStyle = part.color;
      
      if (part.type === 'ring') {
        ctx.strokeStyle = part.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (part.type === 'sparkle') {
        // Little cute cross stars
        ctx.save();
        ctx.translate(part.x, part.y);
        ctx.beginPath();
        ctx.arc(0, 0, part.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Standard circle dust
        ctx.beginPath();
        const drawRadius = Math.max(1, part.size * (part.life / part.maxLife));
        ctx.arc(part.x, part.y, drawRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  // Human rendering
  const drawHumanCharacter = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, label: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI*2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#6366f1'; // premium indigo suit
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI*2);
    ctx.fill();

    // White trim head/helmet
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(4, 0, 8, 0, Math.PI*2);
    ctx.fill();

    // Red visor strip facing forward
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(8, -4, 3, 8);

    ctx.restore();

    // Tag label
    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 22);
  };

  // Seeker Hunter drawing
  const drawHunterCharacter = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, name: string, isChasing: boolean) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(0, 3, 15, 0, Math.PI*2);
    ctx.fill();

    // Heavy tactical coat body
    ctx.fillStyle = isChasing ? '#b91c1c' : '#1e293b'; // angry red coat when angry chasing
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI*2);
    ctx.fill();

    // Dark detective hat
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-8, -12, 14, 24);
    // brim
    ctx.fillRect(-2, -15, 4, 30);

    // Visor / Flashlight weapon hold representation
    ctx.fillStyle = '#fbbf24'; // amber lens
    ctx.beginPath();
    ctx.arc(7, 0, 6, 0, Math.PI*2);
    ctx.fill();

    // Flashlight handle
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(4, 8, 8, 4);

    ctx.restore();

    // Name tag
    ctx.fillStyle = isChasing ? '#ef4444' : '#334155';
    ctx.font = `bold ${isChasing ? '11px' : '9px'} sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(isChasing ? `🚨 ${name}` : name, x, y - 25);
  };

  // Draw customized disguised prop element
  const drawGenericPropEmoji = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    design: PropTemplate,
    isDecoy: boolean = false,
    useWiggle: boolean = false
  ) => {
    ctx.save();
    ctx.translate(x, y);
    
    // Add wobbling physics for moving prop items
    if (useWiggle) {
      const speedMod = performance.now() * 0.015;
      ctx.rotate(angle + Math.sin(speedMod) * 0.12);
    } else {
      ctx.rotate(angle);
    }

    // Dynamic scale if decoy to differentiate slightly
    if (isDecoy) {
      ctx.globalAlpha = 0.85;
      
      // Draw warning dashed scanner indicator surrounding decoys
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(design.width, design.height)/1.4 + 2, 0, Math.PI*2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soft circle bottom drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    const shadowR = Math.max(design.width, design.height) / 2.1;
    ctx.arc(0, 2, shadowR, 0, Math.PI * 2);
    ctx.fill();

    // Render beautiful large crisp Emoji character representing furniture model!
    ctx.font = `${Math.max(design.width, design.height) * 1.05}px "Segoe UI Symbol", "Apple Color Emoji", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(design.emoji, 0, 0);

    ctx.restore();
  };

  // Flashlight Field of View cone checking for Hunter
  const isWithinFlashlightCone = (hunterPos: Position, hunterAngle: number, target: Position) => {
    const dist = getDistance(hunterPos, target);
    if (dist > 300) return false; // total flashlight reach limit

    const angleToTarget = Math.atan2(target.y - hunterPos.y, target.x - hunterPos.x);
    let diffAngle = Math.abs(hunterAngle - angleToTarget);
    while (diffAngle > Math.PI) diffAngle = Math.PI * 2 - diffAngle;

    return diffAngle < (Math.PI / 4.5); // 80 degrees wide cone
  };

  // Seeker lighting overlay generator (darkens rest of room, paints flashlight cone)
  const drawFlashlightOverlay = (ctx: CanvasRenderingContext2D, center: Position, angle: number) => {
    ctx.save();

    // Create a temporary canvas buffer to compute subtractive lighting mask
    const sizeW = activeMap.width;
    const sizeH = activeMap.height;

    // Set layout overlay transparency
    ctx.fillStyle = 'rgba(8, 8, 16, 0.82)'; // Cozy dense mystery dark atmosphere
    
    // Create composite path
    // We draw full dark rect, then construct subtractive circle around character plus cone cutout
    const mask = document.createElement('canvas');
    mask.width = sizeW;
    mask.height = sizeH;
    const mctx = mask.getContext('2d')!;

    // Background fill dark
    mctx.fillStyle = 'rgba(0, 0, 0, 0.84)';
    mctx.fillRect(0, 0, sizeW, sizeH);

    // Punch out short circular perimeter light around hunter
    mctx.globalCompositeOperation = 'destination-out';
    mctx.fillStyle = 'rgba(255, 255, 255, 1)';
    mctx.beginPath();
    mctx.arc(center.x, center.y, 60, 0, Math.PI * 2);
    mctx.fill();

    // Punch out Flashlight cone path
    const coneAngleRange = Math.PI / 4.5; // 80 deg total
    const leftAngle = angle - coneAngleRange / 2;
    const rightAngle = angle + coneAngleRange / 2;
    const flashlightReach = 320;

    mctx.beginPath();
    mctx.moveTo(center.x, center.y);
    mctx.arc(
      center.x,
      center.y,
      flashlightReach,
      leftAngle,
      rightAngle,
      false
    );
    mctx.closePath();
    mctx.fill();

    // Paint compiled subtractive mask back to main canvas
    ctx.drawImage(mask, 0, 0);

    // Draw flashlight beam glow borders
    ctx.restore();
    ctx.save();
    
    // Glow cone outlines
    const grad = ctx.createRadialGradient(center.x, center.y, 60, center.x, center.y, 320);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.35)'); // cozy amber light
    grad.addColorStop(0.3, 'rgba(253, 224, 71, 0.1)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.arc(
      center.x,
      center.y,
      320,
      angle - coneAngleRange / 2,
      angle + coneAngleRange / 2,
      false
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  // Draw guard AIs visual FOV warning cones for hiders to dodge
  const drawAILightCone = (ctx: CanvasRenderingContext2D, center: Position, angle: number) => {
    ctx.save();
    const coneAngleRange = Math.PI / 4.5;
    const fovDist = 260;

    const grad = ctx.createRadialGradient(center.x, center.y, 30, center.x, center.y, fovDist);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.28)'); // red warning alert laser light
    grad.addColorStop(0.5, 'rgba(239, 68, 68, 0.12)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.arc(
      center.x,
      center.y,
      fovDist,
      angle - coneAngleRange / 2,
      angle + coneAngleRange / 2,
      false
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  };

  return (
    <div
      ref={containerRef}
      id={id}
      className="relative flex items-center justify-center w-full h-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl touch-none"
    >
      {/* Absolute canvas scaled beautifully inside parent container */}
      <canvas
        ref={canvasRef}
        className="block bg-slate-900 border border-slate-950 aspect-[4/3] max-h-full max-w-full"
      />
    </div>
  );
}
