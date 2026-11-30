import {
  ShortsProject,
  SceneItem,
  SubtitleFontFamily,
  SubtitleEffectStyle,
  BackdropStyle,
  PhotoAspectRatio,
  VideoMoodTone,
  MotionEffectType,
} from '../types';
import { HomeKidsProject } from './homeAndKids';
import { VOICE_OPTIONS } from '../data/voices';

export type SajuCardType = 'lucky_card' | 'saju_card' | 'oheng_card' | 'daily_fortune';

export type SajuTrendyStyle =
  | 'mz_viral'
  | 'mystic_tarot'
  | 'fact_punch'
  | 'warm_healing'
  | 'money_career';

export interface SajuUploadedImage {
  id: string;
  name: string;
  dataUrl: string;
  compressedDataUrl?: string;
}

export interface SajuExtractedInfo {
  coreType: string;
  keywords: string[];
  luckyColor: string;
  luckyItem: string;
  luckyNumber: string;
  fortuneScores: {
    wealth: number;
    love: number;
    career: number;
    health: number;
  };
  summary: string;
}

export interface SajuHookItem {
  type: 'question' | 'provocative' | 'emotional';
  label: string;
  text: string;
}

export interface SajuSceneDraft {
  id: string;
  sceneNumber: number;
  sectionLabel: string;
  timeRange: string;
  narration: string;
  onScreenCaption: string;
  visualGuide: string;
  motionEffect: MotionEffectType;
  cardIndex: number;
}

export interface SajuSnsMetadata {
  reelsCaption: string;
  reelsHook: string;
  reelsHashtags: string[];
  shortsTitleCandidates: string[];
  shortsDescription: string;
  pinnedComment: string;
  shortsTags: string[];
}

export interface SajuScriptResult {
  title: string;
  cardHeadline: string;
  extractedSaju: SajuExtractedInfo;
  hooks: SajuHookItem[];
  scenes: SajuSceneDraft[];
  ctaSuggestions: string[];
  snsMetadata: SajuSnsMetadata;
  fullScript?: string;
  source?: 'gemini_vision' | 'smart_fallback';
  fallbackReason?: string;
}

export interface ElevenLabsStatus {
  connected: boolean;
  tier?: string;
  characterCount?: number;
  characterLimit?: number;
  remainingChars?: number;
  defaultModel: string;
  geminiConnected: boolean;
  error?: string;
}

export interface SajuVisualConfig {
  aspectRatio: PhotoAspectRatio;
  backdropStyle: BackdropStyle;
  subtitleFont: SubtitleFontFamily;
  subtitleStyle: SubtitleEffectStyle;
  videoTone: VideoMoodTone;
  topHeadlineText: string;
  showTopHeadline: boolean;
  showWatermark: boolean;
  watermarkHandle: string;
}

export interface SajuCardTypePreset {
  id: SajuCardType;
  label: string;
  badge: string;
  desc: string;
}

export const SAJU_CARD_TYPES: SajuCardTypePreset[] = [
  {
    id: 'lucky_card',
    label: '행운카드',
    badge: '개운·부적',
    desc: '행운 아이템·컬러·타이밍을 담아 저장/공유를 부르는 행운카드',
  },
  {
    id: 'saju_card',
    label: '사주카드',
    badge: '기질·성향',
    desc: '일주·성향·인간관계·반전 매력을 짚어주는 핵심 사주카드',
  },
  {
    id: 'oheng_card',
    label: '오행·균형카드',
    badge: '목화토금수',
    desc: '부족한 오행 보완법과 생활 개운 루틴을 알려주는 밸런스 카드',
  },
  {
    id: 'daily_fortune',
    label: '오늘/이달의 운세',
    badge: '시즈널 대박',
    desc: '지금 당장 조심할 것과 잡아야 할 기회를 콕 집어주는 시기운 카드',
  },
];

export interface SajuTrendyStylePreset {
  id: SajuTrendyStyle;
  label: string;
  tag: string;
  desc: string;
  recommendedVoiceId: string;
  recommendedSpeed: number;
  recommendedBackdrop: BackdropStyle;
  recommendedSubtitleStyle: SubtitleEffectStyle;
  recommendedFont: SubtitleFontFamily;
  recommendedTone: VideoMoodTone;
}

