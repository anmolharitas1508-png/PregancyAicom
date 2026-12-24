import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import KickSessionRow, {
  toKickSession,
} from '../../components/health/KickSessionRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useHealthData} from '../../state/HealthDataContext';
import {useAppTheme} from '../../state/ThemeContext';
import {
  deleteKickSession,
  getKickSessions,
  withoutKickSession,
} from '../../services/api/kickService';

const DEFAULT_GOAL = 10;

// Every kick-count session of the current pregnancy, newest first, a page
// at a time (GET /kicks/sessions). The next page loads near the end.
const KickHistoryScreen = ({navigation, route}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const {healthData, updateHealthData} = useHealthData();
  const goal = route?.params?.goal || DEFAULT_GOAL;
  const contextOptions = route?.params?.contextOptions || [];
  const savedContexts = healthData.dailyTasks?.kickContexts || {};
  const savedNotes = healthData.dailyTasks?.kickNotes || {};

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  // A reload makes older answers stale; each load knows its own number.
  const requestRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const mountedRef = useRef(true);

  const loadFirstPage = useCallback(async ({pull = false} = {}) => {
    const request = ++requestRef.current;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setMoreError(null);
    if (pull) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const page = await getKickSessions();
      if (!mountedRef.current || request !== requestRef.current) {
        return;
      }
      setItems(page?.items || []);
      setTotal(Number.isFinite(page?.total) ? page.total : null);
      setNextCursor(page?.next_cursor || null);
      setError(null);
    } catch (loadError) {
      if (mountedRef.current && request === requestRef.current) {
        setError(loadError);
      }
    }
    if (mountedRef.current && request === requestRef.current) {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMore = async () => {
    if (!nextCursor || loadingMoreRef.current || loading || refreshing) {
      return;
    }
    const request = requestRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await getKickSessions({cursor: nextCursor});
      if (!mountedRef.current || request !== requestRef.current) {
        return;
      }
      setItems(current => {
        const seen = new Set(current.map(item => item.id));
        return [
          ...current,
          ...(page?.items || []).filter(item => !seen.has(item.id)),
        ];
      });
      if (Number.isFinite(page?.total)) {
        setTotal(page.total);
      }
      setNextCursor(page?.next_cursor || null);
    } catch (loadError) {
      if (mountedRef.current && request === requestRef.current) {
        setMoreError(loadError);
      }
    }
    if (mountedRef.current && request === requestRef.current) {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    loadFirstPage();
    return () => {
      mountedRef.current = false;
    };
  }, [loadFirstPage]);

  const removeSession = async id => {
    setDeletingId(id);
    try {
      await deleteKickSession(id);
      updateHealthData('dailyTasks', current =>
        withoutKickSession(current, id),
      );
      if (mountedRef.current) {
        setItems(current => current.filter(item => item.id !== id));
        setTotal(current => (current === null ? null : current - 1));
      }
    } catch (deleteError) {
      Alert.alert(
        'Could not delete session',
        deleteError?.message || 'Please try again.',
      );
    }
    if (mountedRef.current) {
      setDeletingId(null);
    }
  };

  const confirmDelete = id =>
    Alert.alert('Delete this session?', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => removeSession(id)},
    ]);

  const sessions = items.map(item =>
    toKickSession(item, savedContexts, savedNotes),
  );
  const subtitle =
    total === null
      ? 'Every session of this pregnancy.'
      : `${total} ${total === 1 ? 'session' : 'sessions'} this pregnancy`;

  const renderBody = () => {
    if (loading && !items.length) {
      return (
        <View style={[styles.card, {backgroundColor: colors.surface}]}>
          <ActivityIndicator color={colors.pink} />
        </View>
      );
    }
    if (error && !items.length) {
      return (
        <View style={styles.warningCard}>
          <Text style={styles.warningText}>
            {error.message || "Couldn't load your sessions."}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => loadFirstPage()}>
            <Text style={[localStyles.link, {color: colors.pink}]}>
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (!sessions.length) {
      return (
        <HealthEmptyState
          title="No sessions yet"
          message="Finished kick-count sessions will appear here."
        />
      );
    }
    return (
      <>
        {sessions.map(session => (
          <KickSessionRow
            key={session.id}
            session={session}
            goal={goal}
            contextOptions={contextOptions}
            deleting={deletingId === session.id}
            onDelete={() => confirmDelete(session.id)}
          />
        ))}
        {loadingMore ? (
          <ActivityIndicator color={colors.pink} style={localStyles.footer} />
        ) : moreError ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={loadMore}
            style={localStyles.footer}>
            <Text style={[localStyles.footerText, {color: colors.pink}]}>
              Couldn't load more. Tap to try again.
            </Text>
          </TouchableOpacity>
        ) : nextCursor ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={loadMore}
            style={localStyles.footer}>
            <Text style={[localStyles.footerText, {color: colors.pink}]}>
              Load more
            </Text>
          </TouchableOpacity>
        ) : (
          <Text
            style={[
              localStyles.footerText,
              localStyles.footer,
              {color: colors.muted},
            ]}>
            That's every session.
          </Text>
        )}
      </>
    );
  };

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Kick history"
      subtitle={subtitle}
      onEndReached={loadMore}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadFirstPage({pull: true})}
          tintColor={colors.pink}
          colors={[colors.pink]}
        />
      }>
      {renderBody()}
    </HealthTrackerLayout>
  );
};

const localStyles = StyleSheet.create({
  link: {fontSize: 14, fontWeight: '700', marginTop: 8},
  footer: {alignSelf: 'center', paddingVertical: 16, marginBottom: 16},
  footerText: {fontSize: 13, fontWeight: '600', textAlign: 'center'},
});

export default KickHistoryScreen;
