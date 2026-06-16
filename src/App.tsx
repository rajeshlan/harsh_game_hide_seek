/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Trophy, HelpCircle, Sparkles, Coins, RefreshCw, ShoppingBag, ArrowRight, UserPlus, Play, FileText, Terminal, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GameMode, PlayerRole, MapId, Upgrade, LeaderboardEntry, PropTemplate, Position } from './types';
import { sfx } from './audio';
import MainMenu from './components/MainMenu';
import GameUI from './components/GameUI';
import GameCanvas from './components/GameCanvas';
import ShopPanel from './components/ShopPanel';

const INITIAL_UPGRADES: Upgrade[] = [
  { id: 'hider_speed', name: 'Feather Feet (Speed)', description: 'Sprints faster to escape guard seekers. (+12% speed per rank)', cost: 100, level: 0, maxLevel: 3, role: 'hider', iconName: 'zap' },
  { id: 'hider_decoy', name: 'Master Decoyist', description: 'Enables planting additional mock duplicates of your prop.', cost: 150, level: 0, maxLevel: 3, role: 'hider', iconName: 'shield' },
  { id: 'hider_cooldown', name: 'Trickster Cooldown', description: 'Reduces the recovery duration after using whistle taunts.', cost: 120, level: 0, maxLevel: 3, role: 'hider', iconName: 'sparkles' },
  
  { id: 'seeker_speed', name: 'Adrenaline Pump (Speed)', description: 'Cruises faster through dense room aisles. (+10% speed per rank)', cost: 100, level: 0, maxLevel: 3, role: 'seeker', iconName: 'zap' },
  { id: 'seeker_hp', name: 'Advanced Medic (Allowances)', description: 'Gives extra strike hearts for incorrect whack guesses.', cost: 160, level: 0, maxLevel: 3, role: 'seeker', iconName: 'heart' },
  { id: 'seeker_cooldown', name: 'Advanced Sonar Scanner', description: 'Cuts radar recharge periods to lock AI hiders faster.', cost: 130, level: 0, maxLevel: 3, role: 'seeker', iconName: 'radar' },
];

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { name: 'EagleEyeJoe', score: 3200, role: 'seeker', mapId: 'warehouse', date: '2026-06-11', isPlayer: false },
  { name: 'SlipperyMug', score: 2850, role: 'hider', mapId: 'cafe', date: '2026-06-12', isPlayer: false },
  { name: 'StealthyBarrel', score: 2100, role: 'hider', mapId: 'office', date: '2026-06-13', isPlayer: false },
  { name: 'Agent007', score: 1800, role: 'seeker', mapId: 'office', date: '2026-06-14', isPlayer: false },
];

