import type {
  RecipeTemperature,
  StyledRecipe,
} from "@/lib/schemas/recipe";
import type {
  CookingSession,
  CookingTimer,
} from "@/lib/cooking/session";
import type { ChefModeId } from "@/lib/chef-modes/catalog";

export type CookingRecipe = {
  id: string;
  title: string;
  servings: number | null;
  baseServings: number | null;
  equipment: string[];
  ingredients: Array<{
    id: string;
    name: string;
    quantity: number | null;
    unit: string | null;
    note: string | null;
  }>;
  steps: Array<{
    id: string;
    instruction: string;
    durationSeconds: number | null;
    startSeconds: number | null;
    temperatures: RecipeTemperature[];
  }>;
  styled: StyledRecipe | null;
};

export type CookingStep = CookingRecipe["steps"][number];

export type StyledCookingStep = StyledRecipe["steps"][number];

export type ServiceModeState = {
  chefMode: ChefModeId | null;
  session: CookingSession;
  now: number;
  alertStep: string | null;
  exitOpen: boolean;
  completed: boolean;
  step: CookingStep;
  styledStep: StyledCookingStep | null;
  timer: CookingTimer | undefined;
  timerRemainingMs: number;
  checkedCount: number;
  totalMise: number;
  adjusted: boolean;
  isLastStep: boolean;
};

export type ServiceModeActions = {
  goTo: (index: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  toggleIngredient: (ingredientId: string) => void;
  toggleEquipment: (equipment: string) => void;
  openExit: () => void;
  closeExit: () => void;
  leave: (discard: boolean) => void;
  finish: () => void;
  repeat: () => void;
  backToRecipe: () => void;
};

export type ServiceModeResult = {
  state: ServiceModeState;
  actions: ServiceModeActions;
};
