import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSocial } from '../context/SocialContext';
import { useApp } from '../context/AppContext';
import { isPlaceholderNickname, resolvePractitionerName, stripInvisibleChars } from '../utils/leaderboardDisplay';
import { rs, vs, fs } from '../theme/responsive';

export const NicknameEditField: React.FC = React.memo(() => {
  const { colors, isDarkMode, t, language } = useApp();
  const { userId, nickname, updateNickname } = useSocial();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(nickname);
  const savedRef = useRef(false);
  const resolvedName = resolvePractitionerName(
    nickname,
    userId || 'local-practitioner',
    language
  );
  const hasCustomNickname = !isPlaceholderNickname(nickname);

  useEffect(() => {
    if (!editing) {
      setDraft(nickname);
    }
  }, [nickname, editing]);

  const handleSave = () => {
    if (savedRef.current) return;
    savedRef.current = true;
    const name = stripInvisibleChars(draft || '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 20);
    Haptics.selectionAsync().catch(() => {});
    if (name !== stripInvisibleChars(nickname || '')) {
      Promise.resolve(updateNickname(name)).catch(() => {});
    }
    setDraft(name);
    setEditing(false);
  };

  if (editing) {
    return (
      <View style={styles.container}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {t.nickname}
        </Text>
        <View style={[styles.editRow, { borderColor: colors.border }]}>
          <TextInput
            style={[styles.input, { color: colors.text }]}
            accessibilityLabel={t.nickname}
            value={draft}
            onChangeText={setDraft}
            placeholder={t.setNickname}
            placeholderTextColor={colors.textSecondary}
            keyboardAppearance={isDarkMode ? 'dark' : 'light'}
            selectionColor={colors.primary}
            autoComplete="off"
            textContentType="none"
            importantForAutofill="no"
            maxLength={20}
            autoCorrect={false}
            autoFocus
            onSubmitEditing={handleSave}
            onBlur={handleSave}
            returnKeyType="done"
          />
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.container}
      accessibilityRole="button"
      accessibilityLabel={`${t.nickname}: ${resolvedName || t.setNickname}`}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        savedRef.current = false;
        setDraft(nickname);
        setEditing(true);
      }}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {t.nickname}
      </Text>
      <Text style={[styles.value, { color: hasCustomNickname ? colors.text : colors.textSecondary }]} numberOfLines={1}>
        {resolvedName || t.setNickname}
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingVertical: vs(4),
  },
  label: {
    fontSize: fs(11),
    marginBottom: vs(2),
  },
  value: {
    fontSize: fs(15),
    fontWeight: '500',
  },
  editRow: {
    borderWidth: 1,
    borderRadius: rs(8),
    paddingHorizontal: rs(12),
    paddingVertical: vs(8),
  },
  input: {
    fontSize: fs(15),
    padding: 0,
  },
});
