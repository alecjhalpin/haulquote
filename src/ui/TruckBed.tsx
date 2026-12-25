import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';
import { itemById, materialById } from '../core/catalog';
import { lbs as fmtLbs, truckShare, yards as fmtYards } from '../core/format';
import { capacityYards } from '../core/pricing';
import type { Estimate, Load, MaterialId, Truck } from '../core/types';
import { tick } from '../lib/haptics';
import { Icon, T } from './kit';
import { MATERIAL_COLOR } from './materials';
import { useTheme } from './theme';

type LayerId = MaterialId | 'items';
interface Layer {
  id: LayerId;
  share: number;
}

const W = 360;
const BED = { x: 30, w: 296, top: 22 };
const SNAP = 1 / 16;

/** Shapes laid over each material's color so the pile reads without its label. */
function Texture({ id }: { id: LayerId }) {
  const d = 'rgba(0,0,0,0.2)';
  const l = 'rgba(255,255,255,0.24)';
  switch (id) {
    case 'household':
      return (
        <>
          <Ellipse cx={11} cy={13} rx={9} ry={8} fill={d} />
          <Path d="M8 5 L14 5 L11 9 Z" fill={d} />
          <Rect x={26} y={5} width={17} height={13} rx={1.5} fill={l} />
          <Rect x={4} y={26} width={19} height={11} rx={1.5} fill={l} />
          <Ellipse cx={37} cy={31} rx={9} ry={7} fill={d} />
        </>
      );
    case 'furniture':
      return (
        <>
          <Path d="M4 6 h6 v7 h14 v-7 h6 v16 h-26 z" fill={d} />
          <Rect x={33} y={4} width={12} height={18} rx={1} fill={l} />
          <Path d="M8 28 h28 v3 h-3 v8 h-3 v-8 h-16 v8 h-3 v-8 h-3 z" fill={l} />
        </>
      );
    case 'yard':
      return (
        <>
          <Path d="M3 14 Q14 2 24 11 Q14 18 3 14" fill={d} />
          <Path d="M28 8 Q38 2 45 13 Q35 17 28 8" fill={l} />
          <Path d="M8 32 Q19 22 28 34 Q17 40 8 32" fill={l} />
          <Path d="M31 31 Q39 22 46 32" stroke={d} strokeWidth={2.5} fill="none" />
        </>
      );
    case 'wood':
      return (
        <>
          <Rect x={0} y={4} width={30} height={5} fill={d} />
          <Rect x={34} y={4} width={14} height={5} fill={l} />
          <Rect x={8} y={15} width={40} height={5} fill={l} />
          <Rect x={0} y={26} width={22} height={5} fill={l} />
          <Rect x={26} y={26} width={22} height={5} fill={d} />
        </>
      );
    case 'construction':
      return (
        <>
          <Rect x={3} y={5} width={24} height={5} fill={l} transform="rotate(12 15 7)" />
          <Path d="M32 4 l11 3 l-3 11 l-10 -4 z" fill={d} />
          <Rect x={6} y={24} width={12} height={8} fill={d} />
          <Rect x={22} y={28} width={24} height={4} fill={l} transform="rotate(-10 34 30)" />
        </>
      );
    case 'drywall':
      return (
        <>
          <Rect x={2} y={4} width={27} height={6} fill={l} />
          <Rect x={18} y={15} width={28} height={6} fill={d} />
          <Rect x={3} y={27} width={24} height={6} fill={d} />
          <Rect x={31} y={28} width={14} height={6} fill={l} />
        </>
      );
    case 'shingles':
      return (
        <>
          <Path d="M0 9 h48 M0 21 h48 M0 33 h48" stroke={l} strokeWidth={1.6} />
          <Path d="M10 0 v9 M34 0 v9 M22 9 v12 M46 9 v12 M10 21 v12 M34 21 v12" stroke={l} strokeWidth={1.6} />
        </>
      );
    case 'concrete':
      return (
        <>
          <Path d="M3 7 l11 -4 l9 6 l-4 9 l-13 -1 z" fill={l} />
          <Path d="M28 5 l14 2 l3 9 l-12 4 l-8 -7 z" fill={d} />
          <Path d="M6 25 l14 -2 l5 9 l-12 6 l-9 -5 z" fill={d} />
          <Path d="M31 25 l12 -1 l2 11 l-13 2 z" fill={l} />
        </>
      );
    case 'dirt':
      return (
        <>
          <Circle cx={8} cy={8} r={2.4} fill={l} />
          <Circle cx={25} cy={5} r={1.7} fill={d} />
          <Circle cx={39} cy={12} r={3} fill={d} />
          <Circle cx={16} cy={21} r={2.8} fill={d} />
          <Circle cx={33} cy={27} r={2} fill={l} />
          <Circle cx={7} cy={34} r={1.8} fill={l} />
          <Circle cx={44} cy={35} r={2} fill={l} />
        </>
      );
    default:
      return (
        <>
          <Rect x={2} y={3} width={26} height={16} rx={2} fill={l} />
          <Rect x={31} y={3} width={14} height={16} rx={2} fill={d} />
          <Rect x={2} y={22} width={13} height={14} rx={2} fill={d} />
          <Rect x={18} y={22} width={27} height={14} rx={2} fill={l} />
        </>
      );
  }
}

