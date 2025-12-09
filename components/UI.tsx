import React, { useState } from 'react';
import { BLESSINGS } from '../constants';
import { GestureState, TreeState } from '../types';

interface UIProps {
  onToggleState: () => void;
  currentState: TreeState;
  gestureState: GestureState;
  videoRef: React.RefObject<HTMLVideoElement>;
}

const UI: React.FC<UIProps> = ({ onToggleState, currentState, gestureState, videoRef }) => {
  const [blessing, setBlessing] = useState<string | null>(null);
  const [showBlessing, setShowBlessing] = useState(false);

  const handleBlessing = () => {
    const random = BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)];
    setBlessing(random.text);
    setShowBlessing(true);
    setTimeout(() => setShowBlessing(false), 5000);
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      
      {/* Header / Camera Feed (Hidden) */}
      <div className="flex justify-between items-start">
        {/* We keep the video in the DOM for MediaPipe, but hide it visually */}
        <div className="relative pointer-events-auto opacity-0 w-1 h-1 overflow-hidden">
            <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
            />
        </div>

        <button 
            onClick={handleBlessing}
            className="pointer-events-auto bg-pink-100 hover:bg-white text-black font-serif px-6 py-3 rounded-full shadow-[0_0_20px_rgba(252,231,243,0.3)] transition-all duration-300 transform hover:scale-105 active:scale-95 border border-pink-200"
        >
            <span className="tracking-widest text-sm uppercase font-bold">Blessing</span>
        </button>
      </div>

      {/* Center Blessing Popup */}
      <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 transition-all duration-1000 ${showBlessing ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'}`}>
        {blessing && (
            <div className="bg-pink-100/95 text-black p-10 rounded-[2.5rem] shadow-2xl max-w-md text-center border border-pink-200 backdrop-blur-xl">
                <p className="font-serif text-2xl italic leading-relaxed font-medium">"{blessing}"</p>
                <div className="mt-6 w-8 h-0.5 bg-black/10 mx-auto"></div>
            </div>
        )}
      </div>

      {/* Footer Controls */}
      <div className="flex justify-center pointer-events-auto pb-8">
        <button 
            onClick={onToggleState}
            className={`
                px-10 py-4 rounded-full border backdrop-blur-md 
                transition-all duration-500 font-serif tracking-[0.2em] text-xs uppercase font-bold
                ${currentState === TreeState.CHAOS 
                    ? 'bg-black/60 text-pink-100 border-pink-500/30 hover:bg-black/80 hover:shadow-[0_0_30px_rgba(252,231,243,0.2)]' 
                    : 'bg-pink-100/10 text-pink-50 border-pink-200/20 hover:bg-pink-100/20 hover:shadow-[0_0_30px_rgba(252,231,243,0.1)]'}
            `}
        >
            {currentState === TreeState.CHAOS ? 'Restore' : 'Unleash'}
        </button>
      </div>
    </div>
  );
};

export default UI;