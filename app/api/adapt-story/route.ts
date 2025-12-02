import { NextRequest, NextResponse } from 'next/server';
import { StoryRequest, StoryResponse } from '@/types';
import { CONTEXT_PROMPTS } from '@/lib/baseStory';

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body: StoryRequest = await req.json();
    const { baseStory, context, interactionData } = body;

    // Validate required fields
    if (!baseStory || !context) {
      return NextResponse.json(
        { error: 'Missing required fields: baseStory and context' },
        { status: 400 }
      );
    }

    // Check for API key
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    // Build context description for the LLM
    const contextDescription = buildContextDescription(context, interactionData);

    // Create the prompt for the LLM
    const systemPrompt = `You are a narrative adaptation engine that shapes stories based on how a reader made a CHOICE.

The reader was presented with 4 options at a crossroads: Continue, Wait, Return, or Explore. What matters is not just WHAT they chose, but HOW they arrived at that choice:
- Which buttons did they hover over?
- How long did they deliberate?
- Did they hesitate or choose impulsively?
- How did their mouse move across the screen?
- Which options did they seriously consider but reject?

Use their decision-making pattern to shape the narrative.

Guidelines:
- The choice itself (Continue/Wait/Return/Explore) should influence the story's direction and themes
- Their decision style (impulsive/deliberate/exploratory/hesitant) should shape narrative voice, pacing, and structure
- Button hovers reveal what they considered—use rejected options to add depth/tension
- Mouse hesitations suggest internal conflict—weave that into the narrative
- Quick decisions → tighter prose, forward momentum, confidence
- Extended deliberation → richer interiority, reflection, doubt
- Environmental context (time, weather, location) adds additional layers
- Be subtle—don't describe their interaction, let it shape the story's DNA
- Output the full adapted story, not a summary or analysis

CRITICAL LENGTH REQUIREMENT: Your output MUST be EXACTLY 12 sentences. No more, no less. Count carefully.`;

    const userPrompt = `Base Story:
${baseStory}

How This Reader Made Their Choice:
${contextDescription}

Adapt this story to match their decision pattern. Their choice of "${interactionData?.primaryChoice || 'unknown'}" should influence the story's themes and direction. Their decision style should shape the narrative voice, pacing, and structure. Buttons they hovered over but didn't choose represent roads not taken—consider weaving those as subtext, tension, or internal conflict.

CRITICAL REQUIREMENTS:
1. LENGTH: Write EXACTLY 12 sentences. Not 11, not 13. Count each sentence carefully before submitting.
2. PERSONAL DETAILS: Pack MAXIMUM personal information into these 12 sentences. Weave in:
   - Their specific city/location (make the story take place there or reference it meaningfully)
   - The time of day and what that reveals
   - Weather conditions and how they mirror the narrative mood
   - Their decision style (impulsive/deliberate/exploratory/hesitant) reflected in the character's actions
   - Specific details from their interaction pattern (hesitations, quick choices, etc.)
   - References to options they considered but rejected

The city/location should feel like a natural part of the story world, woven into descriptions, settings, and atmosphere. Don't just mention these details—let them shape the fabric of the narrative.

Let their behavior reveal their character, and let that character shape the story they receive.`;

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.8, // Higher temperature for more creative variations
        max_tokens: 4000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('OpenAI API error:', error);
      return NextResponse.json(
        { error: 'Failed to generate adapted story', details: error },
        { status: response.status }
      );
    }

    const data = await response.json();
    const adaptedStory = data.choices[0].message.content;

    const processingTime = Date.now() - startTime;

    const result: StoryResponse = {
      adaptedStory,
      metadata: {
        processingTime,
        contextUsed: Object.keys(context).filter(
          key => context[key as keyof typeof context] !== null
        )
      }
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Story adaptation error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}

