import React from 'react';
import { GameStats } from '../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { RotateCcw, Trophy, XCircle } from 'lucide-react';

interface GameOverModalProps {
  stats: GameStats;
  onRestart: () => void;
}

const GameOverModal: React.FC<GameOverModalProps> = ({ stats, onRestart }) => {
  const accuracy = stats.poppedCount + stats.missed > 0
    ? Math.round((stats.poppedCount / (stats.poppedCount + stats.missed)) * 100)
    : 0;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-[fadeIn_0.5s_ease-out]">
        
        <div className="text-center mb-8">
          <h2 className="text-4xl font-black text-slate-800 mb-2">Time's Up!</h2>
          <p className="text-slate-500">Great flying out there.</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-indigo-50 p-4 rounded-2xl text-center">
            <div className="flex justify-center text-indigo-500 mb-2"><Trophy size={24} /></div>
            <div className="text-2xl font-bold text-indigo-900">{stats.score}</div>
            <div className="text-xs text-indigo-600 font-medium uppercase tracking-wide">Score</div>
          </div>
          <div className="bg-emerald-50 p-4 rounded-2xl text-center">
            <div className="text-2xl font-bold text-emerald-900">{accuracy}%</div>
            <div className="text-xs text-emerald-600 font-medium uppercase tracking-wide">Accuracy</div>
          </div>
          <div className="bg-rose-50 p-4 rounded-2xl text-center">
             <div className="flex justify-center text-rose-500 mb-2"><XCircle size={24} /></div>
            <div className="text-2xl font-bold text-rose-900">{stats.missed}</div>
            <div className="text-xs text-rose-600 font-medium uppercase tracking-wide">Missed</div>
          </div>
        </div>

        <div className="h-48 w-full mb-8 bg-slate-50 rounded-xl p-2 border border-slate-100">
          <p className="text-xs text-slate-400 mb-2 ml-2">Score Progression</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.history}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="time" hide />
              <YAxis hide domain={[0, 'auto']} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                itemStyle={{ color: '#4f46e5', fontWeight: 600 }}
              />
              <Line 
                type="monotone" 
                dataKey="score" 
                stroke="#6366f1" 
                strokeWidth={3} 
                dot={false} 
                activeDot={{ r: 6, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <button
          onClick={onRestart}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xl font-bold py-4 rounded-2xl shadow-lg shadow-indigo-200 transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3"
        >
          <RotateCcw className="animate-spin-slow" />
          Play Again
        </button>
      </div>
    </div>
  );
};

export default GameOverModal;