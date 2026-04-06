const ENDPOINT = process.env.RUBRIC_URL || 'http://127.0.0.1:5050/api/workflow-events';
const WORKFLOW_ID = 'beautiful-websites';

async function emit(event, payload = {}) {
  try {
    await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, workflowId: WORKFLOW_ID, ...payload }),
    });
  } catch (_) {
    // Rubric server may not be running; fail silently
  }
}

export const rubric = {
  workflowStart() { return emit('workflow:start'); },
  workflowComplete() { return emit('workflow:complete'); },
  workflowReset() { return emit('workflow:reset'); },
  stepStart(index, skillId) { return emit('step:start', { stepIndex: index, skillId }); },
  stepComplete(index) { return emit('step:complete', { stepIndex: index }); },
  stepAction(index, text) { return emit('step:action', { stepIndex: index, text }); },
  stepWarn(index, text) { return emit('step:warn', { stepIndex: index, text }); },
  stepError(index, text) { return emit('step:error', { stepIndex: index, text }); },
};

// Extract niche slug from the scrape search query.
// e.g. "tutoring in Brentwood, CA" -> "tutoring-brentwood-ca"
export function toNicheSlug(searchQueries) {
  return searchQueries
    .join(', ')
    .toLowerCase()
    .replace(/\b(in|near|around|of)\b\W*/gi, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
