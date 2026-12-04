// Open-Meteo, no key. Coordinates are rounded to about 1 km before they leave the device.
export function weatherLabel(code) {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'Rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Weather';
}
export function createWeather(fetcher, now = () => Date.now()) {
  let value = null, fetchedAt = null, triedAt = null;
  return {
    current: () => value && now() - fetchedAt <= 3600000 ? value : null,
    async refresh(lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const t = now();
      if ((fetchedAt !== null && t - fetchedAt < 900000) || (triedAt !== null && t - triedAt < 60000)) return;
      triedAt = t;
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m,apparent_temperature,weather_code`;
        const reply = await fetcher(url, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!reply.ok) return;
        const body = await reply.text();
        if (body.length > 65536) return;
        const c = JSON.parse(body).current;
        if (![c.temperature_2m, c.apparent_temperature, c.weather_code].every(Number.isFinite)) return;
        value = { temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), label: weatherLabel(c.weather_code) };
        fetchedAt = now();
      } catch { /* offline or a bad reply: the tile shows a dash */ }
    },
  };
}
