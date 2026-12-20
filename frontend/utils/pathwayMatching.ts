const normalize = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');
const streamKey = (name: string) => normalize(name).replace(/ streams?$/, '').replace('bio systems', 'biosystems');

export function matchesSubjects(description: string | null | undefined, selected: string[]) {
  const offered = new Set((description || '').split(',').map(normalize).filter(Boolean));
  return selected.length > 0 && selected.every(subject => offered.has(normalize(subject)));
}

// "Other Streams" is a catalog category, not permission to enter from every stream.
// Only use explicit stream names, not mentions of individual subjects like ICT.
export function matchesCourseStream(course: { streamName?: string; minimumEligibility?: string }, selected: string) {
  const stream = streamKey(selected);
  const category = streamKey(course.streamName || '');
  if (!stream || stream === 'all' || category === stream) return true;
  const requirement = normalize(course.minimumEligibility || '');
  if (/\b(?:any|all) (?:a\/l )?streams?\b/.test(requirement)) return true;
  const technology = ['engineering technology', 'biosystems technology'].includes(stream);
  if (category === 'technology' && technology) return true;
  if (!['other', 'general', ''].includes(category)) return false;
  const listed = requirement.match(/\b(?:physical science|biological science|commerce|arts|engineering technology|biosystems technology|technology)(?=[\s,]*(?:streams?\b|,|or\b|and\b))/g) || [];
  return listed.some(name => name === stream || (technology && name === 'technology'));
}
