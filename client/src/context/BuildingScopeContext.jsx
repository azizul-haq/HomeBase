import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '@/api/axios';
import { useAuth } from '@/context/AuthContext';

const STORAGE_KEY = 'hb-selected-building-id';

const NEUTRAL_BUILDING_STYLE = {
  pill: 'bg-slate-100 text-slate-700 border-slate-200',
  avatar: 'bg-slate-100 text-slate-700 border border-slate-200',
  dot: 'bg-slate-500',
};

export function getBuildingMonogram(name) {
  const clean = String(name || '').trim();
  if (!clean) return 'BL';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getBuildingBadgeStyle(buildingOrId, nameFallback) {
  const name =
    typeof buildingOrId === 'object' && buildingOrId !== null
      ? buildingOrId.name || nameFallback
      : nameFallback;
  return {
    monogram: getBuildingMonogram(name),
    ...NEUTRAL_BUILDING_STYLE,
  };
}

const BuildingScopeContext = createContext({
  buildings: [],
  loadingBuildings: false,
  selectedBuildingId: 'ALL',
  setSelectedBuildingId: () => {},
  activeBuilding: null,
  canUseBuildingScope: false,
  refreshBuildings: () => {},
});

export function BuildingScopeProvider({ children }) {
  const { user, hasPermission } = useAuth();

  const canUseBuildingScope = Boolean(
    user &&
      (user.role === 'OWNER' ||
        (user.role === 'MANAGER' &&
          (hasPermission('building.manage') ||
            hasPermission('unit.manage') ||
            hasPermission('report.view'))))
  );

  const [buildings, setBuildings] = useState([]);
  const [loadingBuildings, setLoadingBuildings] = useState(false);
  const [selectedBuildingId, setSelectedBuildingIdState] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) || 'ALL';
    } catch {
      return 'ALL';
    }
  });

  const setSelectedBuildingId = useCallback((nextId) => {
    const normalized = nextId ? String(nextId) : 'ALL';
    setSelectedBuildingIdState(normalized);
    try {
      if (normalized === 'ALL') {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchBuildings = useCallback(async () => {
    if (!canUseBuildingScope) {
      setBuildings([]);
      return;
    }
    setLoadingBuildings(true);
    try {
      const res = await api.get('/buildings?limit=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setBuildings(list);
    } catch {
      // Keep non-blocking
    } finally {
      setLoadingBuildings(false);
    }
  }, [canUseBuildingScope]);

  useEffect(() => {
    if (!user || !canUseBuildingScope) {
      setBuildings([]);
      setSelectedBuildingId('ALL');
      return;
    }
    fetchBuildings();
  }, [user?.id, canUseBuildingScope, fetchBuildings, setSelectedBuildingId]);

  // Reset if stored building ID no longer exists in workspace
  useEffect(() => {
    if (
      selectedBuildingId !== 'ALL' &&
      buildings.length > 0 &&
      !buildings.some((b) => String(b.id) === String(selectedBuildingId))
    ) {
      setSelectedBuildingId('ALL');
    }
  }, [buildings, selectedBuildingId, setSelectedBuildingId]);

  const activeBuilding = useMemo(() => {
    if (selectedBuildingId === 'ALL') return null;
    return buildings.find((b) => String(b.id) === String(selectedBuildingId)) || null;
  }, [buildings, selectedBuildingId]);

  const value = useMemo(
    () => ({
      buildings,
      loadingBuildings,
      selectedBuildingId,
      setSelectedBuildingId,
      activeBuilding,
      canUseBuildingScope,
      refreshBuildings: fetchBuildings,
    }),
    [
      buildings,
      loadingBuildings,
      selectedBuildingId,
      setSelectedBuildingId,
      activeBuilding,
      canUseBuildingScope,
      fetchBuildings,
    ]
  );

  return (
    <BuildingScopeContext.Provider value={value}>
      {children}
    </BuildingScopeContext.Provider>
  );
}

export function useBuildingScope() {
  return useContext(BuildingScopeContext);
}
