import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    position: 'relative',
  },
  container: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  scroll: { flex: 1 },
  staticContent: {
    flex: 1,
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});

/** Space between a floating header and the first content row at rest. */
export const FLOATING_HEADER_GAP = 12;

export const createTopPaddingStyle = (paddingTop: number) =>
  StyleSheet.create({ padding: { paddingTop } });

export const createScrimHeightStyle = (height: number) =>
  StyleSheet.create({ height: { height } });

export const createBackgroundStyle = (backgroundColor: string) =>
  StyleSheet.create({ background: { backgroundColor } });
