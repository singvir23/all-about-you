import StoryReader from '@/components/StoryReader';

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      <main className="h-full">
        <StoryReader showDebugInfo={process.env.NODE_ENV === 'development'} />
      </main>
    </div>
  );
}
