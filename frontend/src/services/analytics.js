import api from './api';

/**
 * Failure-Resilient Frontend Analytics Helper
 * Guarantees telemetry or error reporting never blocks UI, saves, combat, or navigation.
 */
export async function trackAnalyticsEvent(eventName, { worldId = null, missionId = null, sessionId = null, eventId = null, saveSlot = null, metadata = {} } = {}) {
  try {
    await api.post('/analytics/event', {
      event_name: eventName,
      world_id: worldId,
      mission_id: missionId,
      session_id: sessionId,
      event_id: eventId,
      save_slot: saveSlot,
      metadata,
    });
  } catch {
    // Non-blocking: core game flows continue normally even if telemetry fails.
  }
}

export async function reportSafeClientError({ errorType = 'CLIENT_RUNTIME', component = null, endpoint = null, statusCode = null, messageSummary = 'Client error occurred', sessionId = null } = {}) {
  try {
    await api.post('/analytics/error', {
      error_type: String(errorType).slice(0, 64),
      component: component ? String(component).slice(0, 120) : null,
      endpoint: endpoint ? String(endpoint).slice(0, 160) : null,
      status_code: statusCode,
      message_summary: String(messageSummary).slice(0, 240),
      session_id: sessionId,
    });
  } catch {
  }
}
