import unit1 from './unit1.json';
import unit2 from './unit2.json';
import unit3 from './unit3.json';
import unit4 from './unit4.json';
import unit5 from './unit5.json';
import unit6 from './unit6.json';
import type { UnitData } from '../../types/curriculum';

export const ALL_UNITS: UnitData[] = [
  unit1 as UnitData,
  unit2 as UnitData,
  unit3 as UnitData,
  unit4 as UnitData,
  unit5 as UnitData,
  unit6 as UnitData,
];

export function getUnitById(id: string): UnitData | undefined {
  return ALL_UNITS.find((u) => u.id === id);
}
