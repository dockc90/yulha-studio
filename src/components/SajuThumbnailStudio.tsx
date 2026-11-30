import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Type,
  Palette,
  Layout,
  Wand2,
  Upload,
  Eye,
  RefreshCw,
  Sliders,
  ShieldCheck,
} from 'lucide-react';
import {
  SajuCardType,
  SajuTrendyStyle,
  SajuUploadedImage,
  SajuScriptResult,
  SAJU_CARD_TYPES,
  createSampleLuckyCardDataUrl,
} from '../types/sajufact';

export type ThumbnailAspect = '9:16' | '16:9' | '4:5' | '1:1';
export type ThumbnailThemeId =
  | 'mystic_gold'
  | 'fact_punch'
  | 'tarot_purple'
  | 'wealth_gold'
  | 'warm_cream';
export type ThumbnailLayout = 'floating_card' | 'full_bleed' | 'split_magazine';

interface SajuThumbnailStudioProps {
  cardImages: SajuUploadedImage[];
  captureImages: SajuUploadedImage[];
  cardType: SajuCardType;
  trendyStyle: SajuTrendyStyle;
  cardTitleHint: string;
  scriptDraft: SajuScriptResult | null;
  watermarkHandle: string;
  onUploadCardFiles: (files: FileList | File[]) => void;
  onLoadSampleDemo: () => void;
  onToast: (msg: string) => void;
}

interface AspectSpec {
  id: ThumbnailAspect;
  label: string;
  sub: string;
  width: number;
  height: number;
}

const ASPECT_SPECS: AspectSpec[] = [
  { id: '9:16', label: '9:16 릴스·쇼츠', sub: '1080×1920', width: 1080, height: 1920 },
  { id: '16:9', label: '16:9 유튜브', sub: '1280×720', width: 1280, height: 720 },
  { id: '4:5', label: '4:5 인스타 피드', sub: '1080×1350', width: 1080, height: 1350 },
  { id: '1:1', label: '1:1 정방형', sub: '1080×1080', width: 1080, height: 1080 },
];

interface ThemeSpec {
  id: ThumbnailThemeId;
  name: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glowColor: string;
  badgeBg: string;
  badgeText: string;
  defaultHeadlineColor: string;
  subTextColor: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  frameColor: string;
  isLight?: boolean;
}

const THUMBNAIL_THEMES: ThemeSpec[] = [
  {
    id: 'mystic_gold',
    name: '미스틱 로얄 골드',
    bgStart: '#120d26',
    bgMid: '#23174c',
    bgEnd: '#0b1120',
    glowColor: 'rgba(168, 85, 247, 0.35)',
    badgeBg: '#FDE047',
    badgeText: '#17132b',
    defaultHeadlineColor: '#FFFFFF',
    subTextColor: '#E9D5FF',
    chipBg: 'rgba(255, 255, 255, 0.12)',
    chipBorder: 'rgba(253, 224, 71, 0.45)',
    chipText: '#FEF08A',
    frameColor: '#FDE047',
  },
  {
    id: 'fact_punch',
    name: '도파민 팩폭',
    bgStart: '#09090b',
    bgMid: '#18181b',
    bgEnd: '#09090b',
    glowColor: 'rgba(239, 68, 68, 0.28)',
    badgeBg: '#EF4444',
    badgeText: '#FFFFFF',
    defaultHeadlineColor: '#FACC15',
    subTextColor: '#F4F4F5',
    chipBg: 'rgba(250, 204, 21, 0.14)',
    chipBorder: 'rgba(250, 204, 21, 0.5)',
    chipText: '#FEF08A',
    frameColor: '#FACC15',
  },
  {
    id: 'tarot_purple',
    name: '몽환 타로 퍼플',
    bgStart: '#1e1035',
    bgMid: '#3b1566',
    bgEnd: '#160d2e',
    glowColor: 'rgba(244, 114, 182, 0.32)',
    badgeBg: '#F472B6',
    badgeText: '#1e1035',
    defaultHeadlineColor: '#FFFFFF',
    subTextColor: '#FBCFE8',
    chipBg: 'rgba(244, 114, 182, 0.16)',
    chipBorder: 'rgba(244, 114, 182, 0.45)',
    chipText: '#FBCFE8',
    frameColor: '#F472B6',
  },
  {
    id: 'wealth_gold',
    name: '재물·대박 골드',
    bgStart: '#141210',
    bgMid: '#292112',
    bgEnd: '#0f0e0c',
    glowColor: 'rgba(245, 158, 11, 0.34)',
    badgeBg: '#F59E0B',
    badgeText: '#141210',
    defaultHeadlineColor: '#FFFFFF',
    subTextColor: '#FDE68A',
    chipBg: 'rgba(245, 158, 11, 0.16)',
    chipBorder: 'rgba(251, 191, 36, 0.5)',
    chipText: '#FDE68A',
    frameColor: '#F59E0B',
  },
  {
    id: 'warm_cream',
    name: '감성 크림·힐링',
    bgStart: '#FAF7F2',
    bgMid: '#F3ECE1',
    bgEnd: '#EAE0D0',
    glowColor: 'rgba(217, 119, 6, 0.14)',
    badgeBg: '#B45309',
    badgeText: '#FFFFFF',
    defaultHeadlineColor: '#1F2937',
    subTextColor: '#57534E',
    chipBg: 'rgba(180, 83, 9, 0.1)',
    chipBorder: 'rgba(180, 83, 9, 0.35)',
    chipText: '#92400E',
    frameColor: '#D97706',
    isLight: true,
  },
];

