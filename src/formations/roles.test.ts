import {
  getPositionFamiliarity,
  migrateLegacyPosition,
  normalizeRoleCode,
  resolveRoleFromCoords,
} from './roles';

describe('Football Manager tactical roles', () => {
  it('resolves dynamic roles from canonical coordinates', () => {
    expect(resolveRoleFromCoords(50, 91)).toBe('GK');
    expect(resolveRoleFromCoords(50, 77)).toBe('CB');
    expect(resolveRoleFromCoords(16, 74)).toBe('LB');
    expect(resolveRoleFromCoords(84, 74)).toBe('RB');
    expect(resolveRoleFromCoords(50, 58)).toBe('CDM');
    expect(resolveRoleFromCoords(50, 48)).toBe('CM');
    expect(resolveRoleFromCoords(50, 32)).toBe('CAM');
    expect(resolveRoleFromCoords(80, 32)).toBe('RW');
    expect(resolveRoleFromCoords(20, 32)).toBe('LW');
    expect(resolveRoleFromCoords(50, 18)).toBe('ST');
  });

  it('evaluates natural, accomplished, and out-of-position familiarity', () => {
    expect(getPositionFamiliarity(['RW', 'ST'], 'RW')).toBe('natural');
    expect(getPositionFamiliarity(['RW', 'ST'], 'ST')).toBe('accomplished');
    expect(getPositionFamiliarity(['RW', 'ST'], 'CB')).toBe('out-of-position');
    expect(getPositionFamiliarity([], 'CB')).toBe('unknown');
  });

  it('migrates legacy position buckets and normalizes preset codes', () => {
    expect(migrateLegacyPosition('GK')).toEqual(['GK']);
    expect(migrateLegacyPosition('DEF')).toEqual(['CB']);
    expect(migrateLegacyPosition('MID')).toEqual(['CM']);
    expect(migrateLegacyPosition('FWD')).toEqual(['ST']);
    expect(normalizeRoleCode('LCB')).toBe('CB');
    expect(normalizeRoleCode('RCM')).toBe('CM');
  });
});
