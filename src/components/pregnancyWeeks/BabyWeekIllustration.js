import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { colors } from '../../theme/colors';

// Soft 3D-style baby illustration drawn in code for all 40 pregnancy weeks.
// Every shape is shaded with its own radial gradient (light from top-left,
// no outlines) so it reads as a gentle, realistic render rather than a
// cartoon. Stage, size and proportions change with the week.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (from, to, t) => from + (to - from) * t;

const heartPath = (x, y, s) =>
  `M ${x} ${y + 0.35 * s} C ${x - 0.6 * s} ${y - 0.15 * s}, ${x - 0.25 * s} ${
    y - 0.6 * s
  }, ${x} ${y - 0.25 * s} C ${x + 0.25 * s} ${y - 0.6 * s}, ${x + 0.6 * s} ${
    y - 0.15 * s
  }, ${x} ${y + 0.35 * s} Z`;

export const getBabyWeekStage = week => {
  if (week <= 2) {
    return 'egg';
  }
  if (week === 3) {
    return 'cells';
  }
  if (week <= 5) {
    return 'seed';
  }
  if (week <= 8) {
    return 'embryo';
  }
  return 'baby';
};

const Highlight = ({ cx, cy, rx, ry, rotate = -30, opacity = 0.55 }) => (
  <Ellipse
    cx={cx}
    cy={cy}
    fill="url(#shine)"
    opacity={opacity}
    rx={rx}
    ry={ry}
    transform={`rotate(${rotate} ${cx} ${cy})`}
  />
);

const GroundShadow = ({ width = 130 }) => (
  <Ellipse cx={256} cy={438} fill="url(#groundShadow)" rx={width} ry={20} />
);

const Egg = ({ week }) => (
  <G>
    <GroundShadow width={110} />
    {week === 2
      ? Array.from({ length: 16 }, (_, index) => {
          const angle = (index / 16) * Math.PI * 2;
          return (
            <Circle
              key={`corona-${index}`}
              cx={256 + Math.cos(angle) * 148}
              cy={258 + Math.sin(angle) * 148}
              fill="url(#softCell)"
              r={15}
            />
          );
        })
      : null}
    <Circle cx={256} cy={258} fill="url(#eggFill)" r={125} />
    <Circle cx={266} cy={270} fill="url(#nucleus)" r={46} />
    <Highlight cx={208} cy={200} rx={38} ry={22} />
    <Highlight cx={250} cy={252} rx={10} ry={7} opacity={0.7} />
  </G>
);

const Cells = () => {
  const cells = [
    [226, 224],
    [266, 212],
    [302, 238],
    [216, 266],
    [256, 258],
    [296, 280],
    [244, 300],
  ];
  return (
    <G>
      <GroundShadow width={115} />
      <Circle cx={256} cy={258} fill="url(#eggFill)" r={132} />
      {cells.map(([x, y], index) => (
        <Circle key={`cell-${index}`} cx={x} cy={y} fill="url(#softCell)" r={31} />
      ))}
      <Highlight cx={204} cy={196} rx={36} ry={20} />
    </G>
  );
};

const Seed = ({ week }) => (
  <G>
    <GroundShadow width={80} />
    <Ellipse
      cx={256}
      cy={262}
      fill="url(#skinFill)"
      rx={week === 4 ? 60 : 74}
      ry={week === 4 ? 82 : 100}
      transform="rotate(25 256 262)"
    />
    <Highlight cx={230} cy={214} rx={20} ry={12} />
    {week === 5 ? (
      <Path d={heartPath(262, 276, 32)} fill="url(#heartFill)" />
    ) : null}
  </G>
);

const Embryo = ({ week }) => {
  const t = clamp((week - 6) / 2, 0, 1);
  const scale = lerp(0.74, 0.96, t);
  return (
    <G transform={`translate(256 270) scale(${scale}) translate(-256 -270)`}>
      <GroundShadow width={110} />
      {/* Curled tail */}
      <Ellipse
        cx={232}
        cy={386}
        fill="url(#skinFill)"
        rx={30}
        ry={18}
        transform="rotate(35 232 386)"
      />
      <Ellipse
        cx={250}
        cy={300}
        fill="url(#skinFill)"
        rx={68}
        ry={88}
        transform="rotate(25 250 300)"
      />
      <Circle cx={292} cy={206} fill="url(#headFill)" r={82} />
      <Highlight cx={262} cy={166} rx={26} ry={14} />
      {/* Dark eye spot seen through thin skin */}
      <Ellipse cx={324} cy={208} fill="#9C5A63" opacity={0.75} rx={10} ry={8} />
      {week >= 7 ? (
        <Ellipse
          cx={304}
          cy={300}
          fill="url(#skinFill)"
          rx={26}
          ry={14}
          transform="rotate(30 304 300)"
        />
      ) : null}
      {week >= 8 ? (
        <Ellipse
          cx={284}
          cy={364}
          fill="url(#skinFill)"
          rx={26}
          ry={14}
          transform="rotate(10 284 364)"
        />
      ) : null}
      <Circle cx={250} cy={304} fill="url(#heartGlow)" r={26} />
      <Path d={heartPath(250, 306, 22)} fill="url(#heartFill)" />
    </G>
  );
};

