import { LED_COLOR_MAP } from './componentMeta';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  OpticalLink,
  WirelessLink,
  WirelessProtocol,
} from './types';

export const OPTICAL_MAX_RADIUS = 360;
export const RF_DEFAULT_RANGE = 560;
export const IR_DEFAULT_RANGE = 320;
const IR_HALF_CONE_COS = Math.cos((65 * Math.PI) / 180);

export interface OpticalCouplingOutput {
  opticalLinks: OpticalLink[];
  ldrAddedLight: Record<string, number>;
}

export interface WirelessRxState {
  active: boolean;
  code: number;
  protocol: WirelessProtocol;
  channel: number;
  txId: string;
}

export interface WirelessCouplingOutput {
  wirelessLinks: WirelessLink[];
  rxStates: Record<string, WirelessRxState>;
}

/**
 * Computes spatial optical irradiance from lit LEDs, RGB LEDs, and AC lamps
 * arriving at nearby LDR photoresistors.
 */
export function computeOpticalLinks(
  components: CircuitComponent[],
  compResults: Record<string, ComponentSimulationResult>
): OpticalCouplingOutput {
  const emitters: Array<{
    comp: CircuitComponent;
    brightness: number;
    strength: number;
    color: string;
  }> = [];

  for (const comp of components) {
    const res = compResults[comp.id];
    if (!res) continue;

    if (comp.type === 'led' && res.brightness > 0.05) {
      const hex = LED_COLOR_MAP[comp.properties.color ?? 'red']?.hex ?? '#ef4444';
      emitters.push({
        comp,
        brightness: res.brightness,
        strength: 95,
        color: hex,
      });
    } else if (comp.type === 'led_rgb' && res.rgbChannels) {
      const { r, g, b } = res.rgbChannels;
      const peak = Math.max(r, g, b);
      if (peak > 0.05) {
        const hex = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
        emitters.push({
          comp,
          brightness: peak,
          strength: 95,
          color: hex,
        });
      }
    } else if (comp.type === 'ac_lamp' && res.brightness > 0.05) {
      emitters.push({
        comp,
        brightness: res.brightness,
        strength: 115,
        color: '#f59e0b',
      });
    }
  }

  const opticalLinks: OpticalLink[] = [];
  const ldrAddedLight: Record<string, number> = {};

  if (emitters.length === 0) {
    return { opticalLinks, ldrAddedLight };
  }

  for (const target of components) {
    if (target.type !== 'ldr') continue;
    if (target.properties.opticalCoupling === false) continue;

    let totalAdded = 0;
    for (const em of emitters) {
      const dx = target.x - em.comp.x;
      const dy = target.y - em.comp.y;
      const dist = Math.hypot(dx, dy);
      if (dist > OPTICAL_MAX_RADIUS) continue;

      const falloff = Math.pow(Math.max(0, 1 - dist / OPTICAL_MAX_RADIUS), 1.1);
      // Close placement (e.g. 100-220px) comfortably delivers strong light coupling
      const boost = Math.min(100, Math.round(em.strength * em.brightness * Math.min(1, falloff * 1.45)));
      if (boost >= 3) {
        opticalLinks.push({
          sourceId: em.comp.id,
          targetId: target.id,
          lightPercent: boost,
          color: em.color,
          distance: Math.round(dist),
        });
        totalAdded += boost;
      }
    }

    if (totalAdded > 0) {
      ldrAddedLight[target.id] = Math.min(100, totalAdded);
    }
  }

  return { opticalLinks, ldrAddedLight };
}

/**
 * Computes spatial wireless RF (omnidirectional) and IR (directional cone)
 * packet coupling between powered transmitters and matching receivers.
 */
export function computeWirelessLinks(
  components: CircuitComponent[],
  compResults: Record<string, ComponentSimulationResult>
): WirelessCouplingOutput {
  const activeTx: Array<{
    comp: CircuitComponent;
    protocol: WirelessProtocol;
    channel: number;
    code: number;
    range: number;
  }> = [];

  for (const comp of components) {
    if (comp.type !== 'rf_tx') continue;
    const res = compResults[comp.id];
    if (!res) continue;
    const vcc = res.pinVoltages.vcc ?? 0;
    const gnd = res.pinVoltages.gnd ?? 0;
    const data = res.pinVoltages.data ?? 0;
    const powered = vcc - gnd >= 3.0;
    const triggered = data - gnd >= 2.2;
    if (!powered || !triggered) continue;

    const protocol: WirelessProtocol = comp.properties.signalProtocol ?? 'rf';
    const channel = Math.min(4, Math.max(1, Math.round(comp.properties.channel ?? 1)));
    const code = Math.min(15, Math.max(0, Math.round(comp.properties.dataCode ?? 1)));
    const range = Math.max(
      120,
      comp.properties.wirelessRange ?? (protocol === 'ir' ? IR_DEFAULT_RANGE : RF_DEFAULT_RANGE)
    );
    activeTx.push({ comp, protocol, channel, code, range });
  }

  const wirelessLinks: WirelessLink[] = [];
  const rxStates: Record<string, WirelessRxState> = {};

  if (activeTx.length === 0) {
    return { wirelessLinks, rxStates };
  }

  for (const rx of components) {
    if (rx.type !== 'rf_rx') continue;
    const rxRes = compResults[rx.id];
    if (!rxRes) continue;
    const rxVcc = rxRes.pinVoltages.vcc ?? 0;
    const rxGnd = rxRes.pinVoltages.gnd ?? 0;
    if (rxVcc - rxGnd < 3.0) continue;

    const rxProtocol: WirelessProtocol = rx.properties.signalProtocol ?? 'rf';
    const rxChannel = Math.min(4, Math.max(1, Math.round(rx.properties.channel ?? 1)));

    let bestMatch: { tx: (typeof activeTx)[number]; dist: number } | null = null;
    for (const tx of activeTx) {
      if (tx.protocol !== rxProtocol || tx.channel !== rxChannel) continue;
      const dx = rx.x - tx.comp.x;
      const dy = rx.y - tx.comp.y;
      const dist = Math.hypot(dx, dy);
      if (dist > tx.range) continue;

      if (tx.protocol === 'ir' && dist > 1) {
        const rad = ((tx.comp.rotation % 360) * Math.PI) / 180;
        const fx = Math.cos(rad);
        const fy = Math.sin(rad);
        const dot = (dx * fx + dy * fy) / dist;
        if (dot < IR_HALF_CONE_COS) continue;
      }

      if (!bestMatch || dist < bestMatch.dist) {
        bestMatch = { tx, dist };
      }
    }

    if (bestMatch) {
      wirelessLinks.push({
        txId: bestMatch.tx.comp.id,
        rxId: rx.id,
        channel: bestMatch.tx.channel,
        protocol: bestMatch.tx.protocol,
        dataCode: bestMatch.tx.code,
        distance: Math.round(bestMatch.dist),
      });
      rxStates[rx.id] = {
        active: true,
        code: bestMatch.tx.code,
        protocol: bestMatch.tx.protocol,
        channel: bestMatch.tx.channel,
        txId: bestMatch.tx.comp.id,
      };
    }
  }

  return { wirelessLinks, rxStates };
}