export default function App() {
  // Game session states
  const [mode, setMode] = useState<GameMode>('menu');
  const [activeRole, setActiveRole] = useState<PlayerRole>('hider');
  const [selectedMap, setSelectedMap] = useState<MapId>('office');
  
  // Persistence states
  const [points, setPoints] = useState<number>(() => {
    const saved = localStorage.getItem('prop_hunt_points');
    return saved ? parseInt(saved, 10) : 150; // generous startup funds
  });

  const [upgrades, setUpgrades] = useState<Upgrade[]>(() => {
    const saved = localStorage.getItem('prop_hunt_upgrades');
    return saved ? JSON.parse(saved) : INITIAL_UPGRADES;
  });

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    const saved = localStorage.getItem('prop_hunt_leaderboard');
    return saved ? JSON.parse(saved) : DEFAULT_LEADERBOARD;
  });

  // Sync state stats continuously updated from GameCanvas loop
  const [hudHp, setHudHp] = useState(3);
  const [hudMaxHp, setHudMaxHp] = useState(3);
  const [hudHidersAlive, setHudHidersAlive] = useState(0);
  const [hudTotalHiders, setHudTotalHiders] = useState(0);
  const [hudScore, setHudScore] = useState(0);
  const [hudIsLocked, setHudIsLocked] = useState(false);
  const [hudDecoysRemaining, setHudDecoysRemaining] = useState(1);
  const [hudCurrentProp, setHudCurrentProp] = useState<PropTemplate | null>(null);

  // Time remaining tracking from Canvas ticking calculations
  const [timeRemaining, setTimeRemaining] = useState(120);

  // Cooldown ratios triggers
  const [hiderTauntCooldown, setHiderTauntCooldown] = useState(0);
  const [hiderDecoyCooldown, setHiderDecoyCooldown] = useState(0);
  const [seekerSonarCooldown, setSeekerSonarCooldown] = useState(0);

  // Results cache
  const [hudPlayerPos, setHudPlayerPos] = useState<Position>({ x: 0, y: 0 });
  const [hudAiProps, setHudAiProps] = useState<any[]>([]);
  const [lastMatchStats, setLastMatchStats] = useState<any | null>(null);
  const [lastMatchVictory, setLastMatchVictory] = useState(false);
  const [lastMatchScore, setLastMatchScore] = useState(0);
  const [lastMatchCoinsAwarded, setLastMatchCoinsAwarded] = useState(0);
  const [registerPlayerName, setRegisterPlayerName] = useState('');
  const [registered, setRegistered] = useState(false);

  // Match Summary Report State
  const [matchSummaryContent, setMatchSummaryContent] = useState<string[] | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Generate a detailed textual analysis of critical match events
  const handleGenerateSummaryText = () => {
    if (isGeneratingSummary) return;
    setIsGeneratingSummary(true);
    sfx.playRadar(); // sound feedback

    setTimeout(() => {
      const stats = lastMatchStats;
      if (!stats) {
        setMatchSummaryContent([
          "📋 Operational data analysis could not be retrieved from this quick training simulation.",
          "⏱️ Critical Moment: Game completed abruptly but data records show standard engagement.",
          "🤖 Patrol bots searched various locations on the map."
        ]);
        setIsGeneratingSummary(false);
        return;
      }

      const moments: string[] = [];
      const roleText = stats.role === 'hider' ? 'Camouflaged Prop' : 'Hunter Guard';
      
      // Moment 1: Match Outcome
      moments.push(
        stats.victory 
          ? `🏆 Match ended in a glorious absolute Victory! Remaining time: ${stats.timeRemaining} seconds.`
          : `💀 Match concluded in defeat. Better luck on the next scouting exercise!`
      );

      // Moment 2: First Discovery
      if (stats.firstDiscoveryTime !== null) {
        moments.push(
          `⏱️ Critical Moment: First Discovery occurred at T+${stats.firstDiscoveryTime}s of the operational match. ${
            stats.role === 'hider' 
              ? 'A hunter guard spotted you or a teammate bot!' 
              : 'You dealt a telling hit onto a sneaky hidden prop!'
          }`
        );
      } else {
        moments.push(
          stats.role === 'hider'
            ? `🤫 Stealth Elite: No active discoveries were recorded! Guards searched blindly.`
            : `🕵️ Dark Zone: No disguised props were whacked or revealed successfully other than static decor.`
        );
      }

      // Moment 3: Longest Hiding Duration or Hunting Efficiency
      if (stats.role === 'hider') {
        const hDur = stats.longestHidingDuration || 0;
        if (hDur > 25) {
          moments.push(
            `⏳ Elite Stasis: Held a perfect camouflage form for ${hDur} seconds of uninterrupted stealth! This yielded heavy survival point multipliers.`
          );
        } else {
          moments.push(
            `🏃 Active Migrant: Stayed highly mobile, keeping the longest static disguise streak to just ${hDur} seconds. Stealth-runners keep active!`
          );
        }
      } else {
        const whacks = stats.totalHidersWhacked || 0;
        const wrongs = stats.incorrectGuesses || 0;
        moments.push(
          `🔎 Sweep Efficiency: Dealt ${whacks} whacks to real props versus hitting ${wrongs} pieces of wrong static furniture. Accuracy: ${
            whacks + wrongs > 0 ? Math.round((whacks / (whacks + wrongs)) * 100) : 0
          }%.`
        );
      }

      // Moment 4: Skill utilization
      if (stats.role === 'hider') {
        moments.push(
          `✨ Camouflage Operations: Transformed ${stats.transformCount} times, deployed ${stats.decoysPlaced} tactical decoys, and fired ${stats.tauntsFired} sarcasm taunt(s) directly misleading seeker tracking vectors.`
        );
      } else {
        moments.push(
          `📡 Tactical Recon: Executed ${stats.radarScans} Sonar Scan pulses checking for close-range anomalies.`
        );
      }

      setMatchSummaryContent(moments);
      setIsGeneratingSummary(false);
      sfx.playClick();
    }, 1500); // 1.5s visual feedback tick
  };

  // Bottom text message tickers
  const [tickerMessage, setTickerMessage] = useState('');
  const tickerTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // References to invoke actions inside active GameCanvas
  const triggerTauntRef = useRef<(() => void) | null>(null);
  const triggerDecoyRef = useRef<(() => void) | null>(null);
  const triggerLockRef = useRef<(() => void) | null>(null);
  const triggerSonarRef = useRef<(() => void) | null>(null);

  // Sync back local storages
  useEffect(() => {
    localStorage.setItem('prop_hunt_points', points.toString());
  }, [points]);

  useEffect(() => {
    localStorage.setItem('prop_hunt_upgrades', JSON.stringify(upgrades));
  }, [upgrades]);

  useEffect(() => {
    localStorage.setItem('prop_hunt_leaderboard', JSON.stringify(leaderboard));
  }, [leaderboard]);

  // Set alert text on ticker screen
  const handleSetTickerMessage = (msg: string) => {
    setTickerMessage(msg);
    if (tickerTimeoutRef.current) clearTimeout(tickerTimeoutRef.current);
    tickerTimeoutRef.current = setTimeout(() => {
      setTickerMessage('');
    }, 4000); // clears automatically after 4 seconds
  };

  // Cooldown timers ticks
  useEffect(() => {
    if (mode !== 'playing') return;

    const interval = setInterval(() => {
      // Cooldown sliders visual increments
      setHiderTauntCooldown((prev) => Math.max(0, prev - 1.25)); // matches dt percentages roughly
      setHiderDecoyCooldown((prev) => Math.max(0, prev - 2.5));
      setSeekerSonarCooldown((prev) => Math.max(0, prev - 1.0));
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [mode]);

  const handleStartGame = (role: PlayerRole, mapId: MapId) => {
    setActiveRole(role);
    setSelectedMap(mapId);
    setTimeRemaining(120);
    setHudScore(0);
    setHudHp(role === 'hider' ? 3 : 3); // hunters have 3 Hearts
    setHiderTauntCooldown(0);
    setHiderDecoyCooldown(0);
    setSeekerSonarCooldown(0);
    setRegistered(false);
    setRegisterPlayerName('');
    
    // Switch state directly
    setMode('playing');
  };

  const handleBuyUpgrade = (upgradeId: string) => {
    setUpgrades((prevList) =>
      prevList.map((item) => {
        if (item.id === upgradeId) {
          const nextLevel = item.level + 1;
          const nextCost = Math.round(item.cost * 1.55);
          
          setPoints((coins) => coins - item.cost);
          return {
            ...item,
            level: nextLevel,
            cost: nextCost
          };
        }
        return item;
      })
    );
  };

  const handleGameComplete = (victory: boolean, finalScore: number, coinsEarned: number, matchEvents?: any) => {
    setLastMatchVictory(victory);
    setLastMatchScore(finalScore);
    setLastMatchCoinsAwarded(coinsEarned);
    if (matchEvents) {
      setLastMatchStats(matchEvents);
    } else {
      setLastMatchStats(null);
    }
    
    // Boost points
    setPoints((prev) => prev + coinsEarned);
    
    // Transiting after brief dramatic delay
    setTimeout(() => {
      setMode(victory ? 'victory' : 'gameover');
    }, 1200);
  };

  // HUD sync callback invoked from GameCanvas engine loop
  const handleUpdateStats = (
    currentHp: number,
    maxHp: number,
    hidersLeft: number,
    score: number,
    isLocked: boolean,
    decoysRemaining: number,
    selectedProp: PropTemplate | null,
    playerPos?: Position,
    aiProps?: any[]
  ) => {
    setHudHp(currentHp);
    setHudMaxHp(maxHp);
    setHudHidersAlive(hidersLeft);
    setHudTotalHiders(5); // default hiders caps
    setHudScore(score);
    setHudIsLocked(isLocked);
    setHudDecoysRemaining(decoysRemaining);
    setHudCurrentProp(selectedProp);
    if (playerPos) setHudPlayerPos(playerPos);
    if (aiProps) setHudAiProps(aiProps);
  };

  const handleSaveScore = () => {
    if (!registerPlayerName.trim()) return;
    sfx.playVictory();
    
    const newEntry: LeaderboardEntry = {
      name: registerPlayerName.trim().substring(0, 16),
      score: lastMatchScore,
      role: activeRole,
      mapId: selectedMap,
      date: new Date().toISOString().split('T')[0],
      isPlayer: true
    };

    setLeaderboard((prev) => {
      const merged = [...prev, newEntry];
      return merged.sort((a, b) => b.score - a.score);
    });

    setRegistered(true);
  };

  const handleClearScores = () => {
    setLeaderboard([]);
    localStorage.removeItem('prop_hunt_leaderboard');
  };

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 text-slate-800 dark:text-slate-100 px-4 md:px-8 py-6 transition-colors flex flex-col justify-start">
      
      {/* Container wrapper limiting width for desktop-first precision */}
      <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col gap-6">
        
        {/* VIEW LOBBY PANEL SWITCHINGS */}
        <AnimatePresence mode="wait">
          
          {/* A. MENU PRESENCE */}
          {mode === 'menu' && (
            <motion.div
              key="main-menu"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="w-full"
            >
              <MainMenu
                points={points}
                onStartGame={handleStartGame}
                onOpenShop={(role) => {
                  sfx.playClick();
                  setActiveRole(role);
                  setMode('tutorial'); // use tutorial state for Shop!
                }}
                leaderboard={leaderboard}
                onClearLeaderboard={handleClearScores}
              />
            </motion.div>
          )}

          {/* B. UPGRADES SHOP (TUTORIAL OVERLOADED MODE) */}
          {mode === 'tutorial' && (
            <motion.div
              key="shop-panel"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full"
            >
              <ShopPanel
                points={points}
                upgrades={upgrades}
                activeRole={activeRole}
                onBuyUpgrade={handleBuyUpgrade}
                onBack={() => setMode('menu')}
              />
            </motion.div>
          )}

          {/* C. ACTIVE SIMULATION VIEWPORT */}
          {mode === 'playing' && (
            <motion.div
              key="playing-viewport"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full flex-1 flex flex-col justify-center items-center min-h-[500px] md:min-h-[640px] h-[78vh] bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden"
            >
              {/* Physics Game Engine canvas rendering */}
              <GameCanvas
                role={activeRole}
                mapId={selectedMap}
                upgrades={upgrades}
                onGameComplete={handleGameComplete}
                onUpdateStats={handleUpdateStats}
                onSetTickerMessage={handleSetTickerMessage}
                triggerTauntRef={triggerTauntRef}
                triggerDecoyRef={triggerDecoyRef}
                triggerLockRef={triggerLockRef}
                triggerSonarRef={triggerSonarRef}
              />

              {/* Rich Glassmorphic Command overlay */}
              <GameUI
                role={activeRole}
                timeRemaining={timeRemaining}
                totalTime={120}
                score={hudScore}
                hp={hudHp}
                maxHp={hudMaxHp}
                hidersAlive={hudHidersAlive}
                totalHiders={hudTotalHiders}
                currentProp={hudCurrentProp}
                isLocked={hudIsLocked}
                decoysRemaining={hudDecoysRemaining}
                tauntCooldown={hiderTauntCooldown}
                decoyCooldown={hiderDecoyCooldown}
                sonarCooldown={seekerSonarCooldown}
                onUseTaunt={() => {
                  setHiderTauntCooldown(100); // start full cooldown overlay
                  if (triggerTauntRef.current) triggerTauntRef.current();
                }}
                onUseDecoy={() => {
                  setHiderDecoyCooldown(100);
                  if (triggerDecoyRef.current) triggerDecoyRef.current();
                }}
                onToggleLock={() => {
                  if (triggerLockRef.current) triggerLockRef.current();
                }}
                onUseSonar={() => {
                  setSeekerSonarCooldown(100);
                  if (triggerSonarRef.current) triggerSonarRef.current();
                }}
                onGiveUp={() => {
                  sfx.playGameOver();
                  setMode('menu');
                }}
                gameTickerMessage={tickerMessage}
                mapId={selectedMap}
                playerPos={hudPlayerPos}
                aiPropsList={hudAiProps}
              />
            </motion.div>
          )}

          {/* D. GAME OVER SUMMARY BADGES */}
          {(mode === 'victory' || mode === 'gameover') && (
            <motion.div
              key="result-badges"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl mx-auto p-6 md:p-8 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col items-center text-center gap-6"
            >
              <div className="flex flex-col items-center">
                {mode === 'victory' ? (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-500 flex items-center justify-center text-3xl shadow-sm mb-3 animate-bounce">
                      🏆
                    </div>
                    <h2 className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                      MATCH VICTORY!
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 uppercase font-semibold tracking-wider">
                      Splendid Hunt / Sneaking Performance
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-900/30 text-rose-500 flex items-center justify-center text-3xl shadow-sm mb-3">
                      💀
                    </div>
                    <h2 className="text-3xl font-black text-rose-600 dark:text-rose-400">
                      DEFEATED
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 uppercase font-semibold tracking-wider">
                      Discovered by hunters or lost sanities!
                    </p>
                  </>
                )}
              </div>

              {/* Match statistics card */}
              <div className="grid grid-cols-2 gap-4 w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/60">
                <div className="flex flex-col items-center justify-center p-2 border-r border-slate-200/50 dark:border-slate-800/50">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Match Score</span>
                  <span className="text-2xl font-black text-indigo-500 mt-0.5">{lastMatchScore} pts</span>
                </div>
                <div className="flex flex-col items-center justify-center p-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Acquired Coins</span>
                  <span className="text-2xl font-black text-amber-500 mt-0.5 flex items-center gap-1">
                    💰 +{lastMatchCoinsAwarded}
                  </span>
                </div>
              </div>

              {/* Arcade register leaderboard entry form */}
              {!registered ? (
                <div className="flex flex-col gap-2 w-full p-4 rounded-2xl bg-indigo-50/30 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/30 text-left">
                  <label className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 uppercase tracking-wide">
                    <UserPlus className="w-3.5 h-3.5" /> Register Arcade Name
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Submit your score of <strong>{lastMatchScore}</strong> to the local scoreboard!
                  </p>
                  <div className="flex gap-2 mt-2">
                    <input
                      type="text"
                      placeholder="e.g. StealthGamer"
                      maxLength={16}
                      value={registerPlayerName}
                      onChange={(e) => setRegisterPlayerName(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      onClick={handleSaveScore}
                      disabled={!registerPlayerName.trim()}
                      className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all cursor-pointer ${
                        registerPlayerName.trim()
                          ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Record
                    </button>
                  </div>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full text-center py-2 px-4 rounded-xl bg-emerald-500/10 text-emerald-500 text-xs font-semibold"
                >
                  ✅ Score recorded in localized hall of fame!
                </motion.div>
              )}

              {/* INTERACTIVE MATCH MOMENTS REPORT GENERATOR */}
              <div className="w-full flex flex-col gap-3 p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-705 dark:text-slate-300 uppercase tracking-wide">
                    <Terminal className="w-4 h-4 text-indigo-500" />
                    <span>Operational Match Log</span>
                  </div>
                  {!matchSummaryContent && (
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      disabled={isGeneratingSummary}
                      onClick={handleGenerateSummaryText}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 dark:from-indigo-600 text-white text-[11px] font-black uppercase tracking-wide shadow-sm flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingSummary ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <FileText className="w-3 h-3" />
                          <span>Generate Summary</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {isGeneratingSummary && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-slate-500 dark:text-slate-450 italic flex items-center gap-2 py-2"
                    >
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                      <span>Parsing canvas event-tracker vectors, calculating stasis streaks, and generating intelligence report ...</span>
                    </motion.div>
                  )}

                  {matchSummaryContent && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col gap-2 mt-1"
                    >
                      <div className="flex flex-col gap-1.5 bg-slate-950 p-3.5 rounded-xl border border-white/5 font-mono text-xs text-slate-300 shadow-inner">
                        {matchSummaryContent.map((sentence, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -5 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.2 }}
                            className="leading-relaxed border-l-2 border-indigo-500/50 pl-2 py-0.5"
                          >
                            {sentence}
                          </motion.div>
                        ))}
                      </div>

                      <p className="text-[10px] text-slate-400 dark:text-slate-500 italic text-center mt-0.5">
                        Report compiled successfully from reactive physics event tracker.
                      </p>
                    </motion.div>
                  )}

                  {!matchSummaryContent && !isGeneratingSummary && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-550 leading-snug">
                      Analyze critical moments such as first discovery timeline, hiding streaks, decoy deployment efficiency, and action items.
                    </p>
                  )}
                </AnimatePresence>
              </div>

              {/* Results CTA menu navigation */}
              <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    sfx.playClick();
                    setMatchSummaryContent(null);
                    setIsGeneratingSummary(false);
                    handleStartGame(activeRole, selectedMap);
                  }}
                  className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 text-white font-bold text-sm cursor-pointer hover:shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Rematch Play</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    sfx.playClick();
                    setMatchSummaryContent(null);
                    setIsGeneratingSummary(false);
                    setMode('menu'); // back to setup
                  }}
                  className="flex-1 py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 font-bold text-sm text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 cursor-pointer text-center"
                >
                  Lobby Setup
                </motion.button>
              </div>

            </motion.div>
          )}

        </AnimatePresence>

      </div>

    </div>
  );
}
