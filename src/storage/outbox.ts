import { useAppStore } from '@/hooks/useAppStore';
import type { OutboxAction } from '@/api/types';
export const getAll = () => useAppStore.getState().studyRemote.outbox;
export const enqueue = async (action: OutboxAction) => {
  const state = useAppStore.getState();
  await useAppStore.setState({
    studyRemote: {
      ...state.studyRemote,
      outbox: [...state.studyRemote.outbox, action],
    },
  });
};
export const remove = async (id: string) => {
  const state = useAppStore.getState();
  await useAppStore.setState({
    studyRemote: {
      ...state.studyRemote,
      outbox: state.studyRemote.outbox.filter(item => item.id !== id),
    },
  });
};