export const SAJU_TRENDY_STYLES: SajuTrendyStylePreset[] = [
  {
    id: 'mz_viral',
    label: 'MZ 릴스 도파민형',
    tag: '인스타 떡상 1위',
    desc: '1초 스크롤 정지 후킹 + 빠른 호흡 + 현실 공감 밈 톤으로 저장/DM 폭발 유도',
    recommendedVoiceId: 'FGY2WhTYpPnrIDTdsKH5', // Laura
    recommendedSpeed: 1.12,
    recommendedBackdrop: 'gradient',
    recommendedSubtitleStyle: 'yellow_box',
    recommendedFont: 'GmarketSans',
    recommendedTone: 'Fast-paced',
  },
  {
    id: 'mystic_tarot',
    label: '몽환 미스틱·신비형',
    tag: '심야 몰입 감성',
    desc: '조용히 귀를 사로잡는 미스터리·타로 감성으로 끝까지 시청 완료율 극대화',
    recommendedVoiceId: 'pFZP5JQG7iQjIQuC4Bku', // Lily
    recommendedSpeed: 0.98,
    recommendedBackdrop: 'dark',
    recommendedSubtitleStyle: 'white_outline',
    recommendedFont: 'Song Myung',
    recommendedTone: 'Cinematic',
  },
  {
    id: 'fact_punch',
    label: '팩트폭행 사이다형',
    tag: '사주팩트 시그니처',
    desc: '돌려 말하지 않고 뼈 때리는 사주 팩폭 후 속 시원한 해결책을 던지는 직설 톤',
    recommendedVoiceId: 'TX3LPaxmHKxFdv7VOQHJ', // Liam
    recommendedSpeed: 1.15,
    recommendedBackdrop: 'card_black',
    recommendedSubtitleStyle: 'yellow_box',
    recommendedFont: 'Black Han Sans',
    recommendedTone: 'Fast-paced',
  },
  {
    id: 'warm_healing',
    label: '감성 위로·행운 부적형',
    tag: '저장률 최강',
    desc: '지친 마음을 토닥이며 "저장해두면 행운이 들어오는 부적" 콘셉트의 포근한 톤',
    recommendedVoiceId: 'cgSgspJ2msm6clMCkdW9', // Jessica
    recommendedSpeed: 1.0,
    recommendedBackdrop: 'blur',
    recommendedSubtitleStyle: 'black_capsule',
    recommendedFont: 'Pretendard',
    recommendedTone: 'Documentary',
  },
  {
    id: 'money_career',
    label: '재물·대박운 집중형',
    tag: '직장인·재물 관심',
    desc: '금전운·이직운·귀인 타이밍과 당장 실천할 개운 액션에 집중하는 명쾌한 톤',
    recommendedVoiceId: 'Xb7hH8MSUJpSbSDYk0k2', // Alice
    recommendedSpeed: 1.06,
    recommendedBackdrop: 'gradient',
    recommendedSubtitleStyle: 'neon_cyan',
    recommendedFont: 'Pretendard',
    recommendedTone: 'Minimal',
  },
];

export const SAJU_CURATED_VOICE_IDS: string[] = [
  'FGY2WhTYpPnrIDTdsKH5', // 로라 (Laura) - 유쾌 발랄 숏폼
  'pFZP5JQG7iQjIQuC4Bku', // 릴리 (Lily) - 시네마틱 감성
  'cgSgspJ2msm6clMCkdW9', // 제시카 (Jessica) - 따뜻 힐링
  'N2lVS1w4EtoT3dr4eOWO', // 칼럼 (Callum) - 미스터리 허스키
  'EXAVITQu4vr4xnSDxMaL', // 사라 (Sarah) - 신뢰 다큐
  'JBFqnCBsd6RMkjVDRZzb', // 조지 (George) - 묵직 스토리텔러
  'TX3LPaxmHKxFdv7VOQHJ', // 리암 (Liam) - 도파민 숏폼남
];

