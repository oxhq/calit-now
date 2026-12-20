// Public event fields only. Keep this payload aligned with Studio's #button? parser.
export function studioDraftHref(current, normalized) {
  const params = new URLSearchParams({
    title: current.title,
    timezone: current.timezone || 'UTC',
    start: normalized.allDay ? current.start : new Date(normalized.from).toISOString(),
    end: normalized.allDay ? current.end : new Date(normalized.until).toISOString(),
  });
  for (const key of ['location', 'description']) if (current[key]) params.set(key, current[key]);
  return 'https://app.calit.now/start-event#button?' + params.toString();
}
