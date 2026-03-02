import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchStructureCatalog } from '../services/aiApi';
import type { StructureCatalog, Structure } from '../services/aiApi';

/**
 * Hook that fetches and caches the TotalSegmentator structure catalog.
 *
 * - Re-fetches when the UI language changes (structure names differ by lang)
 * - Provides `searchStructures(query)` for client-side filtering (~219 entries)
 * - Provides `structureMap` for O(1) lookup by structure ID
 * - Cache lives in component state -- the catalog rarely changes
 */
export function useStructureCatalog() {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('es') ? 'es' : 'en';

  const [catalog, setCatalog] = useState<StructureCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchStructureCatalog(lang)
      .then(data => {
        if (!cancelled) {
          setCatalog(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [lang]);

  // O(1) lookup map: structure ID -> Structure
  const structureMap = useMemo(() => {
    if (!catalog) return new Map<string, Structure>();
    return new Map(catalog.structures.map(s => [s.id, s]));
  }, [catalog]);

  // Client-side search across all structure names in the current language
  const searchStructures = useCallback(
    (query: string): Structure[] => {
      if (!catalog || !query.trim()) return [];
      const q = query.toLowerCase();
      const nameField = lang === 'es' ? 'name_es' : 'name_en';
      return catalog.structures.filter(s => s[nameField].toLowerCase().includes(q));
    },
    [catalog, lang]
  );

  return { catalog, loading, error, structureMap, searchStructures, lang };
}
