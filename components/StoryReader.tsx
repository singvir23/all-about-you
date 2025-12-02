'use client';

import { useState, useCallback } from 'react';
import { EnvironmentalContext, InteractionData, StoryResponse } from '@/types';
import { collectEnvironmentalContext } from '@/lib/contextDetection';
import { BASE_STORY } from '@/lib/baseStory';
import InteractiveStimulus from './InteractiveStimulus';
import MouseHeatmap from './MouseHeatmap';

interface StoryReaderProps {
  showDebugInfo?: boolean;
}

type Phase = 'stimulus' | 'generating' | 'reading';

export default function StoryReader({ showDebugInfo = false }: StoryReaderProps) {
  const [phase, setPhase] = useState<Phase>('stimulus');
  const [context, setContext] = useState<EnvironmentalContext | null>(null);
  const [interactionData, setInteractionData] = useState<InteractionData | null>(null);
  const [adaptedStory, setAdaptedStory] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<StoryResponse['metadata'] | null>(null);

  const handleStimulusComplete = useCallback(async (data: InteractionData) => {
    setInteractionData(data);
    setPhase('generating');

    try {
      // Collect environmental context
      const envContext = await collectEnvironmentalContext();
      setContext(envContext);

      // Call API to adapt story
      const response = await fetch('/api/adapt-story', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          baseStory: BASE_STORY,
          context: envContext,
          interactionData: data
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to adapt story');
      }

      const result: StoryResponse = await response.json();
      setAdaptedStory(result.adaptedStory);
      setMetadata(result.metadata);
      setPhase('reading');

    } catch (err) {
      console.error('Error adapting story:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      // Fallback to base story if adaptation fails
      setAdaptedStory(BASE_STORY);
      setPhase('reading');
    }
  }, []);

  // Stimulus phase
  if (phase === 'stimulus') {
    return <InteractiveStimulus onComplete={handleStimulusComplete} />;
  }

  // Generating phase
  if (phase === 'generating') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black text-white relative overflow-hidden">
        {/* Animated grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.05)_1px,transparent_1px)] bg-[size:50px_50px] animate-pulse pointer-events-none"></div>

        <div className="text-center space-y-8 px-8 max-w-2xl relative z-10">
          <div className="border border-cyan-500/30 p-8 backdrop-blur-sm bg-cyan-950/10">
            <div className="flex items-center justify-center space-x-3 mb-6">
              <div className="w-3 h-3 bg-cyan-400 rounded-full animate-ping"></div>
              <div className="w-3 h-3 bg-cyan-400 rounded-full animate-ping delay-100"></div>
              <div className="w-3 h-3 bg-cyan-400 rounded-full animate-ping delay-200"></div>
            </div>

            <p className="text-2xl font-mono text-cyan-400 mb-2">
              PROCESSING_NARRATIVE_MATRIX...
            </p>
            <p className="text-lg font-mono text-gray-500">
              &gt; analyzing_behavioral_pattern()
            </p>
          </div>

          <div className="space-y-2 font-mono text-sm text-gray-600">
            <p><span className="text-cyan-500">[01]</span> Extracting decision signature</p>
            <p><span className="text-cyan-500">[02]</span> Mapping neural trajectory</p>
            <p><span className="text-cyan-500">[03]</span> Synthesizing adaptive narrative</p>
          </div>
          {showDebugInfo && interactionData && (
            <div className="mt-8 p-4 bg-gray-900 rounded text-sm text-left space-y-2">
              <div><strong>Choice:</strong> {interactionData.primaryChoice}</div>
              <div><strong>Style:</strong> {interactionData.decisionStyle}</div>
              <div><strong>Time:</strong> {interactionData.totalTime}s</div>
              <div><strong>Mouse:</strong> {interactionData.mouseMovement.totalDistance}px, {interactionData.mouseMovement.hesitations} hesitations</div>
              <div className="pt-2 border-t border-gray-700">
                {interactionData.buttons.map(btn => (
                  <div key={btn.id} className="text-xs">
                    {btn.label}: {btn.hoverCount} hovers, {Math.round(btn.hoverTime/1000)}s {btn.clicked && '← CHOSEN'}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Reading phase
  if (error) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950 py-16">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 mb-8">
            <h2 className="text-red-800 dark:text-red-300 text-xl font-semibold mb-2">
              Error Generating Story
            </h2>
            <p className="text-red-700 dark:text-red-400 mb-4">{error}</p>
            <p className="text-sm text-red-600 dark:text-red-500">
              Showing base story instead. Check that your OpenAI API key is configured.
            </p>
          </div>
          <article className="prose dark:prose-invert lg:prose-xl max-w-none">
            <div className="whitespace-pre-wrap leading-relaxed">
              {adaptedStory}
            </div>
          </article>
        </div>
      </div>
    );
  }

  const showDiagnostics = showDebugInfo && context && interactionData;

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/*
        Dark grid backdrop; stacked layout with natural scroll while preserving 1:1 heatmap scale.
      */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none"></div>

      <div className="max-w-6xl mx-auto px-6 py-8 relative z-10 flex flex-col gap-6">
        {/* The adapted story */}
        <article className="prose prose-invert lg:prose-xl max-w-none">
          <div className="bg-black/50 border-2 border-cyan-500/20 rounded-lg p-8 backdrop-blur-sm">
            <div className="border-l-4 border-cyan-500 pl-6 mb-6">
              <p className="text-xs text-cyan-400 font-mono tracking-widest mb-2">NARRATIVE_OUTPUT</p>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-gray-300 font-light">
              {adaptedStory}
            </div>
            {context && interactionData && !showDebugInfo && (
              <div className="pt-4 mt-6 border-t border-cyan-500/30 text-center text-sm font-mono">
                <div className="inline-block border border-cyan-500/30 px-6 py-4 bg-cyan-950/10 backdrop-blur-sm">
                  <p className="text-cyan-400 mb-2">
                    <span className="text-cyan-600">[METADATA]</span> CHOICE: <span className="text-yellow-400">{interactionData.primaryChoice.toUpperCase()}</span> | STYLE: <span className="text-yellow-400">{interactionData.decisionStyle.toUpperCase()}</span>
                    {context.weather && <span> | WEATHER: {context.weather.condition}</span>}
                    {context.location?.city && <span> | LOCATION: {context.location.city}</span>}
                  </p>
                  <p className="text-xs text-gray-500">
                    &gt; Each_narrative_instance.is_unique() // Generated via behavioral_signature
                  </p>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Debug information */}
        {showDiagnostics && (
          <div className="p-6 bg-black/50 border-2 border-cyan-500/30 rounded-lg text-sm space-y-4 backdrop-blur-sm">
            <h3 className="font-bold text-cyan-400 text-base font-mono tracking-wider border-b border-cyan-500/30 pb-2">
              [SYSTEM_DIAGNOSTICS]
            </h3>

            <div className="space-y-2">
              <h4 className="font-semibold text-cyan-300 font-mono text-sm border-l-4 border-cyan-500 pl-3">
                DECISION_PATTERN
              </h4>
              <div className="grid grid-cols-2 gap-2 text-gray-400 font-mono text-xs">
                <div>
                  <span className="text-cyan-500">→</span> CHOICE: <span className="text-cyan-300">{interactionData.primaryChoice.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-cyan-500">→</span> STYLE: <span className="text-yellow-400">{interactionData.decisionStyle.toUpperCase()}</span>
                </div>
                <div>
                  <span className="text-cyan-500">→</span> TIME: {interactionData.totalTime}s
                </div>
                <div>
                  <span className="text-cyan-500">→</span> DISTANCE: {interactionData.mouseMovement.totalDistance}px
                </div>
                <div>
                  <span className="text-cyan-500">→</span> SPEED: {interactionData.mouseMovement.averageSpeed}px/s
                </div>
                <div>
                  <span className="text-cyan-500">→</span> HESITATIONS: {interactionData.mouseMovement.hesitations}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-cyan-500/30">
                <strong className="text-cyan-300 font-mono text-sm">INTERFACE_LOG:</strong>
                <div className="mt-2 space-y-1 text-xs font-mono">
                  {interactionData.buttons.map(btn => (
                    <div key={btn.id} className={btn.clicked ? 'text-yellow-400' : 'text-gray-500'}>
                      <span className="text-cyan-600">[{btn.id}]</span> {btn.label.toUpperCase()}: {btn.hoverCount} hovers, {Math.round(btn.hoverTime/1000)}s
                      {btn.clicked && <span className="text-red-500"> ← EXECUTED</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-cyan-500/30">
              <h4 className="font-semibold text-cyan-300 font-mono text-sm border-l-4 border-cyan-500 pl-3">
                ENVIRONMENTAL_CONTEXT
              </h4>
              <div className="grid grid-cols-2 gap-2 text-gray-400 font-mono text-xs">
                <div>
                  <span className="text-cyan-500">→</span> TIME: {context.timeOfDay} ({context.hour}:00)
                </div>
                <div>
                  <span className="text-cyan-500">→</span> DEVICE: {context.device.type}
                </div>
                {context.weather && (
                  <>
                    <div>
                      <span className="text-cyan-500">→</span> WEATHER: {context.weather.condition}
                    </div>
                    <div>
                      <span className="text-cyan-500">→</span> TEMP: {context.weather.temperature}°C
                    </div>
                  </>
                )}
                {context.location && (
                  <div className="col-span-2">
                    <span className="text-cyan-500">→</span> LOCATION: {context.location.city}, {context.location.country}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-cyan-500/30">
              <h4 className="font-semibold text-cyan-300 font-mono text-sm border-l-4 border-red-500 pl-3">
                NEURAL_TRACKING_HEATMAP
              </h4>
              <p className="text-xs text-gray-500 font-mono mb-3">
                <span className="text-red-500">&gt;</span> Thermal signature mapping of cursor trajectory.
                Intensity gradient correlates with temporal density in spatial coordinates.
              </p>
              <div className="flex justify-center overflow-auto">
                <MouseHeatmap
                  positions={interactionData.mouseMovement.positions}
                  width={interactionData.mouseMovement.viewportWidth}
                  height={interactionData.mouseMovement.viewportHeight}
                  radius={40}
                  opacity={0.75}
                  showOverlay={true}
                />
              </div>
            </div>

            {metadata && (
              <div className="text-gray-500 font-mono text-xs pt-3 border-t border-cyan-500/30">
                <span className="text-cyan-500">→</span> PROCESSING_TIME: <span className="text-yellow-400">{metadata.processingTime}ms</span> |
                <span className="text-cyan-500"> CONTEXT_PARAMS:</span> {metadata.contextUsed.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
