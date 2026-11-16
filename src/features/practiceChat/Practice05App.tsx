import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AppScreenLayout, AppButton, AppText } from '@/components';
import { useAppStore } from '@/hooks/useAppStore';
import { useThemeMode } from '@/hooks/useThemeMode';
import { useFirebaseSession } from '@/hooks/useFirebaseSession';
import {
  createChatRuntime,
  ChatRuntimeProvider,
  type ChatRuntime,
} from './runtime';
import { chatConfigSchema } from './config';
import type { ChatRootParams } from './types';
import { SetupScreen } from '@/screens/Chat/SetupScreen';
import {
  ChatAuthScreen,
  CompleteProfileScreen,
} from '@/screens/Chat/AuthScreen';
import { ChatTabs } from './ChatTabs';
import { ConversationScreen } from '@/screens/Chat/ConversationScreen';
import { useChatData } from './useChatData';

const Stack = createNativeStackNavigator<ChatRootParams>();
const subscribeHydration = (callback: () => void) =>
  useAppStore.persist.onFinishHydration(callback);
const hydrated = () => useAppStore.persist.hasHydrated();

function SessionNavigator({
  runtime,
  onRetry,
}: {
  runtime: ChatRuntime;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const [error, setError] = useState('');
  const user = useAppStore(state => state.user);
  const status = useFirebaseSession(runtime.client, () =>
    setError(t('practiceChat.connectionError')),
  );
  const authenticated = status === 'authenticated';
  useChatData(
    runtime,
    user?.id,
    authenticated && user?.profileComplete === true,
  );
  useEffect(() => {
    if (status !== 'restoring') return;
    const timer = setTimeout(
      () => setError(t('practiceChat.connectionError')),
      15000,
    );
    return () => clearTimeout(timer);
  }, [status, t]);
  useEffect(() => {
    if (!authenticated || !user?.id) return;
    const stop = runtime.startPresence(() =>
      setError(t('practiceChat.connectionError')),
    );
    return () => {
      stop().catch(() => setError(t('practiceChat.connectionError')));
    };
  }, [runtime, authenticated, user?.id, t]);
  if (status === 'idle' || status === 'restoring' || status === 'error')
    return (
      <AppScreenLayout
        header={{ title: t('practiceChat.title') }}
        surface="solid"
      >
        {error ? (
          <>
            <AppText accessibilityRole="alert">{error}</AppText>
            <AppButton title={t('common.retry')} onPress={onRetry} />
            <AppButton
              title={t('practiceChat.changeProject')}
              variant="outline"
              onPress={async () => {
                try {
                  await runtime.signOut();
                  useAppStore.getState().setChatFirebaseConfig(null);
                } catch {
                  setError(t('practiceChat.connectionError'));
                }
              }}
            />
          </>
        ) : (
          <ActivityIndicator color={theme.primary} />
        )}
      </AppScreenLayout>
    );
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      key={authenticated ? 'private' : 'public'}
    >
      {authenticated ? (
        user?.profileComplete ? (
          <>
            <Stack.Screen name="ChatTabs" component={ChatTabs} />
            <Stack.Screen name="Conversation" component={ConversationScreen} />
          </>
        ) : (
          <Stack.Screen
            name="CompleteProfile"
            component={CompleteProfileScreen}
          />
        )
      ) : (
        <>
          <Stack.Screen name="Login" component={ChatAuthScreen} />
          <Stack.Screen name="Register" component={ChatAuthScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export function Practice05App() {
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    hydrated,
    () => false,
  );
  const config = useAppStore(state => state.chatFirebaseConfig);
  const [runtime, setRuntime] = useState<ChatRuntime | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const cleanup = useRef<Promise<void>>(Promise.resolve());
  const { t } = useTranslation();
  const validConfig = useMemo(
    () => chatConfigSchema.safeParse(config),
    [config],
  );
  useEffect(() => {
    if (!isHydrated || !config || !validConfig.success) return;
    let resource: ChatRuntime | undefined;
    let cancelled = false;
    cleanup.current.then(() => {
      if (cancelled) return;
      try {
        resource = createChatRuntime(validConfig.data);
        setRuntime(resource);
        setError('');
      } catch {
        setError('invalid');
      }
    });
    return () => {
      cancelled = true;
      setRuntime(null);
      cleanup.current = cleanup.current
        .then(async () => {
          if (resource) await resource.dispose();
        })
        .catch(() => console.warn('Chat runtime cleanup failed'));
    };
  }, [isHydrated, config, validConfig]);
  if (!isHydrated)
    return (
      <AppScreenLayout header={{ title: t('practiceChat.title') }}>
        <ActivityIndicator />
      </AppScreenLayout>
    );
  if (!config || !validConfig.success || error)
    return (
      <SetupScreen
        error={error ? t('practiceChat.invalidConfig') : undefined}
      />
    );
  if (!runtime)
    return (
      <AppScreenLayout header={{ title: t('practiceChat.title') }}>
        <ActivityIndicator />
      </AppScreenLayout>
    );
  return (
    <ChatRuntimeProvider runtime={runtime}>
      <SessionNavigator
        key={attempt}
        runtime={runtime}
        onRetry={() => setAttempt(value => value + 1)}
      />
    </ChatRuntimeProvider>
  );
}
