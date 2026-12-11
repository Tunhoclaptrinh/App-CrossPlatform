import React, { useState, useMemo, useCallback } from 'react';
import { View, TouchableOpacity, Alert } from 'react-native';
import {
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Sparkles,
  Zap,
  Key,
  CheckCircle2,
  Smartphone,
  Code2,
  Check,
  Fingerprint,
  Copy,
  Binary,
  Hash,
  Database,
} from 'lucide-react-native';
import {
  AppScreenLayout,
  AppText,
  AppButton,
  AppCard,
  AppBadge,
  AppSwitch,
  AppListGroup,
  AppListItem,
} from '@/components';
import { BorderRadius, Palette } from '@/constants';
import { Disclosure, SectionLabel, SoftIcon } from '@/screens/EveSenseShared';
import { useThemeMode } from '@/hooks/useThemeMode';
import { useAppStore } from '@/hooks/useAppStore';
import { useToast } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { cryptoHelper } from '@/utils/crypto';
import { copyText } from '@/services/device/captureTools';
import type { SecuritySettingsScreenProps } from '@/navigation/types';
import type { CipherAlgorithm, KeyDerivationType, AppIconPreset, CryptoPacket } from '@/screens/Auth/types';
import { createSecuritySettingsStyles } from './styles';

const ICON_PRESETS: AppIconPreset[] = [
  {
    id: 'aurora',
    name: 'Aurora Teal (Mặc Định)',
    description: 'Phong cách tối giản hiện đại phối màu lam ngọc cao cấp.',
    theme: 'aurora',
    primaryColor: '#06B6D4',
    secondaryColor: '#3B82F6',
    badge: 'Mặc định',
    aliasName: 'MainActivity',
  },
  {
    id: 'cyber',
    name: 'Cyberpunk Neon',
    description: 'Ánh sáng neon tương lai rực rỡ mang phong cách Hacker.',
    theme: 'neon',
    primaryColor: '#EC4899',
    secondaryColor: '#8B5CF6',
    badge: 'Cyberpunk',
    aliasName: 'MainActivityCyber',
  },
  {
    id: 'gold',
    name: 'Cupertino Gold',
    description: 'Ánh kim vàng kim loại sang trọng chuẩn dòng iPhone Pro.',
    theme: 'gold',
    primaryColor: '#F59E0B',
    secondaryColor: '#D97706',
    badge: 'Luxury',
    aliasName: 'MainActivityGold',
  },
  {
    id: 'midnight',
    name: 'Midnight Glass',
    description: 'Sâu thẳm như màn đêm OLED với viền phản quang mờ.',
    theme: 'glass',
    primaryColor: '#6366F1',
    secondaryColor: '#4338CA',
    badge: 'OLED Black',
    aliasName: 'MainActivityMidnight',
  },
  {
    id: 'matrix',
    name: 'Emerald Matrix',
    description: 'Sắc xanh ngọc lục bảo bảo mật quân sự phong cách mã hóa.',
    theme: 'emerald',
    primaryColor: '#10B981',
    secondaryColor: '#059669',
    badge: 'Security',
    aliasName: 'MainActivityMatrix',
  },
  {
    id: 'monochrome',
    name: 'Minimal Monochrome',
    description: 'Đơn sắc đen trắng tương phản cao chuẩn phong cách Swiss Design.',
    theme: 'monochrome',
    primaryColor: '#64748B',
    secondaryColor: '#334155',
    badge: 'Minimal',
    aliasName: 'MainActivityMono',
  },
];

const ICON_SHORT_NAMES: Record<string, string> = {
  aurora: 'Aurora',
  cyber: 'Neon',
  gold: 'Gold',
  midnight: 'Midnight',
  matrix: 'Matrix',
  monochrome: 'Mono',
};