const LAYOUT_OPTIONS: { id: ThumbnailLayout; label: string; desc: string }[] = [
  { id: 'floating_card', label: '플로팅 카드', desc: '고급 프레임 + 텍스트 조화' },
  { id: 'full_bleed', label: '풀블리드 몰입', desc: '배경 전체 + 강렬한 자막' },
  { id: 'split_magazine', label: '매거진 분할', desc: '카드/정보 영역 깔끔 분리' },
];

const FONT_OPTIONS = [
  { id: 'Black Han Sans', label: '블랙한산스 (임팩트)' },
  { id: 'GmarketSans', label: '지마켓 산스 (릴스 추천)' },
  { id: 'Do Hyeon', label: '도현체 (강렬한 제목)' },
  { id: 'Pretendard', label: '프리텐다드 (깔끔 고딕)' },
  { id: 'Song Myung', label: '송명체 (신비·감성)' },
  { id: 'Jua', label: '배민 주아체 (친근감)' },
];

const HEADLINE_COLOR_PRESETS = [
  { label: '화이트', hex: '#FFFFFF' },
  { label: '골드', hex: '#FDE047' },
  { label: '로즈', hex: '#F472B6' },
  { label: '시안', hex: '#38BDF8' },
  { label: '민트', hex: '#34D399' },
  { label: '차콜', hex: '#1F2937' },
];

