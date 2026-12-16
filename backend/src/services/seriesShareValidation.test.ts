import { describe, expect, it } from 'vitest';
import { validateCreateSeriesShareBody, validateShareIdParam } from './seriesShareValidation';

const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';

describe('seriesShareValidation (UT-01)', () => {
  it('validates positive seriesId, deduplicated 1..50 recipients, trimmed note, and shareId', () => {
    expect(validateCreateSeriesShareBody({ seriesId: 169, recipientUserIds: [U1, U1, U2], note: '  Must watch!  ' })).toEqual({
      seriesId: 169,
      recipientUserIds: [U1, U2],
      note: 'Must watch!',
    });
    expect(validateCreateSeriesShareBody({ seriesId: 169, recipientUserIds: [U1], note: '   ' }).note).toBeNull();
    expect(validateShareIdParam(U1)).toBe(U1);
  });

  it('rejects invalid seriesId, empty or >50 recipients, >280 note, and invalid shareId', () => {
    expect(() => validateCreateSeriesShareBody({ seriesId: 0, recipientUserIds: [U1] })).toThrow();
    expect(() => validateCreateSeriesShareBody({ seriesId: 1.5, recipientUserIds: [U1] })).toThrow();
    expect(() => validateCreateSeriesShareBody({ seriesId: 1, recipientUserIds: [] })).toThrow();
    const tooMany = Array.from({ length: 51 }, (_, i) => `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`);
    expect(() => validateCreateSeriesShareBody({ seriesId: 1, recipientUserIds: tooMany })).toThrow();
    expect(() => validateCreateSeriesShareBody({ seriesId: 1, recipientUserIds: ['bad'] })).toThrow();
    expect(() => validateCreateSeriesShareBody({ seriesId: 1, recipientUserIds: [U1], note: 123 })).toThrow();
    expect(() => validateCreateSeriesShareBody({ seriesId: 1, recipientUserIds: [U1], note: 'x'.repeat(281) })).toThrow();
    expect(() => validateShareIdParam('bad-uuid')).toThrow();
  });
});
