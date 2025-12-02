// Base story content - customize this with your actual narrative
export const BASE_STORY = `
# The City

The city exists in a state of constant transformation. Buildings rise and fall.
People move through streets, each carrying their own invisible worlds.
The atmosphere shifts with every passing moment.

There is a character—let's call them the Observer—who walks these streets.
They notice things: the quality of light, the texture of air, the rhythm of footsteps.

The Observer's journey is not linear. It bends and shifts according to circumstances
beyond their control. Time itself seems fluid here, malleable.

What they see depends entirely on when and how they choose to look.

# The Encounter

At a certain intersection, something happens. The nature of this event is uncertain—
it could be a meeting, a discovery, a memory surfacing. The specifics emerge from
the convergence of moment and mood.

The Observer pauses. The world around them responds.

# The Reflection

Later, thinking back on what transpired, the Observer realizes that the experience
was never fixed. It existed in multiple states simultaneously, collapsing into
one specific reality only at the moment of observation.

The story ends, but not really. It continues to shift, even in memory.
`;

// Story prompts for different contexts - these guide the LLM's adaptation
export const CONTEXT_PROMPTS = {
  timeOfDay: {
    dawn: "at dawn, when light is tentative and the world is between states",
    morning: "in the clarity of morning, with sharp edges and new beginnings",
    afternoon: "in the full light of afternoon, when everything is revealed",
    evening: "as evening arrives, with lengthening shadows and transitions",
    night: "under the cover of night, when perception shifts and secrets emerge",
    'late-night': "in the liminal hours of late night, when time feels suspended"
  },
  weather: {
    rain: "while rain transforms surfaces and blurs boundaries",
    clear: "under clear skies, with unobstructed vision",
    cloudy: "beneath cloud cover that softens and obscures",
    storm: "as a storm approaches, charging the air with electricity",
    snow: "as snow falls, muffling sound and erasing traces",
    fog: "through fog that makes the familiar strange"
  },
  device: {
    mobile: "experienced in fragments, in stolen moments between other activities",
    tablet: "engaged with deliberately, held in hands",
    desktop: "encountered with full attention, in sustained focus"
  }
};
