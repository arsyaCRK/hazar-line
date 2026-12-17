import { describe, expect, it } from 'vitest';
import { calculateRoute, getAvailableModes } from './calculator';

describe('getAvailableModes', () => {
  it('returns only local for domestic pairs', () => {
    expect(getAvailableModes('ashgabat', 'turkmenbashy')).toEqual(['local']);
    expect(getAvailableModes('mary', 'dashoguz')).toEqual(['local']);
  });

  it('returns empty array when origin equals destination', () => {
    expect(getAvailableModes('ashgabat', 'ashgabat')).toEqual([]);
  });

  it('returns corridor allowedModes for external destinations', () => {
    expect(getAvailableModes('ashgabat', 'istanbul')).toEqual([
      'maritime',
      'international',
    ]);
    expect(getAvailableModes('ashgabat', 'baku')).toEqual(['maritime']);
    expect(getAvailableModes('ashgabat', 'tashkent')).toEqual(['international']);
  });
});

describe('calculateRoute', () => {
  it('matches spec reference #1: local Ashgabat -> Turkmenbashy 20t general', () => {
    const res = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'turkmenbashy',
      preferredMode: 'auto',
      cargoType: 'general',
      weightTons: 20,
    });

    expect(res.resolvedMode).toBe('local');
    expect(res.availableModes).toEqual(['local']);
    expect(res.distanceKm).toBe(580);
    expect(res.transitDaysMin).toBe(1);
    expect(res.transitDaysMax).toBe(2);
    expect(res.priceUsdMin).toBe(700);
    expect(res.priceUsdMax).toBe(850);
    expect(res.viaHubIds).toEqual([]);
    expect(res.equipmentSuggestion).toBe('13.6m Tilt');
  });

  it('applies local minimum shipment threshold ($280) for 2t general', () => {
    const res = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'turkmenbashy',
      preferredMode: 'auto',
      cargoType: 'general',
      weightTons: 2,
    });

    expect(res.priceUsdMin).toBe(250);
    expect(res.priceUsdMax).toBe(300);
  });

  it('matches spec reference #2: maritime with pre-carriage Ashgabat -> Istanbul 15t container', () => {
    const res = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'istanbul',
      preferredMode: 'auto',
      cargoType: 'container',
      weightTons: 15,
    });

    expect(res.resolvedMode).toBe('maritime');
    expect(res.availableModes).toEqual(['maritime', 'international']);
    expect(res.distanceKm).toBe(3030);
    expect(res.transitDaysMin).toBe(7);
    expect(res.transitDaysMax).toBe(10);
    expect(res.priceUsdMin).toBe(2450);
    expect(res.priceUsdMax).toBe(2950);
    expect(res.viaHubIds).toEqual(['turkmenbashy', 'baku', 'poti']);
    expect(res.equipmentSuggestion).toBe('40ft HC');
  });

  it('matches spec reference #3: international + reefer Ashgabat -> Tashkent 18t', () => {
    const res = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'tashkent',
      preferredMode: 'auto',
      cargoType: 'reefer',
      weightTons: 18,
    });

    expect(res.resolvedMode).toBe('international');
    expect(res.availableModes).toEqual(['international']);
    expect(res.distanceKm).toBe(1280);
    expect(res.transitDaysMin).toBe(4);
    expect(res.transitDaysMax).toBe(6);
    expect(res.priceUsdMin).toBe(2250);
    expect(res.priceUsdMax).toBe(2700);
    expect(res.viaHubIds).toEqual([]);
    expect(res.equipmentSuggestion).toBe('40ft Reefer');
  });

  it('handles oversized cargo (+2 days, 1.45x) on direct maritime Turkmenbashy -> Baku', () => {
    const res = calculateRoute({
      originId: 'turkmenbashy',
      destinationId: 'baku',
      preferredMode: 'auto',
      cargoType: 'oversized',
      weightTons: 10,
    });

    expect(res.resolvedMode).toBe('maritime');
    expect(res.distanceKm).toBe(310);
    expect(res.transitDaysMin).toBe(3);
    expect(res.transitDaysMax).toBe(4);
    expect(res.priceUsdMin).toBe(2050);
    expect(res.priceUsdMax).toBe(2500);
    expect(res.viaHubIds).toEqual([]);
    expect(res.equipmentSuggestion).toBe('Lowbed / OOG Flat-Rack');
  });

  it('falls back to auto mode when an unavailable preferredMode is requested', () => {
    const localFallback = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'mary',
      preferredMode: 'maritime',
      cargoType: 'general',
      weightTons: 10,
    });
    expect(localFallback.resolvedMode).toBe('local');
    expect(localFallback.availableModes).toEqual(['local']);

    const maritimeFallback = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'baku',
      preferredMode: 'international',
      cargoType: 'general',
      weightTons: 10,
    });
    expect(maritimeFallback.resolvedMode).toBe('maritime');
    expect(maritimeFallback.availableModes).toEqual(['maritime']);
    expect(maritimeFallback.equipmentSuggestion).toBe('20ft DC');
  });

  it('honors explicit international mode for Ashgabat -> Istanbul', () => {
    const res = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'istanbul',
      preferredMode: 'international',
      cargoType: 'container',
      weightTons: 8,
    });

    expect(res.resolvedMode).toBe('international');
    expect(res.distanceKm).toBe(3350);
    expect(res.transitDaysMin).toBe(8);
    expect(res.transitDaysMax).toBe(11);
    expect(res.viaHubIds).toEqual(['tehran']);
    expect(res.equipmentSuggestion).toBe('20ft DC');
  });

  it('throws an Error when originId === destinationId', () => {
    expect(() =>
      calculateRoute({
        originId: 'ashgabat',
        destinationId: 'ashgabat',
        preferredMode: 'auto',
        cargoType: 'general',
        weightTons: 10,
      }),
    ).toThrow(Error);
  });

  it('clamps invalid and out-of-range weightTons (NaN, 0, -5 -> 0.5; 999 -> 100)', () => {
    const atMin = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'tashkent',
      preferredMode: 'auto',
      cargoType: 'general',
      weightTons: 0.5,
    });

    for (const badWeight of [Number.NaN, 0, -5, Number.NEGATIVE_INFINITY]) {
      const res = calculateRoute({
        originId: 'ashgabat',
        destinationId: 'tashkent',
        preferredMode: 'auto',
        cargoType: 'general',
        weightTons: badWeight,
      });
      expect(res).toEqual(atMin);
    }

    const atMax = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'tashkent',
      preferredMode: 'auto',
      cargoType: 'general',
      weightTons: 100,
    });

    const overMax = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'tashkent',
      preferredMode: 'auto',
      cargoType: 'general',
      weightTons: 999,
    });
    expect(overMax).toEqual(atMax);
  });

  it('adds +1 day for reefer only on international/maritime, not local', () => {
    const localReefer = calculateRoute({
      originId: 'ashgabat',
      destinationId: 'mary',
      preferredMode: 'local',
      cargoType: 'reefer',
      weightTons: 12,
    });
    expect(localReefer.distanceKm).toBe(350);
    expect(localReefer.transitDaysMin).toBe(1);
    expect(localReefer.transitDaysMax).toBe(1);
    expect(localReefer.equipmentSuggestion).toBe('40ft Reefer');
  });
});
