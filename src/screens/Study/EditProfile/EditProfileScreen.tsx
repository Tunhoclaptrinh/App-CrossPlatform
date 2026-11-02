import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  usePreventRemove,
  type NavigationAction,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  ConfirmDialog,
} from '@/components';
import { StudyPage } from '@/components/common/StudyPage';
import { useToast } from '@/components/common/AppToast';
import { useAppData } from '@/context/AppDataContext';
import { useAppStore } from '@/hooks/useAppStore';
import type { RootStackParamList } from '@/navigation/types';
import type { StudentEdit } from '@/types/study';
import { studentEditSchema } from '@/utils/study';
import { useStudyStyles } from './styles';

export default function EditProfileScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'EditProfile'>) {
  const { student } = useAppData();
  const { t } = useTranslation();
  const { styles } = useStudyStyles();
  const toast = useToast();
  const initial = useRef(student);
  const allowLeave = useRef(false);
  const writing = useRef(false);
  const [draft, setDraft] = useState<StudentEdit>(student);
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<NavigationAction | null>(
    null,
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof StudentEdit, string>>
  >({});
  const dirty = (['fullName', 'email', 'phone'] as const).some(
    key => draft[key] !== initial.current[key],
  );
  useEffect(() => {
    if (!dirty && !writing.current) {
      initial.current = student;
      setDraft(student);
    }
  }, [student, dirty]);
  usePreventRemove(dirty || saving, ({ data }) => {
    if (allowLeave.current) navigation.dispatch(data.action);
    else if (!writing.current) setPendingAction(data.action);
  });
  const save = async () => {
    const result = studentEditSchema.safeParse({
      fullName: draft.fullName,
      email: draft.email,
      phone: draft.phone,
    });
    if (!result.success) {
      const next: typeof errors = {};
      result.error.issues.forEach(issue => {
        next[issue.path[0] as keyof StudentEdit] = t(`study.${issue.message}`);
      });
      setErrors(next);
      return;
    }
    writing.current = true;
    setSaving(true);
    try {
      await useAppStore.getState().updateStudentProfile(result.data);
      allowLeave.current = true;
      toast.success(t('study.saved'));
      navigation.goBack();
    } catch {
      toast.error(t('study.saveError'));
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };
  return (
    <StudyPage
      title={t('study.editProfile')}
      subtitle={student.studentId}
      onBack={navigation.goBack}
      scrollable
    >
      <AppCard style={styles.stack}>
        <AppText variant="subtitle">{student.fullName}</AppText>
        <AppText style={styles.note}>
          {student.className} · {student.major}
        </AppText>
        {(['fullName', 'email', 'phone'] as const).map(key => (
          <AppInput
            key={key}
            label={t(`study.${key}`)}
            accessibilityLabel={t(`study.${key}`)}
            value={draft[key]}
            error={errors[key]}
            editable={!saving}
            maxLength={key === 'email' ? 254 : key === 'phone' ? 16 : 80}
            keyboardType={
              key === 'email'
                ? 'email-address'
                : key === 'phone'
                ? 'phone-pad'
                : 'default'
            }
            autoCapitalize={key === 'fullName' ? 'words' : 'none'}
            autoComplete={
              key === 'fullName' ? 'name' : key === 'email' ? 'email' : 'tel'
            }
            onChangeText={value => {
              setDraft(current => ({ ...current, [key]: value }));
              setErrors(current => ({ ...current, [key]: undefined }));
            }}
          />
        ))}
        <AppText style={styles.note}>{t('study.editHint')}</AppText>
      </AppCard>
      <View style={styles.editActions}>
        <AppButton
          title={t('study.save')}
          onPress={save}
          fullWidth
          loading={saving}
          disabled={!dirty}
        />
        <AppButton
          title={t('study.cancel')}
          onPress={navigation.goBack}
          fullWidth
          variant="outline"
          disabled={saving}
        />
      </View>
      <ConfirmDialog
        visible={!!pendingAction}
        title={t('study.unsavedTitle')}
        message={t('study.unsavedBody')}
        confirmText={t('study.discard')}
        cancelText={t('study.stay')}
        destructive
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          allowLeave.current = true;
          if (pendingAction) navigation.dispatch(pendingAction);
          setPendingAction(null);
        }}
      />
    </StudyPage>
  );
}
