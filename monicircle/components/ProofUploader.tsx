import { useState } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native'
import { Text } from './AppText';
import * as ImagePicker from 'expo-image-picker';
import { submitPaymentProof } from '@/firebase/payments';
import { useTheme } from '@/context/theme';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import { notify } from '@/lib/confirm'

type Props = {
  groupId: string;
  roundId: string;
  memberId: string;
  onSuccess: () => void;
};

export default function ProofUploader({ groupId, roundId, memberId, onSuccess }: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { gap: spacing.md },
    picker: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: spacing.lg,
      alignItems: 'center',
      borderWidth: 1.5,
      borderColor: colors.border,
      borderStyle: 'dashed',
      gap: spacing.sm,
    },
    pickerTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
    pickerHint: { fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center' },
    pickerButtons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
    pickerBtn: {
      alignItems: 'center',
      backgroundColor: colors.background,
      borderRadius: radius.lg,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      gap: spacing.xs,
    },
    pickerBtnIcon: { fontSize: 29 },
    pickerBtnLabel: { fontSize: fontSize.sm, color: colors.text, fontWeight: fontWeight.medium },
    preview: { gap: spacing.md },
    previewImage: {
      width: '100%',
      height: 220,
      borderRadius: radius.lg,
      resizeMode: 'cover',
    },
    previewActions: { flexDirection: 'row', gap: spacing.sm },
    changeBtn: {
      flex: 1,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    changeBtnText: { fontSize: fontSize.sm, color: colors.text, fontWeight: fontWeight.medium },
    submitBtn: {
      flex: 2,
      backgroundColor: colors.primary,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    submitBtnText: { fontSize: fontSize.sm, color: colors.surface, fontWeight: fontWeight.semibold },
    disabled: { opacity: 0.6 },
  });

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.6,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function takePhoto() {
    // The simulator and the web build have no camera at all, and
    // launchCameraAsync just rejects there. Without this catch the button
    // looked dead -- nothing opened and nothing was said.
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        notify(t('common.error'), t('payment.cameraDenied'));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.6,
      });
      if (!result.canceled) setImageUri(result.assets[0].uri);
    } catch {
      notify(t('common.error'), t('payment.cameraUnavailable'));
    }
  }

  async function handleSubmit() {
    if (!imageUri) return;
    setUploading(true);
    try {
      await submitPaymentProof(groupId, roundId, memberId, imageUri);
      setImageUri(null);
      onSuccess();
      notify(t('common.done'), t('payment.proofSubmittedBody'));
    } catch (e: any) {
      notify(t('common.error'), e.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.container}>
      {imageUri ? (
        <View style={styles.preview}>
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
          <View style={styles.previewActions}>
            <TouchableOpacity style={styles.changeBtn} onPress={pickImage}>
              <Text style={styles.changeBtnText}>{t('payment.chooseAgain')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, uploading && styles.disabled]}
              onPress={handleSubmit}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color={colors.surface} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>{t('payment.submitProof')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.picker}>
          <Text style={styles.pickerTitle}>{t('payment.uploadProof')}</Text>
          <Text style={styles.pickerHint}>{t('payment.proofRequired')}</Text>
          <View style={styles.pickerButtons}>
            <TouchableOpacity style={styles.pickerBtn} onPress={takePhoto}>
              <Text style={styles.pickerBtnIcon}>📷</Text>
              <Text style={styles.pickerBtnLabel}>{t('payment.camera')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerBtn} onPress={pickImage}>
              <Text style={styles.pickerBtnIcon}>🖼️</Text>
              <Text style={styles.pickerBtnLabel}>{t('payment.gallery')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

