import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { isChineseLanguage } from '../utils/date';
import { normalizeIntlAudioLang } from '../data/intlClassicsCatalog';
import { loadIntlClassicsForLanguage } from '../services/intlClassicsSync';
import { fs, rs, vs } from '../theme/responsive';
import { safeHexAlpha } from '../theme/colors';
import {
  DEFAULT_MOKUGYO_TEMPO,
  DEFAULT_SCRIPTURE_ID,
  MEDITATION_SCRIPTURES,
  MOKUGYO_TEMPO_OPTIONS,
  getMokugyoTempoLabel,
  getScriptureMeta,
  getScriptureShortLabel,
  getScriptureSubtitle,
  getScriptureUiStrings,
  isValidMokugyoTempoId,
  isValidScriptureId,
  type MokugyoTempoId,
  type ScriptureId,
} from '../utils/meditationScriptures';

const MEDITATION_MIXER_KEY = '@guowu_meditation_mixer';

export interface PersistedScripturePrefs {
  scriptureId: ScriptureId;
  mokugyoTempo: MokugyoTempoId;
}

/**
 * Loads saved scripture track and wooden-fish tempo from the shared meditation mixer storage.
 */
export async function loadPersistedScripturePrefs(): Promise<PersistedScripturePrefs> {
  try {
    const raw = await AsyncStorage.getItem(MEDITATION_MIXER_KEY);
    if (!raw) {
      return {
        scriptureId: DEFAULT_SCRIPTURE_ID,
        mokugyoTempo: DEFAULT_MOKUGYO_TEMPO,
      };
    }
    const parsed = JSON.parse(raw);
    const obj = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    return {
      scriptureId: isValidScriptureId(obj.scriptureId)
        ? obj.scriptureId
        : DEFAULT_SCRIPTURE_ID,
      mokugyoTempo: isValidMokugyoTempoId(obj.scriptureMokugyoTempo)
        ? obj.scriptureMokugyoTempo
        : DEFAULT_MOKUGYO_TEMPO,
    };
  } catch {
    return {
      scriptureId: DEFAULT_SCRIPTURE_ID,
      mokugyoTempo: DEFAULT_MOKUGYO_TEMPO,
    };
  }
}

let persistScripturePrefsQueue: Promise<void> = Promise.resolve();

/**
 * Merges updated scripture / wooden-fish tempo choices into shared mixer preferences
 * without overwriting ambient sound or dialect settings.
 */
export function savePersistedScripturePrefs(patch: {
  scriptureId?: ScriptureId;
  mokugyoTempo?: MokugyoTempoId;
}): Promise<void> {
  const nextOp = persistScripturePrefsQueue.then(async () => {
    try {
      const raw = await AsyncStorage.getItem(MEDITATION_MIXER_KEY);
      let parsed: unknown = {};
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = {};
        }
      }
      const existing =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : {};
      const next = {
        ...existing,
        ...(patch.scriptureId !== undefined ? { scriptureId: patch.scriptureId } : {}),
        ...(patch.mokugyoTempo !== undefined
          ? { scriptureMokugyoTempo: patch.mokugyoTempo }
          : {}),
      };
      await AsyncStorage.setItem(MEDITATION_MIXER_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage persistence errors
    }
  });
  persistScripturePrefsQueue = nextOp.catch(() => {});
  return nextOp;
}

interface ScriptureQuickPickerProps {
  scriptureId: ScriptureId;
  mokugyoTempo: MokugyoTempoId;
  onSelectScripture: (id: ScriptureId) => void;
  onSelectTempo: (tempo: MokugyoTempoId) => void;
  accentColor?: string;
}

/**
 * Compact wrap-safe scripture chanting & mokugyo tempo selector reused across
 * Cantongqi, Morning Vitality Reset, and meditation entry modals.
 */
