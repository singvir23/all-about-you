import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Use ip-api.com (free, no key, 45 requests/minute)
    const response = await fetch('http://ip-api.com/json/', {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('Location API error:', response.status);
      return NextResponse.json(
        { error: 'Failed to fetch location' },
        { status: response.status }
      );
    }

    const data = await response.json();

    if (data.status === 'fail') {
      console.error('Location API returned fail status:', data.message);
      return NextResponse.json(
        { error: data.message || 'Location lookup failed' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      city: data.city,
      country: data.country,
      latitude: data.lat,
      longitude: data.lon
    });
  } catch (error) {
    console.error('Location fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch location' },
      { status: 500 }
    );
  }
}
