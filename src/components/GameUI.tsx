/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shield, ShieldAlert, Heart, Lock, Unlock, Clock, Coins, Megaphone, HelpCircle, Eye, EyeOff, Radio, RefreshCw, LogOut, Navigation } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PlayerRole, PropTemplate, PlacedProp, Position, MapId, getDayNightCycle } from '../types';
import { MAPS } from '../maps';
import { sfx } from '../audio';
import SoundOnButton from './SoundOnButton';

interface GameUIProps {
  id?: string;
  role: PlayerRole;
  timeRemaining: number; // in seconds
  totalTime: number; // match limit (e.g. 120s)
  score: number;
  hp: number;
  maxHp: number;
  hidersAlive: number;
  totalHiders: number;
  
  // Hider details
  currentProp: PropTemplate | null;
  isLocked: boolean;
  decoysRemaining: number;
  tauntCooldown: number; // 0 to 100 percentage
  decoyCooldown: number;
  onUseTaunt: () => void;
  onUseDecoy: () => void;
  onToggleLock: () => void;
  
  // Seeker details
  sonarCooldown: number; // 0 to 100 percentage
  onUseSonar: () => void;
  
  onGiveUp: () => void;
  gameTickerMessage: string;

  // New Minimap parameters
  mapId?: MapId;
  playerPos?: Position;
  aiPropsList?: any[];
}

