/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, Flame, HelpCircle, Trophy, ShoppingBag, Eye, Shield, HelpCircle as HelpIcon, ArrowRight, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PlayerRole, MapId, LeaderboardEntry } from '../types';
import { MAPS } from '../maps';
import { sfx } from '../audio';
import SoundOnButton from './SoundOnButton';

interface MainMenuProps {
  id?: string;
  points: number;
  onStartGame: (role: PlayerRole, mapId: MapId) => void;
  onOpenShop: (role: PlayerRole) => void;
  leaderboard: LeaderboardEntry[];
  onClearLeaderboard: () => void;
}

export default function MainMenu({
  id = 'main-menu',
  points,
  onStartGame,
  onOpenShop,
  leaderboard,
  onClearLeaderboard
}: MainMenuProps) {
  const [selectedRole, setSelectedRole] = useState<PlayerRole>('hider');
  const [selectedMap, setSelectedMap] = useState<MapId>('office');
  const [showTutorial, setShowTutorial] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const handleStart = () => {
    sfx.playVictory();
    onStartGame(selectedRole, selectedMap);
  };

  const handleRoleChange = (role: PlayerRole) => {
    setSelectedRole(role);
    sfx.playClick();
  };

  const handleMapChange = (mapId: MapId) => {
    setSelectedMap(mapId);
    sfx.playClick();
  };

  return (
    <div id={id} className="w-full max-w-5xl mx-auto flex flex-col gap-8 pb-12">
      
      {/* Visual Header / Title card */}
      <div className="relative overflow-hidden rounded-3xl p-8 md:p-12 bg-gradient-to-br from-indigo-900 to-slate-900 border border-indigo-950 text-white shadow-2xl flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-emerald-500/10 rounded-full blur-2xl -ml-20 -mb-20 pointer-events-none" />

        <div className="flex flex-col gap-2 z-10 text-center md:text-left">
          <div className="inline-flex justify-center md:justify-start items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" /> 2D Prop Hunt Sensation
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
            Prop Hide and Seek
          </h1>
          <p className="text-sm md:text-lg text-slate-300 max-w-lg mt-1 font-medium">
            Morph into tables, mugs, or barrels to blend into the room! Hide from vigilant hunters or hunt down hilarious disguised players.
          </p>
        </div>

        {/* Global Stats or Quick Controls */}
        <div className="flex gap-3 z-10 sm:self-end md:self-center">
          <div className="flex flex-col items-center bg-slate-900/60 border border-white/10 backdrop-blur-md rounded-2xl px-5 py-3 shadow-md">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Your Balance</span>
            <span className="text-xl font-black text-amber-400 mt-1 flex items-center gap-1">
              💰 {points} <span className="text-xs uppercase text-slate-400">Coins</span>
            </span>
          </div>
          <SoundOnButton className="h-[60px] w-[56px]" />
        </div>
      </div>

      {/* Main Grid for Selector and Sidebar details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left main: Role & Map Pickers */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* 1. SELECT ROLE WITH BEAUTIFUL CARDS */}
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-extrabold text-sm font-sans">1</span>
              Choose Your Role
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* HIDER */}
              <motion.div
                whileHover={{ scale: 1.01, y: -2 }}
                onClick={() => handleRoleChange('hider')}
                className={`relative overflow-hidden p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedRole === 'hider'
                    ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-lg shadow-indigo-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {selectedRole === 'hider' && (
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-lg" />
                )}
                <div className="flex justify-between items-start mb-4">
                  <span className="text-3xl">🎭</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                    selectedRole === 'hider' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}>
                    Hider (Prop)
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Sneak & Blend In</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Start as a human. Walk up to any furniture or accessory in the room and morph into it. Double-tap/spacebar to lock orientation. Activate taunts to bag massive score points!
                </p>
              </motion.div>

              {/* SEEKER */}
              <motion.div
                whileHover={{ scale: 1.01, y: -2 }}
                onClick={() => handleRoleChange('seeker')}
                className={`relative overflow-hidden p-6 rounded-2xl border-2 cursor-pointer transition-all ${
                  selectedRole === 'seeker'
                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-lg shadow-emerald-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {selectedRole === 'seeker' && (
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-lg" />
                )}
                <div className="flex justify-between items-start mb-4">
                  <span className="text-3xl">🔍</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase ${
                    selectedRole === 'seeker' ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}>
                    Seeker (Hunter)
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">Detect & Exterminate</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Patrol with limited field-of-view lights. Hunt down weird props that wobble or are misplaced. Strike items to test them, but stay cautious—wrong whacks deplete your mental health!
                </p>
              </motion.div>
            </div>
          </div>

          {/* 2. SELECT MAP WITH DETAILED CAROUSALS */}
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-extrabold text-sm font-sans">2</span>
              Choose Desired Map
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.values(MAPS).map((m) => (
                <motion.div
                  key={m.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleMapChange(m.id)}
                  className={`p-5 rounded-2xl border cursor-pointer transition-all flex flex-col md:h-full justify-between gap-4 ${
                    selectedMap === m.id
                      ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/10 ring-2 ring-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/20'
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="text-2xl">
                        {m.id === 'office' ? '🏢' : m.id === 'warehouse' ? '🏭' : '☕'}
                      </div>
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                        {m.propsTemplates.length} elements
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{m.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed max-w-full">
                      {m.description.substring(0, 90)}...
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                    <span>Grid size: {m.width}x{m.height}</span>
                    {selectedMap === m.id ? (
                      <span className="text-emerald-500 font-bold uppercase tracking-wider text-[9px] bg-emerald-500/10 px-2 py-0.5 rounded-full">ACTIVE</span>
                    ) : (
                      <span className="text-slate-400 hover:text-indigo-500 transition-all font-medium">Select</span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStart}
              className="flex-1 inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 hover:from-indigo-600 hover:to-indigo-800 text-white font-extrabold text-lg shadow-lg shadow-indigo-500/20 cursor-pointer transition-all"
            >
              <Play className="w-6 h-6 fill-white" />
              <span>Enter Match Lobby</span>
              <ArrowRight className="w-5 h-5" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                sfx.playClick();
                onOpenShop(selectedRole);
              }}
              className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-extrabold border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-400 hover:text-indigo-500 transition-all cursor-pointer flex items-center justify-center gap-2.5"
            >
              <ShoppingBag className="w-5 h-5 text-indigo-500" />
              <span>Upgrades Shop</span>
            </motion.button>
          </div>
        </div>

        {/* Right side panel: Leaderboard + Quick Tips */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Quick Tutorials Button */}
          <div className="rounded-2xl p-5 border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/30">
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-sm mb-3">
              <HelpIcon className="w-4 h-4 text-indigo-500" />
              Quick Rules Checklist
            </h3>
            <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2.5">
              <li className="flex gap-2">
                <span className="text-rose-500 font-bold">🎯</span>
                <span>Role selection impacts active gameplay capabilities and upgrade effectiveness.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-emerald-500 font-bold">🦎</span>
                <span>As **Hider**, stay locked (Spacebar) to align perfectly with the grid and suppress wiggles.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-purple-500 font-bold">📢</span>
                <span>**Taunting** outputs sound and visual beacons, giving hunters massive clues but rewarding you points.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-500 font-bold">🧪</span>
                <span>As **Seeker**, scan the rooms. Avoid clicking randomly—every wrong test costs you HP!</span>
              </li>
            </ul>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                sfx.playClick();
                setShowTutorial(true);
              }}
              className="w-full mt-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-750 cursor-pointer text-center"
            >
              Read Full Interactive Manual
            </motion.button>
          </div>

          {/* Leaderboard panel */}
          <div className="rounded-2xl p-5 border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-900/30">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-sm">
                <Trophy className="w-4 h-4 text-yellow-500" />
                Arcade High Scores
              </h3>
              {leaderboard.length > 0 && (
                <button
                  onClick={() => {
                    sfx.playClonk();
                    onClearLeaderboard();
                  }}
                  className="text-[10px] text-red-500 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 flex flex-col items-center gap-1.5">
                <span>🏆 No game records yet!</span>
                <span className="text-[10px]">Play a match to register your name!</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {leaderboard.slice(0, 5).map((entry, idx) => (
                  <div
                    key={idx}
                    className={`flex justify-between items-center p-2 rounded-xl text-xs border ${
                      entry.isPlayer
                        ? 'bg-gradient-to-r from-indigo-50/50 to-white dark:from-indigo-950/10 dark:to-slate-900/40 border-indigo-200 dark:border-indigo-900 font-bold'
                        : 'bg-white/50 dark:bg-slate-900/50 border-slate-150 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                        idx === 0 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                        idx === 1 ? 'bg-slate-150 text-slate-700 dark:bg-slate-800 dark:text-slate-300' :
                        idx === 2 ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30' :
                        'bg-slate-50 text-slate-500 dark:bg-slate-800/50'
                      }`}>
                        {idx + 1}
                      </span>
                      <div>
                        <span className="text-slate-700 dark:text-slate-300">{entry.name}</span>
                        <span className="text-[9px] uppercase font-bold tracking-wide text-slate-400 block">
                          {entry.role === 'hider' ? '🎭 Prop' : '🔍 Hunter'} • {entry.mapId}
                        </span>
                      </div>
                    </div>
                    <span className="font-extrabold text-slate-700 dark:text-slate-300">
                      {entry.score}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* RENDER INTERACTIVE MANUAL MODAL */}
      <AnimatePresence>
        {showTutorial && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center p-4 z-50"
            onClick={() => {
              sfx.playClick();
              setShowTutorial(false);
            }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto max-h-[85vh] flex flex-col gap-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100">
                  📖 How To Play Manual
                </h3>
                <button
                  onClick={() => {
                    sfx.playClick();
                    setShowTutorial(false);
                  }}
                  className="p-1 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500"
                >
                  Close
                </button>
              </div>

              <div className="space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-2 border-l-4 border-indigo-500 pl-2">
                    🎮 General Core Mechanics
                  </h4>
                  <p>
                    Every round starts with a countdown. If you are playing as the <strong>Hider</strong>, you start in human form and must select a prop layout to mimic. If you are a <strong>Seeker</strong>, you enter with a flashlight and must weed out strange items.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                    <h5 className="font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5 text-xs">
                      <span>🎭</span> Play as a PROPPY HIDER
                    </h5>
                    <ul className="space-y-1.5 text-xs">
                      <li>• <strong>Move around</strong> using WASD, Arrow keys, or clicking on screen floor spots.</li>
                      <li>• <strong>Hover/Walk close to a prop</strong> and click/tap it, or press E, to instantly mimick its model!</li>
                      <li>• Press <strong>Spacebar</strong> to lock your layout so seekers see absolutely zero movement wobbles.</li>
                      <li>• Tap <strong>Taunt button (Q)</strong> to broadcast visual whistles. Highly risky, but awards incredible points!</li>
                      <li>• Drop <strong>Decoys (F)</strong> to plant fake duplications.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50">
                    <h5 className="font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center gap-1.5 text-xs">
                      <span>🔍</span> Play as a SPOTTER SEEKER
                    </h5>
                    <ul className="space-y-1.5 text-xs">
                      <li>• Use WASD, Arrows, or mouse taps to roam.</li>
                      <li>• Your visibility is bound by a <strong>Flashlight Cone</strong> view field. Anything in deep darkness remains hidden!</li>
                      <li>• Click on props to whack them.</li>
                      <li>• If the whacked prop is a disguised opponent, they take major damage. Eliminate them before the timer runs out!</li>
                      <li>• If you whack a normal, real prop, you take <strong>Sanity HP damage</strong>. If you make too many mistake whacks, you lose!</li>
                    </ul>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 text-amber-800 dark:text-amber-400 text-xs">
                  <strong>⭐ Pro-Tip for Hiders:</strong> Try choosing physical proportions wisely. Turning into a coffee cup makes you almost impossible to click, but your HP is extremely low! Turning into a file cabinet grants lots of health, but seekers can easily spot a giant cabinet running down the lobby!
                </div>
              </div>

              <button
                onClick={() => {
                  sfx.playClick();
                  setShowTutorial(false);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 text-white font-bold text-sm cursor-pointer hover:from-indigo-600 hover:to-indigo-700"
              >
                I am ready to Hunt / Hide!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
