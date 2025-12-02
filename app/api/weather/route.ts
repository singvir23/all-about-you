import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');

  if (!lat || !lon) {
    return NextResponse.json(
      { error: 'Missing latitude or longitude' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weathercode&timezone=auto`
    );

    if (!response.ok) {
      console.error('Weather API error:', response.status);
      return NextResponse.json(
        { error: 'Failed to fetch weather' },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Weather code to condition mapping (WMO codes)
    const weatherCodeToCondition = (code: number): string => {
      if (code === 0) return 'clear';
      if (code <= 3) return 'cloudy';
      if (code <= 67) return 'rain';
      if (code <= 77) return 'snow';
      if (code <= 99) return 'storm';
      return 'fog';
    };

    const weatherCodeToDescription = (code: number): string => {
      const descriptions: Record<number, string> = {
        0: 'Clear sky',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Foggy',
        48: 'Depositing rime fog',
        51: 'Light drizzle',
        53: 'Moderate drizzle',
        55: 'Dense drizzle',
        61: 'Slight rain',
        63: 'Moderate rain',
        65: 'Heavy rain',
        71: 'Slight snow',
        73: 'Moderate snow',
        75: 'Heavy snow',
        95: 'Thunderstorm',
        96: 'Thunderstorm with slight hail',
        99: 'Thunderstorm with heavy hail'
      };
      return descriptions[code] || 'Unknown conditions';
    };

    return NextResponse.json({
      condition: weatherCodeToCondition(data.current.weathercode),
      temperature: data.current.temperature_2m,
      description: weatherCodeToDescription(data.current.weathercode)
    });
  } catch (error) {
    console.error('Weather fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch weather' },
      { status: 500 }
    );
  }
}
