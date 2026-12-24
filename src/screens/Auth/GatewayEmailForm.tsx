import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppCard, AppInput, AppText } from '@/components';
import { Palette } from '@/constants/colors';
import { BorderRadius, HitSlop } from '@/constants/theme';
import { finishGatewayEmailLogin, gatewayAccountBase, gatewayEmailKey, logoutGatewayAccount } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount } from '@/services/evesense/gatewayAccount';
import { getNativeCrypto } from '@/services/security/nativeCrypto';
import { useToast } from '@/components/common/AppToast';
import { EmailAuthError, passwordAccount, sendPasswordReset, sendVerification } from './firebaseEmail';
import { GoogleGatewaySignIn } from './GoogleGatewaySignIn';
import type { AuthSurfaceTokens, createAuthStyles } from './styles';

const eveSenseLogo = require('../../../ios/ReactNative/Images.xcassets/AppIcon.appiconset/icon-180.png');

type Props = {
  base: string;
  styles: ReturnType<typeof createAuthStyles>;
  surface: AuthSurfaceTokens;
  onSuccess: (account: GatewayAccount) => void | Promise<void>;
};

export function GatewayEmailForm({ base, styles, surface, onSuccess }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const label = (key: string) => t(`evesense.gatewayLogin.${key}`);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loadingRemembered, setLoadingRemembered] = useState(true);
  const [forgetting, setForgetting] = useState(false);
  const [message, setMessage] = useState('');
  const [action, setAction] = useState<'submit' | 'resend' | 'reset' | null>(null);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const autofilledEmail = useRef<string | null>(null);
  const vault = getNativeCrypto();
  const vaultKey = `auth.gateway.password.${gatewayAccountBase(base)}`;
  const signup = mode === 'signup';
  const busy = action !== null || loadingRemembered || forgetting;
  const fieldProps = {
    variant: 'filled',
    contrast: 'normal',
    size: 'md',
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    borderColor: surface.inputBorder,
    backgroundColor: surface.inputBackground,
    containerStyle: styles.gatewayAuthField,
    editable: !busy,
  } as const;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingRemembered(true);
    setRememberMe(false);
    autofilledEmail.current = null;
    setEmail('');
    setPassword('');
    async function load() {
      try {
        const value = await vault?.vaultGet(vaultKey);
        if (!active || !value) return;
        const saved = JSON.parse(value);
        if (typeof saved?.email === 'string' && typeof saved?.password === 'string' && saved.password) {
          autofilledEmail.current = saved.email;
          setEmail(saved.email);
          setPassword(saved.password);
          setRememberMe(true);
        }
      } catch {
        // Secure storage may be unavailable after a device restore.
      } finally {
        if (active) setLoadingRemembered(false);
      }
    }
    load();
    return () => { active = false; };
  }, [vault, vaultKey]);

  async function toggleRemember() {
    if (!vault || busy || inFlight.current) return;
    if (!rememberMe) {
      setRememberMe(true);
      return;
    }
    inFlight.current = true;
    setForgetting(true);
    try {
      if (!await vault.vaultDelete(vaultKey)) throw new Error();
      if (mounted.current) setRememberMe(false);
    } catch {
      if (mounted.current) setMessage('rememberUnavailable');
    } finally {
      inFlight.current = false;
      if (mounted.current) setForgetting(false);
    }
  }

  function changeMode(next: typeof mode) {
    if (mode === next || busy || inFlight.current) return;
    setMode(next);
    setMessage('');
    autofilledEmail.current = null;
    setPassword('');
    setConfirmation('');
    if (!rememberMe) setEmail('');
  }

  async function run(intent: NonNullable<typeof action>) {
    if (busy || inFlight.current) return;
    const gmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(gmail)) { setMessage('gmailRequired'); return; }
    if (intent !== 'reset' && !password) { setMessage('passwordRequired'); return; }
    const registering = signup && intent === 'submit';
    if (registering && password.length < 8) { setMessage('weakPassword'); return; }
    if (registering && password !== confirmation) { setMessage('passwordMismatch'); return; }

    inFlight.current = true;
    setAction(intent);
    setMessage('');
    const show = (status: string) => { if (mounted.current) setMessage(status); };
    try {
      const apiKey = await gatewayEmailKey(base);
      if (!apiKey) { show('emailNotConfigured'); return; }
      if (intent === 'reset') {
        await sendPasswordReset(apiKey, gmail);
        show('resetSent');
        return;
      }
      const idToken = await passwordAccount(apiKey, gmail, password, registering);
      if (registering || intent === 'resend') {
        if (registering && mounted.current) {
          setMode('signin');
          setPassword('');
          setConfirmation('');
        }
        try {
          await sendVerification(apiKey, idToken);
          show('verificationSent');
        } catch {
          show('verificationSendFailed');
        }
        return;
      }
      const result = await finishGatewayEmailLogin(base, idToken);
      if (typeof result === 'string') show(result === 'verifyEmail' ? result : 'emailUnavailable');
      else {
        if (mounted.current && rememberMe && vault) {
          try {
            if (!await vault.vaultSet(vaultKey, JSON.stringify({ email: gmail, password }))) throw new Error();
          } catch {
            if (mounted.current) toast.error(label('rememberUnavailable'));
          }
        }
        if (mounted.current) await onSuccess(result);
        else await logoutGatewayAccount(result).catch(() => undefined);
      }
    } catch (error) {
      show(error instanceof EmailAuthError ? error.message : 'emailUnavailable');
    } finally {
      inFlight.current = false;
      if (mounted.current) setAction(null);
    }
  }

  return <>
    <View style={styles.heroSection}>
      <View style={styles.gatewayLogoFrame}>
        <Image source={eveSenseLogo} style={styles.gatewayAuthLogo} accessible accessibilityLabel="EveSense" />
      </View>
      <AppText style={styles.heroTitle}>{label(signup ? 'createTitle' : 'welcomeTitle')}</AppText>
      <AppText style={styles.gatewayHeroSubtitle}>{label(signup ? 'createSubtitle' : 'welcomeSubtitle')}</AppText>
    </View>
    <View style={styles.gatewayTabTrack} accessibilityRole="tablist">
      {(['signin', 'signup'] as const).map(tab => <Pressable key={tab} accessibilityRole="tab"
        accessibilityLabel={label(tab)} accessibilityState={{ selected: tab === mode, disabled: busy }} disabled={busy}
        testID={`gateway-auth-tab-${tab}`}
        style={[styles.tabPillBtn, tab === mode && styles.gatewayAuthTabActive]} onPress={() => changeMode(tab)}>
        <AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}
          style={[styles.tabPillText, styles.gatewayAuthTabText, tab === mode && styles.gatewayAuthTabTextActive]}>
          {label(tab)}
        </AppText>
      </Pressable>)}
    </View>
    <AppCard
      variant="outlined"
      shadow="none"
      borderRadius={BorderRadius.lg}
      borderWidth={1}
      borderColor={surface.cardBorder}
      backgroundColor={surface.cardBackground}
      style={styles.gatewayFormCard}
    >
      <AppInput {...fieldProps} label={label('email')} placeholder="ban@gmail.com" value={email} onChangeText={value => {
        if (autofilledEmail.current && value.trim().toLowerCase() !== autofilledEmail.current) {
          autofilledEmail.current = null;
          setPassword('');
        }
        setEmail(value);
      }}
        maxLength={254} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <AppInput {...fieldProps} label={label('password')} placeholder={label('passwordPlaceholder')}
        value={password} onChangeText={value => {
          autofilledEmail.current = null;
          setPassword(value);
        }}
        isPassword autoCapitalize="none" autoComplete={signup ? 'new-password' : 'current-password'} />
      {signup ? <AppInput {...fieldProps} label={label('confirmation')} placeholder={label('passwordPlaceholder')}
        value={confirmation} onChangeText={setConfirmation}
        isPassword autoCapitalize="none" autoComplete="new-password" /> :
        <View style={styles.rememberRow}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={label('rememberMe')}
            accessibilityState={{ checked: rememberMe, disabled: busy || !vault }}
            disabled={busy || !vault}
            hitSlop={HitSlop.xs}
            testID="gateway-auth-remember"
            style={styles.rememberLeft}
            onPress={toggleRemember}
          >
            <View style={[styles.checkboxBase, rememberMe ? styles.checkboxActive : styles.checkboxInactive]}>
              {rememberMe && <Check size={12} color={Palette.white} strokeWidth={3} />}
            </View>
            <AppText style={styles.rememberText}>{label('rememberMe')}</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label('forgotPassword')}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            hitSlop={HitSlop.xs}
            testID="gateway-auth-forgot"
            style={styles.gatewayAuthForgot}
            onPress={() => run('reset')}
          >
            <AppText style={styles.forgotText}>{label('forgotPassword')}</AppText>
          </Pressable>
        </View>}
      <AppButton title={label(signup ? 'createAccount' : 'signin')} size="lg" borderRadius={BorderRadius.pill}
        disabled={busy} loading={action === 'submit'} onPress={() => run('submit')} />
      {!!message && <AppText style={styles.gatewayAuthMessage} accessibilityLiveRegion="polite">{label(message)}</AppText>}
      {!signup && ['verifyEmail', 'verificationSendFailed', 'verificationSent'].includes(message) &&
        <AppButton title={label('resendVerification')} variant="outline" borderRadius={BorderRadius.pill}
          borderWidth={1} borderColor={surface.inputBorder} disabled={busy} onPress={() => run('resend')} />}
      {!signup && <>
        <AppText style={styles.authDivider} variant="caption">{label('or')}</AppText>
        <GoogleGatewaySignIn
          base={base}
          disabled={busy}
          testID="google-account-sign-in"
          buttonStyle={styles.gatewayGoogleBtn}
          buttonTextStyle={styles.gatewayGoogleBtnText}
          onSuccess={onSuccess}
        />
      </>}
    </AppCard>
    <View style={styles.switchModeRow}>
      <AppText style={styles.switchModePrompt}>{label(signup ? 'hasAccount' : 'noAccount')}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label(signup ? 'switchToSignin' : 'switchToSignup')}
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        hitSlop={HitSlop.xs}
        testID="gateway-auth-switch-mode"
        onPress={() => changeMode(signup ? 'signin' : 'signup')}
      >
        <AppText style={styles.switchModeAction}>{label(signup ? 'switchToSignin' : 'switchToSignup')}</AppText>
      </Pressable>
    </View>
  </>;
}
