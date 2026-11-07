import type {
  PersistedPairing,
  PriceBand,
  RecommendedStyle,
  Retailer,
} from "@/lib/pairings/schema";

export type PairingTab = "drinks" | "sides" | "desserts";

export type StoreFilter = Retailer | "any";

export type PairingStatus = "idle" | "loading" | "error";

export type PairingUiState = {
  pairing: PersistedPairing | null;
  recommendation: PersistedPairing["recommendations"] | null;
  tab: PairingTab;
  store: StoreFilter;
  hideAlcohol: boolean;
  selectedBand: PriceBand | null;
  status: PairingStatus;
  errorCode: string | null;
  hasKey: boolean;
  mainStyles: RecommendedStyle[];
  extraAlcoholFree: RecommendedStyle[];
  allVisibleStyles: RecommendedStyle[];
  retailers: Set<Retailer>;
  hasAlcohol: boolean;
  availableBands: PriceBand[];
  effectiveBand: PriceBand | null;
  showNoKey: boolean;
};

export type PairingUiActions = {
  generate: () => Promise<void>;
  setTab: (tab: PairingTab) => void;
  setStore: (store: StoreFilter) => void;
  toggleHideAlcohol: () => void;
  selectBand: (band: PriceBand | null) => void;
};

export type PairingUiResult = {
  state: PairingUiState;
  actions: PairingUiActions;
};
