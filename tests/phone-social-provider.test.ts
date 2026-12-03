import { describe, it, expect } from 'vitest';
import { FullContactPhoneSocialProvider } from '../apps/api/src/services/phone-social/providers/fullcontact.provider';
import { ReverseContactPhoneSocialProvider } from '../apps/api/src/services/phone-social/providers/reverse-contact.provider';
import { PhoneSocialCoordinator } from '../apps/api/src/services/phone-social/phone-social.coordinator';

describe('Phone-to-Social Provider Resolution Suite (Phone -> Facebook)', () => {
  describe('1. FullContact Person API v3 Parser & Extractor', () => {
    const provider = new FullContactPhoneSocialProvider();

    it('extracts verified Facebook profile from FullContact v3 details.profiles map', () => {
      const mockPayload = {
        fullName: 'Jane Smith',
        avatar: 'https://img.fullcontact.com/avatar.jpg',
        bio: 'Tech entrepreneur & consultant',
        location: 'San Francisco, CA, United States',
        details: {
          profiles: {
            facebook: {
              url: 'https://www.facebook.com/janesmith.public',
              username: 'janesmith.public',
              userid: '10002847291',
            },
            linkedin: {
              url: 'https://www.linkedin.com/in/janesmith',
            },
          },
        },
      };

      const result = provider.parseFullContactResponse(mockPayload, '+14155552671', 'facebook');
      expect(result.status).toBe('FOUND');
      expect(result.profileUrl).toBe('https://www.facebook.com/janesmith.public');
      expect(result.username).toBe('janesmith.public');
      expect(result.displayName).toBe('Jane Smith');
      expect(result.provider).toBe('FullContact Person API v3');
      expect(result.evidence).toContain('FullContact');
      expect(result.evidence).toContain('+14155552671');
    });

    it('extracts top-level facebook field when details.profiles is omitted', () => {
      const mockPayload = {
        fullName: 'Alex Vance',
        facebook: 'https://facebook.com/alex.vance',
      };

      const result = provider.parseFullContactResponse(mockPayload, '+12065550100', 'facebook');
      expect(result.status).toBe('FOUND');
      expect(result.profileUrl).toBe('https://facebook.com/alex.vance');
      expect(result.displayName).toBe('Alex Vance');
    });

    it('returns NOT_FOUND and does NOT fabricate Facebook profile when record lacks Facebook', () => {
      const mockPayload = {
        fullName: 'Robert Taylor',
        details: {
          profiles: {
            linkedin: { url: 'https://linkedin.com/in/roberttaylor' },
            twitter: { url: 'https://twitter.com/robertt' },
          },
        },
      };

      const result = provider.parseFullContactResponse(mockPayload, '+14155559999', 'facebook');
      expect(result.status).toBe('NOT_FOUND');
      expect(result.profileUrl).toBeUndefined();
      expect(result.evidence).toContain('no Facebook profile was associated');
    });
  });

  describe('2. Reverse Contact OSINT Provider Parser', () => {
    const provider = new ReverseContactPhoneSocialProvider();

    it('extracts verified Facebook profile from Reverse Contact person object', () => {
      const mockPayload = {
        status: 'success',
        person: {
          name: 'Sarah Connor',
          facebook: 'https://facebook.com/sarah.connor.official',
          location: 'Los Angeles, CA',
        },
      };

      const result = provider.parseReverseContactResponse(mockPayload, '+13105550199', 'facebook');
      expect(result.status).toBe('FOUND');
      expect(result.profileUrl).toBe('https://facebook.com/sarah.connor.official');
      expect(result.displayName).toBe('Sarah Connor');
      expect(result.provider).toBe('Reverse Contact OSINT API');
    });

    it('returns NOT_FOUND when Reverse Contact record has no Facebook link', () => {
      const mockPayload = {
        status: 'success',
        person: {
          name: 'John Doe',
          linkedin: 'https://linkedin.com/in/johndoe',
        },
      };

      const result = provider.parseReverseContactResponse(mockPayload, '+13105550199', 'facebook');
      expect(result.status).toBe('NOT_FOUND');
      expect(result.profileUrl).toBeUndefined();
    });
  });

  describe('3. PhoneSocialCoordinator Lifecycle & Provenance', () => {
    const coordinator = new PhoneSocialCoordinator();

    it('returns NOT_CONFIGURED with descriptive guidance when no provider credentials exist', async () => {
      // Temporarily ensure no environment keys for this test
      const originalFc = process.env['FULLCONTACT_API_KEY'];
      const originalRc = process.env['REVERSE_CONTACT_API_KEY'];
      delete process.env['FULLCONTACT_API_KEY'];
      delete process.env['REVERSE_CONTACT_API_KEY'];

      const res = await coordinator.lookupSocialByPhone('+201012345678', 'facebook');
      expect(res.status).toBe('NOT_CONFIGURED');
      expect(res.evidence).toContain('FULLCONTACT_API_KEY');

      // Restore
      if (originalFc) process.env['FULLCONTACT_API_KEY'] = originalFc;
      if (originalRc) process.env['REVERSE_CONTACT_API_KEY'] = originalRc;
    });

    it('has all three production-ready provider adapters registered', () => {
      const providers = coordinator.getProviders();
      const ids = providers.map((p) => p.id);
      expect(ids).toContain('fullcontact');
      expect(ids).toContain('reverse_contact');
      expect(ids).toContain('generic_osint');
    });
  });
});
