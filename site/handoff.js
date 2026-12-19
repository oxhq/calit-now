// Public event fields only. Keep this payload aligned with Studio's #button? parser.
export function studioDraftHref(current, normalized) {
  const params = new URLSearchParams({
    title: current.title,
    timezone: current.timezone || 'UTC',
    start: current.timezone ? normalized.from : current.start,
    end: current.timezone ? normalized.to : current.end,
  });
  for (const key of ['location', 'description']) if (current[key]) params.set(key, current[key]);
  return 'https://app.calit.now/start-event#button?' + params.toString();
}
