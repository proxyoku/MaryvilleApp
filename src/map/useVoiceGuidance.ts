import * as Speech from 'expo-speech';
import { useEffect, useRef } from 'react';

import { formatDistance } from './geo';

/**
 * Spoken directions while navigating, like a car GPS:
 * announces the start, each upcoming turn (once, when it's close), and arrival.
 */
export function useVoiceGuidance(opts: {
  active: boolean;
  muted: boolean;
  destination: string | null;
  firstInstruction: string | null;
  next: { instruction: string; meters: number } | null;
  arrived: boolean;
}) {
  const { active, muted, destination, firstInstruction, next, arrived } = opts;
  const spoken = useRef(new Set<string>());

  const say = (text: string) => {
    if (muted) return;
    Speech.stop().catch(() => {});
    Speech.speak(text, { language: 'en-US', rate: 1.0 });
  };

  // Start of a trip
  useEffect(() => {
    if (!active) {
      spoken.current.clear();
      Speech.stop().catch(() => {});
      return;
    }
    if (destination) say(`Starting route to ${destination}. ${firstInstruction ?? ''}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, destination]);

  // Upcoming turn: announce once when within about 150 feet
  useEffect(() => {
    if (!active || !next || next.meters > 45) return;
    const key = `step:${next.instruction}`;
    if (spoken.current.has(key)) return;
    spoken.current.add(key);
    say(`In ${formatDistance(next.meters).replace('ft', 'feet').replace('mi', 'miles')}, ${next.instruction}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, next?.instruction, next && next.meters <= 45]);

  // Arrival
  useEffect(() => {
    if (!active || !arrived || spoken.current.has('arrived')) return;
    spoken.current.add('arrived');
    say(`You have arrived at ${destination ?? 'your destination'}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, arrived]);
}
