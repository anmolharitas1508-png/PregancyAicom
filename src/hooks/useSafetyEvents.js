import {useCallback} from 'react';
import {useHealthData} from '../state/HealthDataContext';

const MAX_EVENTS = 200;

export const useSafetyEvents = () => {
  const {healthData, updateHealthData} = useHealthData();

  const logSafetyEvent = useCallback(
    (result, {message = '', source = 'chat', week = null} = {}) => {
      const id = `safety-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const event = {
        id,
        source,
        message: String(message).slice(0, 500),
        level: result.level,
        matchedSymptoms: result.matchedSymptoms || [],
        mentalHealth: Boolean(result.mentalHealth),
        week,
        timestamp: new Date().toISOString(),
        actionTaken: null,
      };
      updateHealthData('safetyEvents', current =>
        [event, ...(Array.isArray(current) ? current : [])].slice(0, MAX_EVENTS),
      );
      return id;
    },
    [updateHealthData],
  );


  const recordAction = useCallback(
    (id, action) => {
      if (!id) {
        return;
      }
      updateHealthData('safetyEvents', current =>
        (Array.isArray(current) ? current : []).map(event =>
          event.id === id
            ? {
                ...event,
                actionTaken: event.actionTaken || action,
                actions: [...(event.actions || []), action],
              }
            : event,
        ),
      );
    },
    [updateHealthData],
  );

  return {
    events: healthData.safetyEvents || [],
    logSafetyEvent,
    recordAction,
  };
};
