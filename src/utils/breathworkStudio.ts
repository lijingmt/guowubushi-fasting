import type { Language } from '../i18n/translations';

export type BreathworkProtocolId =
  | 'box_4444'
  | 'calm_478'
  | 'resonance_55'
  | 'sigh_physio';

export interface BreathworkProtocol {
  id: BreathworkProtocolId;
  inhaleSec: number;
  holdInSec: number;
  exhaleSec: number;
  holdOutSec: number;
  titleZh: string;
  titleEn: string;
  titleEs: string;
  subtitleZh: string;
  subtitleEn: string;
  subtitleEs: string;
}

export const BREATHWORK_PROTOCOLS: readonly BreathworkProtocol[] = [
  {
    id: 'box_4444',
    inhaleSec: 4,
    holdInSec: 4,
    exhaleSec: 4,
    holdOutSec: 4,
    titleZh: '箱式 4-4-4-4 · 专注定心',
    titleEn: 'Box 4-4-4-4 · Focus',
    titleEs: 'Caja 4-4-4-4 · Enfoque',
    subtitleZh: '吸4秒 · 屏4秒 · 呼4秒 · 空4秒，3 分钟快速恢复清明与自控',
    subtitleEn: 'Equal 4s sides settle stress spikes and sharpen midday focus',
    subtitleEs: '4s inhalar, retener, exhalar y pausa para enfocar la mente',
  },
  {
    id: 'calm_478',
    inhaleSec: 4,
    holdInSec: 7,
    exhaleSec: 8,
    holdOutSec: 0,
    titleZh: '4-7-8 · 深度降噪助眠',
    titleEn: '4-7-8 · Deep Unwind',
    titleEs: '4-7-8 · Relajación Profunda',
    subtitleZh: '长呼气激活迷走神经，适合焦虑、午后饥饿冲动与睡前放松',
    subtitleEn: 'Long 8s exhale shifts autonomic tone toward deep parasympathetic rest',
    subtitleEs: 'Exhalación larga para activar el sistema parasimpático',
  },
  {
    id: 'resonance_55',
    inhaleSec: 6,
    holdInSec: 0,
    exhaleSec: 6,
    holdOutSec: 0,
    titleZh: '心肺共振 6-6 · 平衡 HRV',
    titleEn: 'Resonance 6-6 · HRV Balance',
    titleEs: 'Resonancia 6-6 · Equilibrio HRV',
    subtitleZh: '每分钟约 5 次匀深呼吸，温和同步心率变异性与呼吸节律',
    subtitleEn: 'Smooth 6s in / 6s out cadence harmonizes breath and heart rhythm',
    subtitleEs: 'Respiración coherente de 5 ciclos por minuto para equilibrar HRV',
  },
  {
    id: 'sigh_physio',
    inhaleSec: 3,
    holdInSec: 1,
    exhaleSec: 6,
    holdOutSec: 0,
    titleZh: '生理性深叹息 · 急刹减压',
    titleEn: 'Physiological Sigh · Fast Reset',
    titleEs: 'Suspiro Fisiológico · Reinicio',
    subtitleZh: '快充吐尽肺泡余气，1 分钟迅速压低心悸、烦躁与嘴馋波',
    subtitleEn: 'Rapid alveolar offload drops acute tension in 60 seconds',
    subtitleEs: 'Descarga rápida de tensión aguda en apenas un minuto',
  },
] as const;

export const POWER_NAP_DURATIONS_MIN = [15, 20, 25] as const;

export interface BreathVisualStep {
  phase: 'inhale' | 'hold_in' | 'exhale' | 'hold_out';
  phaseDurationSec: number;
  phaseRemainingSec: number;
  orbScale: number;
  haptic: 'light' | 'medium' | 'soft' | null;
  label: string;
}

export function computeBreathVisualStep(
  elapsedSec: number,
  protocolId: BreathworkProtocolId,
  language: Language = 'zh'
): BreathVisualStep {
  const proto =
    BREATHWORK_PROTOCOLS.find((p) => p.id === protocolId) || BREATHWORK_PROTOCOLS[0];
  const cycle = proto.inhaleSec + proto.holdInSec + proto.exhaleSec + proto.holdOutSec;
  const s = Math.max(0, Math.floor(elapsedSec)) % Math.max(1, cycle);
  const isZh = language === 'zh' || language === 'zh-Hant';
  const isEs = language === 'es';

  if (s < proto.inhaleSec) {
    const progress = (s + 1) / proto.inhaleSec;
    return {
      phase: 'inhale',
      phaseDurationSec: proto.inhaleSec,
      phaseRemainingSec: proto.inhaleSec - s,
      orbScale: Number((0.72 + progress * 0.48).toFixed(3)),
      haptic: s === 0 ? 'light' : null,
      label: isZh
        ? `缓缓吸气 · ${proto.inhaleSec - s}s`
        : isEs
        ? `Inhala · ${proto.inhaleSec - s}s`
        : `Inhale · ${proto.inhaleSec - s}s`,
    };
  }

  const afterIn = s - proto.inhaleSec;
  if (proto.holdInSec > 0 && afterIn < proto.holdInSec) {
    return {
      phase: 'hold_in',
      phaseDurationSec: proto.holdInSec,
      phaseRemainingSec: proto.holdInSec - afterIn,
      orbScale: 1.2,
      haptic: afterIn === 0 ? 'medium' : null,
      label: isZh
        ? `轻屏止观 · ${proto.holdInSec - afterIn}s`
        : isEs
        ? `Mantén · ${proto.holdInSec - afterIn}s`
        : `Hold · ${proto.holdInSec - afterIn}s`,
    };
  }

  const afterHoldIn = afterIn - proto.holdInSec;
  if (afterHoldIn < proto.exhaleSec) {
    const progress = (afterHoldIn + 1) / proto.exhaleSec;
    return {
      phase: 'exhale',
      phaseDurationSec: proto.exhaleSec,
      phaseRemainingSec: proto.exhaleSec - afterHoldIn,
      orbScale: Number((1.2 - progress * 0.48).toFixed(3)),
      haptic: afterHoldIn === 0 ? 'soft' : null,
      label: isZh
        ? `松肩长呼 · ${proto.exhaleSec - afterHoldIn}s`
        : isEs
        ? `Exhala · ${proto.exhaleSec - afterHoldIn}s`
        : `Exhale · ${proto.exhaleSec - afterHoldIn}s`,
    };
  }

  const afterEx = afterHoldIn - proto.exhaleSec;
  const rem = Math.max(1, proto.holdOutSec - afterEx);
  return {
    phase: 'hold_out',
    phaseDurationSec: proto.holdOutSec,
    phaseRemainingSec: rem,
    orbScale: 0.72,
    haptic: null,
    label: isZh
      ? `静悬放空 · ${rem}s`
      : isEs
      ? `Reposa · ${rem}s`
      : `Rest · ${rem}s`,
  };
}

export function buildNapWakeSchedule(durationMin: number): {
  totalSeconds: number;
  fadeOutStartSecRemaining: number;
  gentleChimeVolumes: readonly number[];
} {
  const safeMin = Math.max(1, Math.min(60, Math.round(durationMin)));
  return {
    totalSeconds: safeMin * 60,
    fadeOutStartSecRemaining: 12,
    gentleChimeVolumes: [0.22, 0.45, 0.72],
  };
}