const Baby = ({ week }) => {
  // 0 at week 9 → 1 at week 40.
  const t = clamp((week - 9) / 31, 0, 1);
  const scale = lerp(0.74, 1.02, t);
  const headR = lerp(98, 84, t);
  const hx = 302;
  const hy = 196;
  const fat = lerp(0.85, 1.12, t);

  return (
    <G transform={`translate(256 272) scale(${scale}) translate(-256 -272)`}>
      <GroundShadow width={150} />

      {/* Umbilical cord */}
      <Path
        d="M 262 350 C 226 430 150 404 112 474"
        fill="none"
        stroke="url(#cordFill)"
        strokeLinecap="round"
        strokeWidth={16}
      />
      <Path
        d="M 258 352 C 222 426 152 402 116 466"
        fill="none"
        stroke="#FFFFFF"
        strokeLinecap="round"
        strokeOpacity={0.45}
        strokeWidth={4}
      />

      {/* Back and body */}
      <Ellipse
        cx={234}
        cy={302}
        fill="url(#skinFill)"
        rx={lerp(94, 124, t)}
        ry={lerp(74, 100, t)}
        transform="rotate(-22 234 302)"
      />
      <Highlight cx={176} cy={262} rx={34} ry={18} rotate={-40} opacity={0.4} />

      {/* Folded leg: thigh, shin and foot */}
      <Ellipse
        cx={216}
        cy={346}
        fill="url(#skinFill)"
        rx={58 * fat}
        ry={38 * fat}
        transform="rotate(-18 216 346)"
      />
      <Ellipse
        cx={292}
        cy={380}
        fill="url(#skinFill)"
        rx={50 * fat}
        ry={20 * fat}
        transform="rotate(-14 292 380)"
      />
      <Ellipse
        cx={342}
        cy={362}
        fill="url(#limbLight)"
        rx={24 * fat}
        ry={15 * fat}
        transform="rotate(-40 342 362)"
      />
      {week >= 14
        ? [0, 1, 2, 3].map(index => (
            <Circle
              key={`toe-${index}`}
              cx={354 + index * 2}
              cy={344 + index * 6}
              fill="url(#limbLight)"
              r={4.5}
            />
          ))
        : null}

      {/* Head */}
      <Circle cx={hx} cy={hy} fill="url(#headFill)" r={headR} />
      {/* Nose and chin give a soft profile */}
      <Ellipse
        cx={hx + 0.94 * headR}
        cy={hy + 0.2 * headR}
        fill="#F6BDA9"
        rx={0.08 * headR}
        ry={0.1 * headR}
      />
      {week >= 26 ? (
        <Path
          d={`M ${hx - 0.75 * headR} ${hy - 0.55 * headR} Q ${hx} ${hy - 1.25 * headR} ${
            hx + 0.6 * headR
          } ${hy - 0.72 * headR} Q ${hx} ${hy - 0.95 * headR} ${hx - 0.75 * headR} ${
            hy - 0.55 * headR
          } Z`}
          fill="#A8645A"
          opacity={lerp(0.15, 0.35, (week - 26) / 14)}
        />
      ) : null}
      <Highlight
        cx={hx - 0.38 * headR}
        cy={hy - 0.45 * headR}
        rx={0.28 * headR}
        ry={0.15 * headR}
        opacity={0.6}
      />

      {/* Ear */}
      <Ellipse
        cx={hx - 0.26 * headR}
        cy={hy + 0.14 * headR}
        fill="url(#earFill)"
        opacity={0.55}
        rx={0.12 * headR}
        ry={0.17 * headR}
      />
      <Path
        d={`M ${hx - 0.3 * headR} ${hy + 0.04 * headR} Q ${hx - 0.18 * headR} ${
          hy + 0.14 * headR
        } ${hx - 0.28 * headR} ${hy + 0.26 * headR}`}
        fill="none"
        stroke="#D88E80"
        strokeLinecap="round"
        strokeOpacity={0.6}
        strokeWidth={2.5}
      />

      {/* Peaceful closed eye, brow and soft lips */}
      <Path
        d={`M ${hx + 0.34 * headR} ${hy + 0.04 * headR} Q ${hx + 0.46 * headR} ${
          hy + 0.14 * headR
        } ${hx + 0.58 * headR} ${hy + 0.04 * headR}`}
        fill="none"
        stroke="#B9706A"
        strokeLinecap="round"
        strokeWidth={3.5}
      />
      {week >= 22 ? (
        <Path
          d={`M ${hx + 0.34 * headR} ${hy - 0.14 * headR} q ${0.12 * headR} -${
            0.07 * headR
          } ${0.24 * headR} 0`}
          fill="none"
          stroke="#B9706A"
          strokeLinecap="round"
          strokeOpacity={0.5}
          strokeWidth={2.5}
        />
      ) : null}
      <Ellipse
        cx={hx + 0.5 * headR}
        cy={hy + 0.36 * headR}
        fill="#F29A9F"
        opacity={lerp(0.18, 0.35, t)}
        rx={0.16 * headR}
        ry={0.09 * headR}
      />
      <Path
        d={`M ${hx + 0.74 * headR} ${hy + 0.4 * headR} q ${0.07 * headR} ${
          0.05 * headR
        } ${0.14 * headR} 0`}
        fill="none"
        stroke="#C67C78"
        strokeLinecap="round"
        strokeWidth={3}
      />

      {/* Arm folded under the chin */}
      <Ellipse
        cx={300}
        cy={292}
        fill="url(#skinFill)"
        rx={40 * fat}
        ry={17 * fat}
        transform="rotate(18 300 292)"
      />
      <Ellipse
        cx={340}
        cy={292}
        fill="url(#skinFill)"
        rx={30 * fat}
        ry={14 * fat}
        transform="rotate(-28 340 292)"
      />
      <Circle cx={362} cy={280} fill="url(#limbLight)" r={17 * fat} />
    </G>
  );
};

