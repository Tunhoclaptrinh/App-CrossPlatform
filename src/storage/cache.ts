import { useAppStore } from '@/hooks/useAppStore';
export const getCache = (key: string) =>
  useAppStore.getState().studyRemote.cache[key] ?? null;
export const setCache = async (key: string, data: unknown) => {
  const state = useAppStore.getState();
  await useAppStore.setState({
    studyRemote: {
      ...state.studyRemote,
      cache: {
        ...state.studyRemote.cache,
        [key]: { data, savedAt: new Date().toISOString() },
      },
    },
  });
};