/** A lumpy horizontal edge, so a pile looks piled. */
function moundPath(y: number, bottom: number, bump: number): string {
  const n = 7;
  const step = BED.w / n;
  let d = `M${BED.x} ${bottom} L${BED.x} ${y}`;
  for (let i = 0; i < n; i++) {
    const x = BED.x + i * step;
    d += ` Q${x + step / 2} ${y - bump * (i % 2 ? 1.5 : 0.7)} ${x + step} ${y}`;
  }
  return `${d} L${BED.x + BED.w} ${bottom} Z`;
}

export function TruckBed({
  load, truck, est, active, onFill, height,
}: {
  load: Load;
  truck: Truck;
  est: Estimate;
  active: MaterialId;
  /** Asks for the bed to be this full (0–1) using the active material. */
  onFill: (share: number) => void;
  height: number;
}) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const H = 196;
  const bedBottom = 142;
  const bedH = bedBottom - BED.top;
  // Fit the drawing to the space without stretching it.
  const scale = width ? Math.min(width / W, height / H) : 0;
  const offsetX = (width - W * scale) / 2;

  const cap = capacityYards(truck);
  const layers = useMemo<Layer[]>(() => {
    const list: Layer[] = [...load.piles]
      .sort((a, b) => materialById(b.material).lbsPerYard - materialById(a.material).lbsPerYard)
      .map((p) => ({ id: p.material, share: p.yards / cap }));
    let itemYards = 0;
    for (const [id, n] of Object.entries(load.items)) itemYards += ((itemById(id)?.cuft ?? 0) * n) / 27;
    if (itemYards > 0) list.push({ id: 'items', share: itemYards / cap });
    return list;
  }, [load.piles, load.items, cap]);

  const top = Math.min(1.1, est.volumeFill);
  const yFor = (share: number) => bedBottom - Math.min(1.1, share) * bedH;

  const grab = useRef({ start: 0, last: -1, touched: 0 });
  const live = useRef({ onFill, fill: est.volumeFill, bedPx: 1 });
  live.current = { onFill, fill: est.volumeFill, bedPx: Math.max(1, bedH * scale) };
  const topPx = BED.top * scale;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { bedPx, fill } = live.current;
        // Touch near the top of the pile grabs it; touch anywhere else jumps there.
        const touched = 1 - e.nativeEvent.locationY / bedPx;
        const near = Math.abs(touched - Math.min(1, fill)) < 0.14;
        grab.current = { start: near ? Math.min(1, fill) : touched, last: -1, touched };
        if (!near) set(touched);
      },
      onPanResponderMove: (_e, g) => {
        if (Math.abs(g.dy) > 2 || grab.current.last >= 0) set(grab.current.start - g.dy / live.current.bedPx);
      },
      // A tap that never moved means "this full", even right next to the top of the pile.
      onPanResponderRelease: () => {
        if (grab.current.last < 0) set(grab.current.touched);
      },
    }),
  ).current;

  function set(raw: number) {
    const snapped = Math.round(Math.min(1, Math.max(0, raw)) / SNAP) * SNAP;
    if (snapped === grab.current.last) return;
    grab.current.last = snapped;
    tick();
    live.current.onFill(snapped);
  }

  const lineShare = est.loadLine;
  const showLine = lineShare !== null && lineShare < 0.985;
  const over = est.weightFill > 1;
  const yLine = yFor(lineShare ?? 1);
  const yTop = yFor(top);
  const lineLabelBelow = showLine && yLine - BED.top < 24;

  let stacked = 0;
  const drawn = layers.map((l) => {
    const bottom = yFor(stacked);
    stacked += l.share;
    return { ...l, bottom, y: yFor(stacked) };
  });

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {scale > 0 ? (
        <View style={{ position: 'absolute', left: offsetX, top: 0, width: W * scale, height: H * scale }}>
          <Svg width={W * scale} height={H * scale} viewBox={`0 0 ${W} ${H}`} pointerEvents="none">
            <Defs>
              {drawn.map((l) => (
                <Pattern key={l.id} id={`tx-${l.id}`} width={48} height={42} patternUnits="userSpaceOnUse">
                  <Rect width={48} height={42} fill={MATERIAL_COLOR[l.id]} />
                  <Texture id={l.id} />
                </Pattern>
              ))}
              <ClipPath id="bed">
                <Rect x={BED.x} y={0} width={BED.w} height={bedBottom} />
              </ClipPath>
            </Defs>

            {/* hitch, frame and axles */}
            <Path d={`M${BED.x + 6} 154 H6 v5 H${BED.x + 6} Z`} fill={t.steel} />
            <Circle cx={7} cy={156} r={5} fill={t.steel} />
            <Rect x={15} y={158} width={5} height={30} fill={t.steel} />
            <Rect x={BED.x + 4} y={148} width={BED.w - 8} height={9} fill={t.steel} />
            <Path d={`M178 158 Q180 142 200 142 H266 Q286 142 288 158`} fill={t.steel} />
            {[208, 258].map((cx) => (
              <G key={cx}>
                <Circle cx={cx} cy={171} r={20} fill={t.tire} />
                <Circle cx={cx} cy={171} r={10} fill={t.steel} />
                <Circle cx={cx} cy={171} r={3.5} fill={t.tire} />
              </G>
            ))}

            {/* the bed, cut away so the load shows */}
            <Rect x={BED.x} y={BED.top} width={BED.w} height={bedH} fill={t.bed} />
            <G clipPath="url(#bed)">
              {[...drawn].reverse().map((l) => (
                <Path key={l.id} d={moundPath(l.y, l.bottom, l.share > 0.03 ? 5 : 1)} fill={`url(#tx-${l.id})`} />
              ))}
            </G>
            {[0.25, 0.5, 0.75].map((f) => (
              <Line key={f} x1={BED.x + BED.w - 11} x2={BED.x + BED.w} y1={yFor(f)} y2={yFor(f)} stroke={t.steel} strokeWidth={2} />
            ))}
            <Path
              d={`M${BED.x - 3} ${BED.top - 4} V${bedBottom + 3} H${BED.x + BED.w + 3} V${BED.top - 4}`}
              stroke={t.steel} strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round"
            />
            {showLine ? (
              <Line
                x1={BED.x - 14} x2={BED.x + BED.w + 14} y1={yLine} y2={yLine}
                stroke={t.limit} strokeWidth={3.5} strokeDasharray="10 5"
              />
            ) : null}
          </Svg>

          {[['¾', 0.75], ['½', 0.5], ['¼', 0.25]].map(([label, f]) => (
            <T key={label} v="small" color={t.muted} maxFontSizeMultiplier={1}
              style={{ position: 'absolute', left: (BED.x + BED.w + 9) * scale, top: yFor(f as number) * scale - 10 }}>
              {label}
            </T>
          ))}

          {showLine ? (
            <View
              pointerEvents="none"
              style={[styles.lineTag, {
                backgroundColor: t.limit, left: (BED.x + 8) * scale,
                top: lineLabelBelow ? yLine * scale + 4 : yLine * scale - 26,
              }]}
            >
              <T v="smallStrong" color={t.dark ? '#1A0D05' : '#FFFFFF'} maxFontSizeMultiplier={1.1} style={{ lineHeight: 18 }}>
                {over ? 'Over the load line' : 'Load line'}, {fmtLbs(truck.payloadLbs)}
              </T>
            </View>
          ) : null}

          {est.basis === 'empty' ? (
            <View pointerEvents="none" style={[styles.hint, { left: BED.x * scale, width: BED.w * scale, top: BED.top * scale, height: bedH * scale }]}>
              <T v="head" maxFontSizeMultiplier={1.2} style={{ textAlign: 'center' }}>Drag up to fill the truck</T>
              <T v="small" color={t.muted} maxFontSizeMultiplier={1.2} style={{ textAlign: 'center' }}>
                or tap how full it will be
              </T>
            </View>
          ) : null}

          <View
            {...pan.panHandlers}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`Truck fill, ${materialById(active).name}`}
            accessibilityValue={{ text: `${truckShare(est.fill)}, ${fmtYards(est.yards)}, ${fmtLbs(est.lbs)}` }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) =>
              onFill(Math.min(1, Math.max(0, est.volumeFill + (e.nativeEvent.actionName === 'increment' ? 0.125 : -0.125))))
            }
            testID="truck-bed"
            style={{ position: 'absolute', left: BED.x * scale, top: topPx, width: BED.w * scale, height: bedH * scale }}
          />
          <View
            pointerEvents="none"
            style={[styles.handle, {
              backgroundColor: t.ink, left: (BED.x + BED.w * 0.8) * scale - 26,
              top: Math.min((bedBottom - 4) * scale, Math.max(topPx - 6, yTop * scale)) - 13,
              opacity: est.basis === 'empty' ? 0 : 1,
            }]}
          >
            <Icon name="updown" size={14} color={t.bg} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  handle: { position: 'absolute', width: 52, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  lineTag: { position: 'absolute', borderRadius: 6, paddingHorizontal: 8, paddingTop: 3, paddingBottom: 1 },
  hint: { position: 'absolute', alignItems: 'center', justifyContent: 'center', padding: 12, gap: 2 },
});
