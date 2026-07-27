/** Lightweight SVG charts (no heavy chart dependency, keeps the app small). */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { colors, spacing, typography } from '../lib/theme';
import { fmtInt } from '../lib/format';

// --------------------------- Calorie ring ----------------------------------

export function CalorieRing({
  size = 180,
  strokeWidth = 16,
  consumed,
  goal,
  exercise = 0,
  centerLabel,
  centerSubLabel,
}: {
  size?: number;
  strokeWidth?: number;
  consumed: number;
  goal: number;
  exercise?: number;
  centerLabel?: string;
  centerSubLabel?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * radius;
  const budget = Math.max(goal + exercise, 1);
  const frac = Math.min(consumed / budget, 1);
  const over = consumed > budget;
  const ringColor = over ? colors.danger : colors.primary;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${cx}, ${cy}`}>
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={colors.divider}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circ}`}
            strokeDashoffset={circ * (1 - frac)}
            fill="none"
          />
        </G>
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.ringCenter}>
          <Text style={styles.ringValue}>{centerLabel}</Text>
          <Text style={styles.ringSub}>{centerSubLabel}</Text>
        </View>
      </View>
    </View>
  );
}

// ------------------------- Macro donut --------------------------------------

export function MacroDonut({
  size = 120,
  strokeWidth = 14,
  carbs,
  fat,
  protein,
}: {
  size?: number;
  strokeWidth?: number;
  carbs: number;
  fat: number;
  protein: number;
}) {
  const cals = { carbs: carbs * 4, fat: fat * 9, protein: protein * 4 };
  const total = Math.max(cals.carbs + cals.fat + cals.protein, 1);
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * radius;

  const segments = [
    { value: cals.carbs, color: colors.carbs },
    { value: cals.fat, color: colors.fat },
    { value: cals.protein, color: colors.protein },
  ];
  let offset = 0;

  return (
    <Svg width={size} height={size}>
      <G rotation={-90} origin={`${cx}, ${cy}`}>
        <Circle cx={cx} cy={cy} r={radius} stroke={colors.divider} strokeWidth={strokeWidth} fill="none" />
        {segments.map((s, i) => {
          const frac = s.value / total;
          const dash = `${circ * frac} ${circ * (1 - frac)}`;
          const el = (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={radius}
              stroke={s.color}
              strokeWidth={strokeWidth}
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              fill="none"
            />
          );
          offset += circ * frac;
          return el;
        })}
      </G>
    </Svg>
  );
}

// ------------------------------ Line chart ----------------------------------

export function LineChart({
  data,
  width,
  height = 200,
  color = colors.primary,
  goal,
  fmt = (n) => fmtInt(n),
}: {
  data: { label: string; value: number }[];
  width: number;
  height?: number;
  color?: string;
  goal?: number;
  fmt?: (n: number) => string;
}) {
  const padL = 40;
  const padR = 12;
  const padT = 12;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (data.length === 0) {
    return (
      <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={typography.caption}>No data yet</Text>
      </View>
    );
  }

  const values = data.map((d) => d.value);
  let min = Math.min(...values, goal ?? Infinity);
  let max = Math.max(...values, goal ?? -Infinity);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = (max - min) * 0.1;
  min -= pad;
  max += pad;

  const x = (i: number) => padL + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => padT + plotH - ((v - min) / (max - min)) * plotH;

  const path = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`)
    .join(' ');

  const ticks = 3;
  const gridVals = Array.from({ length: ticks + 1 }, (_, i) => min + ((max - min) * i) / ticks);

  return (
    <Svg width={width} height={height}>
      {gridVals.map((gv, i) => (
        <G key={i}>
          <Line x1={padL} y1={y(gv)} x2={width - padR} y2={y(gv)} stroke={colors.divider} strokeWidth={1} />
          <SvgText x={padL - 6} y={y(gv) + 4} fontSize={10} fill={colors.textTertiary} textAnchor="end">
            {fmt(gv)}
          </SvgText>
        </G>
      ))}
      {goal != null ? (
        <Line
          x1={padL}
          y1={y(goal)}
          x2={width - padR}
          y2={y(goal)}
          stroke={colors.success}
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />
      ) : null}
      <Path d={path} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      {data.map((d, i) => (
        <Circle key={i} cx={x(i)} cy={y(d.value)} r={3} fill={color} />
      ))}
      {data.map((d, i) =>
        i % Math.ceil(data.length / 6) === 0 || i === data.length - 1 ? (
          <SvgText
            key={`l${i}`}
            x={x(i)}
            y={height - 8}
            fontSize={10}
            fill={colors.textTertiary}
            textAnchor="middle"
          >
            {d.label}
          </SvgText>
        ) : null,
      )}
    </Svg>
  );
}

// ------------------------------ Bar chart ----------------------------------

export function BarChart({
  data,
  width,
  height = 180,
  color = colors.primary,
  goal,
}: {
  data: { label: string; value: number }[];
  width: number;
  height?: number;
  color?: string;
  goal?: number;
}) {
  const padL = 36;
  const padR = 10;
  const padT = 10;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const max = Math.max(...data.map((d) => d.value), goal ?? 0, 1);
  const barW = (plotW / data.length) * 0.6;
  const gap = (plotW / data.length) * 0.4;

  const y = (v: number) => padT + plotH - (v / max) * plotH;

  return (
    <Svg width={width} height={height}>
      {[0, 0.5, 1].map((f, i) => (
        <G key={i}>
          <Line x1={padL} y1={padT + plotH * (1 - f)} x2={width - padR} y2={padT + plotH * (1 - f)} stroke={colors.divider} />
          <SvgText x={padL - 6} y={padT + plotH * (1 - f) + 4} fontSize={10} fill={colors.textTertiary} textAnchor="end">
            {fmtInt(max * f)}
          </SvgText>
        </G>
      ))}
      {goal != null ? (
        <Line x1={padL} y1={y(goal)} x2={width - padR} y2={y(goal)} stroke={colors.success} strokeWidth={1.5} strokeDasharray="4 4" />
      ) : null}
      {data.map((d, i) => {
        const bx = padL + i * (barW + gap) + gap / 2;
        const bh = plotH - (y(d.value) - padT);
        return (
          <G key={i}>
            <Rect x={bx} y={y(d.value)} width={barW} height={Math.max(bh, 0)} rx={3} fill={color} />
            <SvgText x={bx + barW / 2} y={height - 8} fontSize={10} fill={colors.textTertiary} textAnchor="middle">
              {d.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  ringCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
  },
  ringSub: {
    ...typography.caption,
    marginTop: -2,
  },
});
