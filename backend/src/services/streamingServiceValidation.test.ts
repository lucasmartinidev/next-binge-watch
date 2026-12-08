import { describe, expect, it } from 'vitest';
import {
  validateCountries,
  validateOptionalHttpUrl,
  validateRequiredHttpUrl,
  validateServiceId,
  validateServiceName,
  validateStatusFilter,
} from './streamingServiceValidation';

const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 2048;

describe('streamingServiceValidation', () => {
  describe('UT-01: validateServiceName', () => {
    it('trims valid names and rejects empty, non-string, or oversized values', () => {
      expect(validateServiceName('  Viki Rakuten  ')).toBe('Viki Rakuten');
      expect(validateServiceName('A'.repeat(MAX_NAME_LENGTH))).toHaveLength(MAX_NAME_LENGTH);
      expect(() => validateServiceName('   ')).toThrow('streamingServices.invalidName');
      expect(() => validateServiceName(null)).toThrow('streamingServices.invalidName');
      expect(() => validateServiceName('A'.repeat(MAX_NAME_LENGTH + 1))).toThrow('streamingServices.invalidName');
    });
  });

  describe('UT-02: validateRequiredHttpUrl & validateOptionalHttpUrl', () => {
    it('accepts trimmed http/https URLs and rejects invalid or dangerous schemes', () => {
      expect(validateRequiredHttpUrl('  https://www.viki.com  ')).toBe('https://www.viki.com');
      expect(validateRequiredHttpUrl('http://stream.local:8080/app')).toBe('http://stream.local:8080/app');
      expect(() => validateRequiredHttpUrl(123)).toThrow('streamingServices.invalidWebsiteUrl');
      expect(() => validateRequiredHttpUrl('   ')).toThrow('streamingServices.invalidWebsiteUrl');
      expect(() => validateRequiredHttpUrl('javascript:alert(1)')).toThrow('streamingServices.invalidWebsiteUrl');
      expect(() => validateRequiredHttpUrl('ftp://files.example.com')).toThrow('streamingServices.invalidWebsiteUrl');
      expect(() => validateRequiredHttpUrl(`https://a.com/${'x'.repeat(MAX_URL_LENGTH)}`)).toThrow(
        'streamingServices.invalidWebsiteUrl',
      );
    });

    it('normalizes omitted or blank logoUrl to null and rejects invalid logo values', () => {
      expect(validateOptionalHttpUrl(undefined)).toBeNull();
      expect(validateOptionalHttpUrl(null)).toBeNull();
      expect(validateOptionalHttpUrl('   ')).toBeNull();
      expect(validateOptionalHttpUrl('  https://cdn.example.com/logo.png ')).toBe(
        'https://cdn.example.com/logo.png',
      );
      expect(() => validateOptionalHttpUrl(42)).toThrow('streamingServices.invalidLogoUrl');
      expect(() => validateOptionalHttpUrl('data:image/png;base64,AAA')).toThrow('streamingServices.invalidLogoUrl');
      expect(() => validateOptionalHttpUrl('not-a-url')).toThrow('streamingServices.invalidLogoUrl');
    });
  });

  describe('UT-03: validateCountries', () => {
    it('defaults to BR when omitted and uppercases/deduplicates valid ISO-2 codes', () => {
      expect(validateCountries(undefined)).toEqual(['BR']);
      expect(validateCountries([' br ', 'US', 'br', 'pt'])).toEqual(['BR', 'US', 'PT']);
    });

    it('rejects non-arrays, empty arrays, and non-ISO-2 entries', () => {
      expect(() => validateCountries([])).toThrow('streamingServices.invalidCountries');
      expect(() => validateCountries(null)).toThrow('streamingServices.invalidCountries');
      expect(() => validateCountries(['BRA'])).toThrow('streamingServices.invalidCountries');
      expect(() => validateCountries(['B1'])).toThrow('streamingServices.invalidCountries');
      expect(() => validateCountries([123])).toThrow('streamingServices.invalidCountries');
    });
  });

  describe('UT-04: validateStatusFilter & validateServiceId', () => {
    it('normalizes valid status filters and rejects unknown filter values', () => {
      expect(validateStatusFilter(undefined)).toBe('all');
      expect(validateStatusFilter('')).toBe('all');
      expect(validateStatusFilter('active')).toBe('active');
      expect(validateStatusFilter('inactive')).toBe('inactive');
      expect(() => validateStatusFilter('archived')).toThrow('streamingServices.invalidStatusFilter');
    });

    it('validates and lowercases service UUID identifiers', () => {
      expect(validateServiceId('550E8400-E29B-41D4-A716-446655440000')).toBe(
        '550e8400-e29b-41d4-a716-446655440000',
      );
      expect(() => validateServiceId('not-a-uuid')).toThrow('common.invalidId');
    });
  });
});