const VIRAL_COPY_PRESETS = [
  {
    label: '💰 재물·귀인 대박',
    badge: '🔮 사주팩트 · 대길운',
    headline: '이 카드 떴다면\n재물·귀인운 터집니다',
    subtext: '저장해두면 이번 달 흐름이 바뀝니다 ✨',
    chips: '재물운 94점 · 귀인 타이밍 · 행운 부적',
  },
  {
    label: '⚡ 소름 팩폭',
    badge: '⚠️ 사주팩트 팩폭',
    headline: '겉으론 멀쩡한데\n속은 이미 지친 사주',
    subtext: '딱 60초만 내 사주 핵심 확인해보세요',
    chips: '성향 분석 · 반전 매력 · 개운 처방',
  },
  {
    label: '🍀 저장용 행운부적',
    badge: '🍀 오늘의 행운카드',
    headline: '지금 필요한 건\n단 하나의 행운 신호',
    subtext: '생각나는 친구에게 DM으로 공유해보세요',
    chips: '행운 컬러 · 개운 아이템 · 오후 2~5시',
  },
  {
    label: '🌙 2026 전환점',
    badge: '✨ 2026 운세 핵심',
    headline: '막혔던 운이\n뚫리기 시작하는 순간',
    subtext: '놓치면 아쉬운 이달의 기회 포인트',
    chips: '직장·성취운 · 금전 흐름 · 대인운 상승',
  },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadCanvasImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (src.startsWith('http')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'));
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const nw = img.naturalWidth || img.width || 1;
  const nh = img.naturalHeight || img.height || 1;
  const ar = nw / nh;
  let cw = w;
  let ch = w / ar;
  if (ch < h) {
    ch = h;
    cw = h * ar;
  }
  const cx = x + (w - cw) * 0.5;
  const cy = y + (h - ch) * 0.5;
  ctx.drawImage(img, cx, cy, cw, ch);
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): { dx: number; dy: number; dw: number; dh: number } {
  const nw = img.naturalWidth || img.width || 1;
  const nh = img.naturalHeight || img.height || 1;
  const scale = Math.min(w / nw, h / nh);
  const dw = nw * scale;
  const dh = nh * scale;
  const dx = x + (w - dw) * 0.5;
  const dy = y + (h - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);
  return { dx, dy, dw, dh };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        // Character-level wrap if a single word/Korean chunk exceeds maxWidth
        if (ctx.measureText(word).width > maxWidth) {
          let charAcc = '';
          for (const ch of Array.from(word)) {
            const testChar = charAcc + ch;
            if (ctx.measureText(testChar).width <= maxWidth) {
              charAcc = testChar;
            } else {
              if (charAcc) lines.push(charAcc);
              charAcc = ch;
            }
          }
          current = charAcc;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines.length ? lines : [''];
}

export const SajuThumbnailStudio: React.FC<SajuThumbnailStudioProps> = ({
  cardImages,
  captureImages,
  cardType,
  trendyStyle,
  cardTitleHint,
  scriptDraft,
  watermarkHandle,
  onUploadCardFiles,
  onLoadSampleDemo,
  onToast,
}) => {
  const [aspect, setAspect] = useState<ThumbnailAspect>('9:16');
  const [themeId, setThemeId] = useState<ThumbnailThemeId>('mystic_gold');
  const [layout, setLayout] = useState<ThumbnailLayout>('floating_card');
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);

  const [badgeText, setBadgeText] = useState<string>('🔮 사주팩트 · 행운카드');
  const [showBadge, setShowBadge] = useState<boolean>(true);
  const [headlineText, setHeadlineText] = useState<string>('이 카드 떴다면\n재물·귀인운 터집니다');
  const [subText, setSubText] = useState<string>('60초 만에 확인하는 내 사주 핵심 포인트');
  const [showSubText, setShowSubText] = useState<boolean>(true);
  const [chipText, setChipText] = useState<string>('재물운 92점 · 귀인 타이밍 · 행운 부적');
  const [showChips, setShowChips] = useState<boolean>(true);
  const [customWatermark, setCustomWatermark] = useState<string>(watermarkHandle || '@sajufact');
  const [showWatermark, setShowWatermark] = useState<boolean>(true);

  const [fontFamily, setFontFamily] = useState<string>('Black Han Sans');
  const [headlineSizeScale, setHeadlineSizeScale] = useState<number>(1.0);
  const [headlineColor, setHeadlineColor] = useState<string>('#FFFFFF');
  const [bgDim, setBgDim] = useState<number>(0.42);
  const [cardScale, setCardScale] = useState<number>(1.0);
  const [showSafeZoneOverlay, setShowSafeZoneOverlay] = useState<boolean>(false);

  const [isCopiedImage, setIsCopiedImage] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const hasAutoSyncedRef = useRef<string | null>(null);

  const imagePool = useMemo(() => {
    const items = [
      ...cardImages.map((img, i) => ({ id: img.id, label: `카드 #${i + 1}`, url: img.dataUrl })),
      ...captureImages.map((img, i) => ({ id: img.id, label: `캡쳐 #${i + 1}`, url: img.dataUrl })),
    ].filter((x) => Boolean(x.url));

    if (items.length === 0) {
      items.push({
        id: 'sample-lucky-card',
        label: '샘플 행운카드',
        url: createSampleLuckyCardDataUrl(),
      });
    }
    return items;
  }, [cardImages, captureImages]);

  const activeImage = imagePool[Math.min(selectedImageIdx, imagePool.length - 1)] || imagePool[0];
  const activeAspect = ASPECT_SPECS.find((a) => a.id === aspect) || ASPECT_SPECS[0];
  const activeTheme = THUMBNAIL_THEMES.find((t) => t.id === themeId) || THUMBNAIL_THEMES[0];

  const syncFromScriptDraft = useCallback(
    (notify = true) => {
      const cardTypeLabel = SAJU_CARD_TYPES.find((c) => c.id === cardType)?.label || '행운카드';
      if (scriptDraft) {
        const core = scriptDraft.extractedSaju?.coreType || cardTypeLabel;
        setBadgeText(`🔮 사주팩트 · ${core}`);
        const rawHeadline =
          scriptDraft.cardHeadline ||
          scriptDraft.snsMetadata?.shortsTitleCandidates?.[0] ||
          scriptDraft.title ||
          '오늘의 사주팩트 행운카드';
        // Insert balanced line break for punchy thumbnail readability if single long line
        const cleanHeadline = rawHeadline.replace(/^🔮\s*/, '').trim();
        if (!cleanHeadline.includes('\n') && cleanHeadline.length > 13) {
          const mid = Math.floor(cleanHeadline.length / 2);
          const spaceIdx = cleanHeadline.indexOf(' ', mid - 3);
          if (spaceIdx > 3 && spaceIdx < cleanHeadline.length - 2) {
            setHeadlineText(
              `${cleanHeadline.slice(0, spaceIdx)}\n${cleanHeadline.slice(spaceIdx + 1)}`
            );
          } else {
            setHeadlineText(cleanHeadline);
          }
        } else {
          setHeadlineText(cleanHeadline);
        }

        const firstHook = scriptDraft.hooks?.[0]?.text || scriptDraft.extractedSaju?.summary || '';
        if (firstHook) {
          setSubText(firstHook.slice(0, 44) + (firstHook.length > 44 ? '...' : ''));
        }

        const scores = scriptDraft.extractedSaju?.fortuneScores;
        const kws = scriptDraft.extractedSaju?.keywords || [];
        const chipParts: string[] = [];
        if (scores?.wealth) chipParts.push(`재물운 ${scores.wealth}점`);
        if (scriptDraft.extractedSaju?.luckyColor) {
          chipParts.push(`행운컬러 ${scriptDraft.extractedSaju.luckyColor}`);
        }
        if (kws.length > 0) chipParts.push(`#${kws[0]}`);
        if (chipParts.length > 0) {
          setChipText(chipParts.join(' · '));
        }
        if (notify) {
          onToast('✨ 생성된 60초 대본 & 사주 핵심 정보로 썸네일 문구를 채웠습니다!');
        }
      } else if (cardTitleHint.trim()) {
        setBadgeText(`🔮 사주팩트 · ${cardTypeLabel}`);
        setHeadlineText(cardTitleHint.trim());
        if (notify) {
          onToast('입력한 카드 제목 힌트로 썸네일을 채웠습니다.');
        }
      } else if (notify) {
        onToast('먼저 동영상 탭에서 대본을 생성하거나 아래 추천 카피 프리셋을 눌러보세요!');
      }
    },
    [scriptDraft, cardType, cardTitleHint, onToast]
  );

  // Auto-sync once when a new scriptDraft arrives
  useEffect(() => {
    if (scriptDraft && hasAutoSyncedRef.current !== scriptDraft.title) {
      hasAutoSyncedRef.current = scriptDraft.title;
      syncFromScriptDraft(false);
    }
  }, [scriptDraft, syncFromScriptDraft]);

  // Auto-suggest theme when trendyStyle changes
  useEffect(() => {
    if (trendyStyle === 'fact_punch') {
      setThemeId('fact_punch');
      setHeadlineColor('#FACC15');
    } else if (trendyStyle === 'mystic_tarot') {
      setThemeId('tarot_purple');
      setHeadlineColor('#FFFFFF');
    } else if (trendyStyle === 'money_career') {
      setThemeId('wealth_gold');
      setHeadlineColor('#FFFFFF');
    } else if (trendyStyle === 'warm_healing') {
      setThemeId('warm_cream');
      setHeadlineColor('#1F2937');
    } else {
      setThemeId('mystic_gold');
      setHeadlineColor('#FFFFFF');
    }
  }, [trendyStyle]);

  const handleSelectTheme = (t: ThemeSpec) => {
    setThemeId(t.id);
    setHeadlineColor(t.defaultHeadlineColor);
  };

  // Render live canvas
  useEffect(() => {
    let cancelled = false;

    const renderCanvas = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = activeAspect.width;
      const H = activeAspect.height;
      canvas.width = W;
      canvas.height = H;

      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
      }
      if (cancelled) return;

      // 1. Base Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, activeTheme.bgStart);
      bgGrad.addColorStop(0.5, activeTheme.bgMid);
      bgGrad.addColorStop(1, activeTheme.bgEnd);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Ambient Glow
      const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.42, Math.max(W, H) * 0.6);
      glow.addColorStop(0, activeTheme.glowColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      let img: HTMLImageElement | null = null;
      if (activeImage?.url) {
        try {
          img = await loadCanvasImage(activeImage.url);
        } catch {
          img = null;
        }
      }
      if (cancelled) return;

      const isLandscape = aspect === '16:9';
      const isSquare = aspect === '1:1';

      // 2. Draw Card Image by Layout
      if (img) {
        if (layout === 'full_bleed') {
          ctx.save();
          drawImageCover(ctx, img, 0, 0, W, H);
          ctx.restore();

          // Dim & cinematic gradient scrim for text legibility
          const scrim = ctx.createLinearGradient(0, 0, 0, H);
          scrim.addColorStop(0, `rgba(10, 8, 22, ${Math.min(0.9, bgDim + 0.1)})`);
          scrim.addColorStop(0.45, `rgba(10, 8, 22, ${Math.max(0.15, bgDim * 0.65)})`);
          scrim.addColorStop(1, `rgba(10, 8, 22, ${Math.min(0.95, bgDim + 0.38)})`);
          ctx.fillStyle = scrim;
          ctx.fillRect(0, 0, W, H);
        } else if (layout === 'floating_card') {
          // Subtle blurred ambient background from the same card
          ctx.save();
          ctx.globalAlpha = activeTheme.isLight ? 0.14 : 0.28;
          ctx.filter = 'blur(28px)';
          drawImageCover(ctx, img, -40, -40, W + 80, H + 80);
          ctx.restore();

          // Overlay dim
          ctx.fillStyle = activeTheme.isLight
            ? `rgba(250, 247, 242, ${Math.max(0.35, bgDim)})`
            : `rgba(12, 10, 26, ${bgDim})`;
          ctx.fillRect(0, 0, W, H);

          // Card bounding box
          const boxX = isLandscape ? W * 0.56 : W * 0.12;
          const boxY = isLandscape ? H * 0.1 : aspect === '9:16' ? H * 0.16 : H * 0.12;
          const boxW = (isLandscape ? W * 0.38 : W * 0.76) * cardScale;
          const boxH = (isLandscape ? H * 0.8 : aspect === '9:16' ? H * 0.46 : H * 0.45) * cardScale;
          const centeredX = boxX + ((isLandscape ? W * 0.38 : W * 0.76) - boxW) * 0.5;
          const centeredY = boxY + ((isLandscape ? H * 0.8 : aspect === '9:16' ? H * 0.46 : H * 0.45) - boxH) * 0.5;

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 44;
          ctx.shadowOffsetY = 18;
          const drawn = drawImageContain(ctx, img, centeredX, centeredY, boxW, boxH);
          ctx.restore();

          // Gold/Accent card border
          ctx.save();
          ctx.strokeStyle = activeTheme.frameColor;
          ctx.lineWidth = Math.max(3, W * 0.004);
          drawRoundedRect(ctx, drawn.dx - 2, drawn.dy - 2, drawn.dw + 4, drawn.dh + 4, 22);
          ctx.stroke();
          ctx.restore();
        } else {
          // split_magazine
          if (isLandscape || isSquare) {
            // Right side showcase panel
            const panelX = W * 0.54;
            const panelY = H * 0.08;
            const panelW = W * 0.4;
            const panelH = H * 0.84;

            ctx.save();
            ctx.fillStyle = activeTheme.isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
            drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 28);
            ctx.fill();
            ctx.strokeStyle = activeTheme.chipBorder;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();

            const drawn = drawImageContain(
              ctx,
              img,
              panelX + 20,
              panelY + 20,
              (panelW - 40) * cardScale,
              (panelH - 40) * cardScale
            );
            ctx.save();
            ctx.strokeStyle = activeTheme.frameColor;
            ctx.lineWidth = 3;
            drawRoundedRect(ctx, drawn.dx, drawn.dy, drawn.dw, drawn.dh, 16);
            ctx.stroke();
            ctx.restore();
          } else {
            // Vertical split: top card showcase, bottom typography block
            const panelX = W * 0.1;
            const panelY = H * 0.08;
            const panelW = W * 0.8;
            const panelH = H * 0.48;

            ctx.save();
            ctx.fillStyle = activeTheme.isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)';
            drawRoundedRect(ctx, panelX, panelY, panelW, panelH, 32);
            ctx.fill();
            ctx.strokeStyle = activeTheme.chipBorder;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();

            const drawn = drawImageContain(
              ctx,
              img,
              panelX + 24,
              panelY + 24,
              (panelW - 48) * cardScale,
              (panelH - 48) * cardScale
            );
            ctx.save();
            ctx.strokeStyle = activeTheme.frameColor;
            ctx.lineWidth = 3;
            drawRoundedRect(ctx, drawn.dx, drawn.dy, drawn.dw, drawn.dh, 18);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 3. Outer subtle border for polished card-cover aesthetic
      ctx.save();
      ctx.strokeStyle = activeTheme.chipBorder;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 28);
      ctx.stroke();
      ctx.restore();

      // 4. Typography Layout Coordinates
      const textAlignLeft = isLandscape || (layout === 'split_magazine' && isSquare);
      const padX = Math.round(W * 0.075);
      const textMaxW = textAlignLeft ? Math.round(W * 0.44) : Math.round(W * 0.85);
      const anchorX = textAlignLeft ? padX : W * 0.5;

      // Vertical start position for main text block
      let cursorY = isLandscape
        ? H * 0.16
        : layout === 'floating_card'
        ? H * 0.65
        : layout === 'split_magazine'
        ? H * 0.61
        : H * 0.56;

      // 4-A. Badge Pill
      if (showBadge && badgeText.trim()) {
        const badgeFontPx = Math.round((isLandscape ? 24 : 30) * (W / 1080 > 1 ? 1 : 1));
        ctx.font = `800 ${badgeFontPx}px '${fontFamily}', 'Pretendard', sans-serif`;
        const textW = ctx.measureText(badgeText.trim()).width;
        const pillW = Math.min(textMaxW, textW + 46);
        const pillH = badgeFontPx + 26;
        const pillX = textAlignLeft ? anchorX : anchorX - pillW / 2;
        const pillY = isLandscape ? cursorY : layout === 'floating_card' && aspect === '9:16' ? H * 0.075 : cursorY - pillH - 28;

        ctx.save();
        ctx.fillStyle = activeTheme.badgeBg;
        drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();

        ctx.fillStyle = activeTheme.badgeText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText.trim(), pillX + pillW / 2, pillY + pillH / 2 + 1, pillW - 24);
        ctx.restore();

        if (isLandscape) {
          cursorY += pillH + 34;
        }
      }

      // 4-B. Main Headline
      const baseHeadlinePx = isLandscape ? 64 : aspect === '9:16' ? 84 : 74;
      const headlinePx = Math.round(baseHeadlinePx * headlineSizeScale);
      const lineHeight = Math.round(headlinePx * 1.2);
      ctx.font = `900 ${headlinePx}px '${fontFamily}', 'Pretendard', sans-serif`;
      const headlineLines = wrapTextLines(ctx, headlineText, textMaxW);

      ctx.save();
      ctx.textAlign = textAlignLeft ? 'left' : 'center';
      ctx.textBaseline = 'top';
      if (!activeTheme.isLight) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 6;
      }
      ctx.fillStyle = headlineColor;

      headlineLines.forEach((line, idx) => {
        const ly = cursorY + idx * lineHeight;
        // Subtle stroke for extra contrast on dark/photo backgrounds
        if (!activeTheme.isLight) {
          ctx.lineWidth = Math.max(4, headlinePx * 0.07);
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
          ctx.strokeText(line, anchorX, ly);
        }
        ctx.fillText(line, anchorX, ly);
      });
      ctx.restore();

      cursorY += headlineLines.length * lineHeight + 22;

      // 4-C. Subtext
      if (showSubText && subText.trim()) {
        const subPx = isLandscape ? 28 : 34;
        ctx.font = `600 ${subPx}px 'Pretendard', sans-serif`;
        const subLines = wrapTextLines(ctx, subText.trim(), textMaxW).slice(0, 2);
        ctx.save();
        ctx.textAlign = textAlignLeft ? 'left' : 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = activeTheme.subTextColor;
        if (!activeTheme.isLight) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
          ctx.shadowBlur = 12;
        }
        subLines.forEach((line, idx) => {
          ctx.fillText(line, anchorX, cursorY + idx * (subPx * 1.35));
        });
        ctx.restore();
        cursorY += subLines.length * (subPx * 1.35) + 26;
      }

      // 4-D. Fortune Keyword / Score Chips
      if (showChips && chipText.trim()) {
        const chips = chipText
          .split('·')
          .map((c) => c.trim())
          .filter(Boolean)
          .slice(0, 3);

        if (chips.length > 0) {
          const chipPx = isLandscape ? 20 : 24;
          ctx.font = `700 ${chipPx}px 'Pretendard', sans-serif`;
          const chipHeights = chipPx + 22;
          const gap = 12;
          const widths = chips.map((c) => ctx.measureText(c).width + 32);
          const totalW = widths.reduce((a, b) => a + b, 0) + gap * (chips.length - 1);

          let cx = textAlignLeft ? anchorX : Math.max(padX, anchorX - totalW / 2);
          const cy = Math.min(H - 96, cursorY);

          chips.forEach((chip, i) => {
            const cw = widths[i];
            if (cx + cw > W - padX + 10) return;
            ctx.save();
            ctx.fillStyle = activeTheme.chipBg;
            ctx.strokeStyle = activeTheme.chipBorder;
            ctx.lineWidth = 1.8;
            drawRoundedRect(ctx, cx, cy, cw, chipHeights, 14);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = activeTheme.chipText;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(chip, cx + cw / 2, cy + chipHeights / 2 + 1);
            ctx.restore();
            cx += cw + gap;
          });
        }
      }

      // 4-E. Watermark
      if (showWatermark && customWatermark.trim()) {
        const wmPx = isLandscape ? 20 : 24;
        ctx.save();
        ctx.font = `700 ${wmPx}px 'Pretendard', sans-serif`;
        ctx.fillStyle = activeTheme.isLight ? 'rgba(31, 41, 55, 0.55)' : 'rgba(255, 255, 255, 0.65)';
        ctx.textAlign = textAlignLeft ? 'left' : 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(customWatermark.trim(), textAlignLeft ? padX : W / 2, H - 34);
        ctx.restore();
      }
    };

    renderCanvas();
    return () => {
      cancelled = true;
    };
  }, [
    activeAspect,
    activeTheme,
    activeImage,
    aspect,
    layout,
    badgeText,
    showBadge,
    headlineText,
    subText,
    showSubText,
    chipText,
    showChips,
    customWatermark,
    showWatermark,
    fontFamily,
    headlineSizeScale,
    headlineColor,
    bgDim,
    cardScale,
  ]);

  const handleDownload = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);
    try {
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? 0.94 : undefined);
      const link = document.createElement('a');
      link.download = `sajufact-thumbnail-${aspect.replace(':', 'x')}-${Date.now()}.${
        format === 'png' ? 'png' : 'jpg'
      }`;
      link.href = dataUrl;
      link.click();
      onToast(`🖼️ ${format.toUpperCase()} 고화질 썸네일이 저장되었습니다!`);
    } catch {
      onToast('썸네일 내보내기 중 오류가 발생했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      onToast('현재 브라우저에서는 이미지 클립보드 복사가 지원되지 않습니다. PNG 다운로드를 이용해 주세요.');
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('blob failed');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setIsCopiedImage(true);
      setTimeout(() => setIsCopiedImage(false), 2000);
      onToast('📋 썸네일 이미지가 클립보드에 복사되었습니다!');
    } catch {
      onToast('클립보드 복사 권한이 없어 PNG 다운로드를 이용해 주세요.');
    }
  };

  const applyCopyPreset = (preset: (typeof VIRAL_COPY_PRESETS)[number]) => {
    setBadgeText(preset.badge);
    setHeadlineText(preset.headline);
    setSubText(preset.subtext);
    setChipText(preset.chips);
    onToast(`'${preset.label}' 카피 프리셋이 적용되었습니다 ✨`);
  };

  return (
    <div className="space-y-5">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files?.length) onUploadCardFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Sync & Quick Presets Bar */}
      <div className="rounded-2xl bg-white border border-[#E9E9E7] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-2xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
              <Sparkles className="w-3 h-3 text-amber-600" />
              사주카드 썸네일 제작실
            </span>
            {scriptDraft && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                ✅ 60초 대본 데이터 연동 가능
              </span>
            )}
          </div>
          <p className="text-xs text-[#787774]">
            업로드한 사주카드·행운카드와 대본 핵심 문구를 조합해 릴스 커버 · 유튜브 쇼츠 · 인스타 피드 썸네일을 즉시 제작합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => syncFromScriptDraft(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold transition cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>대본·후킹 자동 채우기</span>
          </button>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F1F1EF] hover:bg-[#E3E2DE] text-[#37352F] border border-[#E3E2DE] text-xs font-semibold transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>카드 이미지 추가</span>
          </button>
          {cardImages.length === 0 && (
            <button
              type="button"
              onClick={onLoadSampleDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#17132b] text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>샘플 카드 불러오기</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Left Controls (7 cols) / Right Live Canvas Preview (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT CONTROLS */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Aspect Ratio & Layout & Theme */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
            <div>
              <label className="text-xs font-bold text-[#191919] flex items-center gap-1.5 mb-2">
                <Layout className="w-3.5 h-3.5 text-indigo-600" />
                플랫폼 규격 선택
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ASPECT_SPECS.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setAspect(spec.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      aspect === spec.id
                        ? 'bg-[#23272A] text-white border-[#23272A] shadow-xs'
                        : 'bg-[#FBFBFA] hover:bg-[#F1F1EF] text-[#37352F] border-[#E3E2DE]'
                    }`}
                  >
                    <div className="text-xs font-bold">{spec.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        aspect === spec.id ? 'text-white/70' : 'text-[#787774]'
                      }`}
                    >
                      {spec.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#191919] flex items-center gap-1.5 mb-2">
                <Palette className="w-3.5 h-3.5 text-indigo-600" />
                사주카드 썸네일 테마
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {THUMBNAIL_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTheme(t)}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      themeId === t.id
                        ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40'
                        : 'border-[#E3E2DE] bg-white hover:bg-[#FBFBFA]'
                    }`}
                  >
                    <div
                      className="w-full h-6 rounded-lg mb-1.5 border border-black/10"
                      style={{ background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgMid})` }}
                    />
                    <div className="text-[11px] font-bold text-[#191919] truncate">{t.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#191919] flex items-center gap-1.5 mb-2">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                카드 배치 레이아웃
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayout(opt.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      layout === opt.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-950'
                        : 'bg-[#FBFBFA] border-[#E3E2DE] text-[#37352F] hover:bg-[#F1F1EF]'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="text-[10px] text-[#787774] mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Card Image Picker */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#191919] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                썸네일에 넣을 카드 이미지 선택 ({imagePool.length}장)
              </label>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                + 새 이미지 업로드
              </button>
            </div>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {imagePool.map((item, idx) => {
                const isSelected = idx === Math.min(selectedImageIdx, imagePool.length - 1);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative w-16 h-24 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer bg-[#131126] ${
                      isSelected ? 'border-indigo-600 ring-2 ring-indigo-400/30' : 'border-[#E3E2DE] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={item.url} alt={item.label} className="w-full h-full object-contain" />
                    <span className="absolute bottom-1 inset-x-1 text-[9px] font-bold bg-black/75 text-white rounded px-1 text-center truncate">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Copywriting & Typography */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#191919] flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-indigo-600" />
                고클릭률 썸네일 문구 편집
              </label>
              <div className="flex flex-wrap gap-1.5">
                {VIRAL_COPY_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyCopyPreset(preset)}
                    className="px-2 py-1 rounded-lg bg-[#F1F1EF] hover:bg-indigo-50 hover:text-indigo-700 text-[10px] font-semibold text-[#37352F] transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-[#37352F]">상단 배지</span>
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#787774] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBadge}
                      onChange={(e) => setShowBadge(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    표시
                  </label>
                </div>
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  disabled={!showBadge}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-[#37352F] mb-1">
                  메인 헤드라인 (줄바꿈 Enter 지원)
                </span>
                <textarea
                  rows={2}
                  value={headlineText}
                  onChange={(e) => setHeadlineText(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-bold rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-[#37352F]">서브 문구</span>
                    <label className="inline-flex items-center gap-1 text-[11px] text-[#787774] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showSubText}
                        onChange={(e) => setShowSubText(e.target.checked)}
                        className="accent-indigo-600"
                      />
                      표시
                    </label>
                  </div>
                  <input
                    type="text"
                    value={subText}
                    onChange={(e) => setSubText(e.target.value)}
                    disabled={!showSubText}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-[#37352F]">키워드 배지 (· 구분)</span>
                    <label className="inline-flex items-center gap-1 text-[11px] text-[#787774] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showChips}
                        onChange={(e) => setShowChips(e.target.checked)}
                        className="accent-indigo-600"
                      />
                      표시
                    </label>
                  </div>
                  <input
                    type="text"
                    value={chipText}
                    onChange={(e) => setChipText(e.target.value)}
                    disabled={!showChips}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Font, Color & Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EDEDEB]">
                <div>
                  <label className="block text-[11px] font-semibold text-[#787774] mb-1">폰트 스타일</label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-[#E3E2DE] bg-white"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#787774] mb-1">헤드라인 색상</label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {HEADLINE_COLOR_PRESETS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setHeadlineColor(c.hex)}
                        title={c.label}
                        className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                          headlineColor === c.hex
                            ? 'ring-2 ring-indigo-600 ring-offset-1 scale-110'
                            : 'border-black/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#787774] font-semibold">제목 크기</span>
                    <span className="font-bold text-[#191919]">{Math.round(headlineSizeScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={headlineSizeScale}
                    onChange={(e) => setHeadlineSizeScale(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#787774] font-semibold">카드 크기</span>
                    <span className="font-bold text-[#191919]">{Math.round(cardScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.15}
                    step={0.05}
                    value={cardScale}
                    onChange={(e) => setCardScale(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#787774] font-semibold">배경 어둡기</span>
                    <span className="font-bold text-[#191919]">{Math.round(bgDim * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={0.85}
                    step={0.05}
                    value={bgDim}
                    onChange={(e) => setBgDim(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#EDEDEB] gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-semibold text-[#37352F] shrink-0">워터마크</span>
                  <input
                    type="text"
                    value={customWatermark}
                    onChange={(e) => setCustomWatermark(e.target.value)}
                    disabled={!showWatermark}
                    className="px-2.5 py-1 text-xs rounded-lg border border-[#E3E2DE] bg-[#FBFBFA] w-36 disabled:opacity-50"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#37352F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showWatermark}
                    onChange={(e) => setShowWatermark(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  표시
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT LIVE PREVIEW & EXPORT */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-[#191919]">실시간 썸네일 미리보기</span>
              </div>
              {aspect === '9:16' && (
                <button
                  type="button"
                  onClick={() => setShowSafeZoneOverlay((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    showSafeZoneOverlay
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-[#FBFBFA] text-[#787774] border-[#E3E2DE]'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>1:1 피드 크롭 가이드</span>
                </button>
              )}
            </div>

            {/* Canvas Container */}
            <div className="rounded-2xl bg-[#111318] p-3 flex items-center justify-center overflow-hidden border border-[#2A2D36]">
              <div
                className="relative w-full flex items-center justify-center"
                style={{
                  maxHeight: aspect === '9:16' ? '520px' : '420px',
                }}
              >
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[500px] w-auto h-auto rounded-xl shadow-2xl object-contain"
                />
                {aspect === '9:16' && showSafeZoneOverlay && (
                  <div
                    className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto border-2 border-dashed border-amber-300/90 bg-amber-400/5 flex items-end justify-center pb-2 rounded-lg"
                    style={{
                      width: '56%',
                      aspectRatio: '1 / 1',
                    }}
                  >
                    <span className="px-2 py-0.5 rounded bg-black/75 text-amber-200 text-[10px] font-bold">
                      인스타 프로필 1:1 노출 영역
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleDownload('png')}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#191919] via-[#2b2250] to-[#312e81] hover:brightness-110 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-300" />
                <span>고화질 PNG 썸네일 다운로드 ({activeAspect.sub})</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleDownload('jpeg')}
                  className="py-2.5 px-3 rounded-xl bg-[#F1F1EF] hover:bg-[#E3E2DE] text-[#37352F] text-xs font-bold border border-[#E3E2DE] inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JPG 저장</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyImage}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-[#FBFBFA] text-[#37352F] text-xs font-bold border border-[#E3E2DE] inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {isCopiedImage ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isCopiedImage ? '복사 완료!' : '이미지 복사'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
