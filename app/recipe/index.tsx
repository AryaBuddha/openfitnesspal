import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Segmented, EmptyState } from '../../components/ui';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { showAlert } from '../../lib/alert';
import { useApp } from '../../lib/store';
import { mealForNow } from '../../lib/useDayData';
import {
  deleteRecipe,
  deleteSavedMeal,
  getRecipes,
  getSavedMeals,
  recipePerServing,
} from '../../lib/db/recipes';
import { getCustomFoods, deleteCustomFood } from '../../lib/db/foods';
import { addDiaryEntry } from '../../lib/db/diary';
import { fmtInt } from '../../lib/format';
import type { Food, Recipe, SavedMeal } from '../../lib/types';

type Tab = 'recipes' | 'meals' | 'foods';

export default function RecipeHome() {
  const { selectedDate, bumpData } = useApp();
  const [tab, setTab] = useState<Tab>('recipes');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [meals, setMeals] = useState<SavedMeal[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);

  const reload = useCallback(() => {
    getRecipes().then(setRecipes);
    getSavedMeals().then(setMeals);
    getCustomFoods().then(setFoods);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const logRecipe = async (r: Recipe) => {
    const per = recipePerServing(r);
    await addDiaryEntry({
      date: selectedDate,
      meal: mealForNow(),
      foodId: r.id,
      name: r.name,
      servingDescription: '1 serving',
      quantity: 1,
      nutrition: per,
      source: 'recipe',
    });
    bumpData();
    showAlert('Logged', `${r.name} added to ${mealForNow()}.`);
  };

  const logMeal = async (m: SavedMeal) => {
    for (const item of m.items) {
      await addDiaryEntry({ ...item, date: selectedDate, meal: mealForNow() });
    }
    bumpData();
    showAlert('Logged', `${m.name} added to ${mealForNow()}.`);
  };

  const logFood = (f: Food) =>
    router.push({ pathname: '/food/add', params: { food: JSON.stringify(f), meal: mealForNow(), date: selectedDate } });

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Foods, Meals & Recipes"
        right={
          tab === 'recipes' ? (
            <Pressable onPress={() => router.push('/recipe/create')} hitSlop={10}>
              <Icon name="plus" size={24} color={colors.textInverse} />
            </Pressable>
          ) : tab === 'foods' ? (
            <Pressable onPress={() => router.push('/food/create')} hitSlop={10}>
              <Icon name="plus" size={24} color={colors.textInverse} />
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.tabs}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Recipes', value: 'recipes' },
            { label: 'Meals', value: 'meals' },
            { label: 'Foods', value: 'foods' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'recipes' &&
          (recipes.length ? (
            recipes.map((r) => {
              const per = recipePerServing(r);
              return (
                <ItemCard
                  key={r.id}
                  title={r.name}
                  subtitle={`${r.servings} servings · ${fmtInt(per.calories)} cal/serving · ${r.ingredients.length} ingredients`}
                  onLog={() => logRecipe(r)}
                  onDelete={() => {
                    deleteRecipe(r.id).then(reload);
                  }}
                />
              );
            })
          ) : (
            <EmptyState icon="🍲" title="No recipes yet" subtitle="Build a recipe from ingredients to log it in one tap." />
          ))}

        {tab === 'meals' &&
          (meals.length ? (
            meals.map((m) => {
              const cals = m.items.reduce((s, it) => s + it.nutrition.calories * it.quantity, 0);
              return (
                <ItemCard
                  key={m.id}
                  title={m.name}
                  subtitle={`${m.items.length} items · ${fmtInt(cals)} cal`}
                  onLog={() => logMeal(m)}
                  onDelete={() => {
                    deleteSavedMeal(m.id).then(reload);
                  }}
                />
              );
            })
          ) : (
            <EmptyState icon="🍱" title="No saved meals" subtitle="Save a group of foods from the diary to reuse them." />
          ))}

        {tab === 'foods' &&
          (foods.length ? (
            foods.map((f) => (
              <ItemCard
                key={f.id}
                title={f.name}
                subtitle={`${fmtInt(f.nutritionPerServing.calories)} cal · ${f.servingDescription}${f.brand ? ` · ${f.brand}` : ''}`}
                onLog={() => logFood(f)}
                onDelete={() => {
                  deleteCustomFood(f.id).then(reload);
                }}
              />
            ))
          ) : (
            <EmptyState icon="🥣" title="No custom foods" subtitle="Create a food to quickly log it later." />
          ))}
      </ScrollView>

      {tab === 'recipes' ? (
        <FloatingCreate label="Create Recipe" onPress={() => router.push('/recipe/create')} />
      ) : tab === 'foods' ? (
        <FloatingCreate label="Create Food" onPress={() => router.push('/food/create')} />
      ) : null}
    </View>
  );
}

function ItemCard({
  title,
  subtitle,
  onLog,
  onDelete,
}: {
  title: string;
  subtitle: string;
  onLog: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.itemCard}>
      <Pressable style={{ flex: 1 }} onPress={onLog}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemSub}>{subtitle}</Text>
      </Pressable>
      <Pressable onPress={onLog} style={styles.logBtn} hitSlop={8}>
        <Icon name="plus" size={18} color={colors.primary} strokeWidth={2.4} />
      </Pressable>
      <Pressable onPress={onDelete} hitSlop={8} style={{ marginLeft: spacing.md }}>
        <Icon name="trash" size={18} color={colors.textTertiary} />
      </Pressable>
    </View>
  );
}

function FloatingCreate({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.floating} onPress={onPress}>
      <Icon name="plus" size={20} color={colors.textInverse} strokeWidth={2.4} />
      <Text style={styles.floatingText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { padding: spacing.md },
  scroll: { padding: spacing.md, paddingBottom: 100 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  itemTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  itemSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  logBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  floating: {
    position: 'absolute',
    bottom: spacing.xl,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    ...shadow.floating,
  },
  floatingText: { color: colors.textInverse, fontWeight: '700', fontSize: 15 },
});
