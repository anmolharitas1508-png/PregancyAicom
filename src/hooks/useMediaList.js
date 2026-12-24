import { useCallback, useEffect, useRef, useState } from 'react';
import { listMedia, MEDIA_PAGE_SIZE } from '../services/api/mediaService';

export const useMediaList = ({
  category,
  pregnancyId,
  pageSize = MEDIA_PAGE_SIZE,
  enabled = true,
} = {}) => {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const loadPage = useCallback(
    async ({ offset, append }) => {
      const id = ++requestId.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const page = await listMedia({
          category,
          pregnancyId,
          limit: pageSize,
          offset,
        });
        if (id !== requestId.current) {
          return;
        }
        const pageItems = Array.isArray(page?.items) ? page.items : [];
        setItems(current => {
          if (!append) {
            return pageItems;
          }
           const seen = new Set(current.map(item => item.id));
          return [...current, ...pageItems.filter(item => !seen.has(item.id))];
        });
        setTotal(typeof page?.total === 'number' ? page.total : 0);
      } catch (loadError) {
        if (id === requestId.current) {
          setError(loadError);
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [category, pregnancyId, pageSize],
  );

  const refresh = useCallback(
    () => loadPage({ offset: 0, append: false }),
    [loadPage],
  );

  const hasMore = items.length < total;

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) {
      return Promise.resolve();
    }
    return loadPage({ offset: items.length, append: true });
  }, [loading, loadingMore, hasMore, items.length, loadPage]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    setItems([]);
    setTotal(0);
    refresh();
  }, [enabled, refresh]);

  return {
    items,
    total,
    loading,
    loadingMore,
    error,
    hasMore,
    refresh,
    loadMore,
  };
};
