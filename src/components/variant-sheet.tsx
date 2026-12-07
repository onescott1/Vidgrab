import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useColors } from '@/constants/theme';
import { formatBytes } from '@/lib/format';
import type { ResolvedSource, Variant } from '@/lib/sources';

type Props = {
  visible: boolean;
  source: ResolvedSource | null;
  selectedId: string | null;
  onSelect: (variant: Variant) => void;
  onClose: () => void;
  onDownload: () => void;
  busy?: boolean;
};

/**
 * The quality/format chooser. Opens after a link resolves, listing every variant the
 * source actually offers — video qualities first, then audio-only.
 */
export function VariantSheet({ visible, source, selectedId, onSelect, onClose, onDownload, busy }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  if (!source) return null;

  const videos = source.variants.filter((v) => v.kind === 'video');
  const audios = source.variants.filter((v) => v.kind === 'audio');

  const renderRow = (variant: Variant) => {
    const selected = variant.id === selectedId;
    return (
      <Pressable
        key={variant.id}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => onSelect(variant)}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: selected ? `${colors.primary}14` : colors.surfaceAlt,
            borderColor: selected ? colors.primary : 'transparent',
          },
          pressed && { opacity: 0.75 },
        ]}>
        <Ionicons
          name={variant.kind === 'video' ? 'videocam-outline' : 'musical-notes-outline'}
          size={20}
          color={selected ? colors.primary : colors.muted}
        />
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
            {variant.quality}
          </Text>
          <Text style={[styles.rowMeta, { color: colors.muted }]} numberOfLines={1}>
            {variant.ext.toUpperCase()}
            {variant.sizeBytes ? ` · ${formatBytes(variant.sizeBytes)}` : ''}
          </Text>
        </View>
        <Ionicons
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={20}
          color={selected ? colors.primary : colors.border}
        />
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + spacing.md }]}
          onPress={() => {}}>
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <View style={styles.head}>
            <View style={styles.headText}>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                {source.title}
              </Text>
              <Text style={[styles.platform, { color: colors.muted }]}>{source.platformLabel}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {videos.length > 0 ? (
              <>
                <Text style={[styles.section, { color: colors.muted }]}>VIDEO</Text>
                {videos.map(renderRow)}
              </>
            ) : null}

            {audios.length > 0 ? (
              <>
                <Text style={[styles.section, { color: colors.muted }]}>AUDIO ONLY</Text>
                {audios.map(renderRow)}
              </>
            ) : (
              <>
                <Text style={[styles.section, { color: colors.muted }]}>AUDIO ONLY</Text>
                <View style={[styles.unavailable, { backgroundColor: colors.surfaceAlt }]}>
                  <Ionicons name="information-circle-outline" size={18} color={colors.muted} />
                  <Text style={[styles.unavailableText, { color: colors.muted }]}>
                    {source.audioOnlyUnavailableReason ?? 'This source has no separate audio track.'}
                  </Text>
                </View>
              </>
            )}
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            disabled={!selectedId || busy}
            onPress={onDownload}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: colors.primary },
              (!selectedId || busy) && { opacity: 0.5 },
              pressed && { opacity: 0.8 },
            ]}>
            <Ionicons name="download-outline" size={20} color={colors.onPrimary} />
            <Text style={[styles.ctaText, { color: colors.onPrimary }]}>
              {busy ? 'Starting…' : 'Download'}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    maxHeight: '82%',
  },
  grabber: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.md },
  headText: { flex: 1, gap: 2 },
  title: { fontSize: 17, fontWeight: '700' },
  platform: { fontSize: 13 },
  list: { flexGrow: 0 },
  listContent: { gap: spacing.sm, paddingBottom: spacing.md },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowMeta: { fontSize: 12, marginTop: 1 },
  unavailable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  unavailableText: { flex: 1, fontSize: 13, lineHeight: 18 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  ctaText: { fontSize: 16, fontWeight: '700' },
});