export const SAJU_VIRAL_CTA_PRESETS: string[] = [
  '이 카드가 떴다면 이미 흐름이 바뀌기 시작했다는 뜻! 행운 놓치지 않게 지금 바로 저장해두고 댓글에 "행운 받기" 남겨보세요.',
  '생각나는 친구가 있다면 지금 바로 DM으로 공유해 주세요! 내 사주에 맞는 행운카드는 프로필 @sajufact 에서 확인할 수 있어요.',
  '오늘 내용 중 유독 소름 돋았던 포인트가 몇 번이었나요? 댓글로 번호 남겨주시면 다음 해석도 바로 챙겨드릴게요!',
  '부적처럼 소장해두면 이번 달 귀인과 재물운이 더 빠르게 붙습니다. 좋아요와 저장 꾹 누르고 좋은 기운 가져가세요!',
];

export const SAJU_MOTION_SEQUENCE: MotionEffectType[] = [
  'zoom_in',
  'pan_down',
  'zoom_out',
  'pan_right',
  'pan_left',
  'zoom_in',
  'pan_down',
  'zoom_out',
  'pan_left',
  'zoom_in',
];

/**
 * Compresses an image file or data URL on the client so multimodal Gemini Vision requests stay fast & light.
 */
export async function compressImageDataUrl(
  fileOrDataUrl: File | string,
  maxWidth = 1280,
  quality = 0.82
): Promise<string> {
  const srcDataUrl: string =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
          reader.readAsDataURL(fileOrDataUrl);
        });

  if (!srcDataUrl || srcDataUrl.startsWith('data:image/svg')) {
    return srcDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(srcDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(srcDataUrl);
      }
    };
    img.onerror = () => resolve(srcDataUrl);
    img.src = srcDataUrl;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}

export function estimateNarrationSeconds(
  scenes: SajuSceneDraft[],
  speedMultiplier = 1.0
): {
  totalCharsNoSpace: number;
  totalCharsWithSpaces: number;
  estimatedSec: number;
  sceneDurations: number[];
} {
  const safeSpeed = Math.max(0.7, Math.min(1.6, speedMultiplier || 1.0));
  let totalCharsNoSpace = 0;
  let totalCharsWithSpaces = 0;
  let totalSec = 0;
  const sceneDurations: number[] = [];

  for (const sc of scenes) {
    const text = (sc.narration || '').trim();
    const noSpace = text.replace(/\s+/g, '').length;
    totalCharsNoSpace += noSpace;
    totalCharsWithSpaces += text.length;
    // ElevenLabs Korean natural pace ~6.8 chars/sec + 0.30s breath pause per scene
    const spoken = noSpace > 0 ? Math.max(1.8, noSpace / (6.8 * safeSpeed)) : 2.5;
    const dur = spoken + 0.3;
    sceneDurations.push(Number(dur.toFixed(1)));
    totalSec += dur;
  }

  // Outro buffer used by VideoRendererModal
  if (scenes.length > 0) {
    totalSec += 1.2;
  }

  return {
    totalCharsNoSpace,
    totalCharsWithSpaces,
    estimatedSec: Math.round(totalSec * 10) / 10,
    sceneDurations,
  };
}

/**
 * Creates a crisp 9:16 SajuFact sample lucky card SVG data URL for 1-click live demo.
 */