export default function GameUI({
  id = 'game-hud',
  role,
  timeRemaining,
  totalTime,
  score,
  hp,
  maxHp,
  hidersAlive,
  totalHiders,
  currentProp,
  isLocked,
  decoysRemaining,
  tauntCooldown,
  decoyCooldown,
  onUseTaunt,
  onUseDecoy,
  onToggleLock,
  sonarCooldown,
  onUseSonar,
  onGiveUp,
  gameTickerMessage,
  mapId,
  playerPos,
  aiPropsList
}: GameUIProps) {
  
  // Format seconds into MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const timerPercentage = (timeRemaining / totalTime) * 100;
  
  return (
    <div id={id} className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 font-sans select-none">
      
      {/* 1. TOP HUD ROW: ALWAYS VISIBLE - TIMERS & RATIOS */}
      <div className="flex justify-between items-start gap-4 w-full pointer-events-auto">
        {/* Left Side: Game Stats */}
        <div className="flex flex-col gap-1.5 p-3 rounded-xl bg-slate-900/80 backdrop-blur-md border border-white/10 shadow-lg text-white">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-yellow-400 animate-pulse" />
            <span className="text-xs font-semibold uppercase text-slate-400">Score</span>
            <span className="text-sm font-black text-amber-300">{score}</span>
          </div>

          <div className="flex items-center gap-2 border-t border-white/5 pt-1 mt-1">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            <span className="text-xs font-semibold uppercase text-slate-400">
              {role === 'hider' ? 'Props Left' : 'Hiders Target'}
            </span>
            <span className="text-xs font-bold text-slate-200">
              {hidersAlive} / {totalHiders}
            </span>
          </div>
        </div>

        {/* Center: Timer Bar */}
        <div className="flex flex-col items-center gap-1.5 px-6 py-2.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-white/10 shadow-lg text-white max-w-sm w-full md:w-[220px]">
          <div className="flex items-center gap-2">
            <Clock className={`w-4 h-4 ${timeRemaining < 15 ? 'text-red-500 animate-bounce' : 'text-indigo-400'}`} />
            <span className={`text-base font-black tracking-normal ${timeRemaining < 15 ? 'text-red-400 font-mono scale-110' : 'text-slate-100'}`}>
              {formatTime(timeRemaining)}
            </span>
          </div>
          
          <div className="h-1.5 w-full bg-slate-950/60 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${
                timeRemaining < 15 ? 'bg-red-500 animate-pulse' : 'bg-indigo-500'
              }`}
              style={{ width: `${timerPercentage}%` }}
            />
          </div>
        </div>

        {/* Right Side: Exit Controller */}
        <div className="flex gap-2">
          <SoundOnButton className="!bg-slate-900/85 !border-white/10 !text-white hover:!bg-slate-800" />
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              sfx.playClonk();
              onGiveUp();
            }}
            className="flex items-center justify-center p-2.5 rounded-xl border border-white/10 bg-slate-900/85 hover:bg-red-950 text-white shadow-lg cursor-pointer transition-all"
            title="Return to main menu"
          >
            <LogOut className="w-5 h-5 text-red-400" />
          </motion.button>
        </div>
      </div>

      {/* 2. MIDDLE TICKER DISPLAY: TICKING MESSAGES FOR THE USER */}
      <div className="flex justify-center items-center w-full my-auto pointer-events-none">
        <AnimatePresence mode="wait">
          {gameTickerMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="px-4 py-2 rounded-xl bg-indigo-950/90 border border-indigo-500/30 text-indigo-300 text-xs font-semibold tracking-wide shadow-xl shadow-indigo-950/30 text-center max-w-sm pointer-events-auto"
            >
              {gameTickerMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3. BOTTOM ROLE CONSOLE: CONTROLS & HP STATS */}
      <div className="w-full max-w-2xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl pointer-events-auto text-white">
        
        {/* Dynamic Health Section */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {role === 'hider' ? (
            /* HIDER SHIELD/HP */
            <div className="flex flex-col gap-1 w-full">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <Shield className="w-3 h-3 text-indigo-400" /> Prop Physical Integrity
              </span>
              <div className="flex items-center gap-2">
                <div className="h-4 bg-slate-950/50 rounded-lg flex-1 min-w-[120px] overflow-hidden border border-white/5 relative">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-300"
                    style={{ width: `${(hp / maxHp) * 100}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black">
                    {hp} / {maxHp} HP
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* SEEKER LIVES/STROKES */
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                💔 Mental Sanity Allowance
              </span>
              <div className="flex gap-1.5 items-center">
                {Array.from({ length: maxHp }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-6 h-6 transition-all ${
                      idx < hp
                        ? 'text-rose-500 fill-rose-500 scale-100 animate-pulse'
                        : 'text-slate-800 fill-slate-900/60 scale-90'
                    }`}
                  />
                ))}
                <span className="text-xs font-black ml-1.5 text-rose-300">
                  ({hp} / {maxHp} strikes)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Controls Buttons depending on role */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          
          {role === 'hider' ? (
            /* HIDER HUD: TAUNT, DECOY & SPACE LOCK indicators */
            <>
              {/* CURRENT PROP */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/40 border border-white/5 mr-1" title="Currently Mimicked Object">
                <span className="text-xl">{currentProp?.emoji || '👤'}</span>
                <div className="flex flex-col text-left">
                  <span className="text-[9px] text-slate-400 leading-none">Form</span>
                  <span className="text-[11px] font-bold leading-normal truncate max-w-[80px]">
                    {currentProp?.name || 'Human Form'}
                  </span>
                </div>
              </div>

              {/* CODES SPACEBAR: LOCK ORIENTATION */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  sfx.playClick();
                  onToggleLock();
                }}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border cursor-pointer min-w-[56px] transition-all duration-300 ${
                  isLocked
                    ? 'bg-amber-500 border-amber-400 text-slate-950'
                    : 'bg-slate-950/60 border-white/10 text-white hover:border-slate-400'
                }`}
                title="Lock Prop Alignment (Spacebar)"
              >
                {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 text-slate-400" />}
                <span className="text-[8px] font-extrabold uppercase mt-1">LOCK</span>
              </motion.button>

              {/* DECOY ABILITY */}
              <motion.button
                whileTap={decoysRemaining > 0 && decoyCooldown === 0 ? { scale: 0.95 } : undefined}
                disabled={decoysRemaining <= 0 || decoyCooldown > 0}
                onClick={() => {
                  sfx.playSmoke();
                  onUseDecoy();
                }}
                className={`relative flex flex-col items-center justify-center p-2 rounded-xl border min-w-[56px] transition-all duration-300 ${
                  decoysRemaining > 0 && decoyCooldown === 0
                    ? 'bg-slate-800 border-indigo-500 text-white hover:bg-slate-750 cursor-pointer'
                    : 'bg-slate-950/40 border-white/5 text-slate-500 cursor-not-allowed'
                }`}
                title={`Spawn Fake Prop Decoy (F) - ${decoysRemaining} left`}
              >
                {/* Radial visual cooldown ring */}
                {decoyCooldown > 0 && (
                  <div
                    className="absolute inset-0 bg-indigo-500/10 rounded-xl transition-all"
                    style={{ clipPath: `inset(${decoyCooldown}% 0px 0px 0px)` }}
                  />
                )}
                <span className="text-sm font-bold leading-none">{decoysRemaining}</span>
                <span className="text-[8px] font-extrabold uppercase mt-1">DECOY</span>
              </motion.button>

              {/* TAUNT ABILITY */}
              <motion.button
                whileTap={tauntCooldown === 0 ? { scale: 0.95 } : undefined}
                disabled={tauntCooldown > 0}
                onClick={onUseTaunt}
                className={`relative flex flex-col items-center justify-center p-2 rounded-xl border min-w-[56px] transition-all duration-300 ${
                  tauntCooldown === 0
                    ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white border-indigo-400 cursor-pointer shadow-indigo-500/10'
                    : 'bg-slate-950/40 border-white/5 text-slate-500 cursor-not-allowed'
                }`}
                title="Use whistle Taunt (Q) to alert Hunter but gain +Score"
              >
                {/* Vertical slider representation of cooldown */}
                {tauntCooldown > 0 && (
                  <div
                    className="absolute inset-0 bg-slate-950/80 rounded-xl"
                    style={{ height: `${tauntCooldown}%` }}
                  />
                )}
                <Megaphone className="w-4 h-4" />
                <span className="text-[8px] font-extrabold uppercase mt-1">TAUNT</span>
              </motion.button>
            </>
          ) : (
            /* SEEKER HUD: SONAR PULSE RADAR */
            <>
              {/* RADAR/SONAR PULSE ABILITY */}
              <motion.button
                whileTap={sonarCooldown === 0 ? { scale: 0.95 } : undefined}
                disabled={sonarCooldown > 0}
                onClick={() => {
                  sfx.playRadar();
                  onUseSonar();
                }}
                className={`relative flex items-center gap-2 px-5 py-3 rounded-xl border font-bold text-sm tracking-wide transition-all duration-300 ${
                  sonarCooldown === 0
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white border-emerald-400 cursor-pointer shadow-md'
                    : 'bg-slate-950/45 border-white/5 text-slate-500 cursor-not-allowed'
                }`}
                title="Send wide Sonar Scan (R) to detect movement of disguised props!"
              >
                {/* Radial cooldown mask overlays */}
                {sonarCooldown > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-black/50 rounded-xl transition-all"
                    style={{ height: `${sonarCooldown}%` }}
                  />
                )}
                <Radio className={`w-4 h-4 ${sonarCooldown === 0 ? 'animate-bounce' : ''}`} />
                <span className="uppercase text-[11px] font-extrabold">SONAR SCAN [R]</span>
              </motion.button>
            </>
          )}

        </div>

      </div>

      {/* 4. TACTICAL REAL-TIME MINIMAP OVERLAY */}
      {mapId && MAPS[mapId] && playerPos && (
        <div className="absolute top-[92px] left-4 md:left-8 bg-slate-950/85 backdrop-blur-md rounded-2xl border border-white/10 p-2 text-white pointer-events-auto shadow-2xl flex flex-col gap-1.5 w-[150px] select-none hover:border-indigo-500/30 transition-all duration-300">
          <div className="flex items-center gap-1.5 text-[9px] uppercase font-black text-slate-400 tracking-wider">
            <Navigation className="w-3 h-3 text-indigo-400 animate-pulse" />
            <span>Tactical Radar</span>
          </div>

          <div className="relative">
            <svg
              width="134"
              height="101"
              viewBox="0 0 134 101"
              className="bg-slate-900/90 rounded-lg border border-white/5 overflow-hidden"
            >
              {/* Outer boundary guidelines */}
              <rect x="0" y="0" width="134" height="101" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />

              {/* Draw wall elements */}
              {MAPS[mapId].walls.map((w, index) => (
                <rect
                  key={index}
                  x={w.x * 0.134}
                  y={w.y * 0.134}
                  width={w.w * 0.134}
                  height={w.h * 0.134}
                  fill="#475569"
                  opacity="0.8"
                  rx="1"
                />
              ))}

              {/* Seeker Spawn crosshair indicator */}
              <circle
                cx={MAPS[mapId].seekerSpawn.x * 0.134}
                cy={MAPS[mapId].seekerSpawn.y * 0.134}
                r="4.5"
                fill="none"
                stroke="rgba(244, 63, 94, 0.4)"
                strokeDasharray="2,1"
                strokeWidth="0.75"
              />

              {/* AI Patrol Bots and Discovered Hiders */}
              {aiPropsList && aiPropsList.map((ai, idx) => {
                const isHunterBot = ai.role === 'seeker';
                // Hiders only see Seeker hunts on radar as active alerts
                if (role === 'hider') {
                  if (!isHunterBot) return null; // hide other hiders to avoid screen cluttering
                  return (
                    <g key={idx}>
                      <circle
                        cx={ai.x * 0.134}
                        cy={ai.y * 0.134}
                        r="3.5"
                        fill="rgba(239, 68, 68, 0.2)"
                        className="animate-pulse"
                      />
                      <circle
                        cx={ai.x * 0.134}
                        cy={ai.y * 0.134}
                        r="2.2"
                        fill="#ef4444"
                        stroke="#fff"
                        strokeWidth="0.5"
                      />
                    </g>
                  );
                } else {
                  // Seeker Mode: friendly teammate hunters are blue, active target bots are green
                  return (
                    <circle
                      key={idx}
                      cx={ai.x * 0.134}
                      cy={ai.y * 0.134}
                      r="2"
                      fill={isHunterBot ? '#3b82f6' : '#22c55e'}
                      stroke="#fff"
                      strokeWidth="0.5"
                    />
                  );
                }
              })}

              {/* Player Real-time Cursor */}
              <g>
                <circle
                  cx={playerPos.x * 0.134}
                  cy={playerPos.y * 0.134}
                  r="5"
                  fill="none"
                  stroke={role === 'hider' ? 'rgba(99, 102, 241, 0.4)' : 'rgba(234, 179, 8, 0.4)'}
                  strokeWidth="1.5"
                  className="animate-ping"
                />
                <circle
                  cx={playerPos.x * 0.134}
                  cy={playerPos.y * 0.134}
                  r="3.2"
                  fill={role === 'hider' ? '#6366f1' : '#eab308'}
                  stroke="#ffffff"
                  strokeWidth="0.75"
                />
              </g>
            </svg>
          </div>

          {/* Day/Night Tracker Stats Row */}
          {(() => {
            const cycle = getDayNightCycle(timeRemaining);
            return (
              <div className="flex flex-col gap-0.5 border-t border-white/5 pt-1 text-[10px] text-slate-300">
                <div className="flex items-center gap-1">
                  <span className={cycle.colorClass}>{cycle.emoji}</span>
                  <span className={`font-black ${cycle.colorClass}`}>{cycle.name}</span>
                </div>
                <p className="text-[8px] text-slate-400 leading-normal leading-snug">{cycle.description}</p>
              </div>
            );
          })()}
        </div>
      )}

    </div>
  );
}
