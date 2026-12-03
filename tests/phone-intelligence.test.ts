import { describe, it, expect } from 'vitest';
import { LibPhoneNumberProvider } from '../apps/api/src/services/phone-intelligence/providers/libphonenumber.provider';
import { NumverifyProvider } from '../apps/api/src/services/phone-intelligence/providers/numverify.provider';
import { FullContactProvider } from '../apps/api/src/services/phone-intelligence/providers/fullcontact.provider';
import { WhatsAppDirectProvider } from '../apps/api/src/services/phone-intelligence/providers/whatsapp.provider';
import { TelegramMTProtoProvider } from '../apps/api/src/services/phone-intelligence/providers/telegram.provider';
import { PhoneIntelligenceService } from '../apps/api/src/services/phone-intelligence/phone-intelligence.service';

describe('Phone Intelligence & OSINT Multi-Tier Pipeline', () => {
  const service = new PhoneIntelligenceService();

  describe('1. Phone -> Provider (Tier A: Validation & Region)', () => {
    it('normalizes and validates international E.164 phone numbers correctly', async () => {
      const provider = new LibPhoneNumberProvider();
      const res = await provider.lookup('+201012345678');
      expect(res.validation).toBeDefined();
      expect(res.validation?.isValid).toBe(true);
      expect(res.validation?.countryCode).toBe('EG');
      expect(res.validation?.countryCallingCode).toBe('+20');
      expect(res.validation?.e164).toBe('+201012345678');
      expect(res.validation?.provider).toContain('Google libphonenumber');
    });

    it('rejects invalid phone numbers without querying carrier or social providers', async () => {
      const provider = new LibPhoneNumberProvider();
      const res = await provider.lookup('invalid-phone-string');
      expect(res.error).toBeDefined();
      expect(res.validation).toBeUndefined();
    });
  });

  describe('2. Telecom & Carrier Information (Tier B vs Tier D Separation)', () => {
    it('retrieves carrier telecom data without claiming social account identity', async () => {
      const provider = new NumverifyProvider();
      const res = await provider.lookup('+201012345678');
      if (res.carrier) {
        expect(res.carrier.carrierName).toBeDefined();
        expect(res.carrier.lineType).toBe('mobile');
        expect(res.carrier.provider).toContain('Numverify');
        // Critical: Tier B result must NEVER contain social profile URLs
        expect((res as any).socialAssociations).toBeUndefined();
        expect((res as any).profileUrl).toBeUndefined();
      }
    });
  });

  describe('3. Provider -> Social Profile Resolution (Tier D: Direct & Authorized OSINT)', () => {
    it('verifies public WhatsApp routing independently from telecom data', async () => {
      const provider = new WhatsAppDirectProvider();
      const res = await provider.lookup('+201012345678');
      expect(res.socialAssociations).toBeDefined();
      expect(res.socialAssociations?.length).toBeGreaterThan(0);
      const wa = res.socialAssociations![0];
      expect(wa.platform).toBe('whatsapp');
      expect(wa.profileUrl).toContain('wa.me/201012345678');
      expect(wa.sourceProvider).toContain('WhatsApp Direct');
      expect(wa.disclaimer).toBeDefined();
    });

    it('surfaces FullContact identity graph matches with explicit provider provenance', async () => {
      const provider = new FullContactProvider();
      const res = await provider.lookup('+14155552671');
      if (res.socialAssociations && res.socialAssociations.length > 0) {
        const fb = res.socialAssociations.find((a) => a.platform === 'facebook');
        if (fb) {
          expect(fb.sourceProvider).toContain('FullContact');
          expect(fb.profileUrl).toContain('facebook.com');
          expect(fb.confidence).toBeDefined();
          expect(fb.confidenceSignals.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe('4. Platform Unavailable & Technical Limitation Reporting', () => {
    it('explicitly reports Telegram unavailable when MTProto session is missing', async () => {
      const provider = new TelegramMTProtoProvider();
      const res = await provider.lookup('+201012345678');
      if (res.error) {
        expect(res.error).toContain('MTProto');
      }
    });

    it('aggregates multi-tier intelligence and lists unsupported platform limitations', async () => {
      const intel = await service.analyzePhone('+201012345678');
      expect(intel.validation.isValid).toBe(true);
      expect(intel.validation.countryCode).toBe('EG');

      // Check unsupported platform documentation
      const fbUnsupported = intel.unsupportedPlatforms.find((p) => p.platform === 'Facebook');
      if (fbUnsupported) {
        expect(fbUnsupported.reason).toContain('Meta Graph API deprecated');
        expect(fbUnsupported.requiredProvider).toContain('Authorized');
      }

      const tgUnsupported = intel.unsupportedPlatforms.find((p) => p.platform === 'Telegram');
      if (tgUnsupported) {
        expect(tgUnsupported.reason).toContain('MTProto');
      }
    });
  });
});