const BabyWeekIllustration = ({ size = 260, week = 1 }) => {
  const safeWeek = clamp(Math.round(week), 1, 40);
  const stage = getBabyWeekStage(safeWeek);

  return (
    <Svg
      accessibilityLabel={`Baby illustration for week ${safeWeek}`}
      height={size}
      viewBox="0 0 512 512"
      width={size}
    >
      <Defs>
        <RadialGradient id="skinFill" cx="35%" cy="28%" r="78%">
          <Stop offset="0" stopColor="#FFE9DC" />
          <Stop offset="0.45" stopColor="#F8C3AE" />
          <Stop offset="0.85" stopColor="#E99A88" />
          <Stop offset="1" stopColor="#D9837A" />
        </RadialGradient>
        <RadialGradient id="headFill" cx="36%" cy="30%" r="74%">
          <Stop offset="0" stopColor="#FFF1E7" />
          <Stop offset="0.5" stopColor="#F9C9B5" />
          <Stop offset="0.88" stopColor="#EBA08E" />
          <Stop offset="1" stopColor="#DB887D" />
        </RadialGradient>
        <RadialGradient id="limbLight" cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#FFF0E6" />
          <Stop offset="1" stopColor="#EFAD9A" />
        </RadialGradient>
        <RadialGradient id="earFill" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#F6BCA8" />
          <Stop offset="1" stopColor="#D88A7E" />
        </RadialGradient>
        <RadialGradient id="shine" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="groundShadow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.pink} stopOpacity="0.22" />
          <Stop offset="1" stopColor={colors.pink} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="eggFill" cx="36%" cy="32%" r="75%">
          <Stop offset="0" stopColor="#FFFBFC" />
          <Stop offset="0.6" stopColor="#FBD6E1" />
          <Stop offset="1" stopColor="#EFA6BD" />
        </RadialGradient>
        <RadialGradient id="nucleus" cx="38%" cy="34%" r="70%">
          <Stop offset="0" stopColor="#FBB7C9" />
          <Stop offset="1" stopColor={colors.pink} />
        </RadialGradient>
        <RadialGradient id="softCell" cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#FFF3EC" />
          <Stop offset="0.6" stopColor="#F9CDBE" />
          <Stop offset="1" stopColor="#E7A08F" />
        </RadialGradient>
        <RadialGradient id="heartFill" cx="40%" cy="30%" r="80%">
          <Stop offset="0" stopColor="#F48AA8" />
          <Stop offset="1" stopColor={colors.pink} />
        </RadialGradient>
        <RadialGradient id="heartGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.8" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="cordFill" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F6C2CF" />
          <Stop offset="1" stopColor="#E89AB0" />
        </LinearGradient>
      </Defs>

      {stage === 'egg' ? <Egg week={safeWeek} /> : null}
      {stage === 'cells' ? <Cells /> : null}
      {stage === 'seed' ? <Seed week={safeWeek} /> : null}
      {stage === 'embryo' ? <Embryo week={safeWeek} /> : null}
      {stage === 'baby' ? <Baby week={safeWeek} /> : null}
    </Svg>
  );
};

export default BabyWeekIllustration;
