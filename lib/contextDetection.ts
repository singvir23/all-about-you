import { EnvironmentalContext } from '@/types';

export function getTimeOfDay(hour: number): EnvironmentalContext['timeOfDay'] {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  if (hour >= 20 && hour < 24) return 'night';
  return 'late-night'; // 0-5
}

export function detectDevice(): EnvironmentalContext['device'] {
  if (typeof window === 'undefined') {
    return {
      type: 'desktop',
      os: 'unknown',
      browser: 'unknown'
    };
  }

  const ua = navigator.userAgent;

  // Detect device type
  let type: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    type = 'tablet';
  } else if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)) {
    type = 'mobile';
  }

  // Detect OS
  let os = 'unknown';
  if (ua.indexOf('Win') !== -1) os = 'Windows';
  else if (ua.indexOf('Mac') !== -1) os = 'MacOS';
  else if (ua.indexOf('Linux') !== -1) os = 'Linux';
  else if (ua.indexOf('Android') !== -1) os = 'Android';
  else if (ua.indexOf('like Mac') !== -1) os = 'iOS';

  // Detect browser
  let browser = 'unknown';
  if (ua.indexOf('Firefox') !== -1) browser = 'Firefox';
  else if (ua.indexOf('SamsungBrowser') !== -1) browser = 'Samsung';
  else if (ua.indexOf('Opera') !== -1 || ua.indexOf('OPR') !== -1) browser = 'Opera';
  else if (ua.indexOf('Trident') !== -1) browser = 'IE';
  else if (ua.indexOf('Edge') !== -1) browser = 'Edge';
  else if (ua.indexOf('Chrome') !== -1) browser = 'Chrome';
  else if (ua.indexOf('Safari') !== -1) browser = 'Safari';

  return { type, os, browser };
}

export async function getWeatherData(latitude: number, longitude: number) {
  try {
    // Call our own API route instead of external API (avoids CORS)
    const response = await fetch(
      `/api/weather?lat=${latitude}&lon=${longitude}`
    );

    if (!response.ok) {
      console.warn('Weather API returned non-OK status:', response.status);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.warn('Weather fetch failed:', error);
    return null;
  }
}

async function reverseGeocode(latitude: number, longitude: number) {
  try {
    // Use BigDataCloud's free reverse geocoding API (no key required)
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );

    if (!response.ok) return null;

    const data = await response.json();

    return {
      city: data.city || data.locality || data.principalSubdivision,
      country: data.countryName,
      latitude,
      longitude
    };
  } catch (error) {
    console.warn('Reverse geocoding failed:', error);
    return null;
  }
}

async function getLocationFromIP() {
  try {
    // Use our API route which calls ip-api.com
    const response = await fetch('/api/location');

    if (!response.ok) return null;

    const data = await response.json();

    return {
      city: data.city,
      country: data.country,
      latitude: data.latitude,
      longitude: data.longitude
    };
  } catch (error) {
    console.warn('IP location failed:', error);
    return null;
  }
}

export async function getLocationData() {
  // Try browser geolocation first (most accurate)
  if (typeof window !== 'undefined' && 'geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 5000,
          maximumAge: 300000, // Cache for 5 minutes
        });
      });

      const { latitude, longitude } = position.coords;

      // Get city/country from coordinates
      const location = await reverseGeocode(latitude, longitude);
      if (location) return location;

      // If reverse geocoding fails, at least return coordinates
      return { city: undefined, country: undefined, latitude, longitude };

    } catch (geoError) {
      console.log('Geolocation denied or unavailable, falling back to IP location');
    }
  }

  // Fallback to IP-based location
  return await getLocationFromIP();
}

export async function collectEnvironmentalContext(): Promise<EnvironmentalContext> {
  const now = new Date();
  const hour = now.getHours();

  // Get device info synchronously
  const device = detectDevice();

  // Get location and weather asynchronously with error handling
  let location = null;
  let weather = null;

  try {
    location = await getLocationData();

    if (location?.latitude && location?.longitude) {
      weather = await getWeatherData(location.latitude, location.longitude);
    }
  } catch (error) {
    console.warn('Failed to collect environmental data, continuing with time/device only:', error);
  }

  return {
    timeOfDay: getTimeOfDay(hour),
    hour,
    weather,
    device,
    location
  };
}
