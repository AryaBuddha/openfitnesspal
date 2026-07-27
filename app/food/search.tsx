import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Icon } from '../../components/icons';
import { Segmented, EmptyState } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { mealForNow } from '../../lib/useDayData';
import { searchFoods } from '../../lib/api/openfoodfacts';
import { getCustomFoods, searchCustomFoods } from '../../lib/db/foods';
import { getFrequentFoods, getRecentFoods } from '../../lib/db/diary';
import { entryToFood } from '../../lib/foodConvert';
import { fmtInt } from '../../lib/format';
import type { Food, MealKey } from '../../lib/types';

type Tab = 'all' | 'recent' | 'frequent' | 'mine';

export default function FoodSearch() {
  const { selectedDate } = useApp();
  const params = useLocalSearchParams<{ meal?: string; date?: string; mode?: string }>();
  const meal = (params.meal as MealKey) || mealForNow();
  const date = params.date || selectedDate;
  const mode = params.mode;

  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Food[]>([]);
  const [recent, setRecent] = useState<Food[]>([]);
  const [frequent, setFrequent] = useState<Food[]>([]);
  const [mine, setMine] = useState<Food[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    getRecentFoods().then((e) => setRecent(e.map(entryToFood)));
    getFrequentFoods().then((e) => setFrequent(e.map(entryToFood)));
    getCustomFoods().then(setMine);
  }, []);

  const runSearch = useCallback(async (q: string) => {
    abortRef.current?.abort();
    if (!q.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    try {
      const [custom, off] = await Promise.all([
        searchCustomFoods(q),
        searchFoods(q, { signal: controller.signal }).catch(() => [] as Food[]),
      ]);
      if (!controller.signal.aborted) setResults([...custom, ...off]);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  // Debounce search input.
  useEffect(() => {
    if (tab !== 'all') return;
    const t = setTimeout(() => runSearch(query), 400);
    return () => clearTimeout(t);
  }, [query, tab, runSearch]);

  const pick = (food: Food) => {
    router.push({
      pathname: '/food/add',
      params: { food: JSON.stringify(food), meal, date, ...(mode ? { mode } : {}) },
    });
  };

  const data = tab === 'all' ? results : tab === 'recent' ? recent : tab === 'frequent' ? frequent : mine;

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Add Food"
        subtitle={`to ${meal.charAt(0).toUpperCase() + meal.slice(1)}`}
        right={
          <Pressable onPress={() => router.push({ pathname: '/food/scan', params: { meal, date } })} hitSlop={10}>
            <Icon name="barcode" size={22} color={colors.textInverse} />
          </Pressable>
        }
      />

      <View style={styles.searchBarWrap}>
        <View style={styles.searchBar}>
          <Icon name="search" size={18} color={colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for a food"
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              if (tab !== 'all') setTab('all');
            }}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10}>
              <Icon name="close" size={18} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.tabs}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { label: 'All', value: 'all' },
            { label: 'Recent', value: 'recent' },
            { label: 'Frequent', value: 'frequent' },
            { label: 'Mine', value: 'mine' },
          ]}
        />
      </View>

      {loading && tab === 'all' ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item, i) => `${item.id}_${i}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item }) => <FoodRow food={item} onPress={() => pick(item)} />}
          ListEmptyComponent={
            <EmptyState
              icon={tab === 'all' ? '🔎' : '🍽️'}
              title={
                tab === 'all'
                  ? query
                    ? 'No matches found'
                    : 'Search millions of foods'
                  : tab === 'mine'
                    ? 'No custom foods yet'
                    : 'Nothing logged yet'
              }
              subtitle={
                tab === 'all' && !query
                  ? 'Type a food name, or scan a barcode.'
                  : tab === 'mine'
                    ? 'Create a custom food to see it here.'
                    : undefined
              }
            />
          }
        />
      )}

      {/* Bottom actions */}
      <View style={styles.footer}>
        <Pressable style={styles.footerBtn} onPress={() => router.push({ pathname: '/food/create', params: { meal, date } })}>
          <Icon name="plus" size={18} color={colors.primary} />
          <Text style={styles.footerText}>Create Food</Text>
        </Pressable>
        <View style={styles.footerDivider} />
        <Pressable style={styles.footerBtn} onPress={() => router.push({ pathname: '/food/quick-add', params: { meal, date } })}>
          <Icon name="bolt" size={18} color={colors.primary} />
          <Text style={styles.footerText}>Quick Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function FoodRow({ food, onPress }: { food: Food; onPress: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowName} numberOfLines={1}>
          {food.name}
          {food.verified ? '  ✓' : ''}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {fmtInt(food.nutritionPerServing.calories)} cal · {food.servingDescription}
          {food.brand ? ` · ${food.brand}` : ''}
        </Text>
      </View>
      <View style={styles.addCircle}>
        <Icon name="plus" size={18} color={colors.primary} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchBarWrap: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text },
  tabs: { padding: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    backgroundColor: colors.card,
  },
  rowName: { fontSize: 15, color: colors.text, fontWeight: '500' },
  rowSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  addCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingBottom: spacing.xl,
    paddingTop: spacing.sm,
  },
  footerBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  footerText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  footerDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border },
});
