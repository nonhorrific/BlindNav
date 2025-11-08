import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';

import { defaultFloorPlans, FloorPlan } from '@/data/floor-plans';

type FloorPlanContextValue = {
  floorPlans: FloorPlan[];
  addFloorPlan: (plan: FloorPlan) => void;
  replaceAll: (plans: FloorPlan[]) => void;
};

const FloorPlanContext = createContext<FloorPlanContextValue | undefined>(undefined);

type ProviderProps = {
  children: ReactNode;
};

export const FloorPlanProvider: React.FC<ProviderProps> = ({ children }) => {
  const [plans, setPlans] = useState<FloorPlan[]>(defaultFloorPlans);

  const addFloorPlan = (plan: FloorPlan) => {
    setPlans((previous) => {
      const filtered = previous.filter((existing) => existing.id !== plan.id);
      return [...filtered, plan];
    });
  };

  const replaceAll = (newPlans: FloorPlan[]) => {
    setPlans(newPlans);
  };

  const value = useMemo(
    () => ({
      floorPlans: plans,
      addFloorPlan,
      replaceAll,
    }),
    [plans],
  );

  return <FloorPlanContext.Provider value={value}>{children}</FloorPlanContext.Provider>;
};

export const useFloorPlans = (): FloorPlanContextValue => {
  const context = useContext(FloorPlanContext);
  if (!context) {
    throw new Error('useFloorPlans must be used within a FloorPlanProvider');
  }
  return context;
};

