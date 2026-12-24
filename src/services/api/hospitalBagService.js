import {useCallback, useEffect, useRef, useState} from 'react';
import {apiRequest} from './apiClient';
import {newIdempotencyKey} from './weightService';

// Hospital bag API. List contents are private: every call is `private`, so
// only the status is logged, never names or notes.

export const BAG_ITEM_NAME_MAX = 60;
export const BAG_ITEM_NOTE_MAX = 100;

// GET /hospital-bag: categories in display order, each with its items,
// packed counts and `ready_by` (null = hide it). Filled with suggestions on
// first use; works before a pregnancy exists.
export const getHospitalBag = () =>
  apiRequest('/hospital-bag', {private: true});

// PATCH /hospital-bag/items/{id} → {item, progress}
export const setBagItemPacked = (itemId, packed) =>
  apiRequest(`/hospital-bag/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    private: true,
    body: {packed},
  });

// PATCH /hospital-bag/categories/{id} → {category_id, changed, progress}
export const setBagCategoryPacked = (categoryId, packed) =>
  apiRequest(`/hospital-bag/categories/${encodeURIComponent(categoryId)}`, {
    method: 'PATCH',
    private: true,
    body: {packed},
  });

// POST /hospital-bag/items → {item, progress}. Send the same key when
// retrying so the item is not added twice.
export const addBagItem = ({categoryId, name, note}, idempotencyKey) =>
  apiRequest('/hospital-bag/items', {
    method: 'POST',
    private: true,
    body: {
      category_id: categoryId,
      name,
      ...(note ? {note} : {}),
    },
    headers: {'Idempotency-Key': idempotencyKey || newIdempotencyKey()},
  });

// DELETE /hospital-bag/items/{id} → {item: null, progress}. Works for
// suggested and custom items; ask the person to confirm first.
export const deleteBagItem = itemId =>
  apiRequest(`/hospital-bag/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    private: true,
  });

// POST /hospital-bag/restore-suggestions → the whole bag.
export const restoreBagSuggestions = () =>
  apiRequest('/hospital-bag/restore-suggestions', {
    method: 'POST',
    private: true,
  });

// Puts the server's progress ({packed, total, categories: [{id, packed,
// total}]}) onto a bag, keeping everything else.
export const applyBagProgress = (bag, progress) => {
  if (!bag || !progress) {
    return bag;
  }
  const byId = new Map(
    (progress.categories || []).map(category => [category.id, category]),
  );
  return {
    ...bag,
    packed: progress.packed ?? bag.packed,
    total: progress.total ?? bag.total,
    categories: bag.categories.map(category => {
      const counts = byId.get(category.id);
      return counts
        ? {...category, packed: counts.packed, total: counts.total}
        : category;
    }),
  };
};

// Changes one item's fields in a bag (local, before or after the server).
export const updateBagItem = (bag, itemId, changes) => ({
  ...bag,
  categories: bag.categories.map(category => ({
    ...category,
    items: category.items.map(item =>
      item.id === itemId ? {...item, ...changes} : item,
    ),
  })),
});

// Counts packed/total from the items themselves (for optimistic updates).
export const recountBag = bag => {
  const categories = bag.categories.map(category => ({
    ...category,
    packed: category.items.filter(item => item.packed).length,
    total: category.items.length,
  }));
  return {
    ...bag,
    categories,
    packed: categories.reduce((sum, category) => sum + category.packed, 0),
    total: categories.reduce((sum, category) => sum + category.total, 0),
  };
};

const REFOCUS_RELOAD_GAP_MS = 5000;

// Loads the bag when the screen opens and again when the person comes back.
export const useHospitalBag = navigation => {
  const [bag, setBag] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const lastLoadRef = useRef(0);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    lastLoadRef.current = Date.now();
    setLoading(true);
    try {
      const data = await getHospitalBag();
      if (mountedRef.current) {
        setBag(data);
        setError(null);
      }
    } catch (loadError) {
      if (mountedRef.current) {
        setError(loadError);
      }
    }
    if (mountedRef.current) {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    load();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      if (Date.now() - lastLoadRef.current > REFOCUS_RELOAD_GAP_MS) {
        load();
      }
    });
    return () => {
      mountedRef.current = false;
      unsubscribe?.();
    };
  }, [load, navigation]);

  return {bag, setBag, loading, error, reload: load};
};