export function createSampleLuckyCardDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1400" viewBox="0 0 900 1400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#130f26"/>
      <stop offset="50%" stop-color="#22174a"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="50%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#fef08a"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="45%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#130f26" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="900" height="1400" fill="url(#bg)"/>
  <rect width="900" height="1400" fill="url(#glow)"/>
  <rect x="44" y="44" width="812" height="1312" rx="44" fill="none" stroke="url(#gold)" stroke-width="4" stroke-opacity="0.75"/>
  <rect x="64" y="64" width="772" height="1272" rx="34" fill="none" stroke="#fde68a" stroke-width="1.2" stroke-opacity="0.3"/>
  <text x="450" y="140" text-anchor="middle" fill="#fde68a" font-family="sans-serif" font-size="26" font-weight="700" letter-spacing="8">PROJECT SAJUFACT</text>
  <text x="450" y="196" text-anchor="middle" fill="#e9d5ff" font-family="sans-serif" font-size="24" font-weight="600">2026 LUCKY FORTUNE CARD</text>
  <circle cx="450" cy="490" r="190" fill="#1e1b4b" fill-opacity="0.65" stroke="url(#gold)" stroke-width="3"/>
  <circle cx="450" cy="490" r="154" fill="none" stroke="#c4b5fd" stroke-width="1.5" stroke-dasharray="10 10"/>
  <text x="450" y="472" text-anchor="middle" fill="#fef08a" font-family="sans-serif" font-size="112" font-weight="900">大吉</text>
  <text x="450" y="556" text-anchor="middle" fill="#f3e8ff" font-family="sans-serif" font-size="30" font-weight="700">귀인 · 재물 상승 카드</text>
  <text x="450" y="790" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="50" font-weight="800">막혔던 운이 뚫리는 전환점</text>
  <text x="450" y="852" text-anchor="middle" fill="#ddd6fe" font-family="sans-serif" font-size="28" font-weight="500">갑목·화기운 조화 | 뜻밖의 제안 &amp; 금전 흐름 회복</text>
  <rect x="115" y="925" width="670" height="230" rx="28" fill="#ffffff" fill-opacity="0.07" stroke="#fde68a" stroke-opacity="0.35"/>
  <text x="165" y="990" fill="#fde68a" font-family="sans-serif" font-size="24" font-weight="700">행운 컬러 : 로얄 골드 &amp; 딥 바이올렛</text>
  <text x="165" y="1048" fill="#f5f3ff" font-family="sans-serif" font-size="24" font-weight="600">개운 아이템 : 따뜻한 아메리카노 · 손목 시계</text>
  <text x="165" y="1106" fill="#c4b5fd" font-family="sans-serif" font-size="24" font-weight="600">핵심 타이밍 : 오후 2시 ~ 5시 연락 확인</text>
  <text x="450" y="1268" text-anchor="middle" fill="#fde68a" font-family="sans-serif" font-size="26" font-weight="700">@sajufact · 사주팩트 행운카드</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_SAJU_CAPTURE_TEXT = `[사주팩트 분석 요약]
- 일주/기질: 갑목(甲木) 일주 · 겉은 담담하지만 속은 누구보다 추진력 강한 리더형
- 2026 흐름: 그동안 묵혀뒀던 일에서 성과가 터지고, 뜻밖의 귀인이 먼저 손을 내미는 시기
- 재물운(92점): 충동 지출만 잡으면 부수입·보너스·계약운이 강하게 들어옴
- 연애/대인운(86점): 괜히 눈치 보지 말고 먼저 연락하면 호감 급상승
- 개운 액션: 로얄 골드 포인트 액세서리, 오후 2~5시 중요 연락 처리, 아침 물 한 잔`;

