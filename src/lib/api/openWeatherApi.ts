/**
 * OpenWeather API integration service for real-time Weather and Air Pollution data.
 * Adheres to OpenWeather official documentation:
 * - Current Weather: https://openweathermap.org/current
 * - Air Pollution (1-5 AQI scale): https://openweathermap.org/api/air-pollution
 */

export interface WeatherData {
  temp: number;
  feelsLike: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  iconCode: string;
  conditionKey: 'clear' | 'clouds' | 'rain' | 'drizzle' | 'thunderstorm' | 'snow' | 'atmosphere';
}

export interface AirQualityData {
  aqi: number; // 1 = Good, 2 = Fair, 3 = Moderate, 4 = Poor, 5 = Very Poor
  label: 'Good' | 'Fair' | 'Moderate' | 'Poor' | 'Very Poor' | 'Unknown';
  colorClass: string;
  components?: {
    co?: number;
    no?: number;
    no2?: number;
    o3?: number;
    so2?: number;
    pm2_5?: number;
    pm10?: number;
    nh3?: number;
  };
}

export const AQI_LEVELS: Record<number, { label: AirQualityData['label']; colorClass: string }> = {
  1: { label: 'Good', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  2: { label: 'Fair', colorClass: 'text-teal-600 dark:text-teal-400' },
  3: { label: 'Moderate', colorClass: 'text-amber-500 dark:text-amber-400' },
  4: { label: 'Poor', colorClass: 'text-orange-500 dark:text-orange-400' },
  5: { label: 'Very Poor', colorClass: 'text-rose-600 dark:text-rose-400' },
};

export function getOpenWeatherApiKey(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return env.VITE_OPENWEATHER_API_KEY || env.OPENWEATHER_API_KEY || '';
}

export function mapWeatherCondition(
  main: string,
  _description?: string
): { condition: string; conditionKey: WeatherData['conditionKey'] } {
  const m = (main || '').trim().toLowerCase();
  if (m === 'clear') {
    return { condition: 'Sunny', conditionKey: 'clear' };
  }
  if (m === 'clouds') {
    return { condition: 'Cloudy', conditionKey: 'clouds' };
  }
  if (m === 'rain') {
    return { condition: 'Rainy', conditionKey: 'rain' };
  }
  if (m === 'drizzle') {
    return { condition: 'Drizzle', conditionKey: 'drizzle' };
  }
  if (m === 'thunderstorm') {
    return { condition: 'Thunderstorm', conditionKey: 'thunderstorm' };
  }
  if (m === 'snow') {
    return { condition: 'Snowy', conditionKey: 'snow' };
  }
  if (['mist', 'smoke', 'haze', 'dust', 'fog', 'sand', 'ash', 'squall', 'tornado'].includes(m)) {
    return { condition: 'Misty', conditionKey: 'atmosphere' };
  }
  return { condition: main || 'Clear', conditionKey: 'clear' };
}

/**
 * Fetches live weather from OpenWeather Current Weather endpoint.
 */
export async function fetchCurrentWeather(lat: number, lon: number): Promise<WeatherData> {
  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    throw new Error('OPENWEATHER_API_KEY_MISSING');
  }

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenWeather API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const weatherItem = data.weather?.[0] || {};
  const { condition, conditionKey } = mapWeatherCondition(weatherItem.main, weatherItem.description);

  return {
    temp: Math.round(data.main?.temp ?? 0),
    feelsLike: Math.round(data.main?.feels_like ?? 0),
    condition,
    description: weatherItem.description || '',
    humidity: data.main?.humidity ?? 0,
    windSpeed: data.wind?.speed ?? 0,
    iconCode: weatherItem.icon || '',
    conditionKey,
  };
}

/**
 * Fetches live air pollution from OpenWeather Air Pollution endpoint.
 * Note: OpenWeather Air Pollution uses an official 1-5 AQI scale.
 */
export async function fetchAirPollution(lat: number, lon: number): Promise<AirQualityData> {
  const apiKey = getOpenWeatherApiKey();
  if (!apiKey) {
    throw new Error('OPENWEATHER_API_KEY_MISSING');
  }

  const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenWeather Air Pollution API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const item = data.list?.[0];
  const aqiRaw = item?.main?.aqi;

  if (typeof aqiRaw === 'number' && aqiRaw >= 1 && aqiRaw <= 5) {
    const meta = AQI_LEVELS[aqiRaw] || { label: 'Unknown', colorClass: 'text-slate-500' };
    return {
      aqi: aqiRaw,
      label: meta.label,
      colorClass: meta.colorClass,
      components: item?.components,
    };
  }

  return {
    aqi: 0,
    label: 'Unknown',
    colorClass: 'text-slate-500',
    components: item?.components,
  };
}

