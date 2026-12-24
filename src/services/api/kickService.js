import {useCallback, useEffect, useRef, useState} from 'react';
import {apiRequest} from './apiClient';
export {newIdempotencyKey} from './idempotency';

// Most kicks one session may hold (POST /kicks/sessions limit).
export const MAX_SESSION_KICKS = 500;

// GET /kicks/dashboard: everything the kick counter home and the Track card
// show. Works before a pregnancy is added (current_week null, locked true).
// `guide` and `insight` are null until their text is ready.
// Kick data is private: never log it.
export const getKickDashboard = () =>
  apiRequest('/kicks/dashboard', {private: true});

export const KICK_HISTORY_PAGE_SIZE = 20;

// GET /kicks/sessions: every session of the current pregnancy, newest
// first. Response: {items, next_cursor, total}; total counts all pages and
// next_cursor (sent back as cursor) is null on the last page.
export const getKickSessions = ({
  cursor,
  limit = KICK_HISTORY_PAGE_SIZE,
} = {}) =>
  apiRequest(
    `/kicks/sessions?limit=${limit}${
      cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
    }`,
    {private: true},
  );

// Server times may carry microseconds (09:22:11.400000Z), which some JS
// engines cannot parse; keep milliseconds only. NaN when missing or invalid.
export const parseServerTime = value =>
  typeof value === 'string' && value
    ? Date.parse(value.replace(/(\.\d{3})\d+/, '$1'))
    : NaN;

const pad = value => String(Math.abs(Math.trunc(value))).padStart(2, '0');

// A time in the phone's local time with its offset, e.g.
// 2027-02-01T17:05:00+05:30 (the server needs the offset).
export const toOffsetISO = timestamp => {
  const date = new Date(timestamp);
  const offset = -date.getTimezoneOffset();
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
      date.getSeconds(),
    )}` +
    `${offset < 0 ? '-' : '+'}${pad(offset / 60)}:${pad(offset % 60)}`
  );
};

// POST /kicks/sessions when a session is ended. Each kick's time is used to
// work out time_to_goal_seconds and is not stored. Send the same
// idempotency key when retrying, so a session is not saved twice.
// Response: the saved session.
export const saveKickSession = ({start, end, kickTimes}, idempotencyKey) =>
  apiRequest('/kicks/sessions', {
    method: 'POST',
    private: true,
    body: {
      start: toOffsetISO(start),
      end: toOffsetISO(end),
      kick_times: kickTimes.map(toOffsetISO),
    },
    headers: idempotencyKey ? {'Idempotency-Key': idempotencyKey} : undefined,
  });

export const KICK_NOTE_MAX_LENGTH = 280;

// PATCH /kicks/sessions/{id}: what the user was doing and/or a note. The
// times and kicks cannot be edited. Response: the updated session.
export const updateKickSession = (sessionId, {contextIds, note}) =>
  apiRequest(`/kicks/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    private: true,
    body: {
      ...(contextIds !== undefined ? {context_ids: contextIds} : {}),
      ...(note !== undefined ? {note: note?.trim() || null} : {}),
    },
  });

// DELETE /kicks/sessions/{id}: ask the user to confirm first.
export const deleteKickSession = sessionId =>
  apiRequest(`/kicks/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    private: true,
  });

// GET /kicks/today: today's sessions and totals, and every day of the
// current pregnancy week (including days still to come).
export const getKickToday = () => apiRequest('/kicks/today', {private: true});

// GET /kicks/best-time: the last 30 days grouped by part of the day.
export const getKickBestTime = () =>
  apiRequest('/kicks/best-time', {private: true});

// Removes what this phone kept about a session (see KickSessionSummary).
export const withoutKickSession = (dailyTasks, sessionId) => {
  const {[sessionId]: _context, ...kickContexts} =
    dailyTasks?.kickContexts || {};
  const {[sessionId]: _note, ...kickNotes} = dailyTasks?.kickNotes || {};
  return {...dailyTasks, kickContexts, kickNotes};
};

// Loads the kick dashboard when the screen opens and whenever it regains
// focus, so changes made elsewhere are reflected immediately.
export const useKickDashboard = navigation => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const initialLoadCompleteRef = useRef(false);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getKickDashboard();
      if (mountedRef.current) {
        setDashboard(data);
        setError(null);
      }
    } catch (loadError) {
      if (mountedRef.current) {
        setError(loadError);
      }
    }
    if (mountedRef.current) {
      setLoading(false);
      initialLoadCompleteRef.current = true;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    initialLoadCompleteRef.current = false;
    load();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      if (initialLoadCompleteRef.current) {
        load();
      }
    });
    return () => {
      mountedRef.current = false;
      unsubscribe?.();
    };
  }, [load, navigation]);

  return {dashboard, loading, error, reload: load};
};

// The card stays locked until current_week >= unlock_week; before a
// pregnancy is added current_week is null and the server sends locked true.
export const isKickCounterLocked = dashboard =>
  Boolean(dashboard) &&
  (Number.isFinite(dashboard.current_week) &&
  Number.isFinite(dashboard.unlock_week)
    ? dashboard.current_week < dashboard.unlock_week
    : dashboard.locked === true ||
      !Number.isFinite(dashboard.current_week));

export const lockedMessageOf = dashboard =>
  Number.isFinite(dashboard?.current_week)
    ? `Unlocks at week ${dashboard.unlock_week} · you're in week ${dashboard.current_week}`
    : `Add your pregnancy to unlock (from week ${
        dashboard?.unlock_week ?? 28
      })`;

export const contextLabelsOf = (ids, options) =>
  (Array.isArray(ids) ? ids : [])
    .map(id => options?.find(option => option.id === id)?.label || null)
    .filter(Boolean);
