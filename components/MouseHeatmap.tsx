'use client';

import { useEffect, useRef } from 'react';

interface MousePosition {
  x: number;
  y: number;
  timestamp: number;
}

interface MouseHeatmapProps {
  positions: MousePosition[];
  width?: number;
  height?: number;
  radius?: number;
  opacity?: number;
  showOverlay?: boolean;
}

export default function MouseHeatmap({
  positions,
  width = 1200,
  height = 800,
  radius = 30,
  opacity = 0.7,
  showOverlay = true
}: MouseHeatmapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasWidth = Math.max(1, Math.round(width));
    const canvasHeight = Math.max(1, Math.round(height));

    const canvas = canvasRef.current;
    if (!canvas || positions.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // NO SCALING - use actual viewport coordinates
    // Create a density map
    const densityMap: number[][] = Array(canvasHeight)
      .fill(0)
      .map(() => Array(canvasWidth).fill(0));

    // Calculate density for each position using ACTUAL coordinates
    positions.forEach(pos => {
      const x = Math.floor(pos.x);
      const y = Math.floor(pos.y);

      // Add density in a radius around each point
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance <= radius) {
            const px = x + dx;
            const py = y + dy;

            if (px >= 0 && px < canvasWidth && py >= 0 && py < canvasHeight) {
              // Gaussian-like falloff
              const intensity = Math.exp(-(distance * distance) / (2 * (radius / 3) * (radius / 3)));
              densityMap[py][px] += intensity;
            }
          }
        }
      }
    });

    // Find max density for normalization
    let maxDensity = 0;
    densityMap.forEach(row => {
      row.forEach(density => {
        if (density > maxDensity) maxDensity = density;
      });
    });

    console.log('Heatmap debug:', {
      positions: positions.length,
      maxDensity,
      canvasSize: { width, height },
      samplePositions: positions.slice(0, 5).map(p => ({ x: p.x, y: p.y }))
    });

    // Create image data
    const imageData = ctx.createImageData(canvasWidth, canvasHeight);

    for (let y = 0; y < canvasHeight; y++) {
      for (let x = 0; x < canvasWidth; x++) {
        const density = densityMap[y][x] / (maxDensity || 1);
        const i = (y * canvasWidth + x) * 4;

        if (density > 0) {
          // Color gradient: blue -> cyan -> green -> yellow -> red
          let r, g, b;

          if (density < 0.25) {
            // Blue to cyan
            const t = density / 0.25;
            r = 0;
            g = Math.floor(255 * t);
            b = 255;
          } else if (density < 0.5) {
            // Cyan to green
            const t = (density - 0.25) / 0.25;
            r = 0;
            g = 255;
            b = Math.floor(255 * (1 - t));
          } else if (density < 0.75) {
            // Green to yellow
            const t = (density - 0.5) / 0.25;
            r = Math.floor(255 * t);
            g = 255;
            b = 0;
          } else {
            // Yellow to red
            const t = (density - 0.75) / 0.25;
            r = 255;
            g = Math.floor(255 * (1 - t));
            b = 0;
          }

          imageData.data[i] = r;
          imageData.data[i + 1] = g;
          imageData.data[i + 2] = b;
          // Make even low densities visible
          const alpha = Math.min(1, density * 3 + 0.2); // Boost visibility significantly
          imageData.data[i + 3] = Math.floor(255 * opacity * alpha);
        } else {
          imageData.data[i + 3] = 0; // Transparent
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Draw mouse path as a line for debugging - using ACTUAL coordinates
    if (positions.length > 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();

      positions.forEach((pos, i) => {
        if (i === 0) {
          ctx.moveTo(pos.x, pos.y);
        } else {
          ctx.lineTo(pos.x, pos.y);
        }
      });

      ctx.stroke();

      // Draw dots at each sample point - using ACTUAL coordinates
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      positions.forEach(pos => {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [positions, width, height, radius, opacity]);

  if (positions.length === 0) {
    return (
      <div className="text-gray-500 text-sm italic">
        No mouse movement data available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative bg-black rounded-lg border border-cyan-500/30 overflow-hidden" style={{ width: `${Math.round(width)}px`, height: `${Math.round(height)}px` }}>
        {/* Screenshot/reconstruction of the original page as background */}
        {showOverlay && (
          <div className="absolute inset-0 pointer-events-none opacity-40">
            {/* This recreates the actual choice page layout at 1:1 scale */}
            <div className="min-h-full w-full bg-black flex items-center justify-center p-8 relative overflow-hidden">
              {/* Grid background - same as original */}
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
                  {[
                    { label: 'Continue', desc: 'Move forward without looking back' },
                    { label: 'Wait', desc: 'Pause and observe before proceeding' },
                    { label: 'Return', desc: 'Go back to where you started' },
                    { label: 'Explore', desc: 'Wander and see what you find' }
                  ].map((btn, i) => (
                    <div key={i} className="relative p-8 border-2 border-cyan-500/30 bg-black/50 text-left overflow-hidden backdrop-blur-sm">
                      {/* Corner accents */}
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-500"></div>
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500"></div>
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500"></div>
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-500"></div>

                      <div className="space-y-3 relative z-10">
                        <h3 className="text-2xl font-bold tracking-wide text-cyan-300 uppercase">[{btn.label}]</h3>
                        <p className="text-gray-400 font-mono text-sm">// {btn.desc}</p>
                      </div>
                    </div>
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
          </div>
        )}

        {/* Heatmap canvas - using EXACT viewport coordinates */}
        <canvas
          ref={canvasRef}
          width={Math.round(width)}
          height={Math.round(height)}
          className="absolute top-0 left-0 rounded-lg"
          style={{ display: 'block', imageRendering: 'auto', zIndex: 10, width: `${Math.round(width)}px`, height: `${Math.round(height)}px` }}
        />
      </div>

      <div className="flex items-center gap-4 text-xs text-cyan-400 flex-wrap font-mono">
        <span className="font-semibold tracking-wider">HEAT SIGNATURE:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-500 rounded border border-blue-400" />
          <span>LOW</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded border border-green-400" />
          <span>MED</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded border border-yellow-400" />
          <span>HIGH</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded border border-red-400" />
          <span>CRITICAL</span>
        </div>
        <span className="ml-auto text-cyan-500">
          [{positions.length} SAMPLES] 1:1 SCALE
        </span>
      </div>
      <p className="text-xs text-cyan-600 italic font-mono">
        &gt; NEURAL TRACKING ACTIVE // WHITE NODES = CURSOR POSITION // THERMAL GRADIENT = TIME DENSITY
      </p>
    </div>
  );
}
