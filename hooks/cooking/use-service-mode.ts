"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  getChefModeSnapshot,
  subscribeChefMode,
} from "@/lib/chef-modes/preference";
import {
  advanceTimers,
  clearSession,
  createSession,
  goToStep,
  loadSession,
  pauseTimer,
  remainingMs,
  resetTimer,
  saveSession,
  startTimer,
  toggleEquipment,
  toggleIngredient,
  type CookingSession,
} from "@/lib/cooking/session";
import type {
  CookingRecipe,
  ServiceModeResult,
} from "@/types/service-mode";

function playBeep(): void {
  try {
    const AudioContextClass =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) {
      return;
    }

    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = 880;
    gain.gain.value = 0.08;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.4);
  } catch {
    // El aviso visual sigue funcionando sin audio.
  }
}

export function useServiceMode(recipe: CookingRecipe): ServiceModeResult {
  const chefMode = useSyncExternalStore(
    subscribeChefMode,
    getChefModeSnapshot,
    () => null,
  );
  const router = useRouter();
  const [session, setSession] = useState<CookingSession>(
    () => loadSession(recipe) ?? createSession(recipe),
  );
  const [now, setNow] = useState(() => Date.now());
  const [alertStep, setAlertStep] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [completed, setCompleted] = useState(false);
  const sessionRef = useRef(session);

  const update = useCallback((next: CookingSession) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const tick = useCallback(() => {
    const current = Date.now();
    setNow(current);

    const { session: next, finished } = advanceTimers(
      sessionRef.current,
      current,
    );

    if (finished.length > 0) {
      setAlertStep(finished[0]);
      playBeep();
    }

    if (next !== sessionRef.current) {
      update(next);
    }
  }, [update]);

  useEffect(() => {
    const interval = window.setInterval(tick, 1000);
    const onFocus = () => tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tick]);

  useEffect(() => {
    history.pushState(null, "", window.location.href);

    const onPop = () => {
      history.pushState(null, "", window.location.href);
      setExitOpen(true);
    };

    window.addEventListener("popstate", onPop);

    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const step = recipe.steps[session.stepIndex];
  const styledStep =
    chefMode === "bear" && recipe.styled
      ? (recipe.styled.steps[session.stepIndex] ?? null)
      : null;
  const timer = session.timers[step.id];
  const checkedCount =
    session.checkedIngredients.length + session.checkedEquipment.length;
  const totalMise = recipe.ingredients.length + recipe.equipment.length;
  const adjusted =
    recipe.servings !== null &&
    recipe.baseServings !== null &&
    recipe.servings !== recipe.baseServings;
  const isLastStep = session.stepIndex === recipe.steps.length - 1;

  function goTo(index: number) {
    setAlertStep(null);
    update(goToStep(sessionRef.current, index));
  }

  function start() {
    if (!timer) {
      return;
    }

    setAlertStep(null);
    update(startTimer(sessionRef.current, step.id));
  }

  function pause() {
    update(pauseTimer(sessionRef.current, step.id));
  }

  function reset() {
    setAlertStep(null);
    update(resetTimer(sessionRef.current, step.id));
  }

  function leave(discard: boolean) {
    if (discard) {
      clearSession(recipe.id);
    }

    router.push(`/recipes/${recipe.id}`);
  }

  function finish() {
    setCompleted(true);
  }

  function repeat() {
    clearSession(recipe.id);
    update(createSession(recipe));
    setCompleted(false);
    setAlertStep(null);
  }

  function backToRecipe() {
    clearSession(recipe.id);
    router.push(`/recipes/${recipe.id}`);
  }

  return {
    state: {
      chefMode,
      session,
      now,
      alertStep,
      exitOpen,
      completed,
      step,
      styledStep,
      timer,
      timerRemainingMs: timer ? remainingMs(timer, now) : 0,
      checkedCount,
      totalMise,
      adjusted,
      isLastStep,
    },
    actions: {
      goTo,
      startTimer: start,
      pauseTimer: pause,
      resetTimer: reset,
      toggleIngredient: (ingredientId) =>
        update(toggleIngredient(sessionRef.current, ingredientId)),
      toggleEquipment: (equipment) =>
        update(toggleEquipment(sessionRef.current, equipment)),
      openExit: () => setExitOpen(true),
      closeExit: () => setExitOpen(false),
      leave,
      finish,
      repeat,
      backToRecipe,
    },
  };
}
