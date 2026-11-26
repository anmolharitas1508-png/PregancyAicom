import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

export const getBabyIllustrationStage = week => {
  if (week <= 1) {
    return 'egg';
  }
  if (week <= 3) {
    return 'cells';
  }
  if (week <= 8) {
    return 'embryo';
  }
  return 'baby';
};

export const getBabyIllustrationScale = week => {
  const clampedWeek = Math.min(40, Math.max(1, week));
  if (clampedWeek <= 1) {
    return 1;
  }
  if (clampedWeek <= 3) {
    return 0.95 + (clampedWeek - 2) * 0.15;
  }
  if (clampedWeek <= 8) {
    return 0.55 + (clampedWeek - 4) * 0.07;
  }
  return 0.68 + ((clampedWeek - 9) / 31) * 0.64;
};

const Baby3DIllustration = ({ size = 260, week = 12 }) => {
  const stage = getBabyIllustrationStage(week);
  const scale = getBabyIllustrationScale(week);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      accessible
      accessibilityLabel={`3D-style baby illustration for week ${week}`}
    >
      <Defs>
        <RadialGradient id="babySkin" cx="34%" cy="24%" r="78%">
          <Stop offset="0%" stopColor="#FFE6C9" />
          <Stop offset="42%" stopColor="#EFB38E" />
          <Stop offset="76%" stopColor="#CD8064" />
          <Stop offset="100%" stopColor="#8F4D48" />
        </RadialGradient>
        <RadialGradient id="babyHead" cx="32%" cy="25%" r="78%">
          <Stop offset="0%" stopColor="#FFF0D6" />
          <Stop offset="44%" stopColor="#F2BD98" />
          <Stop offset="78%" stopColor="#D68A6D" />
          <Stop offset="100%" stopColor="#9A554C" />
        </RadialGradient>
        <RadialGradient id="babyHighlight" cx="30%" cy="20%" r="75%">
          <Stop offset="0%" stopColor="#FFF5E7" stopOpacity="0.9" />
          <Stop offset="100%" stopColor="#F2B38C" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="softShadow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#8D473A" stopOpacity="0.23" />
          <Stop offset="100%" stopColor="#8D473A" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="eggShell" cx="32%" cy="24%" r="78%">
          <Stop offset="0%" stopColor="#FFF5F8" />
          <Stop offset="58%" stopColor="#F2B7C9" />
          <Stop offset="100%" stopColor="#B85D78" />
        </RadialGradient>
        <RadialGradient id="cellGlow" cx="35%" cy="28%" r="80%">
          <Stop offset="0%" stopColor="#FFF4DC" />
          <Stop offset="58%" stopColor="#F2B48B" />
          <Stop offset="100%" stopColor="#B7675A" />
        </RadialGradient>
      </Defs>

      {stage === 'egg' ? (
        <G>
          <Ellipse cx="256" cy="270" rx="42" ry="53" fill="url(#eggShell)" />
          <Ellipse
            cx="242"
            cy="250"
            rx="17"
            ry="23"
            fill="url(#babyHighlight)"
          />
          <Path
            d="M231 239 C239 228 251 223 260 226"
            fill="none"
            stroke="#FFFFFF"
            strokeLinecap="round"
            strokeOpacity="0.65"
            strokeWidth="7"
          />
          <Ellipse cx="256" cy="332" rx="45" ry="11" fill="url(#softShadow)" />
        </G>
      ) : null}

      {stage === 'cells' ? (
        <G
          transform={`translate(256 256) scale(${scale}) translate(-256 -256)`}
        >
          <Circle cx="230" cy="256" r="31" fill="url(#cellGlow)" />
          <Circle cx="282" cy="256" r="31" fill="url(#babyHead)" />
          {week >= 3 ? (
            <>
              <Circle cx="230" cy="205" r="28" fill="url(#babyHead)" />
              <Circle cx="282" cy="205" r="28" fill="url(#cellGlow)" />
              <Circle cx="230" cy="307" r="28" fill="url(#cellGlow)" />
              <Circle cx="282" cy="307" r="28" fill="url(#babyHead)" />
            </>
          ) : null}
          <Ellipse cx="256" cy="363" rx="82" ry="16" fill="url(#softShadow)" />
        </G>
      ) : null}

      {stage === 'embryo' ? (
        <G
          transform={`translate(256 256) scale(${scale}) translate(-256 -256)`}
        >
          <Ellipse cx="256" cy="385" rx="112" ry="22" fill="url(#softShadow)" />
          <Path
            d="M256 143 C210 143 179 174 181 214 C182 250 210 272 241 270 C267 268 278 247 277 230 C276 215 264 207 251 210 C239 212 235 224 241 232 C246 238 257 238 261 232 C266 255 245 269 222 259 C195 248 184 221 196 192 C209 161 237 155 256 161 C285 170 293 202 282 228 C270 259 240 277 225 307 C213 333 225 356 253 358 C281 360 301 340 297 321"
            fill="none"
            stroke="url(#babySkin)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="44"
          />
          <Circle cx="253" cy="143" r="43" fill="url(#babyHead)" />
          <Circle cx="268" cy="137" r="3" fill="#75423F" />
          <Path
            d="M274 153 C281 157 281 162 275 165"
            fill="none"
            stroke="#A85B50"
            strokeLinecap="round"
            strokeWidth="3"
          />
          <Path
            d="M220 211 C233 223 239 239 236 252"
            fill="none"
            stroke="#FFF0D6"
            strokeLinecap="round"
            strokeOpacity="0.6"
            strokeWidth="7"
          />
        </G>
      ) : null}

      {stage === 'baby' ? (
        <G
          transform={`translate(256 160) scale(${scale}) translate(-256 -160)`}
        >
          <Ellipse cx="258" cy="404" rx="145" ry="28" fill="url(#softShadow)" />
          <Path
            d="M238 211 C277 211 309 236 319 274 C330 315 309 352 278 373 C248 394 209 382 192 352 C174 320 187 286 208 260 C222 244 230 227 238 211 Z"
            fill="url(#babySkin)"
          />
          <Path
            d="M232 227 C204 246 196 284 204 315"
            fill="none"
            stroke="#FFE4C8"
            strokeLinecap="round"
            strokeOpacity="0.55"
            strokeWidth="9"
          />
          <Path
            d="M267 74 C233 53 187 65 159 96 C130 129 136 179 158 210 C174 232 198 244 222 235 C239 229 248 211 260 199 C270 189 286 184 295 173 C302 164 289 155 281 149 C296 137 292 124 279 117 C290 103 284 87 267 74 Z"
            fill="url(#babyHead)"
          />
          <Ellipse
            cx="190"
            cy="113"
            rx="45"
            ry="52"
            fill="url(#babyHighlight)"
            opacity="0.72"
          />
          <Path
            d="M276 126 C286 132 287 140 280 147 C287 152 294 158 290 164 C287 170 277 174 269 178"
            fill="none"
            stroke="#A85B50"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.65"
            strokeWidth="3"
          />
          <Path
            d="M263 178 C270 181 275 180 279 177"
            fill="none"
            stroke="#8D4B48"
            strokeLinecap="round"
            strokeWidth="3"
          />
          <Circle cx="239" cy="164" r="3" fill="#75423F" />
          <Ellipse
            cx="178"
            cy="172"
            rx="15"
            ry="19"
            fill="url(#babySkin)"
            stroke="#C77B62"
            strokeWidth="2"
          />
          <Ellipse
            cx="178"
            cy="172"
            rx="6"
            ry="9"
            fill="#A85B50"
            opacity="0.7"
          />
          <Path
            d="M245 224 C264 221 278 231 280 245 C282 256 271 263 261 255 L245 243"
            fill="none"
            stroke="url(#babySkin)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="19"
          />
          <Path
            d="M262 251 C267 244 274 244 279 249"
            fill="none"
            stroke="#FFE5C8"
            strokeLinecap="round"
            strokeOpacity="0.75"
            strokeWidth="5"
          />
          <Path
            d="M216 231 C202 243 201 259 211 272 C219 281 232 278 233 268"
            fill="none"
            stroke="url(#babySkin)"
            strokeLinecap="round"
            strokeWidth="17"
          />
          <Path
            d="M279 312 C310 292 341 297 344 315 C347 333 327 345 307 338 L282 329"
            fill="none"
            stroke="url(#babySkin)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="28"
          />
          <Path
            d="M269 342 C294 356 313 367 302 382 C291 397 270 382 253 367 L235 348"
            fill="none"
            stroke="url(#babySkin)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="25"
          />
          <Path
            d="M336 307 C350 302 357 306 357 313 C357 320 349 323 341 319"
            fill="none"
            stroke="#F1BD99"
            strokeLinecap="round"
            strokeWidth="11"
          />
          <Path
            d="M297 377 C308 376 315 381 311 388 C307 395 296 391 289 385"
            fill="none"
            stroke="#F1BD99"
            strokeLinecap="round"
            strokeWidth="10"
          />
          <Path
            d="M273 278 C282 296 282 318 273 335"
            fill="none"
            stroke="#FFE2C4"
            strokeLinecap="round"
            strokeOpacity="0.55"
            strokeWidth="7"
          />
        </G>
      ) : null}
    </Svg>
  );
};

export default Baby3DIllustration;