export function buildShortsProjectFromSajuDraft(params: {
  draft: SajuScriptResult;
  cardImages: SajuUploadedImage[];
  captureImages: SajuUploadedImage[];
  selectedVoiceId: string;
  voiceSpeedMultiplier: number;
  elevenLabsModel: string;
  elevenLabsSettings: {
    stability: number;
    similarityBoost: number;
    style: number;
    useSpeakerBoost: boolean;
  };
  visualConfig: SajuVisualConfig;
  targetDuration: 45 | 60;
}): ShortsProject {
  const {
    draft,
    cardImages,
    captureImages,
    selectedVoiceId,
    voiceSpeedMultiplier,
    elevenLabsModel,
    elevenLabsSettings,
    visualConfig,
    targetDuration,
  } = params;

  const fallbackCardUrl = createSampleLuckyCardDataUrl();
  const visualPool = [
    ...cardImages.map((c) => c.dataUrl),
    ...captureImages.map((c) => c.dataUrl),
  ].filter(Boolean);
  if (visualPool.length === 0) {
    visualPool.push(fallbackCardUrl);
  }

  const timingStats = estimateNarrationSeconds(draft.scenes, voiceSpeedMultiplier);
  let runningSec = 0;

  const scenes: SceneItem[] = draft.scenes.map((sc, idx) => {
    const dur = timingStats.sceneDurations[idx] || 5.5;
    const startSec = Math.floor(runningSec);
    runningSec += dur;
    const endSec = Math.floor(runningSec);
    const fmt = (s: number) =>
      `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    const resolvedCardIdx =
      sc.cardIndex >= 0 && sc.cardIndex < visualPool.length
        ? sc.cardIndex
        : idx % visualPool.length;
    const imgUrl = visualPool[resolvedCardIdx] || visualPool[0];

    return {
      sceneNumber: idx + 1,
      timeRange: sc.timeRange || `${fmt(startSec)} - ${fmt(endSec)}`,
      narration: sc.narration,
      visualGuide: sc.visualGuide || sc.onScreenCaption || '행운카드 클로즈업',
      imageSearchKeyword: draft.extractedSaju?.coreType || '행운카드 사주',
      visualEffect: sc.sectionLabel || '사주팩트 카드 연출',
      uploadedImageUrl: imgUrl,
      mediaType: 'image',
      motionEffect: sc.motionEffect || SAJU_MOTION_SEQUENCE[idx % SAJU_MOTION_SEQUENCE.length],
      text: sc.onScreenCaption || sc.narration,
    };
  });

  const selectedVoice =
    VOICE_OPTIONS.find((v) => v.id === selectedVoiceId) || VOICE_OPTIONS[0];

  const customTextOverlays = visualConfig.showTopHeadline && visualConfig.topHeadlineText.trim()
    ? [
        {
          id: 'sajufact-top-headline',
          text: visualConfig.topHeadlineText.trim(),
          startScene: 1,
          endScene: Math.max(1, scenes.length),
          positionYPercent: 14,
          positionX: 'center' as const,
          positionXPercent: 50,
          rotationDeg: 0,
          fontSizeScale: 1.18,
          fontFamily: visualConfig.subtitleFont,
          textColor: visualConfig.backdropStyle === 'card_white' ? '#111827' : '#FDE047',
          backgroundColor:
            visualConfig.backdropStyle === 'card_white' ? 'transparent' : 'rgba(15, 23, 42, 0.72)',
          isBold: true,
          boxPadding: 14,
        },
      ]
    : [];

  return {
    id: `sajufact-${Date.now()}`,
    figureName: draft.extractedSaju?.coreType || '사주팩트 행운카드',
    topic: draft.title,
    subtitleFont: visualConfig.subtitleFont,
    category: 'viral',
    targetPersona: '1020_dopamine',
    targetDuration,
    hooks: draft.hooks?.length
      ? draft.hooks
      : [
          {
            type: 'question',
            label: '3초 후킹',
            text: draft.scenes[0]?.narration || draft.title,
          },
        ],
    selectedHookIndex: 0,
    titles: draft.snsMetadata?.shortsTitleCandidates?.length
      ? draft.snsMetadata.shortsTitleCandidates
      : [draft.title],
    hashtags: draft.snsMetadata?.reelsHashtags?.length
      ? draft.snsMetadata.reelsHashtags
      : ['#사주팩트', '#행운카드', '#오늘의운세', '#릴스', '#쇼츠'],
    description:
      draft.snsMetadata?.shortsDescription ||
      draft.snsMetadata?.reelsCaption ||
      draft.extractedSaju?.summary ||
      '',
    pinnedComment:
      draft.snsMetadata?.pinnedComment ||
      '📌 행운카드가 도움이 되셨다면 댓글로 "행운 받기"를 남겨주세요!',
    fullScript: draft.scenes.map((s) => s.narration).join('\n'),
    scenes,
    copyrightDefenseNote:
      'Project sajufact 오리지널 행운카드·사주카드 기반 자체 제작 숏폼 콘텐츠',
    estimatedSeconds: Math.round(timingStats.estimatedSec),
    charCount: timingStats.totalCharsNoSpace,
    createdAt: new Date().toISOString(),
    selectedVoiceId: selectedVoice.id,
    voiceSpeedMultiplier,
    elevenLabsModel,
    elevenLabsSettings,
    photoAspectRatio: visualConfig.aspectRatio,
    backdropStyle: visualConfig.backdropStyle,
    videoTone: visualConfig.videoTone,
    subtitleTempo: 'fast',
    subtitleXPercent: 50,
    subtitleYPercent: 81,
    subtitleRotationDeg: 0,
    customTextOverlays,
    channelLogoOverlay: {
      enabled: visualConfig.showWatermark,
      imageUrl: visualPool[0],
      channelName: visualConfig.watermarkHandle || '@sajufact',
      position: 'top-left',
      startScene: 1,
      endScene: Math.max(1, scenes.length),
      size: 'small',
      shape: 'circle',
      showChannelName: true,
      yPercent: 6,
    },
  };
}

export function buildHomeKidsProjectFromSajuDraft(params: {
  draft: SajuScriptResult;
  cardImages: SajuUploadedImage[];
  captureImages: SajuUploadedImage[];
}): HomeKidsProject {
  const { draft, cardImages, captureImages } = params;
  const fallbackCardUrl = createSampleLuckyCardDataUrl();
  const visualPool = [
    ...cardImages.map((c) => c.dataUrl),
    ...captureImages.map((c) => c.dataUrl),
  ].filter(Boolean);
  if (visualPool.length === 0) {
    visualPool.push(fallbackCardUrl);
  }

  return {
    id: `sajufact-proj-${Date.now()}`,
    title: draft.title || '사주팩트 60초 행운카드 릴스',
    description: draft.extractedSaju?.summary || 'Project sajufact 60초 릴스·쇼츠 프로젝트',
    category: 'daily',
    targetPlatforms: ['all', 'instagram', 'youtube'],
    aspectRatio: '9:16',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    scenes: draft.scenes.map((sc, idx) => ({
      id: `sajufact-scene-${Date.now()}-${idx + 1}`,
      mediaType: 'image',
      url: visualPool[sc.cardIndex % visualPool.length] || visualPool[0],
      title: sc.sectionLabel || `장면 ${idx + 1}`,
      subtitle: sc.onScreenCaption || sc.narration,
      callToAction: idx === draft.scenes.length - 1 ? sc.narration : undefined,
      durationSec: 6,
      kidsStickers: [],
      filter: 'vivid_glow',
      motionEffect:
        sc.motionEffect === 'pan_down'
          ? 'zoom_in'
          : (sc.motionEffect as any) || 'zoom_in',
    })),
    snsMetadata: {
      youtube: {
        title:
          draft.snsMetadata?.shortsTitleCandidates?.[0] ||
          `${draft.title} #Shorts`,
        description:
          draft.snsMetadata?.shortsDescription ||
          draft.extractedSaju?.summary ||
          '',
        commentQuestionPrompt:
          draft.snsMetadata?.pinnedComment ||
          '📌 오늘 가장 와닿았던 포인트는 몇 번이었나요? 댓글로 남겨주세요!',
        hashtags: draft.snsMetadata?.shortsTags || ['사주팩트', '행운카드', '쇼츠'],
      },
      instagram: {
        caption:
          draft.snsMetadata?.reelsCaption ||
          `${draft.title}\n\n${draft.extractedSaju?.summary || ''}`,
        commentTriggerHook:
          draft.snsMetadata?.reelsHook ||
          '💬 오늘 행운 받아가시려면 댓글에 "행운" 남겨주세요 ✨',
        hashtags: draft.snsMetadata?.reelsHashtags || [
          '#사주팩트',
          '#행운카드',
          '#사주카드',
          '#릴스추천',
        ],
      },
      ohouse: {
        title: draft.title,
        spaceType: '라이프스타일',
        stylingTip: `행운 컬러: ${draft.extractedSaju?.luckyColor || '골드'} · 개운 아이템: ${draft.extractedSaju?.luckyItem || '따뜻한 차'}`,
        commentNotice: '궁금한 사주팩트 해석은 댓글 남겨주세요 :)',
        hashtags: ['#사주팩트', '#행운부적', '#일상기록'],
      },
    },
  };
}
