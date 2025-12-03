'use client';

import { useEffect, useRef, useState } from 'react';
import { InteractionData } from '@/types';

// Re-export for backward compatibility
export type StimulusData = InteractionData;

interface ButtonInteraction {
  id: string;
  label: string;
  hoverTime: number; // milliseconds spent hovering
  hoverCount: number; // number of times hovered
  clicked: boolean;
}

interface InteractiveStimulusProps {
  onComplete: (data: StimulusData) => void;
}

export default function InteractiveStimulus({ onComplete }: InteractiveStimulusProps) {
  const [stage, setStage] = useState<'intro' | 'choice'>('intro');
  const startTimeRef = useRef<number>(Date.now());
  const lastMousePosRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const mouseDistanceRef = useRef<number>(0);
  const mouseSpeedsRef = useRef<number[]>([]);
  const hesitationsRef = useRef<number>(0);
  const mousePositionsRef = useRef<Array<{ x: number; y: number; timestamp: number }>>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const containerRectRef = useRef<DOMRect | null>(null);

  const buttonDataRef = useRef<Map<string, ButtonInteraction>>(new Map());
  const hoverTimersRef = useRef<Map<string, number>>(new Map());

  const buttons = [
    { id: 'continue', label: 'Continue', description: 'Move forward without looking back' },
    { id: 'wait', label: 'Wait', description: 'Pause and observe before proceeding' },
    { id: 'return', label: 'Return', description: 'Go back to where you started' },
    { id: 'explore', label: 'Explore', description: 'Wander and see what you find' },
  ];

  // Initialize button data
  useEffect(() => {
    buttons.forEach(btn => {
      buttonDataRef.current.set(btn.id, {
        id: btn.id,
        label: btn.label,
        hoverTime: 0,
        hoverCount: 0,
        clicked: false
      });
    });
  }, []);

  // Track mouse movement
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Only track during the choice stage
      if (stage !== 'choice') return;

      const rect = containerRectRef.current;
      if (!rect) return;

      const now = Date.now();
      const relativeX = e.clientX - rect.left;
      const relativeY = e.clientY - rect.top;
      const lastPos = lastMousePosRef.current;

      // Store position (sample every 20ms for better coverage)
      if (!lastPos || now - lastPos.time > 20) {
        mousePositionsRef.current.push({
          x: relativeX,
          y: relativeY,
          timestamp: now
        });

        // Keep array manageable (max 2000 points)
        if (mousePositionsRef.current.length > 2000) {
          mousePositionsRef.current.shift();
        }
      }

      // Calculate distance
      if (lastPos) {
        const dx = relativeX - lastPos.x;
        const dy = relativeY - lastPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        mouseDistanceRef.current += distance;

        // Calculate speed
        const timeDiff = (now - lastPos.time) / 1000;
        if (timeDiff > 0 && timeDiff < 1) {
          const speed = distance / timeDiff;
          mouseSpeedsRef.current.push(speed);

          // Detect hesitation (sudden slowdown)
          if (mouseSpeedsRef.current.length > 5) {
            const recentSpeeds = mouseSpeedsRef.current.slice(-5);
            const avgRecent = recentSpeeds.reduce((a, b) => a + b, 0) / recentSpeeds.length;
            if (avgRecent < 50 && speed < 30) {
              hesitationsRef.current++;
            }
          }

          // Keep array manageable
          if (mouseSpeedsRef.current.length > 100) {
            mouseSpeedsRef.current.shift();
          }
        }
      }

      lastMousePosRef.current = { x: relativeX, y: relativeY, time: now };
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [stage]);

  // Keep a live reference to the interactive container bounds so mouse positions align with the visible layout
  useEffect(() => {
    if (stage !== 'choice') return;

    const updateRect = () => {
      if (containerRef.current) {
        containerRectRef.current = containerRef.current.getBoundingClientRect();
      }
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [stage]);

  const handleButtonHover = (buttonId: string, isEntering: boolean) => {
    if (isEntering) {
      // Start hover timer
      const startTime = Date.now();
      hoverTimersRef.current.set(buttonId, startTime);

      // Increment hover count
      const btnData = buttonDataRef.current.get(buttonId);
      if (btnData) {
        btnData.hoverCount++;
      }
    } else {
      // End hover timer
      const startTime = hoverTimersRef.current.get(buttonId);
      if (startTime) {
        const hoverDuration = Date.now() - startTime;
        const btnData = buttonDataRef.current.get(buttonId);
        if (btnData) {
          btnData.hoverTime += hoverDuration;
        }
        hoverTimersRef.current.delete(buttonId);
      }
    }
  };

  const handleButtonClick = (buttonId: string) => {
    // Finalize any active hover timers before clicking
    const hoverStartTime = hoverTimersRef.current.get(buttonId);
    if (hoverStartTime) {
      const hoverDuration = Date.now() - hoverStartTime;
      const btnData = buttonDataRef.current.get(buttonId);
      if (btnData) {
        btnData.hoverTime += hoverDuration;
      }
      hoverTimersRef.current.delete(buttonId);
    }

    const btnData = buttonDataRef.current.get(buttonId);
    if (btnData) {
      btnData.clicked = true;
    }

    // Calculate final metrics
    const totalTime = Math.round((Date.now() - startTimeRef.current) / 1000);
    const avgSpeed = mouseSpeedsRef.current.length > 0
      ? mouseSpeedsRef.current.reduce((a, b) => a + b, 0) / mouseSpeedsRef.current.length
      : 0;

    const buttonInteractions = Array.from(buttonDataRef.current.values());

    // Determine decision style
    let decisionStyle: StimulusData['decisionStyle'] = 'impulsive';
    const totalHovers = buttonInteractions.reduce((sum, btn) => sum + btn.hoverCount, 0);
    const totalHoverTime = buttonInteractions.reduce((sum, btn) => sum + btn.hoverTime, 0);

    if (totalTime < 5 && totalHovers < 3) {
      decisionStyle = 'impulsive';
    } else if (totalHovers >= 8 || totalHoverTime > 10000) {
      decisionStyle = 'exploratory';
    } else if (hesitationsRef.current >= 5 || totalHoverTime > 5000) {
      decisionStyle = 'hesitant';
    } else {
      decisionStyle = 'deliberate';
    }

    const finalRect = containerRectRef.current;
    const data: StimulusData = {
      buttons: buttonInteractions,
      mouseMovement: {
        totalDistance: Math.round(mouseDistanceRef.current),
        averageSpeed: Math.round(avgSpeed),
        hesitations: hesitationsRef.current,
        positions: [...mousePositionsRef.current], // Copy the positions array
        // Use integer dimensions to avoid fractional lengths causing array errors in heatmap
        viewportWidth: Math.round(finalRect?.width ?? window.innerWidth),
        viewportHeight: Math.round(finalRect?.height ?? window.innerHeight)
      },
      totalTime,
      decisionStyle,
      primaryChoice: buttonId
    };

    onComplete(data);
  };

  if (stage === 'intro') {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-8 relative overflow-hidden">
        {/* Glowing grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none"></div>

        <div className="max-w-2xl text-center space-y-8 relative z-10">
          <div className="border-l-4 border-cyan-500 pl-6 text-left mb-12">
            <p className="text-xs text-cyan-400 font-mono tracking-widest mb-2">SYSTEM INITIALIZATION</p>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-cyan-400 break-words">
              ALL ABOUT YOU
            </h1>
          </div>

          <p className="text-xl md:text-2xl text-gray-300 font-light leading-relaxed border border-cyan-500/20 bg-black/50 p-6 backdrop-blur-sm">
            <span className="text-cyan-400 font-mono text-sm">&gt;</span> How you choose reveals something about you.
          </p>

          <p className="text-lg text-gray-400 font-light font-mono">
            <span className="text-red-500">[!]</span> Not just <span className="text-cyan-400">what</span> you choose, but <span className="text-cyan-400">how</span> you arrive at the choice.
          </p>

          <button
            onClick={() => setStage('choice')}
            className="mt-12 px-10 py-5 border-2 border-cyan-500 text-cyan-400 hover:bg-cyan-500/20 hover:shadow-lg hover:shadow-cyan-500/50 transition-all duration-300 text-lg font-bold tracking-widest relative overflow-hidden group"
          >
            <span className="relative z-10">INITIATE</span>
          </button>

          <p className="text-xs text-gray-600 font-mono mt-8">
            <span className="text-red-500">━━━</span> NEURAL TRACKING ENABLED <span className="text-red-500">━━━</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-black text-white flex items-center justify-center p-8 relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none"></div>

      <div className="max-w-4xl w-full relative z-10">
        <div className="text-center mb-16 space-y-4">
          <div className="inline-block border border-cyan-500/30 px-4 py-2 mb-4">
            <p className="text-xs text-cyan-400 font-mono tracking-widest">DECISION MATRIX LOADED</p>
          </div>
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight text-cyan-400">
            WHICH WAY?
          </h2>
          <p className="text-cyan-400 text-lg font-mono">
            &gt; Your_story.begins(this_choice);
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {buttons.map((button) => (
            <button
              key={button.id}
              onClick={() => handleButtonClick(button.id)}
              onMouseEnter={() => handleButtonHover(button.id, true)}
              onMouseLeave={() => handleButtonHover(button.id, false)}
              className="group relative p-8 border-2 border-cyan-500/30 hover:border-cyan-400 bg-black/50 hover:bg-cyan-950/20 transition-all duration-300 text-left overflow-hidden backdrop-blur-sm"
            >
              {/* Corner accents */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500"></div>

              <div className="space-y-3 relative z-10">
                <h3 className="text-2xl font-bold tracking-wide text-cyan-300 group-hover:text-cyan-100 transition-colors uppercase">
                  [{button.label}]
                </h3>
                <p className="text-gray-400 group-hover:text-gray-200 transition-colors font-mono text-sm">
                  // {button.description}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="text-center mt-12 space-y-3">
          <div className="inline-block border-t border-b border-red-500/30 py-3 px-8">
            <p className="text-red-400 text-sm font-mono tracking-wider">
              <span className="text-red-600">[WARNING]</span> NO CORRECT PATH EXISTS
            </p>
          </div>
          <p className="text-gray-500 text-sm font-mono">
            &gt; process_method == value_output
          </p>
        </div>
      </div>
    </div>
  );
}
