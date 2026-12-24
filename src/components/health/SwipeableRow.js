import React, {useEffect, useRef} from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Pencil, Trash2} from 'lucide-react-native';
import {useAppTheme} from '../../state/ThemeContext';

// Two panels, as tall as the row, fill the space the row slides away from.
const PANEL = 68;
const GAP = 8;
export const SWIPE_ACTIONS_WIDTH = PANEL * 2 + GAP * 2;

// A list row that slides left to show an edit (pen) and a delete (bin)
// button. Tapping the row also opens or closes it. The parent keeps one row
// open at a time through `open` / `onOpenChange`.
const SwipeableRow = ({
  children,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  editLabel = 'Edit',
  deleteLabel = 'Delete',
  disabled = false,
  style,
}) => {
  const {colors} = useAppTheme();
  const translateX = useRef(new Animated.Value(0)).current;
  const startX = useRef(0);
  const openRef = useRef(open);
  openRef.current = open;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const settle = toOpen => {
    Animated.spring(translateX, {
      toValue: toOpen ? -SWIPE_ACTIONS_WIDTH : 0,
      useNativeDriver: true,
      bounciness: 4,
      speed: 18,
    }).start();
  };

  useEffect(() => {
    settle(open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const panResponder = useRef(
    PanResponder.create({
      // Only clear horizontal drags; vertical ones keep scrolling the list.
      onMoveShouldSetPanResponder: (_event, {dx, dy}) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderGrant: () => {
        startX.current = openRef.current ? -SWIPE_ACTIONS_WIDTH : 0;
      },
      onPanResponderMove: (_event, {dx}) => {
        const next = Math.min(
          0,
          Math.max(-SWIPE_ACTIONS_WIDTH - 24, startX.current + dx),
        );
        translateX.setValue(next);
      },
      onPanResponderRelease: (_event, {dx, vx}) => {
        const position = startX.current + dx;
        const toOpen =
          vx < -0.4 || (vx <= 0.4 && position < -SWIPE_ACTIONS_WIDTH / 2);
        settle(toOpen);
        onOpenChangeRef.current?.(toOpen);
      },
      onPanResponderTerminate: () => settle(openRef.current),
      onPanResponderTerminationRequest: () => false,
    }),
  ).current;

  const run = action => {
    onOpenChange?.(false);
    action?.();
  };

  // Hidden at rest; fades in only as the row slides away from it.
  const actionsOpacity = translateX.interpolate({
    inputRange: [-SWIPE_ACTIONS_WIDTH, -12, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.container, style]}>
      <Animated.View
        style={[styles.actions, {opacity: actionsOpacity}]}
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={editLabel}
          disabled={disabled}
          onPress={() => run(onEdit)}
          style={[styles.action, {backgroundColor: colors.palePink}]}>
          <Pencil size={20} color={colors.pink} />
          <Text style={[styles.actionText, {color: colors.pink}]}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={deleteLabel}
          disabled={disabled}
          onPress={() => run(onDelete)}
          style={[styles.action, {backgroundColor: colors.error || '#D93A4A'}]}>
          <Trash2 size={20} color="#FFFFFF" />
          <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
      <Animated.View
        {...panResponder.panHandlers}
        style={[styles.row, {transform: [{translateX}]}]}>
        <TouchableOpacity
          accessibilityHint="Swipe left or tap to show edit and delete"
          accessibilityActions={[
            {name: 'edit', label: editLabel},
            {name: 'delete', label: deleteLabel},
          ]}
          onAccessibilityAction={event =>
            event.nativeEvent.actionName === 'edit'
              ? run(onEdit)
              : run(onDelete)
          }
          activeOpacity={1}
          onPress={() => onOpenChange?.(!open)}>
          {children}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {justifyContent: 'center'},
  // The row always draws above the actions.
  row: {zIndex: 1, elevation: 1},
  actions: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'flex-end',
    gap: GAP,
  },
  action: {
    width: PANEL,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionText: {fontSize: 12, fontWeight: '700'},
  deleteText: {color: '#FFFFFF'},
});

export default SwipeableRow;
