import { create } from 'zustand';
import type { EngineState, ExteriorColorId, InteriorColorId, WheelStyleId } from '../types';

interface ConfiguratorState {
  selectedExterior: ExteriorColorId;
  selectedInterior: InteriorColorId;
  selectedWheels: WheelStyleId;
  headlightsOn: boolean;
  doorsOpen: boolean;
  soundEnabled: boolean;
  engineState: EngineState;
  setExterior: (color: ExteriorColorId) => void;
  setInterior: (color: InteriorColorId) => void;
  setWheels: (style: WheelStyleId) => void;
  toggleHeadlights: () => void;
  toggleDoors: () => void;
  toggleSound: () => void;
  setEngineState: (engineState: EngineState) => void;
}

export const useConfiguratorStore = create<ConfiguratorState>((set) => ({
  selectedExterior: 'midnight-black',
  selectedInterior: 'tan-leather',
  selectedWheels: 'classic-chrome',
  headlightsOn: false,
  doorsOpen: false,
  soundEnabled: true,
  engineState: 'off',
  setExterior: (selectedExterior) => set({ selectedExterior }),
  setInterior: (selectedInterior) => set({ selectedInterior }),
  setWheels: (selectedWheels) => set({ selectedWheels }),
  toggleHeadlights: () => set((state) => ({ headlightsOn: !state.headlightsOn })),
  toggleDoors: () => set((state) => ({ doorsOpen: !state.doorsOpen })),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
  setEngineState: (engineState) => set({ engineState }),
}));
