export const CHEF_MODE_IDS = ["bear"] as const;
export type ChefModeId = (typeof CHEF_MODE_IDS)[number];

export const CHEF_CHARACTER_IDS = [
  "sydney",
  "carmy",
  "richie",
  "marcus",
] as const;
export type ChefCharacterId = (typeof CHEF_CHARACTER_IDS)[number];

export type ChefDifficulty = "easy" | "medium" | "hard";

export function isChefDifficulty(value: string): value is ChefDifficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

export type ChefCharacter = {
  id: ChefCharacterId;
  /** Clave de traducción del nombre visible. */
  nameKey: string;
  /** Clave de traducción del rol en la cocina. */
  roleKey: string;
};

export type ChefMode = {
  id: ChefModeId;
  nameKey: string;
  descriptionKey: string;
  characters: readonly ChefCharacter[];
  /** Clave de traducción de la dificultad temática por nivel real. */
  difficultyKeys: Record<ChefDifficulty, string>;
};

export const CHEF_MODES: Record<ChefModeId, ChefMode> = {
  bear: {
    id: "bear",
    nameKey: "bearName",
    descriptionKey: "bearDescription",
    characters: [
      {
        id: "sydney",
        nameKey: "characters.sydney",
        roleKey: "roles.sydney",
      },
      {
        id: "carmy",
        nameKey: "characters.carmy",
        roleKey: "roles.carmy",
      },
      {
        id: "richie",
        nameKey: "characters.richie",
        roleKey: "roles.richie",
      },
      {
        id: "marcus",
        nameKey: "characters.marcus",
        roleKey: "roles.marcus",
      },
    ],
    difficultyKeys: {
      easy: "difficulty.easy",
      medium: "difficulty.medium",
      hard: "difficulty.hard",
    },
  },
};

export function isChefMode(value: unknown): value is ChefModeId {
  return (
    typeof value === "string" &&
    (CHEF_MODE_IDS as readonly string[]).includes(value)
  );
}

export function isChefCharacter(value: unknown): value is ChefCharacterId {
  return (
    typeof value === "string" &&
    (CHEF_CHARACTER_IDS as readonly string[]).includes(value)
  );
}

export function getChefMode(id: ChefModeId): ChefMode {
  return CHEF_MODES[id];
}

export function getChefCharacter(
  mode: ChefModeId,
  character: unknown,
): ChefCharacter | null {
  if (!isChefCharacter(character)) {
    return null;
  }

  return (
    CHEF_MODES[mode].characters.find((item) => item.id === character) ?? null
  );
}

export function chefDifficultyKey(
  mode: ChefModeId,
  difficulty: ChefDifficulty,
): string {
  return CHEF_MODES[mode].difficultyKeys[difficulty];
}
