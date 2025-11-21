import React from 'react';
import { BalloonEntity } from '../types';

interface BalloonProps {
  data: BalloonEntity;
  onPop: (id: string, x: number, y: number, colorIdx: number) => void;
}

// Removed React.memo because parent mutates the data object in place during the game loop.
// React.memo prevents re-renders because the object reference doesn't change.
export const Balloon: React.FC<BalloonProps> = ({ data, onPop }) => {
  
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Get click coordinates relative to viewport to spawn particles there
    onPop(data.id, e.clientX, e.clientY, 0);
  };

  return (
    <div
      className={`absolute cursor-pointer touch-manipulation select-none`}
      style={{
        left: `${data.x}%`,
        top: `${data.y}%`,
        transform: `translate(-50%, -50%) scale(${data.scale}) rotate(${Math.sin(Date.now() / 1000 * data.wobbleSpeed + data.createdAt) * data.wobbleMagnitude}deg)`,
        willChange: 'top, transform',
      }}
      onPointerDown={handlePointerDown}
    >
      {/* Balloon Body */}
      <div className={`w-16 h-20 rounded-[50%] rounded-b-[55%] ${data.color} shadow-inner relative overflow-hidden`}>
        {/* Highlight / Reflection */}
        <div className="absolute top-3 left-3 w-4 h-8 bg-white opacity-20 rounded-[50%] rotate-[20deg]"></div>
      </div>
      {/* String */}
      <div className="w-0.5 h-12 bg-white/50 mx-auto -mt-1 origin-top animate-pulse"></div>
    </div>
  );
};

Balloon.displayName = 'Balloon';