import StoryReader from '@/components/StoryReader';

export default function Home() {
  // Show heatmap/diagnostics in all environments unless explicitly disabled
  const showDebugInfo = process.env.NEXT_PUBLIC_SHOW_HEATMAP !== 'false';

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <main className="h-full">
        <StoryReader showDebugInfo={showDebugInfo} />
      </main>
    </div>
  );
}
