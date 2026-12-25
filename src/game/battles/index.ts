import type { Battle } from '../battle.ts';
import { hydaspes } from './greek.ts';
import { marathon } from './marathon.ts';
import { gettysburg, prokhorovka } from './modern.ts';

export const BATTLES: Battle[] = [marathon, hydaspes, gettysburg, prokhorovka];
