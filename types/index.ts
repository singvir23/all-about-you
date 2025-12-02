export interface EnvironmentalContext {
  timeOfDay: 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night' | 'late-night';
  hour: number;
  weather: {
    condition: string;
    temperature: number;
    description: string;
  } | null;
  device: {
    type: 'mobile' | 'tablet' | 'desktop';
    os: string;
    browser: string;
  };
  location: {
    city?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  } | null;
}

export interface ButtonInteraction {
  id: string;
  label: string;
  hoverTime: number; // milliseconds spent hovering
  hoverCount: number; // number of times hovered
  clicked: boolean;
}

export interface MouseMovement {
  totalDistance: number; // pixels traveled
  averageSpeed: number; // pixels per second
  hesitations: number; // times mouse slowed significantly
  positions: Array<{ x: number; y: number; timestamp: number }>; // all mouse positions
  viewportWidth: number; // viewport width at time of interaction
  viewportHeight: number; // viewport height at time of interaction
}

export interface InteractionData {
  buttons: ButtonInteraction[];
  mouseMovement: MouseMovement;
  totalTime: number; // seconds spent on page
  decisionStyle: 'impulsive' | 'deliberate' | 'exploratory' | 'hesitant';
  primaryChoice: string; // which button they clicked
}

export interface StoryRequest {
  baseStory: string;
  context: EnvironmentalContext;
  interactionData?: InteractionData;
}

export interface StoryResponse {
  adaptedStory: string;
  metadata: {
    processingTime: number;
    contextUsed: string[];
  };
}