function buildContextDescription(context: StoryRequest['context'], interactionData?: StoryRequest['interactionData']): string {
  const parts: string[] = [];

  // INTERACTION DATA - PRIORITIZED
  if (interactionData) {
    // Primary choice and decision style
    parts.push(`=== DECISION PATTERN ===`);
    parts.push(`The reader chose: "${interactionData.primaryChoice.toUpperCase()}"`);
    parts.push(`Decision style: ${interactionData.decisionStyle.toUpperCase()}`);
    parts.push(`Total time deciding: ${interactionData.totalTime} seconds`);

    // Button interaction analysis
    parts.push(`\n=== BUTTON INTERACTION ANALYSIS ===`);
    const totalHovers = interactionData.buttons.reduce((sum, btn) => sum + btn.hoverCount, 0);
    const totalHoverTime = interactionData.buttons.reduce((sum, btn) => sum + btn.hoverTime, 0);

    parts.push(`Total button hovers: ${totalHovers}`);
    parts.push(`Total hover time: ${Math.round(totalHoverTime / 1000)}s`);

    // Analyze each button
    interactionData.buttons.forEach(btn => {
      if (btn.hoverCount > 0 || btn.clicked) {
        const hoverSec = Math.round(btn.hoverTime / 1000);
        parts.push(`\n- "${btn.label}": Hovered ${btn.hoverCount} times for ${hoverSec}s total${btn.clicked ? ' ← CHOSEN' : ''}`);

        if (btn.clicked && btn.hoverTime > 3000) {
          parts.push(`  They deliberated significantly on this choice.`);
        } else if (btn.clicked && btn.hoverTime < 1000) {
          parts.push(`  They chose this quickly, without much hesitation.`);
        }

        if (!btn.clicked && btn.hoverTime > 2000) {
          parts.push(`  They seriously considered this option but rejected it.`);
        }
      }
    });

    // Mouse movement analysis
    parts.push(`\n=== MOUSE MOVEMENT ===`);
    parts.push(`Total distance traveled: ${interactionData.mouseMovement.totalDistance}px`);
    parts.push(`Average mouse speed: ${interactionData.mouseMovement.averageSpeed}px/s`);
    parts.push(`Hesitations detected: ${interactionData.mouseMovement.hesitations}`);

    if (interactionData.mouseMovement.hesitations > 5) {
      parts.push(`High hesitation suggests uncertainty, internal debate, or careful weighing of options.`);
    } else if (interactionData.mouseMovement.hesitations < 2) {
      parts.push(`Low hesitation suggests confidence or impulsiveness.`);
    }

    if (interactionData.mouseMovement.averageSpeed > 200) {
      parts.push(`Fast mouse movement suggests urgency or decisiveness.`);
    } else if (interactionData.mouseMovement.averageSpeed < 100) {
      parts.push(`Slow mouse movement suggests caution or contemplation.`);
    }

    // Decision style interpretation
    parts.push(`\n=== DECISION STYLE INTERPRETATION ===`);
    if (interactionData.decisionStyle === 'impulsive') {
      parts.push(`IMPULSIVE: Quick decision with minimal exploration. Suggests confidence, urgency, or lack of interest in deliberation.`);
    } else if (interactionData.decisionStyle === 'deliberate') {
      parts.push(`DELIBERATE: Measured approach with appropriate exploration. Suggests thoughtfulness and intentionality.`);
    } else if (interactionData.decisionStyle === 'exploratory') {
      parts.push(`EXPLORATORY: Extensive hovering and exploration. Suggests curiosity, thoroughness, or difficulty deciding.`);
    } else if (interactionData.decisionStyle === 'hesitant') {
      parts.push(`HESITANT: Multiple hesitations and extended consideration. Suggests uncertainty, anxiety, or perfectionism.`);
    }
  }

  // ENVIRONMENTAL CONTEXT
  parts.push(`\n\n=== ENVIRONMENTAL CONTEXT ===`);
  const timePrompt = CONTEXT_PROMPTS.timeOfDay[context.timeOfDay];
  parts.push(`Reading ${timePrompt}.`);
  parts.push(`Time: ${context.hour}:00.`);

  // Weather context
  if (context.weather) {
    const weatherCondition = context.weather.condition as keyof typeof CONTEXT_PROMPTS.weather;
    const weatherPrompt = CONTEXT_PROMPTS.weather[weatherCondition] || '';
    if (weatherPrompt) {
      parts.push(`Weather: ${weatherPrompt} (${context.weather.temperature}°C, ${context.weather.description}).`);
    }
  }

  // Location and device
  if (context.location?.city) {
    parts.push(`Location: ${context.location.city}, ${context.location.country}.`);
  }

  const devicePrompt = CONTEXT_PROMPTS.device[context.device.type];
  parts.push(`Device: ${devicePrompt}.`);

  return parts.join('\n');
}
