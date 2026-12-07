import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { useDownloads } from '@/lib/download-store';
import { formatBytes, formatDate, formatDuration } from '@/lib/format';

export default function PlayerScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const downloads = useDownloads();

  const item = downloads.items.find((entry) => entry.id === id);
  const [shareError, setShareError] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  const isVideo = item?.kind === 'video';
  const playable = item?.status === 'completed' && !!item.uri;

  // expo-video needs a source even when there is nothing to play; an empty string is
  // accepted and simply stays idle.
  const player = useVideoPlayer(playable ? item!.uri! : '', (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 0.5;
  });

  useEffect(() => {
    if (!playable) return;
    const timeSub = player.addListener('timeUpdate', (payload) => {
      setPosition(payload.currentTime);
      setDuration(player.duration || 0);
    });
    const statusSub = player.addListener('playingChange', (payload) => {
      setPlaying(payload.isPlaying);
    });
    return () => {
      timeSub.remove();
      statusSub.remove();
    };
  }, [player, playable]);

  const share = useCallback(async () => {
    if (!item?.uri) return;
    setShareError(null);
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        setShareError('Sharing is not available on this device.');
        return;
      }
      await Sharing.shareAsync(item.uri, {
        mimeType: isVideo ? 'video/mp4' : 'audio/mpeg',
        dialogTitle: item.title,
      });
    } catch {
      setShareError('The file could not be shared. It may have been deleted from this phone.');
    }
  }, [isVideo, item]);

  if (!item) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <EmptyState
          icon="alert-circle-outline"
          title="Download not found"
          message="This item is no longer in your library. It may have been deleted."
          actionTitle="Back to downloads"
          onAction={() => router.replace('/downloads')}
        />
      </View>
    );
  }

  const progressRatio = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.text }]} numberOfLines={1}>
          {isVideo ? 'Video' : 'Audio'}
        </Text>
        <Pressable onPress={share} hitSlop={10} accessibilityLabel="Share file">
          <Ionicons name="share-outline" size={23} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {playable ? (
          isVideo ? (
            <View style={styles.videoWrap}>
              <VideoView
                player={player}
                style={styles.video}
                nativeControls
                contentFit="contain"
              />
            </View>
          ) : (
            <View style={[styles.audioArt, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.audioDisc, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons name="musical-notes" size={54} color={colors.primary} />
              </View>
              <Text style={[styles.audioTitle, { color: colors.text }]} numberOfLines={2}>
                {item.title}
              </Text>
              <View style={[styles.audioTrack, { backgroundColor: colors.surfaceAlt }]}>
                <View
                  style={[styles.audioFill, { backgroundColor: colors.primary, width: `${progressRatio * 100}%` }]}
                />
              </View>
              <View style={styles.audioTimes}>
                <Text style={[styles.time, { color: colors.muted }]}>{formatDuration(position)}</Text>
                <Text style={[styles.time, { color: colors.muted }]}>{formatDuration(duration)}</Text>
              </View>
              <Pressable
                onPress={() => (playing ? player.pause() : player.play())}
                style={({ pressed }) => [
                  styles.playBtn,
                  { backgroundColor: colors.primary },
                  pressed && { opacity: 0.85 },
                ]}
                accessibilityLabel={playing ? 'Pause' : 'Play'}>
                <Ionicons name={playing ? 'pause' : 'play'} size={30} color={colors.onPrimary} />
              </Pressable>
            </View>
          )
        ) : (
          <View style={[styles.notPlayable, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="cloud-offline-outline" size={40} color={colors.muted} />
            <Text style={[styles.notPlayableTitle, { color: colors.text }]}>
              {item.status === 'completed' ? 'File is missing' : 'Not downloaded yet'}
            </Text>
            <Text style={[styles.notPlayableBody, { color: colors.muted }]}>
              {item.status === 'completed'
                ? 'The file was removed from this phone. Download it again from the original link.'
                : item.error ?? 'This download did not finish, so there is nothing to play yet.'}
            </Text>
          </View>
        )}

        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>{item.title}</Text>
          <View style={styles.infoGrid}>
            <InfoRow label="Source" value={item.platformLabel} colors={colors} />
            <InfoRow label="Quality" value={item.quality} colors={colors} />
            <InfoRow label="Format" value={item.ext.toUpperCase()} colors={colors} />
            <InfoRow label="Size" value={formatBytes(item.sizeBytes)} colors={colors} />
            <InfoRow label="Saved" value={formatDate(item.completedAt ?? item.createdAt)} colors={colors} />
            <InfoRow label="Type" value={isVideo ? 'Video' : 'Audio only'} colors={colors} />
          </View>
        </View>

        {shareError ? (
          <Text style={[styles.error, { color: colors.danger }]}>{shareError}</Text>
        ) : null}

        <View style={styles.footerActions}>
          <Pressable
            onPress={share}
            style={({ pressed }) => [
              styles.footerBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
              pressed && { opacity: 0.75 },
            ]}>
            <Ionicons name="share-social-outline" size={18} color={colors.primary} />
            <Text style={[styles.footerText, { color: colors.primary }]}>Share</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/downloads')}
            style={({ pressed }) => [
              styles.footerBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
              pressed && { opacity: 0.75 },
            ]}>
            <Ionicons name="folder-open-outline" size={18} color={colors.primary} />
            <Text style={[styles.footerText, { color: colors.primary }]}>Library</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function InfoRow({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.text }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  videoWrap: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' },
  video: { width: '100%', aspectRatio: 16 / 9 },
  audioArt: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  audioDisc: { width: 130, height: 130, borderRadius: 65, alignItems: 'center', justifyContent: 'center' },
  audioTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  audioTrack: { width: '100%', height: 6, borderRadius: 3, overflow: 'hidden' },
  audioFill: { height: 6, borderRadius: 3 },
  audioTimes: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  time: { fontSize: 12 },
  playBtn: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  notPlayable: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  notPlayableTitle: { fontSize: 16, fontWeight: '700' },
  notPlayableBody: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  infoCard: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: spacing.sm },
  infoTitle: { fontSize: 16, fontWeight: '700' },
  infoGrid: { gap: spacing.xs },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  error: { fontSize: 13 },
  footerActions: { flexDirection: 'row', gap: spacing.sm },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  footerText: { fontSize: 14, fontWeight: '600' },
});
