import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';

import { palette } from '@/constants/colors';

const ARCH = 'M20 108V56a36 36 0 0 1 72 0v52Z';

/** The PRAYR mark: an open doorway with first light inside. Keep in sync with assets/images. */
export function ArchMark({ size = 112 }: { size?: number }) {
  return (
    <Svg width={size * (72 / 112)} height={size * (88 / 112)} viewBox="20 20 72 88">
      <Defs>
        <ClipPath id="arch">
          <Path d={ARCH} />
        </ClipPath>
      </Defs>
      <Path d={ARCH} fill={palette.lavender} />
      <G clipPath="url(#arch)">
        <Circle cx={56} cy={108} r={26} fill={palette.gold} />
      </G>
    </Svg>
  );
}
