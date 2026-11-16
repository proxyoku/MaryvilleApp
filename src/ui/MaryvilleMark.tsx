import Svg, { Path } from 'react-native-svg';

/**
 * Placeholder "M" mark. Replace with the official Maryville logo files from
 * University Marketing before release (brand use needs their approval).
 */
export function MaryvilleMark({ size = 30 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.87} viewBox="0 0 30 26">
      <Path d="M2 24V2h6l7 10 7-10h6v22h-6V12l-7 9-7-9v12z" fill="#C8102E" />
    </Svg>
  );
}
