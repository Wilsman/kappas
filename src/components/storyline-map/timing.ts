export function formatDurationRange(
  min?: number,
  max?: number,
  suffix = ""
) {
  if (!min) {
    return undefined;
  }

  if (max && max > min) {
    return `${formatDurationValue(min)}-${formatDurationValue(max)}${suffix}`;
  }

  return `${formatDurationValue(min)}${suffix}`;
}

function formatDurationValue(hours: number) {
  const wholeHours = Math.trunc(hours);
  const minutes = Math.round((hours - wholeHours) * 60);

  if (minutes === 0) {
    return `${wholeHours}h`;
  }

  if (wholeHours === 0) {
    return `${minutes}m`;
  }

  return `${wholeHours}h ${minutes}m`;
}
