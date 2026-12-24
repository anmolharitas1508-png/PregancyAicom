import {useCallback, useEffect, useRef, useState} from 'react';
import {apiRequest} from './apiClient';
import {toOffsetISO} from './kickService';
import {newIdempotencyKey} from './idempotency';

// Kegel data is private: every call is `private`, so it is never logged.

// The server refuses sets longer than this.
export const MAX_SET_MS = 30 * 60 * 1000;

// GET /kegels/dashboard: everything the Kegel home shows. Works without a
// pregnancy (trimester and pregnancy_week are null).
export const getKegelDashboard = () =>
  apiRequest('/kegels/dashboard', {private: true});

// The POST /kegels/sets body for a finished set. Long pauses can push a set
// past the 30 minute limit; its start is then moved so it is still accepted.
export const kegelSetPayload = ({
  kind,
  startedAt,
  endedAt,
  repetitions,
  holdSeconds,
  restSeconds,
}) => ({
  kind,
  start: toOffsetISO(Math.max(startedAt, endedAt - MAX_SET_MS)),
  end: toOffsetISO(endedAt),
  repetitions,
  hold_seconds: holdSeconds,
  rest_seconds: restSeconds,
});

// POST /kegels/sets → {set, progress}
export const saveKegelSet = (payload, idempotencyKey) =>
  apiRequest('/kegels/sets', {
    method: 'POST',
    private: true,
    body: payload,
    headers: {'Idempotency-Key': idempotencyKey || newIdempotencyKey()},
  });

// GET /kegels/history?month=YYYY-MM (this month when left out)
export const getKegelHistory = month =>
  apiRequest(
    `/kegels/history${month ? `?month=${encodeURIComponent(month)}` : ''}`,
    {private: true},
  );

// DELETE /kegels/sets/{id} → {set: null, progress}
export const deleteKegelSet = setId =>
  apiRequest(`/kegels/sets/${encodeURIComponent(setId)}`, {
    method: 'DELETE',
    private: true,
  });

// Sets that could not be sent when they were finished are kept on the phone
// with their request (`payload`) and key. Sends them again, one by one, and
// returns the ids of the ones the server now has.
export const sendUnsavedKegelSets = async sessions => {
  const saved = [];
  for (const session of Array.isArray(sessions) ? sessions : []) {
    if (!session?.payload || !session.idempotencyKey) {
      continue;
    }
    try {
      await saveKegelSet(session.payload, session.idempotencyKey);
      saved.push(session.id);
    } catch (error) {
      // Still on the phone; tried again next time. Offline or a server
      // problem: the rest would fail too.
      if (!(error?.status >= 400 && error.status < 500)) {
        break;
      }
    }
  }
  return saved;
};

// Loads the Kegel dashboard on open and again whenever the screen regains
// focus. `beforeLoad` (optional) runs first, e.g. to send unsaved sets.
export const useKegelDashboard = (navigation, beforeLoad) => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestRef = useRef(0);
  const firstLoadDoneRef = useRef(false);
  const beforeLoadRef = useRef(beforeLoad);
  beforeLoadRef.current = beforeLoad;

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    const isCurrent = () => request === requestRef.current;
    setLoading(true);
    try {
      await beforeLoadRef.current?.();
      const data = await getKegelDashboard();
      if (isCurrent()) {
        setDashboard(data);
        setError(null);
      }
    } catch (loadError) {
      if (isCurrent()) {
        setError(loadError);
      }
    }
    if (isCurrent()) {
      firstLoadDoneRef.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      // The first focus is the opening itself, already loading above.
      if (firstLoadDoneRef.current) {
        load();
      }
    });
    return () => {
      requestRef.current += 1;
      unsubscribe?.();
    };
  }, [load, navigation]);

  return {dashboard, loading, error, reload: load};
};
