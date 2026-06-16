/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import { sfx } from '../audio';

interface SoundOnButtonProps {
  id?: string;
  className?: string;
}

export default function SoundOnButton({ id = 'sound-toggle-btn', className = '' }: SoundOnButtonProps) {
  const [muted, setMuted] = useState(sfx.getMuted());

  const handleToggle = () => {
    const nextMute = !muted;
    sfx.setMute(nextMute);
    setMuted(nextMute);
    sfx.playClick();
  };

  return (
    <motion.button
      id={id}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleToggle}
      className={`relative flex items-center justify-center p-2.5 rounded-xl border border-gray-200/50 dark:border-white/10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm transition-all text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer ${className}`}
      title={muted ? "Unmute sounds" : "Mute sounds"}
    >
      {muted ? (
        <VolumeX className="w-5 h-5 text-red-500" />
      ) : (
        <Volume2 className="w-5 h-5 text-emerald-500" />
      )}
    </motion.button>
  );
}
