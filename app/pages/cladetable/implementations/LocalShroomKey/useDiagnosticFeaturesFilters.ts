import { useCallback, useState } from 'react';
import type { MorphologyTag } from './utils/data-synthesis';

const useDiagnosticFeaturesFilters = () => {
  const [toggles, setToggles] = useState<Record<MorphologyTag, boolean>>({});

  const handleToggle = useCallback((tag: MorphologyTag) => {
    setToggles(prev => ({ ...prev, [tag]: !prev[tag] }));
  }, []);

  return { toggles, handleToggle };
};

export default useDiagnosticFeaturesFilters;
