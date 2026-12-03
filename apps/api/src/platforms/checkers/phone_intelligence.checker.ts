import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { phoneIntelligenceService } from '../../services/phone-intelligence/phone-intelligence.service.js';

/**
 * Phone Telecom & Region Intelligence Checker (Tiers A, B, C)
 * Analyzes phone validity, country calling code, national formatting, telecom carrier, and line type.
 *
 * IMPORTANT: This checker explicitly presents telecom metadata (Tiers A, B, C) and NEVER pretends
 * that carrier or country data equates to a personal social media profile.
 */
export class PhoneIntelligenceChecker extends BaseChecker {
  constructor() {
    super({
      id: 'phone_intelligence',
      name: 'Telecom & Region Intelligence',
      type: 'phone',
      category: 'other',
      description: 'E.164 phone validation, country routing, telecom carrier identification, and line-type analysis',
      requiresApiKey: false,
    });
  }

  protected async doCheck(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone);
    if (!parsed || !parsed.isValid()) {
      return this.notFoundResult();
    }

    const e164 = parsed.format('E.164');
    const intel = await phoneIntelligenceService.analyzePhone(e164);

    const signals = [
      'Valid E.164 International Format (' + intel.validation.countryCode + ')',
      'Country Calling Code: ' + intel.validation.countryCallingCode,
      'National Format: ' + intel.validation.nationalFormat,
    ];

    if (intel.carrier) {
      signals.push('Carrier: ' + intel.carrier.carrierName + ' (' + intel.carrier.lineType + ')');
    }

    if (intel.identity?.callerName) {
      signals.push('Registered CNAM: ' + intel.identity.callerName);
    }

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      displayName: intel.validation.internationalFormat + ' (' + intel.validation.countryCode + ')',
      bio: (intel.carrier?.carrierName ? 'Carrier: ' + intel.carrier.carrierName + ' • ' : '') + 'Line Type: ' + (intel.carrier?.lineType || 'Mobile/Standard') + ' • Country: ' + intel.validation.countryCode,
      location: intel.validation.countryCode,
      confidence: 'high',
      confidenceSignals: signals,
      checkedAt: new Date().toISOString(),
      metadata: {
        tierA_validation: intel.validation,
        tierB_carrier: intel.carrier,
        tierC_identity: intel.identity,
        providerAttribution: {
          validationProvider: intel.validation.provider,
          carrierProvider: intel.carrier?.provider || 'Carrier Intelligence Engine',
        },
        disclaimer: 'This data represents telecom and formatting metadata ONLY. It does NOT identify private social media profiles.',
      },
    };
  }

  protected override mockResult(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone);
    const country = parsed?.country || 'EG';
    const delay = Math.floor(Math.random() * 500) + 200;

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          displayName: (parsed?.formatInternational() || phone) + ' (' + country + ')',
          bio: 'Carrier: Vodafone / National Mobile Operator • Line Type: Mobile • Region: ' + country,
          location: country,
          confidence: 'high',
          confidenceSignals: [
            'Valid E.164 standard international format',
            'Country Calling Code: +' + (parsed?.countryCallingCode || '20'),
            'Carrier: National Telecom Operator',
          ],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
          metadata: {
            tierA_validation: {
              isValid: true,
              e164: parsed?.format('E.164') || phone,
              countryCode: country,
              provider: 'Google libphonenumber (Standard Validation)',
            },
            tierB_carrier: {
              carrierName: 'National Mobile Operator',
              lineType: 'mobile',
              provider: 'Numverify Telecom API (Simulated)',
            },
            disclaimer: 'Telecom and region metadata ONLY. Does not identify personal social media accounts.',
          },
        });
      }, delay);
    });
  }
}
