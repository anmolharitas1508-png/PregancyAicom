import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  ListFilter,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import HealthEmptyState from '../../components/health/HealthEmptyState';
import WeightEntrySheet from '../../components/health/WeightEntrySheet';
import SwipeableRow from '../../components/health/SwipeableRow';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {formatDisplayDate, parseDate} from '../../utils/healthDates';
import {
  deleteWeight,
  entryWeightText,
  listWeights,
  rangeMessageFor,
} from '../../services/api/weightService';
import {RangePill} from './WeightTrackerScreen';

const STATUS_FALLBACK = {
  within: 'Within the usual range',
  below: 'Below the usual range',
  above: 'Above the usual range',
};

const DEFAULT_SORT = 'newest';
const MENU_CLOSE_MS = 300;
const SORT_OPTIONS = [
  {value: 'newest', label: 'Newest first'},
  {value: 'oldest', label: 'Oldest first'},
  {value: 'heaviest', label: 'Heaviest first'},
  {value: 'lightest', label: 'Lightest first'},
];
const TRIMESTER_OPTIONS = [
  {value: 1, label: 'Trimester 1 · W1–13', short: 'Trimester 1'},
  {value: 2, label: 'Trimester 2 · W14–27', short: 'Trimester 2'},
  {value: 3, label: 'Trimester 3 · W28–40', short: 'Trimester 3'},
];
const STATUS_OPTIONS = [
  {value: 'within', label: 'Within range'},
  {value: 'below', label: 'Below range'},
  {value: 'above', label: 'Above range'},
];

const useSheetColors = () => {
  const {colors, isDark} = useAppTheme();
  return {
    colors,
    isDark,
    sheetBackground: isDark ? '#2A2229' : '#FFF5FA',
    chipBackground: isDark ? '#3A3039' : colors.surface,
  };
};

// Top-right pill: filter menu and add entry. A dot marks active filters.
const HeaderActions = ({filtersActive, onOpenMenu, onAdd}) => {
  const {colors} = useAppTheme();
  return (
    <View
      style={[
        historyStyles.actionPill,
        {backgroundColor: colors.surface, borderColor: colors.border},
      ]}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Sort and filter"
        hitSlop={6}
        onPress={onOpenMenu}
        style={historyStyles.actionIcon}>
        <ListFilter size={22} color={colors.ink} />
        {filtersActive ? (
          <View style={[historyStyles.badge, {backgroundColor: colors.pink}]} />
        ) : null}
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Add weight entry"
        hitSlop={6}
        onPress={onAdd}
        style={historyStyles.actionIcon}>
        <Plus size={24} color={colors.ink} />
      </TouchableOpacity>
    </View>
  );
};

