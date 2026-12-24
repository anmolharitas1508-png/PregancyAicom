import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Baby,
  Check,
  FileText,
  Heart,
  Info,
  Package,
  Plus,
  RotateCcw,
  Shirt,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import HealthBottomSheet from '../../components/health/HealthBottomSheet';
import HealthTrackerLayout from '../../components/health/HealthTrackerLayout';
import {useHealthStyles} from '../../components/health/healthStyles';
import {useAppTheme} from '../../state/ThemeContext';
import {newIdempotencyKey} from '../../services/api/weightService';
import {
  BAG_ITEM_NAME_MAX,
  BAG_ITEM_NOTE_MAX,
  addBagItem,
  applyBagProgress,
  deleteBagItem,
  recountBag,
  restoreBagSuggestions,
  setBagCategoryPacked,
  setBagItemPacked,
  updateBagItem,
  useHospitalBag,
} from '../../services/api/hospitalBagService';
import {fieldErrorsOf} from '../../services/api/apiClient';

const bagImage = require('../../assets/images/health/hospital-bag.png');

const SYMBOL_ICONS = {
  tshirt: Shirt,
  teddybear: Baby,
  'doc.text': FileText,
  'bubbles.and.sparkles': Sparkles,
  heart: Heart,
  'person.2': Users,
};


const TINTS = {
  rose: {light: ['#FFE5F2', '#C2186F'], dark: ['#3E2236', '#F7A1CB']},
  lavender: {light: ['#EDE1FF', '#5B3FA8'], dark: ['#2E2850', '#C4B1F7']},
  butter: {light: ['#FFF1D6', '#A3540A'], dark: ['#3F3020', '#F5C07A']},
  mint: {light: ['#E0F2F1', '#1F6F68'], dark: ['#1E3836', '#8FD6CF']},
  peach: {light: ['#FFE4D6', '#B4471A'], dark: ['#40261C', '#F5B08F']},
};

const tintOf = (tint, isDark) =>
  (TINTS[tint] || TINTS.rose)[isDark ? 'dark' : 'light'];

const errorText = error =>
  error?.message || 'Something went wrong. Please try again.';