export const ScriptureQuickPicker: React.FC<ScriptureQuickPickerProps> = React.memo(({
  scriptureId,
  mokugyoTempo,
  onSelectScripture,
  onSelectTempo,
  accentColor,
}) => {
  const { colors, language } = useApp();
  const isZh = isChineseLanguage(language);
  const [intlTrackIds, setIntlTrackIds] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (isZh) {
      setIntlTrackIds(new Set());
      return;
    }
    let active = true;
    void loadIntlClassicsForLanguage(normalizeIntlAudioLang(language))
      .then((loaded) => {
        if (!active) return;
        setIntlTrackIds(new Set((loaded.tracks || []).map((t) => t.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isZh, language]);
  const rawAccent = accentColor || colors.primary;
  const accent = /^#[0-9A-Fa-f]{6}$/.test(rawAccent)
    ? rawAccent
    : /^#[0-9A-Fa-f]{6}$/.test(colors.primary)
    ? colors.primary
    : '#265947';
  const scriptureUi = getScriptureUiStrings(language);
  const activeMeta = getScriptureMeta(scriptureId);

  return (
    <View
      style={{
        backgroundColor: colors.backgroundSecondary,
        borderRadius: rs(12),
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: rs(12),
        paddingVertical: vs(10),
        marginBottom: vs(10),
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: rs(6),
          marginBottom: vs(6),
        }}
      >
        <Text
          accessibilityRole="header"
          style={{
            fontSize: fs(12),
            fontWeight: '700',
            color: colors.text,
            flexShrink: 1,
          }}
        >
          {scriptureUi.sectionTitle}
        </Text>
        {scriptureId === 'none' && (
          <Text style={{ fontSize: fs(11), fontWeight: '600', color: colors.textLight }}>
            {scriptureUi.defaultOffLabel}
          </Text>
        )}
      </View>

      {scriptureUi.chineseOnlyNotice && (isZh || intlTrackIds.size === 0) && (
        <View
          style={{
            backgroundColor: safeHexAlpha(colors.warning, '14', '#C48329'),
            borderColor: safeHexAlpha(colors.warning, '40', '#C48329'),
            borderWidth: 1,
            borderRadius: rs(8),
            paddingHorizontal: rs(9),
            paddingVertical: vs(5),
            marginBottom: vs(7),
          }}
        >
          <Text style={{ fontSize: fs(10.5), fontWeight: '600', color: colors.warning }}>
            {`🀄 ${scriptureUi.chineseOnlyNotice}`}
          </Text>
        </View>
      )}

      <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
        {MEDITATION_SCRIPTURES.filter((item) => {
          if (isZh || intlTrackIds.size === 0) return true;
          return item.id === 'none' || item.id === 'all_mix' || intlTrackIds.has(item.id);
        }).map((item) => {
          const active = scriptureId === item.id;
          const label = getScriptureShortLabel(item, language);
          return (
            <TouchableOpacity
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
              hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onSelectScripture(item.id);
              }}
              style={{
                maxWidth: '100%',
                paddingHorizontal: rs(9),
                paddingVertical: vs(4),
                borderRadius: rs(999),
                borderWidth: 1,
                borderColor: active ? accent : colors.border,
                backgroundColor: active ? safeHexAlpha(accent, '1C') : colors.card,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: fs(11.5),
                  fontWeight: active ? '800' : '600',
                  color: active ? accent : colors.textSecondary,
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {scriptureId !== 'none' && (
        <View
          style={{
            marginTop: vs(8),
            paddingTop: vs(7),
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Text
            style={{
              fontSize: fs(11),
              fontWeight: '700',
              color: colors.textSecondary,
              marginBottom: vs(5),
            }}
          >
            {scriptureUi.mokugyoTempoLabel}
          </Text>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) }}>
            {MOKUGYO_TEMPO_OPTIONS.map((t) => {
              const active = mokugyoTempo === t.id;
              const tempoLabel = getMokugyoTempoLabel(t, language);
              return (
                <TouchableOpacity
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tempoLabel}
                  hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onSelectTempo(t.id);
                  }}
                  style={{
                    maxWidth: '100%',
                    paddingHorizontal: rs(8),
                    paddingVertical: vs(4),
                    borderRadius: rs(999),
                    borderWidth: 1,
                    borderColor: active ? accent : colors.border,
                    backgroundColor: active ? safeHexAlpha(accent, '1C') : colors.card,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: fs(11),
                      fontWeight: active ? '800' : '600',
                      color: active ? accent : colors.textSecondary,
                    }}
                  >
                    {tempoLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <Text
        style={{
          fontSize: fs(10.5),
          color: colors.textSecondary,
          marginTop: vs(6),
        }}
      >
        {getScriptureSubtitle(activeMeta, language)}
      </Text>
    </View>
  );
});