// Popover under the header: sort choices, then "Filter…".
const SortMenu = ({visible, sort, onSort, onOpenFilters, onClose}) => {
  const {colors, sheetBackground} = useSheetColors();
  const insets = useContext(SafeAreaInsetsContext) || {top: 0};
  return (
    <Modal
      animationType="fade"
      transparent
      statusBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close menu"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          historyStyles.menu,
          {
            top: insets.top + 64,
            backgroundColor: sheetBackground,
            borderColor: colors.border,
          },
        ]}>
        {SORT_OPTIONS.map(option => {
          const isSelected = option.value === sort;
          return (
            <TouchableOpacity
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{selected: isSelected}}
              onPress={() => onSort(option.value)}
              style={historyStyles.menuItem}>
              <View style={historyStyles.menuCheck}>
                {isSelected ? <Check size={18} color={colors.ink} /> : null}
              </View>
              <Text style={[historyStyles.menuText, {color: colors.ink}]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        <View
          style={[historyStyles.menuDivider, {backgroundColor: colors.border}]}
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onOpenFilters}
          style={historyStyles.menuItem}>
          <View style={historyStyles.menuCheck}>
            <SlidersHorizontal size={18} color={colors.ink} />
          </View>
          <Text style={[historyStyles.menuText, {color: colors.ink}]}>
            Filter…
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const ChipGroup = ({title, options, value, onChange}) => {
  const {colors, chipBackground} = useSheetColors();
  return (
    <View style={historyStyles.chipSection}>
      <Text style={[historyStyles.chipTitle, {color: colors.ink}]}>
        {title}
      </Text>
      <View style={historyStyles.chipRow}>
        {options.map(option => {
          const isSelected = option.value === value;
          return (
            <TouchableOpacity
              key={String(option.value)}
              accessibilityRole="button"
              accessibilityState={{selected: isSelected}}
              // Tap the chosen chip again to clear it.
              onPress={() => onChange(isSelected ? null : option.value)}
              style={[
                historyStyles.chip,
                {
                  backgroundColor: isSelected
                    ? colors.palePink
                    : chipBackground,
                  borderColor: isSelected ? colors.pink : colors.border,
                },
              ]}>
              <Text
                style={[
                  historyStyles.chipText,
                  {color: isSelected ? colors.pink : colors.ink},
                  isSelected && historyStyles.chipTextSelected,
                ]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// Bottom sheet: choices are a draft until ✓ applies them.
const FilterSheet = ({visible, trimester, status, onApply, onClose}) => {
  const {colors, sheetBackground, chipBackground} = useSheetColors();
  const insets = useContext(SafeAreaInsetsContext) || {bottom: 0};
  const [draftTrimester, setDraftTrimester] = useState(trimester);
  const [draftStatus, setDraftStatus] = useState(status);

  useEffect(() => {
    if (visible) {
      setDraftTrimester(trimester);
      setDraftStatus(status);
    }
  }, [visible, trimester, status]);

  const canReset = draftTrimester !== null || draftStatus !== null;
  return (
    <Modal
      animationType="slide"
      transparent
      statusBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      <View style={historyStyles.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            historyStyles.sheet,
            {
              backgroundColor: sheetBackground,
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}>
          <View
            style={[historyStyles.handle, {backgroundColor: colors.border}]}
          />
          <View style={historyStyles.sheetHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{disabled: !canReset}}
              disabled={!canReset}
              onPress={() => {
                setDraftTrimester(null);
                setDraftStatus(null);
              }}
              style={[
                historyStyles.resetButton,
                {backgroundColor: chipBackground},
                !canReset && historyStyles.disabled,
              ]}>
              <Text style={[historyStyles.resetText, {color: colors.ink}]}>
                Reset
              </Text>
            </TouchableOpacity>
            <Text style={[historyStyles.sheetTitle, {color: colors.ink}]}>
              Filter
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Apply filters"
              onPress={() =>
                onApply({trimester: draftTrimester, status: draftStatus})
              }
              style={[
                historyStyles.applyButton,
                {backgroundColor: colors.pink},
              ]}>
              <Check size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <ChipGroup
            title="Pregnancy week"
            options={TRIMESTER_OPTIONS}
            value={draftTrimester}
            onChange={setDraftTrimester}
          />
          <ChipGroup
            title="Expected range"
            options={STATUS_OPTIONS}
            value={draftStatus}
            onChange={setDraftStatus}
          />
        </View>
      </View>
    </Modal>
  );
};

// Small removable chips under the subtitle for filters in use.
const ActiveFilters = ({
  trimester,
  status,
  onClearTrimester,
  onClearStatus,
}) => {
  const {colors} = useAppTheme();
  const active = [
    trimester !== null && {
      key: 'trimester',
      label: TRIMESTER_OPTIONS.find(o => o.value === trimester)?.short,
      onClear: onClearTrimester,
    },
    status !== null && {
      key: 'status',
      label: STATUS_OPTIONS.find(o => o.value === status)?.label,
      onClear: onClearStatus,
    },
  ].filter(Boolean);
  if (!active.length) {
    return null;
  }
  return (
    <View style={historyStyles.activeRow}>
      {active.map(item => (
        <TouchableOpacity
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={`Remove filter ${item.label}`}
          onPress={item.onClear}
          style={[
            historyStyles.activeChip,
            {backgroundColor: colors.palePink, borderColor: colors.pink},
          ]}>
          <Text style={[historyStyles.activeChipText, {color: colors.pink}]}>
            {item.label}
          </Text>
          <X size={14} color={colors.pink} />
        </TouchableOpacity>
      ))}
    </View>
  );
};

// "See all": every weight entry from GET /weights, with sort, trimester and
// range filters, the total that matches, and the next page loaded as the
// user scrolls (next_cursor sent back as cursor). Tap an entry to edit or
// delete it; the list then reloads from the top.
const WeightHistoryScreen = ({navigation, route}) => {
  const styles = useHealthStyles();
  const {colors} = useAppTheme();
  const unit = route?.params?.unit === 'lb' ? 'lb' : 'kg';
  const rules = route?.params?.rules || null;

  const [sort, setSort] = useState(DEFAULT_SORT);
  const [trimester, setTrimester] = useState(null);
  const [status, setStatus] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [state, setState] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState({visible: false, entry: null});
  // The row whose edit/delete buttons are showing, and the one being deleted.
  const [openRowId, setOpenRowId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  // Only the newest request may change the list, so a slow answer for old
  // filters never replaces the one for the filters now chosen.
  const requestIdRef = useRef(0);

  const loadFirstPage = useCallback(
    async ({pullToRefresh = false} = {}) => {
      const requestId = ++requestIdRef.current;
      if (pullToRefresh) {
        setRefreshing(true);
      } else {
        setState('loading');
      }
      setMoreError(null);
      setLoadingMore(false);
      try {
        const page = await listWeights({sort, trimester, status});
        if (requestId !== requestIdRef.current) {
          return;
        }
        setItems(Array.isArray(page?.items) ? page.items : []);
        setTotal(typeof page?.total === 'number' ? page.total : null);
        setNextCursor(page?.next_cursor || null);
        setError(null);
        setState('ready');
      } catch (loadError) {
        if (requestId !== requestIdRef.current) {
          return;
        }
        setError(loadError);
        setState('error');
      } finally {
        if (requestId === requestIdRef.current) {
          setRefreshing(false);
        }
      }
    },
    [sort, trimester, status],
  );

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  // Scrolling never retries a failed page by itself; the "Load more" button
  // does (`retry`).
  const loadMore = useCallback(
    async ({retry = false} = {}) => {
      if (
        !nextCursor ||
        loadingMore ||
        (moreError && !retry) ||
        state !== 'ready'
      ) {
        return;
      }
      const requestId = requestIdRef.current;
      setMoreError(null);
      setLoadingMore(true);
      try {
        const page = await listWeights({
          sort,
          trimester,
          status,
          cursor: nextCursor,
        });
        if (requestId !== requestIdRef.current) {
          return;
        }
        setItems(current => {
          const seen = new Set(current.map(item => item.id));
          return [
            ...current,
            ...(page?.items || []).filter(item => !seen.has(item.id)),
          ];
        });
        if (typeof page?.total === 'number') {
          setTotal(page.total);
        }
        setNextCursor(page?.next_cursor || null);
      } catch (loadError) {
        if (requestId === requestIdRef.current) {
          setMoreError(loadError);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoadingMore(false);
        }
      }
    },
    [nextCursor, loadingMore, moreError, state, sort, trimester, status],
  );

  const filtered = trimester !== null || status !== null;
  const chooseSort = value => {
    setSort(value);
    setMenuVisible(false);
  };
  // iOS cannot show a new modal while the menu is still closing, so the
  // sheet opens once the menu's fade-out has finished.
  const openFilterSheet = () => {
    setMenuVisible(false);
    setTimeout(() => setFilterSheetVisible(true), MENU_CLOSE_MS);
  };
  const applyFilters = next => {
    setTrimester(next.trimester);
    setStatus(next.status);
    setFilterSheetVisible(false);
  };
  const closeSheet = () =>
    setEditing(current => ({...current, visible: false}));
  // Asks first, then DELETE /weights/{id} and reloads the list.
  const confirmDelete = entry => {
    Alert.alert(
      'Delete this entry?',
      `${entryWeightText(entry, unit)} on ${formatDisplayDate(
        parseDate(entry.date),
      )} will be removed from your weight history.`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(entry.id);
            try {
              await deleteWeight(entry.id);
              loadFirstPage();
            } catch (deleteError) {
              Alert.alert(
                'Could not delete',
                deleteError?.message || 'Please try again.',
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const handleSaved = () => {
    closeSheet();
    loadFirstPage();
  };

  return (
    <HealthTrackerLayout
      navigation={navigation}
      title="Weight history"
      subtitle="Every weight entry for this pregnancy."
      headerRight={
        <HeaderActions
          filtersActive={filtered || sort !== DEFAULT_SORT}
          onOpenMenu={() => setMenuVisible(true)}
          onAdd={() => setEditing({visible: true, entry: null})}
        />
      }
      onEndReached={() => loadMore()}
      refreshControl={
        <RefreshControl
          colors={[colors.pink]}
          onRefresh={() => loadFirstPage({pullToRefresh: true})}
          refreshing={refreshing}
          tintColor={colors.pink}
        />
      }>
      <ActiveFilters
        trimester={trimester}
        status={status}
        onClearTrimester={() => setTrimester(null)}
        onClearStatus={() => setStatus(null)}
      />

      {state === 'loading' ? (
        <ActivityIndicator
          accessibilityLabel="Loading weight entries"
          color={colors.pink}
          style={historyStyles.spinner}
        />
      ) : state === 'error' ? (
        <View>
          <Text style={styles.infoText}>
            {error?.message || 'Could not load your weight entries.'}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => loadFirstPage()}
            style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {total !== null ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.label, {color: colors.ink}]}>
              {`${total} ${total === 1 ? 'entry' : 'entries'}`}
            </Text>
          ) : null}

          {items.length ? (
            items.map(entry => (
              <SwipeableRow
                key={entry.id}
                open={openRowId === entry.id}
                onOpenChange={isOpen => setOpenRowId(isOpen ? entry.id : null)}
                onEdit={() => setEditing({visible: true, entry})}
                onDelete={() => confirmDelete(entry)}
                editLabel={`Edit ${entryWeightText(entry, unit)} on ${
                  entry.date
                }`}
                deleteLabel={`Delete ${entryWeightText(entry, unit)} on ${
                  entry.date
                }`}
                disabled={deletingId === entry.id}
                style={historyStyles.swipeRow}>
                <View
                  style={[
                    styles.entry,
                    historyStyles.entryCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    deletingId === entry.id && historyStyles.deleting,
                  ]}>
                  <View style={historyStyles.rowBetween}>
                    <Text style={styles.entryTitle}>
                      {entryWeightText(entry, unit)}
                    </Text>
                    <Text style={styles.entryDetails}>
                      {`${formatDisplayDate(parseDate(entry.date))}${
                        typeof entry.week === 'number'
                          ? ` · Week ${entry.week}`
                          : ''
                      }`}
                    </Text>
                  </View>
                  {entry.note ? (
                    <Text style={styles.entryDetails}>{entry.note}</Text>
                  ) : null}
                  <RangePill
                    status={entry.status}
                    message={
                      rangeMessageFor(rules, entry.status) ||
                      STATUS_FALLBACK[entry.status] ||
                      ''
                    }
                  />
                </View>
              </SwipeableRow>
            ))
          ) : (
            <HealthEmptyState
              title={filtered ? 'No matching entries' : 'No entries yet'}
              message={
                filtered
                  ? 'No weight entries match these filters.'
                  : 'Your saved weight entries will appear here.'
              }
            />
          )}

          {loadingMore ? (
            <ActivityIndicator
              accessibilityLabel="Loading more entries"
              color={colors.pink}
              style={historyStyles.spinner}
            />
          ) : moreError ? (
            <View>
              <Text style={styles.infoText}>
                {moreError.message || 'Could not load more entries.'}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => loadMore({retry: true})}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Load more</Text>
              </TouchableOpacity>
            </View>
          ) : nextCursor ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => loadMore()}
              style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Load more</Text>
            </TouchableOpacity>
          ) : null}
        </>
      )}

      <SortMenu
        visible={menuVisible}
        sort={sort}
        onSort={chooseSort}
        onOpenFilters={openFilterSheet}
        onClose={() => setMenuVisible(false)}
      />
      <FilterSheet
        visible={filterSheetVisible}
        trimester={trimester}
        status={status}
        onApply={applyFilters}
        onClose={() => setFilterSheetVisible(false)}
      />
      <WeightEntrySheet
        visible={editing.visible}
        entry={editing.entry}
        rules={rules}
        onClose={closeSheet}
        onSaved={handleSaved}
      />
    </HealthTrackerLayout>
  );
};

const historyStyles = StyleSheet.create({
  spinner: {marginVertical: 16},
  swipeRow: {marginBottom: 9},
  entryCard: {marginBottom: 0},
  deleting: {opacity: 0.5},
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    height: 44,
  },
  actionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  menu: {
    position: 'absolute',
    right: 16,
    minWidth: 230,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: {width: 0, height: 8},
    elevation: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  menuCheck: {width: 28, alignItems: 'flex-start'},
  menuText: {fontSize: 16},
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
    marginVertical: 6,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sheetTitle: {fontSize: 18, fontWeight: '700'},
  resetButton: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  resetText: {fontSize: 15, fontWeight: '600'},
  disabled: {opacity: 0.4},
  applyButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSection: {marginTop: 18},
  chipTitle: {fontSize: 17, fontWeight: '700', marginBottom: 12},
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chipText: {fontSize: 14},
  chipTextSelected: {fontWeight: '700'},
  activeRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12},
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  activeChipText: {fontSize: 13, fontWeight: '600'},
});

export default WeightHistoryScreen;