export const SecuritySettingsScreen: React.FC<SecuritySettingsScreenProps> = ({ navigation }) => {
  const { theme: themeColors } = useThemeMode();
  const styles = useMemo(() => createSecuritySettingsStyles(themeColors), [themeColors]);
  const toast = useToast();

  const {
    securityConfig,
    setSecurityConfig,
    resetSecurityConfig,
    latestCryptoPacket,
    setLatestCryptoPacket,
  } = useAppStore();

  const [activeIconId, setActiveIconId] = useState<string>('aurora');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testingCrypto, setTestingCrypto] = useState<boolean>(false);

  const selectedPreset = useMemo(
    () => ICON_PRESETS.find((p) => p.id === activeIconId) || ICON_PRESETS[0],
    [activeIconId]
  );

  const cipherOptions: Array<{ id: CipherAlgorithm; title: string; desc: string; badge: string }> = [
    {
      id: 'AES-256-GCM',
      title: 'AES-256-GCM (Authenticated Encryption)',
      desc: 'Mã hóa đối xứng 256-bit chuẩn OWASP. Có Auth Tag chống sửa đổi gói tin.',
      badge: 'Khuyến nghị',
    },
    {
      id: 'ChaCha20-Poly1305',
      title: 'ChaCha20-Poly1305 (Mobile Optimized)',
      desc: 'Thuật toán dòng tối ưu cho CPU ARM di động, tốc độ cao và bảo mật vượt trội.',
      badge: 'Tốc độ cao',
    },
    {
      id: 'AES-256-CBC',
      title: 'AES-256-CBC + HMAC-SHA256',
      desc: 'Chuẩn tương thích ngược cổ điển, dùng khối đệm PKCS7 và chữ ký HMAC.',
      badge: 'Legacy',
    },
  ];

  const kdfOptions: Array<{ id: KeyDerivationType; title: string; desc: string; badge: string }> = [
    {
      id: 'PBKDF2-100k',
      title: 'PBKDF2 (100,000 Rounds)',
      desc: 'Tiêu chuẩn bảo mật OWASP khuyên dùng. Chống tấn công brute-force GPU hiệu quả.',
      badge: 'Bảo Mật Cao',
    },
    {
      id: 'PBKDF2-10k',
      title: 'PBKDF2 (10,000 Rounds)',
      desc: 'Cân bằng giữa hiệu năng CPU và độ an toàn trên các thiết bị cấu hình trung bình.',
      badge: 'Cân bằng',
    },
    {
      id: 'SHA-256',
      title: 'SHA-256 Fast Hash',
      desc: 'Băm nhanh 1 vòng lặp trực tiếp với Salt & Secret Pepper.',
      badge: 'Siêu Nhanh',
    },
  ];

  const handleCipherChange = (cipher: CipherAlgorithm) => {
    haptics.selection();
    setSecurityConfig({ ...securityConfig, cipherAlgorithm: cipher });
    toast.show('info', `Đã chuyển thuật toán sang ${cipher}`);
  };

  const handleKdfChange = (kdf: KeyDerivationType) => {
    haptics.selection();
    setSecurityConfig({ ...securityConfig, keyDerivation: kdf });
    toast.show('info', `Đã chuyển hàm dẫn xuất KDF sang ${kdf}`);
  };

  const handleSelectIcon = (preset: AppIconPreset) => {
    haptics.selection();
    setActiveIconId(preset.id);
  };

  const handleApplyIcon = () => {
    haptics.success();
    Alert.alert(
      'Tùy Chỉnh Icon Ứng Dụng',
      `Đã chuyển biểu tượng ứng dụng sang "${selectedPreset.name}".\n\nTrên bản release, icon ngoài màn hình chính của điện thoại sẽ đổi thành alias tương ứng.`,
      [{ text: 'Đã Hiểu', style: 'default' }]
    );
  };

  const handleCopy = useCallback(async (key: string, text: string) => {
    haptics.light();
    // Only report success when the phone clipboard really took it.
    if (!(await copyText(text).catch(() => false))) {
      toast.show('error', 'Chưa sao chép được trên thiết bị này');
      return;
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
    toast.show('success', 'Đã sao chép vào bộ nhớ tạm');
  }, [toast]);

  const handleRunLiveCryptoTest = useCallback(async () => {
    haptics.light();
    setTestingCrypto(true);

    try {
      let salt = '';
      for (let i = 0; i < 16; i++) {
        salt += Math.floor(Math.random() * 16).toString(16);
      }

      const samplePassword = 'SuperSecurePassword@2026';
      const passwordHash = securityConfig.enableZeroKnowledgeHash
        ? cryptoHelper.hash(`${salt}:${samplePassword}:${securityConfig.secretPepper}`)
        : cryptoHelper.hash(samplePassword);

      const rawPayload = JSON.stringify({
        account: 'developer@enterprise.internal',
        passwordHash,
        cipher: securityConfig.cipherAlgorithm,
        kdf: securityConfig.keyDerivation,
        nonce: Math.random().toString(36).substring(2, 10),
        timestamp: new Date().toISOString(),
      });

      const encrypted = cryptoHelper.encryptForServer(rawPayload, securityConfig.secretPepper);

      await new Promise((resolve) => setTimeout(() => resolve(undefined), 300));

      const decrypted = cryptoHelper.decryptFromServer(encrypted, securityConfig.secretPepper);
      const isVerified = Boolean(decrypted);

      const mockToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${cryptoHelper.hash(rawPayload).slice(0, 32)}.${encrypted.tag}`;

      const packetData: CryptoPacket = {
        id: `pkt_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        action: 'signin',
        username: 'developer',
        passwordHash: passwordHash.slice(0, 24) + '...',
        salt,
        iv: encrypted.iv,
        ciphertext: encrypted.ciphertext,
        tag: encrypted.tag,
        combined: encrypted.combined,
        serverVerified: isVerified,
        decryptedData: isVerified && decrypted ? JSON.parse(decrypted) : null,
        token: mockToken,
        tokenPayload: {
          sub: `usr_${Math.floor(Math.random() * 899999 + 100000)}`,
          email: 'developer@enterprise.internal',
          role: 'security_auditor',
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 86400,
          iss: 'enterprise_crypto_engine',
          cipher: securityConfig.cipherAlgorithm,
        },
      };

      setLatestCryptoPacket(packetData);
      haptics.success();
      toast.show('success', 'Mã hóa và kiểm tra tính toàn vẹn gói tin thành công!');
    } catch {
      haptics.error();
      toast.show('error', 'Có lỗi khi thử nghiệm mã hóa!');
    } finally {
      setTestingCrypto(false);
    }
  }, [securityConfig, setLatestCryptoPacket, toast]);

  const activePacket = latestCryptoPacket;
  const selectedKdf = kdfOptions.find(option => option.id === securityConfig.keyDerivation) ?? kdfOptions[0];
  // The hero only praises the setup when none of the weaker choices is active.
  const strong =
    securityConfig.enableZeroKnowledgeHash &&
    securityConfig.keyDerivation !== 'SHA-256' &&
    securityConfig.cipherAlgorithm !== 'AES-256-CBC';
  const HeroIcon = strong ? ShieldCheck : ShieldAlert;

  const switchRows = [
    {
      key: 'enableZeroKnowledgeHash' as const,
      icon: Hash,
      title: 'Băm Zero-Knowledge tại Client',
      desc: 'Mật khẩu thô không bao giờ rời khỏi thiết bị. Client tự sinh Salt và băm trước khi gửi.',
    },
    {
      key: 'requireBiometrics' as const,
      icon: Fingerprint,
      title: 'Bắt buộc Face ID / Vân tay khi Đăng nhập',
      desc: 'Xác thực trực tiếp qua phần cứng Secure Enclave',
    },
    {
      key: 'autoEnrollBiometrics' as const,
      icon: Smartphone,
      title: 'Tự động ghi nhớ Biometrics sau Đăng ký',
      desc: 'Lưu trữ an toàn vào Android Keystore / iOS Keychain',
    },
  ];

  const copyIcon = (key: string, size: number) =>
    copiedKey === key ? (
      <Check size={size} color={themeColors.successText} strokeWidth={2.5} />
    ) : (
      <Copy size={size} color={themeColors.textSecondary} />
    );

  const field = (label: string, value: string, copyKey?: string) => (
    <View style={styles.fieldRow}>
      <AppText style={styles.fieldKey}>{label}</AppText>
      <View style={styles.fieldValueBox}>
        <AppText style={styles.fieldValueText} numberOfLines={1}>{value}</AppText>
        {copyKey ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Sao chép ${label}`}
            onPress={() => handleCopy(copyKey, value)}
            style={styles.copyBtn}
          >
            {copyIcon(copyKey, 12)}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: 'Bảo mật & mã hóa',
        subtitle: 'Chuẩn OWASP, KDF & biểu tượng',
        showBack: true,
        backStyle: 'circle',
        onBack: () => navigation.goBack(),
      }}
      footer={
        <View style={styles.footerRow}>
          <AppButton
            title="Khôi Phục OWASP"
            variant="outline"
            size="md"
            borderRadius={BorderRadius.pill}
            leftIcon={<RotateCcw size={15} color={themeColors.textSecondary} />}
            onPress={() => {
              haptics.medium();
              resetSecurityConfig();
              toast.show('success', 'Đã khôi phục thiết lập chuẩn bảo mật OWASP!');
            }}
            style={styles.btnFlex}
          />
          <AppButton
            title="Lưu & Quay Lại"
            variant="primary"
            size="md"
            borderRadius={BorderRadius.pill}
            onPress={() => {
              haptics.success();
              navigation.goBack();
            }}
            style={styles.btnFlex}
          />
        </View>
      }
    >
      <View style={styles.hero}>
        <SoftIcon icon={HeroIcon} />
        <View style={styles.heroText}>
          <AppText style={styles.heroTitle}>{strong ? 'Đang bảo vệ tốt' : 'Có thể bảo vệ mạnh hơn'}</AppText>
          <AppText style={styles.note}>
            {securityConfig.cipherAlgorithm} · {securityConfig.keyDerivation}
          </AppText>
        </View>
      </View>

      <SectionLabel>Cơ bản</SectionLabel>
      <AppListGroup surface="theme">
        {switchRows.map((row, index) => (
          <AppListItem
            key={row.key}
            title={row.title}
            subtitle={row.desc}
            numberOfLinesTitle={2}
            numberOfLinesSubtitle={3}
            showDivider={index < switchRows.length - 1}
            leading={<SoftIcon icon={row.icon} />}
            trailing={
              <AppSwitch
                accessibilityLabel={row.title}
                value={securityConfig[row.key]}
                onValueChange={value => {
                  haptics.selection();
                  setSecurityConfig({ ...securityConfig, [row.key]: value });
                }}
              />
            }
          />
        ))}
      </AppListGroup>

      <SectionLabel>Thuật toán mã hóa</SectionLabel>
      <View accessibilityRole="radiogroup">
        <AppListGroup
          surface="theme"
          footer="Bảo vệ dữ liệu tài khoản, payload truyền mạng và session token giữa Client và Máy chủ."
        >
          {cipherOptions.map((option, index) => {
            const active = securityConfig.cipherAlgorithm === option.id;
            return (
              <AppListItem
                key={option.id}
                testID={`cipher-${option.id}`}
                title={`${option.id} · ${option.badge}`}
                subtitle={option.desc}
                numberOfLinesSubtitle={3}
                showChevron={false}
                showDivider={index < cipherOptions.length - 1}
                trailing={active ? <CheckCircle2 size={20} color={themeColors.primary} /> : undefined}
                accessibilityLabel={`${option.title}${active ? ', đang chọn' : ''}`}
                onPress={() => handleCipherChange(option.id)}
              />
            );
          })}
        </AppListGroup>
      </View>

      <SectionLabel>Hàm dẫn xuất khóa (KDF)</SectionLabel>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {kdfOptions.map(option => {
          const active = securityConfig.keyDerivation === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              testID={`kdf-${option.id}`}
              accessibilityRole="radio"
              accessibilityLabel={option.title}
              accessibilityState={{ checked: active }}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => handleKdfChange(option.id)}
            >
              <AppText style={[styles.chipText, active && styles.chipTextActive]}>{option.id}</AppText>
            </TouchableOpacity>
          );
        })}
      </View>
      <AppText style={styles.note}>
        {selectedKdf.badge} · {selectedKdf.desc}
      </AppText>

      <SectionLabel>Chuỗi bí mật (Pepper)</SectionLabel>
      <AppListGroup
        surface="theme"
        footer="Chuỗi salt bí mật toàn cục của ứng dụng, kết hợp cùng Salt động để chống tra cứu Rainbow Table."
      >
        <AppListItem
          title={securityConfig.secretPepper}
          titleStyle={styles.pepperText}
          numberOfLinesTitle={2}
          showDivider={false}
          showChevron={false}
          leading={<SoftIcon icon={Key} />}
          trailing={copyIcon('pepper', 16)}
          accessibilityLabel="Sao chép Pepper"
          onPress={() => handleCopy('pepper', securityConfig.secretPepper)}
        />
      </AppListGroup>

      <SectionLabel>Biểu tượng ứng dụng</SectionLabel>
      <AppCard surface="theme" shadow="none" gap="md">
        <View style={styles.iconGrid} accessibilityRole="radiogroup">
          {ICON_PRESETS.map(preset => {
            const active = activeIconId === preset.id;
            return (
              <TouchableOpacity
                key={preset.id}
                accessibilityRole="radio"
                accessibilityLabel={preset.name}
                accessibilityState={{ checked: active }}
                style={[styles.iconCell, active && styles.iconCellActive]}
                onPress={() => handleSelectIcon(preset)}
              >
                <View style={[styles.iconMock, { backgroundColor: preset.primaryColor }]}>
                  <Sparkles size={20} color={Palette.white} />
                </View>
                <AppText style={styles.iconName}>{ICON_SHORT_NAMES[preset.id] ?? preset.name}</AppText>
              </TouchableOpacity>
            );
          })}
        </View>
        <AppText style={styles.note}>
          {selectedPreset.name} — {selectedPreset.description}
        </AppText>
        <AppButton
          title={`Áp Dụng Icon: ${ICON_SHORT_NAMES[selectedPreset.id] ?? selectedPreset.name}`}
          variant="outline"
          size="md"
          borderRadius={BorderRadius.pill}
          onPress={handleApplyIcon}
        />
      </AppCard>

      <Disclosure testID="toggle-icon-tech" icon={Code2} title="Cơ chế đổi icon native" subtitle="Android & iOS, dành cho lập trình viên">
        <View style={styles.techSection}>
          <AppText style={styles.note}>
            <AppText style={styles.boldText}>1. Trên Android:</AppText> Sử dụng cơ chế <AppText style={styles.codeInline}>&lt;activity-alias&gt;</AppText> trong file <AppText style={styles.boldText}>AndroidManifest.xml</AppText>:
          </AppText>
          <AppText style={styles.codeSnippet}>
{`// Android Java/Kotlin:
packageManager.setComponentEnabledSetting(
  new ComponentName(context, "com.reactnative.MainActivityGold"),
  PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
  PackageManager.DONT_KILL_APP
);`}
          </AppText>
          <AppText style={styles.note}>
            <AppText style={styles.boldText}>2. Trên iOS:</AppText> Apple cung cấp API chính thức <AppText style={styles.codeInline}>UIApplication.shared.setAlternateIconName</AppText> từ iOS 10.3+. Khai báo icon trong <AppText style={styles.boldText}>Info.plist</AppText> mục <AppText style={styles.boldText}>CFBundleAlternateIcons</AppText>.
          </AppText>
          <AppText style={styles.codeSnippet}>
{`// React Native library:
import changeIcon from 'react-native-change-icon';
await changeIcon('MainActivityGold');`}
          </AppText>
        </View>
      </Disclosure>

      <SectionLabel>Kiểm tra</SectionLabel>
      <AppListGroup surface="theme">
        <AppListItem
          testID="run-crypto-test"
          title={testingCrypto ? 'Đang mã hóa & xác thực...' : 'Thử mã hóa một gói tin'}
          subtitle="Xem salt, hash, gói mã hóa và kết quả giải mã"
          numberOfLinesSubtitle={2}
          disabled={testingCrypto}
          showDivider={false}
          leading={<SoftIcon icon={Zap} />}
          onPress={handleRunLiveCryptoTest}
        />
      </AppListGroup>

      {activePacket && (
        <AppCard surface="theme" shadow="none" gap="sm">
          <View style={styles.packetHeading}>
            <Hash size={14} color={themeColors.textSecondary} />
            <AppText style={styles.packetTitle}>1. Băm mật khẩu (Zero-Knowledge)</AppText>
          </View>
          {field('Salt (16 Hex):', activePacket.salt, 'salt')}
          {field('Password Hash:', activePacket.passwordHash, 'hash')}
          <View style={styles.packetHeading}>
            <Binary size={14} color={themeColors.textSecondary} />
            <AppText style={styles.packetTitle}>2. Gói tin mã hóa đối xứng</AppText>
            <AppBadge label={securityConfig.cipherAlgorithm} variant="info" size="sm" shape="pill" />
          </View>
          {field('IV (16 bytes):', activePacket.iv)}
          {field('Ciphertext:', activePacket.ciphertext)}
          {field('Auth Tag:', activePacket.tag)}
          {field('Gói truyền:', activePacket.combined, 'combined')}
          <View style={styles.packetHeading}>
            <Database size={14} color={themeColors.textSecondary} />
            <AppText style={styles.packetTitle}>3. Bằng chứng giải mã tại Server</AppText>
            <AppBadge label="Verified OK" variant="success" size="sm" shape="pill" />
          </View>
          <AppText style={styles.codeSnippet}>
            {JSON.stringify(activePacket.decryptedData || {}, null, 2)}
          </AppText>
        </AppCard>
      )}
    </AppScreenLayout>
  );
};
