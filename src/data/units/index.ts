import { area } from './area';
import { length } from './length';
import { mass } from './mass';
import { pressure } from './pressure';
import { speed } from './speed';
import { temperature } from './temperature';
import type { Units } from './types';
import { volume } from './volume';

/** Every category whose units convert with a factor. Also shipped to the browser: keep it bare. */
export const units: Readonly<Record<string, Units>> = {
  length,
  area,
  volume,
  mass,
  temperature,
  speed,
  pressure,
};
