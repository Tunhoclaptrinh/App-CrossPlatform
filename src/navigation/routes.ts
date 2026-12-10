export const Routes = {
  MAIN_TABS: 'MainTabs',
  EVE_SENSE_SETTINGS: 'EveSenseSettings',
  EVE_SENSE_HOME: 'EveSenseHome',
  ACTIVITY: 'Activity',
  ADVANCED_SETTINGS: 'AdvancedSettings',
  APPEARANCE_SETTINGS: 'AppearanceSettings',
  GESTURE_VOICE_SETTINGS: 'GestureVoiceSettings',
  TEMPLATE_LIBRARY: 'TemplateLibrary',
  TEMPLATE_DETAILS: 'TemplateDetails',
  QUICK_TASK_EDITOR: 'QuickTaskEditor',
  HOME: 'Home',
  DETAILS: 'Details',
  LAYOUT_LAB: 'LayoutLab',
  LOGIN: 'Login',
  REGISTER: 'Register',
  PROFILE: 'Profile',
} as const;

export type RouteNames = (typeof Routes)[keyof typeof Routes];