const ItemRow = ({item, ink, busy, onToggle, onDelete}) => {
  const {colors} = useAppTheme();
  const checked = item.packed;
  return (
    <View style={localStyles.row}>
      <TouchableOpacity
        accessibilityRole="checkbox"
        accessibilityState={{checked, disabled: busy}}
        accessibilityLabel={item.name}
        disabled={busy}
        onPress={onToggle}
        style={localStyles.rowMain}>
        <View
          style={[
            localStyles.checkbox,
            {borderColor: checked ? ink : colors.border},
            checked && {backgroundColor: ink},
          ]}>
          {checked ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
        </View>
        <View style={localStyles.rowText}>
          <Text
            style={[
              localStyles.itemName,
              {color: checked ? colors.muted : colors.ink},
              checked && localStyles.itemPacked,
            ]}>
            {item.name}
          </Text>
          {item.note ? (
            <Text style={[localStyles.itemNote, {color: colors.muted}]}>
              {item.note}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.name}`}
        disabled={busy}
        hitSlop={8}
        onPress={onDelete}
        style={localStyles.deleteButton}>
        <Trash2 size={17} color={colors.muted} />
      </TouchableOpacity>
    </View>
  );
};

const CategoryCard = ({category, busyIds, onToggleItem, onDeleteItem, onPackAll}) => {
  const {colors, isDark} = useAppTheme();
  const styles = useHealthStyles();
  const [tile, ink] = tintOf(category.tint, isDark);
  const Icon = SYMBOL_ICONS[category.symbol] || Package;
  const allPacked = category.total > 0 && category.packed === category.total;
  const categoryBusy = busyIds.has(`category:${category.id}`);

  return (
    <View style={[styles.card, {backgroundColor: colors.surface}]}>
      <View style={localStyles.categoryHeader}>
        <View style={[localStyles.categoryIcon, {backgroundColor: tile}]}>
          <Icon size={20} color={ink} />
        </View>
        <View style={localStyles.categoryText}>
          <Text style={[localStyles.categoryTitle, {color: colors.ink}]}>
            {category.title}
          </Text>
          <Text style={[localStyles.categoryCount, {color: colors.muted}]}>
            {`${category.packed}/${category.total} packed`}
          </Text>
        </View>
        {category.total > 0 ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${allPacked ? 'Unpack' : 'Pack'} all in ${category.title}`}
            disabled={categoryBusy}
            onPress={() => onPackAll(category, !allPacked)}
            style={[localStyles.packAll, {backgroundColor: tile}]}>
            {categoryBusy ? (
              <ActivityIndicator size="small" color={ink} />
            ) : (
              <Text style={[localStyles.packAllText, {color: ink}]}>
                {allPacked ? 'Unpack all' : 'Pack all'}
              </Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {category.items.length ? (
        category.items.map(item => (
          <ItemRow
            key={item.id}
            item={item}
            ink={ink}
            busy={categoryBusy || busyIds.has(item.id)}
            onToggle={() => onToggleItem(item)}
            onDelete={() => onDeleteItem(item)}
          />
        ))
      ) : (
        <Text style={[localStyles.emptyCategory, {color: colors.muted}]}>
          No items yet. Add one below.
        </Text>
      )}
    </View>
  );
};

const AddItemCard = ({categories, onAdd, onComplete, showTitle = true}) => {
  const {colors, isDark} = useAppTheme();
  const styles = useHealthStyles();
  const [categoryId, setCategoryId] = useState(categories[0]?.id || null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const submit = async () => {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanNote = note.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      setError('Enter an item name.');
      return;
    }
    if (!categoryId) {
      setError('Choose where to add it.');
      return;
    }
    setSaving(true);
    setError(null);
    const result = await onAdd({
      categoryId,
      name: cleanName,
      note: cleanNote || null,
    });
    setSaving(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setName('');
    setNote('');
    Keyboard.dismiss();
    onComplete?.();
  };

  return (
    <View style={[styles.card, {backgroundColor: colors.surface}]}>
      {showTitle ? (
        <Text style={[localStyles.addTitle, {color: colors.ink}]}>
          Add your own item
        </Text>
      ) : null}
      <View style={localStyles.chips}>
        {categories.map(category => {
          const selected = category.id === categoryId;
          const [tile, ink] = tintOf(category.tint, isDark);
          return (
            <TouchableOpacity
              key={category.id}
              accessibilityRole="radio"
              accessibilityState={{selected}}
              accessibilityLabel={`Add to ${category.title}`}
              onPress={() => setCategoryId(category.id)}
              style={[
                localStyles.chip,
                {
                  backgroundColor: selected ? ink : tile,
                  borderColor: selected ? ink : tile,
                },
              ]}>
              <Text
                style={[
                  localStyles.chipText,
                  {color: selected ? '#FFFFFF' : ink},
                ]}>
                {category.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel="New item"
        placeholder="Item, e.g. Car seat"
        placeholderTextColor={colors.muted}
        value={name}
        onChangeText={value => {
          setName(value);
          setError(null);
        }}
        maxLength={BAG_ITEM_NAME_MAX}
        returnKeyType="next"
        style={[
          styles.input,
          localStyles.input,
          {color: colors.ink, borderColor: colors.border},
        ]}
      />
      <TextInput
        accessibilityLabel="Note (optional)"
        placeholder="Note (optional)"
        placeholderTextColor={colors.muted}
        value={note}
        onChangeText={setNote}
        onSubmitEditing={submit}
        maxLength={BAG_ITEM_NOTE_MAX}
        returnKeyType="done"
        style={[
          styles.input,
          localStyles.input,
          {color: colors.ink, borderColor: colors.border},
        ]}
      />
      {error ? (
        <Text style={[localStyles.errorText, {color: colors.error}]}>
          {error}
        </Text>
      ) : null}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Add item"
        disabled={saving}
        onPress={submit}
        style={[localStyles.addButton, {backgroundColor: colors.pink}]}>
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Plus size={18} color="#FFFFFF" />
            <Text style={localStyles.addButtonText}>Add item</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const HospitalBagScreen = ({navigation}) => {
  const styles = useHealthStyles();
  const {colors, isDark} = useAppTheme();
  const insets = useSafeAreaInsets();
  const {bag, setBag, loading, error, reload} = useHospitalBag(navigation);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [restoring, setRestoring] = useState(false);
  const [addSheetVisible, setAddSheetVisible] = useState(false);

  const markBusy = (id, busy) =>
    setBusyIds(current => {
      const next = new Set(current);
      if (busy) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });


  const toggleItem = async item => {
    const packed = !item.packed;
    markBusy(item.id, true);
    setBag(current => recountBag(updateBagItem(current, item.id, {packed})));
    try {
      const result = await setBagItemPacked(item.id, packed);
      setBag(current =>
        applyBagProgress(
          result?.item ? updateBagItem(current, item.id, result.item) : current,
          result?.progress,
        ),
      );
    } catch (toggleError) {
      setBag(current =>
        recountBag(updateBagItem(current, item.id, {packed: item.packed})),
      );
      Alert.alert('Could not update item', errorText(toggleError));
    }
    markBusy(item.id, false);
  };

  const packCategory = async (category, packed) => {
    const key = `category:${category.id}`;
    const previous = category.items.map(item => ({id: item.id, packed: item.packed}));
    markBusy(key, true);
    setBag(current =>
      recountBag(
        category.items.reduce(
          (next, item) => updateBagItem(next, item.id, {packed}),
          current,
        ),
      ),
    );
    try {
      const result = await setBagCategoryPacked(category.id, packed);
      setBag(current => applyBagProgress(current, result?.progress));
    } catch (packError) {
      setBag(current =>
        recountBag(
          previous.reduce(
            (next, item) => updateBagItem(next, item.id, {packed: item.packed}),
            current,
          ),
        ),
      );
      Alert.alert('Could not update items', errorText(packError));
    }
    markBusy(key, false);
  };

  const deleteItem = item => {
    Alert.alert(
      `Remove ${item.name}?`,
      item.custom
        ? 'This item will be deleted from your bag.'
        : 'You can bring back suggested items later.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            markBusy(item.id, true);
            try {
              const result = await deleteBagItem(item.id);
              setBag(current =>
                applyBagProgress(
                  {
                    ...current,
                    removed_suggestions:
                      current.removed_suggestions + (item.custom ? 0 : 1),
                    categories: current.categories.map(category => ({
                      ...category,
                      items: category.items.filter(saved => saved.id !== item.id),
                    })),
                  },
                  result?.progress,
                ),
              );
            } catch (deleteError) {
              Alert.alert('Could not remove item', errorText(deleteError));
            }
            markBusy(item.id, false);
          },
        },
      ],
    );
  };

  const addItem = async ({categoryId, name, note}) => {
    try {
      const result = await addBagItem(
        {categoryId, name, note},
        newIdempotencyKey(),
      );
      if (result?.item) {
        setBag(current =>
          applyBagProgress(
            {
              ...current,
              categories: current.categories.map(category =>
                category.id === categoryId
                  ? {...category, items: [...category.items, result.item]}
                  : category,
              ),
            },
            result.progress,
          ),
        );
      } else {
        reload();
      }
      return null;
    } catch (addError) {
      const fields = fieldErrorsOf(addError);
      return {error: fields.name || fields.note || errorText(addError)};
    }
  };

  const restore = async () => {
    setRestoring(true);
    try {
      setBag(await restoreBagSuggestions());
    } catch (restoreError) {
      Alert.alert('Could not bring items back', errorText(restoreError));
    }
    setRestoring(false);
  };

  const percent = bag?.total ? Math.round((bag.packed / bag.total) * 100) : 0;

  return (
    <View style={localStyles.screen}>
      <HealthTrackerLayout
        navigation={navigation}
        title="Hospital bag"
        subtitle="Pack early so you are ready for the big day.">
      {!bag && loading ? (
        <View style={[styles.card, localStyles.center, {backgroundColor: colors.surface}]}>
          <ActivityIndicator color={colors.pink} />
          <Text style={[localStyles.stateText, {color: colors.muted}]}>
            Loading your bag…
          </Text>
        </View>
      ) : null}

      {!bag && !loading && error ? (
        <View style={[styles.card, localStyles.center, {backgroundColor: colors.surface}]}>
          <Text style={[localStyles.stateText, {color: colors.ink}]}>
            {errorText(error)}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={reload}
            style={[localStyles.retryButton, {backgroundColor: colors.pink}]}>
            <Text style={localStyles.addButtonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {bag ? (
        <>
          <View style={[localStyles.hero, {backgroundColor: colors.palePink}]}>
            <View style={localStyles.heroText}>
              <Text style={[localStyles.heroValue, {color: colors.ink}]}>
                {`${bag.packed}/${bag.total}`}
              </Text>
              <Text style={[localStyles.heroLabel, {color: colors.muted}]}>
                {bag.total > 0 && bag.packed === bag.total
                  ? 'All packed!'
                  : 'items packed'}
              </Text>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={`Bag ${percent}% packed`}
                accessibilityValue={{min: 0, max: 100, now: percent}}
                style={[
                  localStyles.track,
                  {backgroundColor: isDark ? colors.surface : '#FFFFFF'},
                ]}>
                <View
                  style={[
                    localStyles.fill,
                    {width: `${percent}%`, backgroundColor: colors.pink},
                  ]}
                />
              </View>
            </View>
            <Image
              source={bagImage}
              resizeMode="contain"
              style={localStyles.heroImage}
              accessibilityIgnoresInvertColors
            />
          </View>

          {bag.ready_by ? (
            <View
              style={[
                localStyles.readyBy,
                {backgroundColor: colors.surface, borderColor: colors.border},
              ]}>
              <Info size={18} color={colors.pink} />
              <Text style={[localStyles.readyByText, {color: colors.ink}]}>
                {bag.ready_by}
              </Text>
            </View>
          ) : null}

          {bag.categories.map(category => (
            <CategoryCard
              key={category.id}
              category={category}
              busyIds={busyIds}
              onToggleItem={toggleItem}
              onDeleteItem={deleteItem}
              onPackAll={packCategory}
            />
          ))}

          {bag.removed_suggestions > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={restoring}
              onPress={restore}
              style={[localStyles.restore, {borderColor: colors.border}]}>
              {restoring ? (
                <ActivityIndicator color={colors.pink} />
              ) : (
                <>
                  <RotateCcw size={16} color={colors.pink} />
                  <Text style={[localStyles.restoreText, {color: colors.pink}]}>
                    {`Bring back ${bag.removed_suggestions} suggested ${
                      bag.removed_suggestions === 1 ? 'item' : 'items'
                    }`}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}
        </>
      ) : null}

      <Text style={[localStyles.disclaimer, {color: colors.muted}]}>
        A preparation checklist only. Ask your hospital what they provide and
        choose items that suit your care plan.
      </Text>
        {bag?.categories?.length ? (
          <>
            <View style={localStyles.fabScrollSpace} />
            <HealthBottomSheet
              visible={addSheetVisible}
              onClose={() => setAddSheetVisible(false)}
              title="Add your own item"
              subtitle="Choose a category and add an item to your bag.">
              <AddItemCard
                categories={bag.categories}
                onAdd={addItem}
                onComplete={() => setAddSheetVisible(false)}
                showTitle={false}
              />
            </HealthBottomSheet>
          </>
        ) : null}
      </HealthTrackerLayout>
      {bag?.categories?.length ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Add your own item"
          onPress={() => setAddSheetVisible(true)}
          style={[
            localStyles.floatingButton,
            {
              backgroundColor: colors.pink,
              bottom: Math.max(insets.bottom, 16) + 16,
            },
          ]}>
          <Plus size={26} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const localStyles = StyleSheet.create({
  screen: {flex: 1},
  center: {alignItems: 'center', paddingVertical: 24},
  stateText: {fontSize: 14, marginTop: 10, textAlign: 'center'},
  retryButton: {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
  },
  heroText: {flex: 1, marginRight: 8},
  heroValue: {fontSize: 34, fontWeight: '800'},
  heroLabel: {fontSize: 14},
  heroImage: {width: 120, height: 120},
  track: {height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 12},
  fill: {height: '100%', borderRadius: 4},
  readyBy: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  readyByText: {flex: 1, fontSize: 13, lineHeight: 19},
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {flex: 1},
  categoryTitle: {fontSize: 16, fontWeight: '800'},
  categoryCount: {fontSize: 12, marginTop: 1},
  packAll: {
    minHeight: 34,
    minWidth: 84,
    borderRadius: 17,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packAllText: {fontSize: 12, fontWeight: '700'},
  row: {flexDirection: 'row', alignItems: 'center', paddingVertical: 8},
  rowMain: {flex: 1, flexDirection: 'row', alignItems: 'center'},
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowText: {flex: 1},
  itemName: {fontSize: 14, lineHeight: 20},
  itemPacked: {textDecorationLine: 'line-through'},
  itemNote: {fontSize: 12, lineHeight: 16, marginTop: 1},
  deleteButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCategory: {fontSize: 13, paddingVertical: 6},
  addTitle: {fontSize: 16, fontWeight: '800', marginBottom: 10},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12},
  chip: {
    minHeight: 34,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  chipText: {fontSize: 12, fontWeight: '700'},
  input: {marginTop: 0, marginBottom: 10},
  errorText: {fontSize: 12, marginBottom: 8},
  addButton: {
    flexDirection: 'row',
    gap: 6,
    minHeight: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {color: '#FFFFFF', fontSize: 15, fontWeight: '800'},
  restore: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  restoreText: {fontSize: 14, fontWeight: '700'},
  disclaimer: {fontSize: 12, lineHeight: 18, marginTop: 4, marginBottom: 24},
  fabScrollSpace: {height: 72},
  floatingButton: {
    alignItems: 'center',
    borderRadius: 30,
    elevation: 8, 
    height: 60,
    justifyContent: 'center',
    position: 'absolute',
    right: 22,
    shadowColor: '#000000',
    shadowOffset: {height: 4, width: 0},
    shadowOpacity: 0.25,
    shadowRadius: 6,
    width: 60,
  },
});

export default HospitalBagScreen;
