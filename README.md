# Adaptive Narrative

An experimental digital literature project where stories are generated based on how readers make a choice. This application demonstrates that decision-making patterns reveal character—and that character shapes narrative.

## Concept

You arrive at a crossroads. Four options: **Continue**, **Wait**, **Return**, or **Explore**.

What matters is not just what you choose, but **how you arrive at that choice**:
- Which options did you hover over?
- How long did you deliberate?
- Did your mouse hesitate between choices?
- Which buttons did you seriously consider but ultimately reject?

All of this is tracked and used to generate a story tailored to your decision-making style.

## The Experience

1. **The Choice**: Presented with 4 buttons representing different paths
2. **Tracking**: Every mouse movement, hover, and hesitation is recorded
3. **Generation**: Your choice + decision pattern + environmental context → AI
4. **Story**: A narrative shaped by how you chose, not just what you chose

## What Gets Tracked

### Button Interactions
- **Hover time**: How long you considered each option
- **Hover count**: How many times you revisited each option
- **Final choice**: Which button you clicked

### Mouse Movement
- **Total distance**: How much your cursor traveled
- **Average speed**: Fast, decisive movements vs slow, cautious ones
- **Hesitations**: Times when your mouse slowed or stopped

### Decision Pattern
- **Impulsive**: Quick decision, minimal exploration (< 5s, < 3 hovers)
- **Deliberate**: Measured approach with appropriate consideration
- **Exploratory**: Extensive hovering and comparison (8+ hovers or 10+ seconds)
- **Hesitant**: Multiple hesitations and extended deliberation (5+ hesitations)

### Environmental Context
- Time of day, weather, location, device (adds additional layers)

## How It Shapes The Story

**The Choice Itself** influences themes and direction:
- **Continue** → Forward momentum, leaving things behind
- **Wait** → Patience, observation, timing
- **Return** → Revisiting, nostalgia, unfinished business
- **Explore** → Curiosity, wandering, discovery

**The Decision Style** shapes narrative voice and pacing:
- **Impulsive** → Tight prose, forward momentum, confidence
- **Deliberate** → Balanced pacing, intentional choices
- **Exploratory** → Rich detail, multiple perspectives, complexity
- **Hesitant** → Internal conflict, doubt, layered interiority

**Rejected Options** become subtext—buttons you hovered over but didn't choose represent roads not taken, internal conflicts, or alternative selves.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure OpenAI API key
# Edit .env.local and add:
OPENAI_API_KEY=sk-your-key-here

# 3. Run development server
npm run dev

# 4. Open http://localhost:3000
```

Get your OpenAI API key: https://platform.openai.com/api-keys

## Project Structure

```
adaptive-narrative/
├── app/
│   ├── api/adapt-story/route.ts     # LLM integration with choice analysis
│   ├── globals.css                   # Typography and styling
│   └── page.tsx                      # Main page wrapper
├── components/
│   ├── InteractiveStimulus.tsx      # Button interface with tracking
│   └── StoryReader.tsx               # Story display with phase management
├── lib/
│   ├── baseStory.ts                 # Base narrative to be adapted
│   └── contextDetection.ts          # Environmental context collection
└── types/index.ts                   # TypeScript interfaces
```

## Customizing

### Change the Story

Edit [lib/baseStory.ts](lib/baseStory.ts):

```typescript
export const BASE_STORY = `
# Your Story Title

Your narrative here...
`;
```

Consider what aspects can shift based on:
- **Choice**: Continue/Wait/Return/Explore
- **Style**: Impulsive/Deliberate/Exploratory/Hesitant
- **Rejected options**: What they almost chose

### Change the Buttons

Edit [components/InteractiveStimulus.tsx](components/InteractiveStimulus.tsx):

```typescript
const buttons = [
  { id: 'option1', label: 'Label', description: 'Description' },
  // Add more options...
];
```

The tracking system will automatically capture interactions with any buttons you define.

## Technical Details

### APIs
- **OpenAI GPT-4o-mini**: Narrative adaptation (requires API key)
- **Open-Meteo**: Weather data (free, no key)
- **ipapi.co**: Geolocation (free, no key)

### Tracking System
All in [components/InteractiveStimulus.tsx](components/InteractiveStimulus.tsx):
- `onMouseEnter`/`onMouseLeave`: Track hover start/end times
- `mousemove` event: Calculate cursor distance and speed
- Speed analysis: Detect hesitations (< 30px/s sustained movement)
- Click handler: Compile all data and trigger story generation

### Story Adaptation
[app/api/adapt-story/route.ts](app/api/adapt-story/route.ts) sends GPT-4 a detailed analysis:
- Which button was chosen
- How long each button was hovered
- Mouse movement patterns
- Hesitation counts
- Decision style classification
- Environmental context

The AI adapts the story to match the reader's decision-making character.

## Theoretical Framework

**Decision as Character**: How you make choices reveals who you are. This project makes that revelation explicit and uses it to generate narrative.

**Behavior as Text**: Mouse movements, hover patterns, and hesitations become readable signals that shape the story.

**Roads Not Taken**: Buttons you hovered over but didn't choose represent alternative selves, creating narrative tension.

**Unstable Authorship**: The traditional author provides a base, but the reader's decision-making pattern literally determines what story emerges.

**Context is Never Neutral**: The "same" choice made at different times, places, or speeds produces different narratives.

## Example Adaptations

**Impulsive "Continue" (clicked in 3s, 2 hovers, low hesitation)**
→ Confident, forward-moving prose. No looking back. Decisive narrator.

**Hesitant "Wait" (12s decision, 8 hovers, high hesitation)**
→ Introspective, doubtful voice. Rich interiority. Questioning tone.

**Exploratory "Explore" (10s, all 4 buttons hovered multiple times)**
→ Layered narrative. Multiple perspectives. Non-linear structure.

**Deliberate "Return" (7s, 5 hovers, medium hesitation, long hover on "Continue" before choosing "Return")**
→ Thoughtful tone. Tension between moving forward and going back. Complex motivation.

## API Call Control

**Critical**: The API is called **exactly once**, when the user clicks a button. The stimulus phase tracks all interaction data, then passes it to the story generation phase in a single call.

No continuous calling, no repeated API hits—just one generation per interaction.

## Production

```bash
npm run build
npm start
```

Or deploy to Vercel/Netlify/Railway. Set `OPENAI_API_KEY` as environment variable.

## Future Possibilities

- Multiple choice scenarios in sequence
- Story that adapts in real-time based on reading behavior
- Historical view of different decision patterns
- Social sharing: "This is how I chose"
- Alternative interaction methods (keyboard, touch gestures)
- Local LLM support to avoid API costs

## Credits

Built with Next.js 15, TypeScript, Tailwind CSS, and OpenAI GPT-4.
Created for ENGL467 - exploring digital remediation and behavioral narrative.
