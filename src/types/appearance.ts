/** User-chosen look of the capture home screen. */
export const HOME_SCENES = ['peach', 'jade', 'moon', 'none'] as const;
export type HomeScene = (typeof HOME_SCENES)[number];

export interface HomeAppearance {
  scene: HomeScene;
  /** Jade rabbit mascot on the capture card. */
  mascot: boolean;
  /** Profile rail at the top of the home screen. */
  showProfiles: boolean;
  /** Quick task row above the tab bar. */
  showTasks: boolean;
  /** Rotate feature tips on the capture banner when idle. */
  tips: boolean;
  /** Quick-action handle on the right edge of Capture. */
  edgeHandle: boolean;
  /** The user's own banner photo (an app-private file); replaces the painted scene. */
  bannerUri?: string;
}

export const DEFAULT_HOME_APPEARANCE: HomeAppearance = {
  scene: 'peach',
  mascot: true,
  showProfiles: true,
  showTasks: true,
  tips: true,
  edgeHandle: true,
};

/** Fills missing or unknown values so older or edited storage stays usable. */
export const parseHomeAppearance = (value: unknown): HomeAppearance => {
  const stored = (value && typeof value === 'object' ? value : {}) as Partial<HomeAppearance>;
  const flag = (next: unknown, fallback: boolean) => (typeof next === 'boolean' ? next : fallback);
  return {
    scene: stored.scene && HOME_SCENES.includes(stored.scene) ? stored.scene : DEFAULT_HOME_APPEARANCE.scene,
    mascot: flag(stored.mascot, DEFAULT_HOME_APPEARANCE.mascot),
    showProfiles: flag(stored.showProfiles, DEFAULT_HOME_APPEARANCE.showProfiles),
    showTasks: flag(stored.showTasks, DEFAULT_HOME_APPEARANCE.showTasks),
    tips: flag(stored.tips, DEFAULT_HOME_APPEARANCE.tips),
    edgeHandle: flag(stored.edgeHandle, DEFAULT_HOME_APPEARANCE.edgeHandle),
    ...(typeof stored.bannerUri === 'string' && stored.bannerUri.startsWith('file://')
      ? { bannerUri: stored.bannerUri }
      : null),
  };
};
