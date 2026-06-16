/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shield, Zap, Sparkles, PlusCircle, Coins, ArrowLeft, Heart, Radar } from 'lucide-react';
import { motion } from 'motion/react';
import { Upgrade, PlayerRole } from '../types';
import { sfx } from '../audio';

interface ShopPanelProps {
  id?: string;
  points: number;
  upgrades: Upgrade[];
  activeRole: PlayerRole;
  onBuyUpgrade: (id: string) => void;
  onBack: () => void;
}

export default function ShopPanel({
  id = 'shop-panel',
  points,
  upgrades,
  activeRole,
  onBuyUpgrade,
  onBack
}: ShopPanelProps) {
  
  // Filter upgrades strictly for the active role to keep UI extremely clean and relevant
  const filteredUpgrades = upgrades.filter(u => u.role === activeRole);

  const handleBuy = (upgrade: Upgrade) => {
    if (points >= upgrade.cost && upgrade.level < upgrade.maxLevel) {
      onBuyUpgrade(upgrade.id);
      sfx.playTransform(); // Play a nice success sound
    } else {
      sfx.playClonk(); // Play error sound
    }
  };

  const getUpgradeIcon = (iconName: string) => {
    switch (iconName) {
      case 'zap': return <Zap className="w-5 h-5 text-amber-500" />;
      case 'shield': return <Shield className="w-5 h-5 text-blue-500" />;
      case 'sparkles': return <Sparkles className="w-5 h-5 text-emerald-500" />;
      case 'heart': return <Heart className="w-5 h-5 text-rose-500" />;
      case 'radar': return <Radar className="w-5 h-5 text-purple-500" />;
      default: return <PlusCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div id={id} className="w-full max-w-4xl mx-auto p-6 md:p-8 bg-white/70 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-800 shadow-xl flex flex-col gap-6">
      
      {/* Header section with back button and current coin display */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 py-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05, x: -3 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              sfx.playClick();
              onBack();
            }}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            title="Go back to Menu"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {activeRole === 'hider' ? '🎭 Hider Upgrades Hub' : '🔍 Hunter Upgrades Hub'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Upgrade your abilities to dominant the Hide & Seek arena!
            </p>
          </div>
        </div>

        {/* Coins indicator */}
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-400 font-bold text-lg shadow-sm">
          <Coins className="w-5 h-5 animate-bounce" />
          <span>{points} <span className="text-xs font-semibold uppercase text-amber-500 dark:text-amber-400">Props</span></span>
        </div>
      </div>

      {/* Upgrades grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2">
        {filteredUpgrades.map((upgrade) => {
          const isMax = upgrade.level >= upgrade.maxLevel;
          const canAfford = points >= upgrade.cost;
          
          return (
            <motion.div
              key={upgrade.id}
              whileHover={{ y: -3 }}
              className="flex flex-col justify-between p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:border-indigo-400/50 dark:hover:border-indigo-500/50 transition-all hover:shadow-md"
            >
              <div className="flex justify-between items-start gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700">
                    {getUpgradeIcon(upgrade.iconName)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">{upgrade.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{upgrade.description}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                {/* Level indicators */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-widest">Rank</span>
                  <div className="flex gap-1">
                    {Array.from({ length: upgrade.maxLevel }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`w-4 h-2.5 rounded-md transition-all ${
                          idx < upgrade.level
                            ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-sm'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Purchase Button */}
                {isMax ? (
                  <span className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700">
                    Maxed Out
                  </span>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleBuy(upgrade)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow-sm cursor-pointer transition-all ${
                      canAfford
                        ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white hover:shadow-indigo-500/10'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border border-slate-200/50 dark:border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    <span>{upgrade.cost}</span>
                  </motion.button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="text-center p-4 bg-indigo-50/40 dark:bg-slate-900/60 rounded-xl border border-indigo-100/50 dark:border-indigo-950/40">
        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
          💡 Earn coins (Props) by playing games! Surviving longer as a Hider or guessing props carefully as Seeker yields optimal points.
        </p>
      </div>
    </div>
  );
}
