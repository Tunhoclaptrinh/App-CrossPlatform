import { useAppStore } from '../src/hooks/useAppStore';
import { configurationSchema } from '../src/services/evesense/configurationBackup';
import { DEFAULT_HOME_APPEARANCE, parseHomeAppearance } from '../src/types/appearance';

describe('home appearance', () => {
  it('fills missing and unknown stored values with defaults', () => {
    expect(parseHomeAppearance(undefined)).toEqual(DEFAULT_HOME_APPEARANCE);
    expect(parseHomeAppearance({ scene: 'volcano', mascot: 'yes', showTasks: false })).toEqual({
      ...DEFAULT_HOME_APPEARANCE,
      showTasks: false,
    });
  });

  it('merges a patch and returns to defaults with the theme reset', () => {
    useAppStore.getState().setHomeAppearance({ scene: 'moon' });
    useAppStore.getState().setHomeAppearance({ mascot: false });
    expect(useAppStore.getState().homeAppearance).toEqual({
      ...DEFAULT_HOME_APPEARANCE,
      scene: 'moon',
      mascot: false,
    });
    useAppStore.getState().resetThemeSettings();
    expect(useAppStore.getState().homeAppearance).toEqual(DEFAULT_HOME_APPEARANCE);
  });

  it('stays optional in backups made before the feature', () => {
    expect(configurationSchema.innerType().shape.homeAppearance.safeParse(undefined).success).toBe(true);
    expect(configurationSchema.innerType().shape.homeAppearance.safeParse({ scene: 'x' }).success).toBe(false);
  });
});
