import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import {
  Sparkles,
  Upload,
  Image as ImageIcon,
  Camera,
  Wand2,
  Play,
  Square,
  Volume2,
  RefreshCw,
  Check,
  Copy,
  Film,
  Share2,
  Bookmark,
  Trash2,
  Plus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Zap,
  Sliders,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Heart,
  Eye,
  MessageCircle,
  Smartphone,
  Scissors,
  Star,
} from 'lucide-react';
import {
  SajuCardType,
  SajuTrendyStyle,
  SajuUploadedImage,
  SajuScriptResult,
  SajuSceneDraft,
  ElevenLabsStatus,
  SajuVisualConfig,
  SAJU_CARD_TYPES,
  SAJU_TRENDY_STYLES,
  SAJU_CURATED_VOICE_IDS,
  SAJU_VIRAL_CTA_PRESETS,
  SAJU_MOTION_SEQUENCE,
  compressImageDataUrl,
  readFileAsDataUrl,
  estimateNarrationSeconds,
  createSampleLuckyCardDataUrl,
  SAMPLE_SAJU_CAPTURE_TEXT,
  buildShortsProjectFromSajuDraft,
  buildHomeKidsProjectFromSajuDraft,
} from '../types/sajufact';
import { HomeKidsProject } from '../types/homeAndKids';
import { ShortsProject, MotionEffectType, SubtitleFontFamily, SubtitleEffectStyle, BackdropStyle, PhotoAspectRatio } from '../types';
import { VOICE_OPTIONS } from '../data/voices';
import { playDistinctVoicePreview, stopAllVoicePreviews } from '../utils/voicePlayer';
import { InstagramBadge, YouTubeBadge } from './BrandIcons';
import { SajuThumbnailStudio } from './SajuThumbnailStudio';

const VideoRendererModal = lazy(() =>
  import('./VideoRendererModal').then((m) => ({ default: m.VideoRendererModal }))
);

const SAJUFACT_DRAFT_STORAGE_KEY = 'sajufact_studio_draft_v1';
const GEMINI_KEY_STORAGE_KEY = 'sajufact_gemini_api_key';

interface SajuFactStudioProps {
  onSaveHomeKidsProject: (project: HomeKidsProject) => void;
  onSendToPublishHub: (project: HomeKidsProject) => void;
  onBack?: () => void;
}

const DEFAULT_VISUAL_CONFIG: SajuVisualConfig = {
  aspectRatio: 'fit',
  backdropStyle: 'gradient',
  subtitleFont: 'GmarketSans',
  subtitleStyle: 'yellow_box',
  videoTone: 'Fast-paced',
  topHeadlineText: '🔮 사주팩트 | 오늘의 행운카드',
  showTopHeadline: true,
  showWatermark: true,
  watermarkHandle: '@sajufact',
};

const MOTION_OPTIONS: { id: MotionEffectType; label: string }[] = [
  { id: 'zoom_in', label: '서서히 줌인' },
  { id: 'zoom_out', label: '서서히 줌아웃' },
  { id: 'pan_down', label: '위→아래 스캔' },
  { id: 'pan_right', label: '좌→우 이동' },
  { id: 'pan_left', label: '우→좌 이동' },
  { id: 'fade', label: '부드러운 페이드' },
  { id: 'static', label: '고정' },
];

export const SajuFactStudio: React.FC<SajuFactStudioProps> = ({
  onSaveHomeKidsProject,
  onSendToPublishHub,
  onBack,
}) => {
  // Workspace mode: 60s video studio vs. Thumbnail studio
  const [workspaceMode, setWorkspaceMode] = useState<'video' | 'thumbnail'>('video');

  // Uploaded media state
  const [cardType, setCardType] = useState<SajuCardType>('lucky_card');
  const [trendyStyle, setTrendyStyle] = useState<SajuTrendyStyle>('mz_viral');
  const [targetDuration, setTargetDuration] = useState<45 | 60>(60);
  const [cardTitleHint, setCardTitleHint] = useState<string>('');
  const [extraText, setExtraText] = useState<string>('');
  const [cardImages, setCardImages] = useState<SajuUploadedImage[]>([]);
  const [captureImages, setCaptureImages] = useState<SajuUploadedImage[]>([]);

  // Drag states
  const [isCardDragOver, setIsCardDragOver] = useState(false);
  const [isCaptureDragOver, setIsCaptureDragOver] = useState(false);

  // Script & Editing state
  const [scriptDraft, setScriptDraft] = useState<SajuScriptResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [refiningSceneId, setRefiningSceneId] = useState<string | null>(null);

  // ElevenLabs v4 Voice & Settings
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('FGY2WhTYpPnrIDTdsKH5'); // Laura
  const [voiceSpeedMultiplier, setVoiceSpeedMultiplier] = useState<number>(1.1);
  const [elevenLabsModel, setElevenLabsModel] = useState<string>('eleven_v4');
  const [voiceMoodPreset, setVoiceMoodPreset] = useState<'mystic' | 'balanced' | 'dopamine'>('dopamine');
  const [elevenLabsSettings, setElevenLabsSettings] = useState({
    stability: 0.45,
    similarityBoost: 0.78,
    style: 0.25,
    useSpeakerBoost: true,
  });

  // Visual config
  const [visualConfig, setVisualConfig] = useState<SajuVisualConfig>(DEFAULT_VISUAL_CONFIG);
  const [showAllVoices, setShowAllVoices] = useState(false);

  // Status & Keys
  const [elevenStatus, setElevenStatus] = useState<ElevenLabsStatus>({
    connected: false,
    defaultModel: 'eleven_v4',
    geminiConnected: false,
  });
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [customGeminiKey, setCustomGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showGeminiKeyPopover, setShowGeminiKeyPopover] = useState(false);

  // Audio preview playback
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null);
  const sceneAudioRef = useRef<HTMLAudioElement | null>(null);
  const sceneAudioUrlRef = useRef<string | null>(null);

  // Renderer modal
  const [isRendererOpen, setIsRendererOpen] = useState(false);
  const [rendererProject, setRendererProject] = useState<ShortsProject | null>(null);
  const [renderSessionKey, setRenderSessionKey] = useState(0);

  // UI feedback
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cardInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);
  const scriptSectionRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const stopSceneAudio = () => {
    if (sceneAudioRef.current) {
      try {
        sceneAudioRef.current.pause();
        sceneAudioRef.current.currentTime = 0;
      } catch {}
      sceneAudioRef.current = null;
    }
    if (sceneAudioUrlRef.current) {
      URL.revokeObjectURL(sceneAudioUrlRef.current);
      sceneAudioUrlRef.current = null;
    }
    setPlayingSceneId(null);
  };

  const fetchApiStatus = async (overrideKey?: string) => {
    setIsCheckingStatus(true);
    try {
      const headers: Record<string, string> = {};
      const keyToUse = overrideKey !== undefined ? overrideKey : customGeminiKey;
      if (keyToUse.trim()) {
        headers['x-gemini-api-key'] = keyToUse.trim();
      }
      const res = await fetch('/api/tts/status', { headers });
      if (res.ok) {
        const data = await res.json();
        setElevenStatus(data);
      }
    } catch (e) {
      console.warn('Failed to fetch TTS status', e);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  // Initial status fetch + restore draft
  useEffect(() => {
    fetchApiStatus();

    try {
      const saved = localStorage.getItem(SAJUFACT_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.cardType) setCardType(parsed.cardType);
        if (parsed.trendyStyle) setTrendyStyle(parsed.trendyStyle);
        if (parsed.targetDuration === 45 || parsed.targetDuration === 60) {
          setTargetDuration(parsed.targetDuration);
        }
        if (parsed.cardTitleHint) setCardTitleHint(parsed.cardTitleHint);
        if (parsed.extraText) setExtraText(parsed.extraText);
        if (parsed.scriptDraft) setScriptDraft(parsed.scriptDraft);
        if (parsed.selectedVoiceId) setSelectedVoiceId(parsed.selectedVoiceId);
        if (parsed.voiceSpeedMultiplier) setVoiceSpeedMultiplier(parsed.voiceSpeedMultiplier);
        if (parsed.elevenLabsModel) setElevenLabsModel(parsed.elevenLabsModel);
        if (parsed.visualConfig) setVisualConfig({ ...DEFAULT_VISUAL_CONFIG, ...parsed.visualConfig });
      }
    } catch (e) {
      console.warn('Failed to restore SajuFact draft', e);
    }

    return () => {
      stopAllVoicePreviews();
      stopSceneAudio();
    };
  }, []);

  // Persist lightweight draft
  useEffect(() => {
    try {
      const payload = {
        cardType,
        trendyStyle,
        targetDuration,
        cardTitleHint,
        extraText,
        scriptDraft,
        selectedVoiceId,
        voiceSpeedMultiplier,
        elevenLabsModel,
        visualConfig,
      };
      localStorage.setItem(SAJUFACT_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota exceeded silently
    }
  }, [
    cardType,
    trendyStyle,
    targetDuration,
    cardTitleHint,
    extraText,
    scriptDraft,
    selectedVoiceId,
    voiceSpeedMultiplier,
    elevenLabsModel,
    visualConfig,
  ]);

  // Global clipboard paste handler for instant screenshot upload (Ctrl+V)
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) imageFiles.push(file);
        }
      }
      if (imageFiles.length === 0) return;

      e.preventDefault();
      await handleAddImages(imageFiles, 'capture');
      showToast(`📋 클립보드 캡쳐 ${imageFiles.length}장을 사주 내용 캡쳐에 추가했습니다!`);
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleAddImages = async (files: FileList | File[], target: 'card' | 'capture') => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      showToast('이미지 파일(PNG, JPG, WEBP 등)만 업로드할 수 있습니다.');
      return;
    }

    const processed: SajuUploadedImage[] = await Promise.all(
      list.map(async (file, idx) => {
        const dataUrl = await readFileAsDataUrl(file);
        const compressedDataUrl = await compressImageDataUrl(dataUrl, 1280, 0.82);
        return {
          id: `${target}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name || `${target}-${idx + 1}.png`,
          dataUrl,
          compressedDataUrl,
        };
      })
    );

    if (target === 'card') {
      setCardImages((prev) => [...prev, ...processed].slice(0, 6));
      showToast(`🃏 행운/사주카드 ${processed.length}장 업로드 완료`);
    } else {
      setCaptureImages((prev) => [...prev, ...processed].slice(0, 8));
      showToast(`📸 사주 사이트 캡쳐 ${processed.length}장 추가 완료`);
    }
  };

  const moveCardImage = (index: number, dir: -1 | 1) => {
    setCardImages((prev) => {
      const next = [...prev];
      const targetIdx = index + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      return next;
    });
  };

  // Apply trendy style preset defaults (auto-suggest voice, speed, backdrop)
  const handleSelectTrendyStyle = (styleId: SajuTrendyStyle) => {
    setTrendyStyle(styleId);
    const preset = SAJU_TRENDY_STYLES.find((s) => s.id === styleId);
    if (preset) {
      setSelectedVoiceId(preset.recommendedVoiceId);
      setVoiceSpeedMultiplier(preset.recommendedSpeed);
      setVisualConfig((prev) => ({
        ...prev,
        backdropStyle: preset.recommendedBackdrop,
        subtitleStyle: preset.recommendedSubtitleStyle,
        subtitleFont: preset.recommendedFont,
        videoTone: preset.recommendedTone,
      }));
      showToast(`'${preset.label}' 톤 & 추천 성우로 세팅되었습니다 ✨`);
    }
  };

  const handleVoiceMoodChange = (mood: 'mystic' | 'balanced' | 'dopamine') => {
    setVoiceMoodPreset(mood);
    if (mood === 'mystic') {
      setElevenLabsSettings({ stability: 0.65, similarityBoost: 0.78, style: 0.12, useSpeakerBoost: true });
    } else if (mood === 'balanced') {
      setElevenLabsSettings({ stability: 0.5, similarityBoost: 0.75, style: 0.18, useSpeakerBoost: true });
    } else {
      setElevenLabsSettings({ stability: 0.38, similarityBoost: 0.8, style: 0.35, useSpeakerBoost: true });
    }
  };

  // Load 1-click demo sample lucky card + saju capture text
  const handleLoadSampleDemo = () => {
    const sampleUrl = createSampleLuckyCardDataUrl();
    setCardImages([
      {
        id: `sample-card-${Date.now()}`,
        name: '2026_사주팩트_대길_행운카드.svg',
        dataUrl: sampleUrl,
        compressedDataUrl: sampleUrl,
      },
    ]);
    setCardTitleHint('2026 병오년 갑목 일주 대길 행운카드');
    setExtraText(SAMPLE_SAJU_CAPTURE_TEXT);
    setCardType('lucky_card');
    showToast('✨ 샘플 행운카드 & 사주팩트 요약이 로드되었습니다! 대본 생성을 눌러보세요.');
  };

  const handleResetAll = () => {
    stopAllVoicePreviews();
    stopSceneAudio();
    setCardImages([]);
    setCaptureImages([]);
    setCardTitleHint('');
    setExtraText('');
    setScriptDraft(null);
    setVisualConfig(DEFAULT_VISUAL_CONFIG);
    try {
      localStorage.removeItem(SAJUFACT_DRAFT_STORAGE_KEY);
    } catch {}
    showToast('초안이 깔끔하게 초기화되었습니다.');
  };

  // Generate 60s trendy script via /api/gemini/sajufact-script
  const handleGenerateScript = async (isRefresh = false) => {
    if (cardImages.length === 0 && captureImages.length === 0 && !extraText.trim() && !cardTitleHint.trim()) {
      showToast('행운/사주카드 이미지, 사이트 캡쳐, 또는 사주 텍스트 중 하나 이상을 먼저 넣어주세요!');
      return;
    }

    setIsGenerating(true);
    const nextRefresh = isRefresh ? refreshCounter + 1 : refreshCounter;
    if (isRefresh) setRefreshCounter(nextRefresh);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customGeminiKey.trim()) {
        headers['x-gemini-api-key'] = customGeminiKey.trim();
      }

      const res = await fetch('/api/gemini/sajufact-script', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          cardType,
          trendyStyle,
          targetDuration,
          cardTitleHint,
          extraText,
          captureImages: captureImages.map((img) => img.compressedDataUrl || img.dataUrl),
          cardImages: cardImages.map((img) => img.compressedDataUrl || img.dataUrl),
          refreshCounter: nextRefresh,
        }),
      });

      if (!res.ok) {
        throw new Error(`서버 오류 (${res.status})`);
      }

      const data: SajuScriptResult = await res.json();
      setScriptDraft(data);
      if (data.cardHeadline) {
        setVisualConfig((prev) => ({
          ...prev,
          topHeadlineText: data.cardHeadline,
        }));
      }

      if (data.source === 'gemini_vision') {
        showToast('🔮 사주팩트 캡쳐 & 카드 분석이 완료되어 60초 대본이 생성되었습니다!');
      } else {
        showToast('✨ 60초 트렌디 대본이 생성되었습니다 (스마트 템플릿 모드).');
      }

      setTimeout(() => {
        scriptSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    } catch (err: any) {
      showToast(`대본 생성 실패: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // Update a single scene field
  const updateScene = (sceneId: string, patch: Partial<SajuSceneDraft>) => {
    setScriptDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)),
      };
    });
  };

  const addEmptyScene = () => {
    setScriptDraft((prev) => {
      if (!prev) return prev;
      const nextNum = prev.scenes.length + 1;
      const newScene: SajuSceneDraft = {
        id: `saju-scene-${Date.now()}`,
        sceneNumber: nextNum,
        sectionLabel: '추가 포인트',
        timeRange: '',
        narration: '여기에 추가할 핵심 풀이나 개운 팁을 입력해 주세요.',
        onScreenCaption: '핵심 개운 팁 추가',
        visualGuide: '행운카드 클로즈업',
        motionEffect: SAJU_MOTION_SEQUENCE[nextNum % SAJU_MOTION_SEQUENCE.length],
        cardIndex: 0,
      };
      return {
        ...prev,
        scenes: [...prev.scenes, newScene],
      };
    });
  };

  const deleteScene = (sceneId: string) => {
    setScriptDraft((prev) => {
      if (!prev || prev.scenes.length <= 2) {
        showToast('최소 2개 이상의 장면이 필요합니다.');
        return prev;
      }
      const filtered = prev.scenes
        .filter((s) => s.id !== sceneId)
        .map((s, idx) => ({ ...s, sceneNumber: idx + 1 }));
      return { ...prev, scenes: filtered };
    });
  };

  const applyHookToFirstScene = (hookText: string) => {
    setScriptDraft((prev) => {
      if (!prev || prev.scenes.length === 0) return prev;
      const updatedScenes = [...prev.scenes];
      updatedScenes[0] = {
        ...updatedScenes[0],
        narration: hookText,
        onScreenCaption: hookText.slice(0, 18),
      };
      return { ...prev, scenes: updatedScenes };
    });
    showToast('⚡ 선택한 3초 후킹이 1번 장면에 적용되었습니다!');
  };

  const applyViralCtaToLastScene = (ctaText: string) => {
    setScriptDraft((prev) => {
      if (!prev || prev.scenes.length === 0) return prev;
      const updatedScenes = [...prev.scenes];
      const lastIdx = updatedScenes.length - 1;
      updatedScenes[lastIdx] = {
        ...updatedScenes[lastIdx],
        narration: ctaText,
      };
      return { ...prev, scenes: updatedScenes };
    });
    showToast('💬 바이럴 CTA가 마지막 장면에 적용되었습니다!');
  };

  // AI 1-click scene refine
  const handleRefineScene = async (scene: SajuSceneDraft, instruction: string) => {
    setRefiningSceneId(scene.id);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customGeminiKey.trim()) {
        headers['x-gemini-api-key'] = customGeminiKey.trim();
      }

      const res = await fetch('/api/gemini/refine-saju-scene', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          narration: scene.narration,
          sectionLabel: scene.sectionLabel,
          instruction,
          trendyStyle,
          cardTitleHint,
        }),
      });
      if (!res.ok) throw new Error('리라이팅 실패');
      const data = await res.json();
      updateScene(scene.id, {
        narration: data.narration || scene.narration,
        onScreenCaption: data.onScreenCaption || scene.onScreenCaption,
      });
      showToast(`✨ ${scene.sceneNumber}번 장면이 다듬어졌습니다.`);
    } catch {
      showToast('장면 다듬기 중 오류가 발생했습니다.');
    } finally {
      setRefiningSceneId(null);
    }
  };

  // Real ElevenLabs v4 TTS preview for a single scene
  const handlePreviewSceneAudio = async (scene: SajuSceneDraft) => {
    if (playingSceneId === scene.id) {
      stopSceneAudio();
      return;
    }

    stopAllVoicePreviews();
    stopSceneAudio();

    const text = scene.narration.trim();
    if (!text) {
      showToast('미리듣기할 나레이션 내용이 없습니다.');
      return;
    }

    setPlayingSceneId(scene.id);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voice_id: selectedVoiceId,
          model_id: elevenLabsModel,
          stability: elevenLabsSettings.stability,
          similarity_boost: elevenLabsSettings.similarityBoost,
          style: elevenLabsSettings.style,
          use_speaker_boost: elevenLabsSettings.useSpeakerBoost,
        }),
      });
      if (!res.ok) throw new Error('TTS 요청 실패');

      const engineHeader = res.headers.get('X-TTS-Engine') || '';
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      sceneAudioUrlRef.current = objUrl;

      const audio = new Audio(objUrl);
      audio.playbackRate = Math.max(0.7, Math.min(1.5, voiceSpeedMultiplier));
      sceneAudioRef.current = audio;
      audio.onended = () => {
        stopSceneAudio();
      };
      audio.onerror = () => {
        stopSceneAudio();
      };
      await audio.play();

      if (engineHeader.includes('Fallback')) {
        showToast('시스템 폴백 음성으로 재생 중입니다 (ElevenLabs 키/쿼터 확인)');
      }
    } catch {
      stopSceneAudio();
      showToast('음성 미리듣기 재생에 실패했습니다.');
    }
  };

  const handlePreviewVoiceOption = async (voiceId: string) => {
    stopSceneAudio();
    if (playingVoiceId === voiceId) {
      stopAllVoicePreviews();
      setPlayingVoiceId(null);
      return;
    }
    const voice = VOICE_OPTIONS.find((v) => v.id === voiceId);
    if (!voice) return;

    setPlayingVoiceId(voiceId);
    await playDistinctVoicePreview(
      voice,
      {
        speedMultiplier: voiceSpeedMultiplier,
        modelId: elevenLabsModel,
        stability: elevenLabsSettings.stability,
        similarityBoost: elevenLabsSettings.similarityBoost,
        style: elevenLabsSettings.style,
        useSpeakerBoost: elevenLabsSettings.useSpeakerBoost,
      },
      () => {
        setPlayingVoiceId((prev) => (prev === voiceId ? null : prev));
      }
    );
  };

  const timingStats = useMemo(() => {
    if (!scriptDraft?.scenes) {
      return { totalCharsNoSpace: 0, totalCharsWithSpaces: 0, estimatedSec: 0, sceneDurations: [] as number[] };
    }
    return estimateNarrationSeconds(scriptDraft.scenes, voiceSpeedMultiplier);
  }, [scriptDraft?.scenes, voiceSpeedMultiplier]);

  const visualPool = useMemo(() => {
    const arr = [...cardImages.map((c) => c.dataUrl), ...captureImages.map((c) => c.dataUrl)].filter(Boolean);
    return arr.length > 0 ? arr : [createSampleLuckyCardDataUrl()];
  }, [cardImages, captureImages]);

  const displayedVoices = useMemo(() => {
    if (showAllVoices) return VOICE_OPTIONS;
    const curated = VOICE_OPTIONS.filter((v) => SAJU_CURATED_VOICE_IDS.includes(v.id));
    if (!curated.some((v) => v.id === selectedVoiceId)) {
      const sel = VOICE_OPTIONS.find((v) => v.id === selectedVoiceId);
      if (sel) return [sel, ...curated];
    }
    return curated;
  }, [showAllVoices, selectedVoiceId]);

  const handleOpenVideoRenderer = () => {
    if (!scriptDraft || scriptDraft.scenes.length === 0) {
      showToast('먼저 60초 대본을 생성해 주세요.');
      return;
    }
    stopAllVoicePreviews();
    stopSceneAudio();

    const shortsProj = buildShortsProjectFromSajuDraft({
      draft: scriptDraft,
      cardImages,
      captureImages,
      selectedVoiceId,
      voiceSpeedMultiplier,
      elevenLabsModel,
      elevenLabsSettings,
      visualConfig,
      targetDuration,
    });
    setRendererProject(shortsProj);
    setRenderSessionKey((k) => k + 1);
    setIsRendererOpen(true);
  };

  const handleSaveToVault = () => {
    if (!scriptDraft) return;
    const hkProj = buildHomeKidsProjectFromSajuDraft({
      draft: scriptDraft,
      cardImages,
      captureImages,
    });
    onSaveHomeKidsProject(hkProj);
  };

  const handleGoPublishHub = () => {
    if (!scriptDraft) return;
    const hkProj = buildHomeKidsProjectFromSajuDraft({
      draft: scriptDraft,
      cardImages,
      captureImages,
    });
    onSendToPublishHub(hkProj);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
    showToast('클립보드에 복사되었습니다 📋');
  };

  const saveCustomGeminiKey = (val: string) => {
    setCustomGeminiKey(val);
    try {
      if (val.trim()) localStorage.setItem(GEMINI_KEY_STORAGE_KEY, val.trim());
      else localStorage.removeItem(GEMINI_KEY_STORAGE_KEY);
    } catch {}
    fetchApiStatus(val);
    setShowGeminiKeyPopover(false);
    showToast(val.trim() ? 'Gemini API Key가 적용되었습니다 ✨' : 'Gemini API Key가 해제되었습니다.');
  };

  const pacingColor =
    timingStats.estimatedSec >= 50 && timingStats.estimatedSec <= 65
      ? 'bg-emerald-500'
      : timingStats.estimatedSec >= 40 && timingStats.estimatedSec <= 70
      ? 'bg-amber-500'
      : 'bg-rose-500';

  const pacingPercent = Math.min(100, Math.round((timingStats.estimatedSec / targetDuration) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Hidden File Inputs */}
      <input
        ref={cardInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) handleAddImages(e.target.files, 'card');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={captureInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) handleAddImages(e.target.files, 'capture');
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* TOP HEADER BAR */}
      <div className="rounded-2xl bg-gradient-to-br from-[#17132b] via-[#1f1942] to-[#111827] text-white p-5 sm:p-7 border border-indigo-500/30 shadow-lg relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white/90 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>뒤로</span>
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                PROJECT SAJUFACT × YULHA STUDIO
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-medium text-indigo-100">
                메인 스튜디오 · 60초 릴스/쇼츠 & 고클릭률 썸네일 제작
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
              사주카드 60초 동영상 & 썸네일 스튜디오
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/80 max-w-2xl leading-relaxed">
              사주팩트 카드 이미지와 사주 사이트 캡쳐를 올리면(또는 <kbd className="px-1.5 py-0.5 rounded bg-white/15 text-[11px] font-mono">Ctrl+V</kbd> 붙여넣기),
              트렌디한 60초 릴스·쇼츠 대본과 <strong className="text-amber-300">ElevenLabs v4 성우 영상</strong>부터 <strong className="text-amber-200">맞춤 썸네일</strong>까지 한 곳에서 완성합니다.
            </p>
          </div>

          {/* Right Status & Quick Actions */}
          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {/* ElevenLabs Status Pill */}
              <button
                type="button"
                onClick={() => fetchApiStatus()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  elevenStatus.connected
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                }`}
                title="클릭하여 ElevenLabs 잔여 글자수 새로고침"
              >
                <span className={`w-2 h-2 rounded-full ${elevenStatus.connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                {elevenStatus.connected ? (
                  <span>
                    ElevenLabs v4 연결됨 · 잔여{' '}
                    {typeof elevenStatus.remainingChars === 'number'
                      ? `${elevenStatus.remainingChars.toLocaleString()}자`
                      : '확인됨'}
                  </span>
                ) : (
                  <span>ElevenLabs 키 확인 중</span>
                )}
                <RefreshCw className={`w-3 h-3 ${isCheckingStatus ? 'animate-spin' : ''}`} />
              </button>

              {/* Gemini Vision Status Pill */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowGeminiKeyPopover((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    elevenStatus.geminiConnected
                      ? 'bg-indigo-500/20 border-indigo-300/40 text-indigo-100 hover:bg-indigo-500/30'
                      : 'bg-amber-500/15 border-amber-300/40 text-amber-200 hover:bg-amber-500/25'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {elevenStatus.geminiConnected
                      ? 'Gemini Vision 활성'
                      : 'Gemini 키 설정 (선택)'}
                  </span>
                </button>

                {showGeminiKeyPopover && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-[#37352F] rounded-2xl p-4 shadow-2xl border border-[#E3E2DE] z-50 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#191919]">Gemini Vision API 키 설정</span>
                      <button
                        type="button"
                        onClick={() => setShowGeminiKeyPopover(false)}
                        className="text-xs text-[#787774] hover:text-black cursor-pointer"
                      >
                        닫기
                      </button>
                    </div>
                    <p className="text-[11px] text-[#787774] leading-relaxed">
                      캡쳐 이미지 자동 OCR 분석에 사용됩니다. 키가 없어도 스마트 폴백 템플릿으로 60초 대본 생성이 가능합니다.
                    </p>
                    <input
                      type="password"
                      value={customGeminiKey}
                      onChange={(e) => setCustomGeminiKey(e.target.value)}
                      placeholder="AIza... (브라우저에만 임시 저장)"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#E3E2DE] focus:outline-none focus:border-indigo-500"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => saveCustomGeminiKey('')}
                        className="px-2.5 py-1.5 text-[11px] font-medium text-[#787774] hover:text-black cursor-pointer"
                      >
                        초기화
                      </button>
                      <button
                        type="button"
                        onClick={() => saveCustomGeminiKey(customGeminiKey)}
                        className="px-3 py-1.5 rounded-lg bg-[#23272A] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        적용하기
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSampleDemo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#17132b] text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>샘플 행운카드 1클릭 체험</span>
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>초기화</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN MODE SWITCHER: 60s Video Studio vs. Thumbnail Studio */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl p-2 border border-[#E9E9E7] shadow-2xs">
        <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setWorkspaceMode('video')}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              workspaceMode === 'video'
                ? 'bg-[#17132b] text-white shadow-sm'
                : 'text-[#787774] hover:text-[#191919] hover:bg-[#FBFBFA]'
            }`}
          >
            <Film className="w-4 h-4 text-amber-300" />
            <span>60초 동영상 제작</span>
          </button>

          <button
            type="button"
            onClick={() => setWorkspaceMode('thumbnail')}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              workspaceMode === 'thumbnail'
                ? 'bg-[#17132b] text-white shadow-sm'
                : 'text-[#787774] hover:text-[#191919] hover:bg-[#FBFBFA]'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-amber-300" />
            <span>썸네일 제작실</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                workspaceMode === 'thumbnail'
                  ? 'bg-amber-400 text-[#17132b]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {scriptDraft ? '대본 연동' : 'NEW'}
            </span>
          </button>
        </div>

        <div className="px-2 text-[11px] text-[#787774] flex items-center gap-2 justify-between sm:justify-end">
          <span>
            업로드 카드 <strong className="text-[#191919]">{cardImages.length}장</strong> · 캡쳐{' '}
            <strong className="text-[#191919]">{captureImages.length}장</strong>
          </span>
        </div>
      </div>

      {workspaceMode === 'thumbnail' ? (
        <SajuThumbnailStudio
          cardImages={cardImages}
          captureImages={captureImages}
          cardType={cardType}
          trendyStyle={trendyStyle}
          cardTitleHint={cardTitleHint}
          scriptDraft={scriptDraft}
          watermarkHandle={visualConfig.watermarkHandle}
          onUploadCardFiles={(files) => handleAddImages(files, 'card')}
          onLoadSampleDemo={handleLoadSampleDemo}
          onToast={showToast}
        />
      ) : (
        <>
      {/* STEP 1: MEDIA UPLOAD & TRENDY STYLE CONFIGURATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Card Upload + Site Capture Upload */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1-A. Project 'sajufact' Lucky / Saju Card Upload */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold">
                    1
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#191919]">
                    사주팩트 행운카드 · 사주카드 이미지 업로드
                  </h2>
                </div>
                <p className="text-xs text-[#787774] mt-1">
                  영상 배경으로 보여줄 카드 이미지를 1~6장 올려주세요. 여러 장이면 장면에 맞춰 자동 전환됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => cardInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#23272A] hover:bg-black text-white text-xs font-semibold transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>카드 추가</span>
              </button>
            </div>

            {/* Card Type Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SAJU_CARD_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setCardType(ct.id)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    cardType === ct.id
                      ? 'bg-indigo-50/80 border-indigo-500 text-indigo-950 shadow-2xs'
                      : 'bg-[#FBFBFA] border-[#E3E2DE] text-[#37352F] hover:bg-[#F1F1EF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold">{ct.label}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/80 text-[#787774] border border-[#E3E2DE]">
                      {ct.badge}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Dropzone or Uploaded Cards Grid */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsCardDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsCardDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsCardDragOver(false);
                if (e.dataTransfer.files?.length) handleAddImages(e.dataTransfer.files, 'card');
              }}
              onClick={() => {
                if (cardImages.length === 0) cardInputRef.current?.click();
              }}
              className={`rounded-xl border border-dashed p-4 transition ${
                isCardDragOver
                  ? 'border-indigo-500 bg-indigo-50/40'
                  : 'border-[#D3D1CB] bg-[#FBFBFA]'
              } ${cardImages.length === 0 ? 'cursor-pointer hover:border-indigo-400' : ''}`}
            >
              {cardImages.length === 0 ? (
                <div className="py-5 flex flex-col items-center justify-center text-center space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-[#37352F]">
                    행운카드 / 사주카드 이미지를 끌어다 놓거나 클릭하세요
                  </p>
                  <p className="text-[11px] text-[#787774]">
                    9:16 세로 카드 또는 정방형 카드 모두 원본 비율 유지(FIT)로 깔끔하게 배치됩니다.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {cardImages.map((img, idx) => (
                    <div
                      key={img.id}
                      className="relative group rounded-xl overflow-hidden border border-[#E3E2DE] bg-white aspect-[9/14] shadow-2xs"
                    >
                      <img src={img.dataUrl} alt={img.name} className="w-full h-full object-contain bg-[#131126]" />
                      <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                        카드 #{idx + 1}
                      </div>
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => moveCardImage(idx, -1)}
                            className="p-1 rounded bg-black/65 text-white hover:bg-black cursor-pointer"
                            title="앞으로 이동"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                        )}
                        {idx < cardImages.length - 1 && (
                          <button
                            type="button"
                            onClick={() => moveCardImage(idx, 1)}
                            className="p-1 rounded bg-black/65 text-white hover:bg-black cursor-pointer"
                            title="뒤로 이동"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCardImages((prev) => prev.filter((c) => c.id !== img.id))}
                          className="p-1 rounded bg-rose-600/85 text-white hover:bg-rose-700 cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => cardInputRef.current?.click()}
                    className="rounded-xl border border-dashed border-[#D3D1CB] hover:border-indigo-400 bg-white flex flex-col items-center justify-center gap-1.5 aspect-[9/14] text-xs font-medium text-[#787774] hover:text-indigo-700 transition cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span>카드 더 추가</span>
                  </button>
                </div>
              )}
            </div>

            {/* Optional Hint Input */}
            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1">
                카드 제목 / 일주·테마 힌트 (선택)
              </label>
              <input
                type="text"
                value={cardTitleHint}
                onChange={(e) => setCardTitleHint(e.target.value)}
                placeholder="예: 2026 병오년 갑목 일주 대박 행운카드 / 하반기 재물운 터지는 사주"
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* 1-B. Saju Site Screenshot Capture + Text Paste */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-500 text-white text-xs font-bold">
                    2
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#191919]">
                    사주 사이트 내용 캡쳐 업로드 (OCR & 트렌디 각색 소스)
                  </h2>
                </div>
                <p className="text-xs text-[#787774] mt-1">
                  사주팩트 결과 화면 캡쳐 이미지를 올리거나 <strong className="text-[#37352F]">Ctrl+V로 바로 붙여넣기</strong> 하세요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => captureInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F1F1EF] hover:bg-[#E3E2DE] text-[#37352F] text-xs font-semibold border border-[#E3E2DE] transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>캡쳐 추가</span>
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsCaptureDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsCaptureDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsCaptureDragOver(false);
                if (e.dataTransfer.files?.length) handleAddImages(e.dataTransfer.files, 'capture');
              }}
              onClick={() => {
                if (captureImages.length === 0) captureInputRef.current?.click();
              }}
              className={`rounded-xl border border-dashed p-4 transition ${
                isCaptureDragOver
                  ? 'border-amber-500 bg-amber-50/40'
                  : 'border-[#D3D1CB] bg-[#FBFBFA]'
              } ${captureImages.length === 0 ? 'cursor-pointer hover:border-amber-400' : ''}`}
            >
              {captureImages.length === 0 ? (
                <div className="py-4 flex flex-col items-center justify-center text-center space-y-1.5">
                  <Camera className="w-5 h-5 text-amber-600" />
                  <p className="text-xs font-semibold text-[#37352F]">
                    사주 사이트 캡쳐 이미지를 드래그하거나, 화면 캡쳐 후 Ctrl+V 를 누르세요
                  </p>
                  <p className="text-[11px] text-[#787774]">
                    AI가 캡쳐 속 사주 풀이·점수·키워드를 읽어 60초 릴스 대본으로 각색합니다.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {captureImages.map((img, idx) => (
                    <div
                      key={img.id}
                      className="relative rounded-xl overflow-hidden border border-[#E3E2DE] bg-white aspect-square"
                    >
                      <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                        캡쳐 {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCaptureImages((prev) => prev.filter((c) => c.id !== img.id))}
                        className="absolute top-1 right-1 p-1 rounded bg-rose-600/85 text-white hover:bg-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => captureInputRef.current?.click()}
                    className="rounded-xl border border-dashed border-[#D3D1CB] hover:border-amber-400 bg-white flex flex-col items-center justify-center gap-1 aspect-square text-xs font-medium text-[#787774] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>더 추가</span>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1">
                사주 사이트 텍스트 붙여넣기 / 강조할 포인트 메모 (선택)
              </label>
              <textarea
                rows={4}
                value={extraText}
                onChange={(e) => setExtraText(e.target.value)}
                placeholder="사주 사이트에서 복사한 풀이 텍스트나 영상에서 꼭 강조하고 싶은 키워드를 붙여넣으세요..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-amber-500 resize-y"
              />
            </div>
          </div>
        </div>

        {/* Right 5 cols: Trendy Style + Duration + Generate CTA */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs sticky top-20">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#23272A] text-white text-xs font-bold">
                3
              </span>
              <h2 className="text-sm sm:text-base font-bold text-[#191919]">
                릴스 · 쇼츠 트렌디 각색 스타일
              </h2>
            </div>

            <div className="space-y-2">
              {SAJU_TRENDY_STYLES.map((st) => {
                const isSelected = trendyStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectTrendyStyle(st.id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#19162e] text-white border-indigo-500 shadow-sm'
                        : 'bg-[#FBFBFA] hover:bg-[#F1F1EF] text-[#37352F] border-[#E3E2DE]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold">{st.label}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          isSelected
                            ? 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                            : 'bg-white text-[#787774] border border-[#E3E2DE]'
                        }`}
                      >
                        {st.tag}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 leading-relaxed ${
                        isSelected ? 'text-indigo-100/80' : 'text-[#787774]'
                      }`}
                    >
                      {st.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Duration Toggle */}
            <div className="pt-2 border-t border-[#EDEDEB] space-y-2">
              <label className="text-xs font-semibold text-[#37352F] flex items-center justify-between">
                <span>목표 영상 길이</span>
                <span className="text-[11px] text-[#787774]">쇼츠·릴스 완주율 최적화</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTargetDuration(60)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    targetDuration === 60
                      ? 'bg-[#23272A] text-white border-[#23272A]'
                      : 'bg-[#FBFBFA] text-[#37352F] border-[#E3E2DE]'
                  }`}
                >
                  ⏱️ 60초 풀 해설 (10장면)
                </button>
                <button
                  type="button"
                  onClick={() => setTargetDuration(45)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    targetDuration === 45
                      ? 'bg-[#23272A] text-white border-[#23272A]'
                      : 'bg-[#FBFBFA] text-[#37352F] border-[#E3E2DE]'
                  }`}
                >
                  ⚡ 45초 고속 완주 (8장면)
                </button>
              </div>
            </div>

            {/* Primary Generate Button */}
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerateScript(false)}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>사주 내용 분석 & 60초 대본 각색 중...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>사주 캡쳐 분석 & {targetDuration}초 대본 생성</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11px] text-[#787774] pt-1">
              <span>업로드 카드 {cardImages.length}장 · 캡쳐 {captureImages.length}장</span>
              <span>
                {elevenStatus.geminiConnected ? 'Gemini 3.8 Vision 분석' : '스마트 폴백 각색 모드'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2: 60S SCRIPT EDITOR & ELEVENLABS V4 VOICE STUDIO */}
      {scriptDraft && (
        <div ref={scriptSectionRef} className="space-y-6 pt-4 border-t border-[#E9E9E7]">
          {/* Live 60s Pacing + ElevenLabs Quota Gauge */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                    {scriptDraft.source === 'gemini_vision' ? '🔮 Gemini Vision 분석 완료' : '✨ 스마트 트렌디 템플릿'}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#191919]">
                    {scriptDraft.title}
                  </h2>
                </div>
                {scriptDraft.fallbackReason && (
                  <p className="text-[11px] text-amber-700 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{scriptDraft.fallbackReason}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleGenerateScript(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F1F1EF] hover:bg-[#E3E2DE] text-[#37352F] text-xs font-semibold border border-[#E3E2DE] transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>다른 각도로 대본 새로고침</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceMode('thumbnail');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
                  <span>썸네일 만들기</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenVideoRenderer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#23272A] hover:bg-black text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5 text-amber-300" />
                  <span>{Math.round(timingStats.estimatedSec)}초 영상 제작하기</span>
                </button>
              </div>
            </div>

            {/* Pacing Gauge Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EDEDEB]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#37352F] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    예상 영상 길이 ({voiceSpeedMultiplier.toFixed(2)}x 배속)
                  </span>
                  <span className="font-bold text-[#191919]">
                    약 {timingStats.estimatedSec}초 / 목표 {targetDuration}초 ({timingStats.totalCharsNoSpace}자)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F1F1EF] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${pacingColor}`}
                    style={{ width: `${pacingPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#787774]">
                  {timingStats.estimatedSec >= 50 && timingStats.estimatedSec <= 65
                    ? '✅ 인스타 릴스 · 유튜브 쇼츠 60초 설명 영상에 딱 맞는 이상적인 길이입니다.'
                    : timingStats.estimatedSec < 50
                    ? '💡 조금 짧습니다. 장면을 보강하거나 배속을 1.0x로 낮춰보세요.'
                    : '⚠️ 60초를 약간 넘습니다. 배속을 1.15x로 올리거나 문장을 다듬어 보세요.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#37352F] flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                    ElevenLabs v4 합성 예상 소모량
                  </span>
                  <span className="font-bold text-[#191919]">
                    {timingStats.totalCharsWithSpaces}자
                    {typeof elevenStatus.remainingChars === 'number' &&
                      ` / 잔여 ${elevenStatus.remainingChars.toLocaleString()}자`}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FBFBFA] border border-[#EDEDEB] px-3 py-2 text-[11px] text-[#787774] flex items-center justify-between">
                  <span>선택 성우: <strong className="text-[#191919]">{VOICE_OPTIONS.find((v) => v.id === selectedVoiceId)?.name}</strong></span>
                  <span>모델: <strong className="text-indigo-700">{elevenLabsModel}</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Extracted SajuFact Core Summary + 3-Second Hooks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Extracted Saju Summary */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#191919] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  추출된 사주팩트 핵심 포인트
                </h3>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  {scriptDraft.extractedSaju?.coreType}
                </span>
              </div>

              <p className="text-xs text-[#37352F] leading-relaxed bg-[#FBFBFA] p-3 rounded-xl border border-[#EDEDEB]">
                {scriptDraft.extractedSaju?.summary}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {(scriptDraft.extractedSaju?.keywords || []).map((kw, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 text-[11px] font-semibold border border-indigo-100"
                  >
                    #{kw}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="p-2 rounded-xl bg-[#FBFBFA] border border-[#EDEDEB]">
                  <span className="text-[#787774] block">행운 컬러</span>
                  <strong className="text-[#191919]">{scriptDraft.extractedSaju?.luckyColor}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[#FBFBFA] border border-[#EDEDEB]">
                  <span className="text-[#787774] block">개운 아이템</span>
                  <strong className="text-[#191919]">{scriptDraft.extractedSaju?.luckyItem}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[#FBFBFA] border border-[#EDEDEB]">
                  <span className="text-[#787774] block">행운 숫자</span>
                  <strong className="text-[#191919]">{scriptDraft.extractedSaju?.luckyNumber}</strong>
                </div>
              </div>

              {/* 4 Fortune Score Bars */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {[
                  { label: '재물운', val: scriptDraft.extractedSaju?.fortuneScores?.wealth ?? 88, color: 'bg-amber-500' },
                  { label: '연애·인연', val: scriptDraft.extractedSaju?.fortuneScores?.love ?? 82, color: 'bg-rose-500' },
                  { label: '직장·성취', val: scriptDraft.extractedSaju?.fortuneScores?.career ?? 86, color: 'bg-indigo-500' },
                  { label: '컨디션', val: scriptDraft.extractedSaju?.fortuneScores?.health ?? 80, color: 'bg-emerald-500' },
                ].map((score) => (
                  <div key={score.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#787774] font-medium">{score.label}</span>
                      <span className="font-bold text-[#191919]">{score.val}점</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F1F1EF] overflow-hidden">
                      <div className={`h-full rounded-full ${score.color}`} style={{ width: `${Math.min(100, score.val)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3-Second Hook Selector */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#191919] flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-500" />
                  3초 스크롤 정지 후킹 후보 (클릭 시 1번 장면에 즉시 적용)
                </h3>
              </div>

              <div className="space-y-2.5">
                {(scriptDraft.hooks || []).map((hook, idx) => {
                  const isActive = scriptDraft.scenes[0]?.narration === hook.text;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applyHookToFirstScene(hook.text)}
                      className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                        isActive
                          ? 'bg-indigo-50 border-indigo-500 shadow-2xs'
                          : 'bg-[#FBFBFA] hover:bg-[#F1F1EF] border-[#E3E2DE]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-indigo-700">{hook.label}</span>
                        <span className="text-[11px] font-semibold text-[#787774]">
                          {isActive ? '✅ 적용됨' : '클릭하여 적용 →'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-[#191919] leading-snug">
                        "{hook.text}"
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Main Editor Split: Left = Scene-by-Scene Script, Right = ElevenLabs v4 Voice & Visual Setup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT 7 COLS: Scene-by-Scene Script Cards */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-[#191919] flex items-center gap-2">
                  <span>장면별 60초 타임라인 대본</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F1F1EF] text-xs font-semibold text-[#37352F]">
                    총 {scriptDraft.scenes.length}개 장면
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={addEmptyScene}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F1F1EF] border border-[#E3E2DE] text-xs font-semibold text-[#37352F] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>장면 추가</span>
                </button>
              </div>

              {scriptDraft.scenes.map((scene, idx) => {
                const assignedThumb = visualPool[scene.cardIndex % visualPool.length] || visualPool[0];
                const estSec = timingStats.sceneDurations[idx] || 5.5;
                const isPlayingThis = playingSceneId === scene.id;
                const isRefiningThis = refiningSceneId === scene.id;

                return (
                  <div
                    key={scene.id}
                    className="rounded-2xl bg-white border border-[#E9E9E7] p-4 space-y-3 shadow-2xs hover:border-[#D3D1CB] transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#23272A] text-white text-xs font-bold">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                          {scene.sectionLabel}
                        </span>
                        <span className="text-[11px] font-medium text-[#787774]">
                          약 {estSec}초 · {scene.narration.replace(/\s+/g, '').length}자
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePreviewSceneAudio(scene)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                            isPlayingThis
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          {isPlayingThis ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3 fill-emerald-700" />}
                          <span>{isPlayingThis ? '정지' : '음성 미리듣기'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteScene(scene.id)}
                          className="p-1.5 rounded-lg text-[#787774] hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="장면 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      {/* Card Image Picker Thumbnail */}
                      <button
                        type="button"
                        onClick={() =>
                          updateScene(scene.id, {
                            cardIndex: (scene.cardIndex + 1) % visualPool.length,
                          })
                        }
                        className="w-16 h-24 rounded-xl overflow-hidden border border-[#E3E2DE] bg-[#131126] shrink-0 relative group cursor-pointer"
                        title="클릭하여 이 장면에 사용할 카드 이미지 전환"
                      >
                        <img src={assignedThumb} alt="카드" className="w-full h-full object-contain" />
                        {visualPool.length > 1 && (
                          <span className="absolute bottom-1 inset-x-1 text-[9px] font-bold bg-black/70 text-white rounded px-1 text-center">
                            이미지 #{(scene.cardIndex % visualPool.length) + 1}
                          </span>
                        )}
                      </button>

                      {/* Narration & Caption */}
                      <div className="flex-1 space-y-2 min-w-0">
                        <textarea
                          rows={2}
                          value={scene.narration}
                          onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-[#E3E2DE] bg-[#FBFBFA] focus:bg-white focus:outline-none focus:border-indigo-500 leading-relaxed"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={scene.onScreenCaption}
                            onChange={(e) => updateScene(scene.id, { onScreenCaption: e.target.value })}
                            placeholder="화면 상단/포인트 자막"
                            className="px-2.5 py-1.5 text-[11px] rounded-lg border border-[#E3E2DE] bg-white focus:outline-none focus:border-indigo-500"
                          />
                          <select
                            value={scene.motionEffect}
                            onChange={(e) => updateScene(scene.id, { motionEffect: e.target.value as MotionEffectType })}
                            className="px-2.5 py-1.5 text-[11px] rounded-lg border border-[#E3E2DE] bg-white focus:outline-none focus:border-indigo-500"
                          >
                            {MOTION_OPTIONS.map((m) => (
                              <option key={m.id} value={m.id}>
                                카메라 무빙: {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* AI 1-Click Refine Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F1F1EF]">
                      <span className="text-[10px] font-semibold text-[#787774] mr-1">AI 다듬기:</span>
                      {[
                        { label: '⚡ 더 자극적 후킹', inst: '1초 만에 시선을 사로잡는 더 자극적이고 도파민 넘치는 구어체로 바꿔줘' },
                        { label: '✂️ 더 짧고 리듬감 있게', inst: '불필요한 말을 빼고 숏폼 호흡에 맞게 25% 더 짧고 리듬감 있게 다듬어줘' },
                        { label: '🤍 공감/위로 톤', inst: '시청자가 고개를 끄덕일 만한 따뜻한 공감과 위로 톤을 더해줘' },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          disabled={isRefiningThis}
                          onClick={() => handleRefineScene(scene, btn.inst)}
                          className="px-2 py-1 rounded-lg bg-[#F1F1EF] hover:bg-indigo-50 hover:text-indigo-700 text-[10px] font-semibold text-[#37352F] transition cursor-pointer disabled:opacity-50"
                        >
                          {isRefiningThis ? '다듬는 중...' : btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Viral CTA 1-Click Bar */}
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950">
                    🍀 원클릭 저장 · 댓글 · @sajufact 유도 CTA 마지막 장면에 넣기
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(scriptDraft.ctaSuggestions?.length ? scriptDraft.ctaSuggestions : SAJU_VIRAL_CTA_PRESETS)
                    .slice(0, 4)
                    .map((cta, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => applyViralCtaToLastScene(cta)}
                        className="text-left p-2.5 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200/80 text-[11px] text-[#37352F] leading-snug transition cursor-pointer"
                      >
                        {cta}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLS: ElevenLabs v4 Voice + Visual Config + Render Action */}
            <div className="lg:col-span-5 space-y-5">
              {/* ElevenLabs v4 Voice Studio */}
              <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#191919] flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-indigo-600" />
                    ElevenLabs v4 AI 성우 선택
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAllVoices((v) => !v)}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {showAllVoices ? '사주 추천 성우만 보기' : `전체 ${VOICE_OPTIONS.length}명 보기`}
                  </button>
                </div>

                {/* Voice List */}
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {displayedVoices.map((voice) => {
                    const isSelected = selectedVoiceId === voice.id;
                    const isPlaying = playingVoiceId === voice.id;
                    return (
                      <div
                        key={voice.id}
                        onClick={() => setSelectedVoiceId(voice.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-indigo-50/80 border-indigo-500 shadow-2xs'
                            : 'bg-[#FBFBFA] hover:bg-[#F1F1EF] border-[#E3E2DE]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#191919]">{voice.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E3E2DE] text-[#787774]">
                              {voice.categoryTag}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#787774] truncate mt-0.5">{voice.tone}</p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePreviewVoiceOption(voice.id);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                            isPlaying
                              ? 'bg-rose-600 text-white'
                              : 'bg-white hover:bg-[#EAE9E5] text-[#37352F] border border-[#E3E2DE]'
                          }`}
                        >
                          {isPlaying ? <Square className="w-3 h-3 fill-white" /> : <Play className="w-3 h-3" />}
                          <span>{isPlaying ? '중지' : '샘플'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Speed, Model & Tone Controls */}
                <div className="pt-3 border-t border-[#EDEDEB] space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#37352F]">낭독 속도</span>
                      <span className="font-bold text-indigo-700">{voiceSpeedMultiplier.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.85}
                      max={1.35}
                      step={0.05}
                      value={voiceSpeedMultiplier}
                      onChange={(e) => setVoiceSpeedMultiplier(parseFloat(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#787774] mb-1">음성 모델</label>
                      <select
                        value={elevenLabsModel}
                        onChange={(e) => setElevenLabsModel(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                      >
                        <option value="eleven_v4">Eleven v4 (최신 추천)</option>
                        <option value="eleven_v4_turbo">Eleven v4 Turbo (초고속)</option>
                        <option value="eleven_multilingual_v2">Multilingual v2 (안정)</option>
                        <option value="eleven_flash_v2_5">Flash v2.5</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#787774] mb-1">감정 톤 프리셋</label>
                      <select
                        value={voiceMoodPreset}
                        onChange={(e) => handleVoiceMoodChange(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                      >
                        <option value="dopamine">⚡ 도파민 하이텐션</option>
                        <option value="balanced">⚖️ 표준 밸런스</option>
                        <option value="mystic">🌙 신비·차분 몰입</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* 9:16 Visual & Subtitle Config */}
              <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 space-y-3.5 shadow-2xs">
                <h3 className="text-sm font-bold text-[#191919] flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-indigo-600" />
                  9:16 릴스·쇼츠 화면 & 자막 세팅
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#787774] mb-1">카드 프레이밍</label>
                    <select
                      value={visualConfig.aspectRatio}
                      onChange={(e) =>
                        setVisualConfig((p) => ({ ...p, aspectRatio: e.target.value as PhotoAspectRatio }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                    >
                      <option value="fit">원본 비율 100% (잘림 없음 추천)</option>
                      <option value="4:5">4:5 세로 카드</option>
                      <option value="9:16">9:16 풀스크린 채움</option>
                      <option value="1:1">1:1 정사각형 카드</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#787774] mb-1">배경 스타일</label>
                    <select
                      value={visualConfig.backdropStyle}
                      onChange={(e) =>
                        setVisualConfig((p) => ({ ...p, backdropStyle: e.target.value as BackdropStyle }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                    >
                      <option value="gradient">시네마틱 그라디언트</option>
                      <option value="dark">딥 다크 스튜디오</option>
                      <option value="blur">앰비언트 블러</option>
                      <option value="card_black">블랙 카드뉴스 프레임</option>
                      <option value="card_white">화이트 카드뉴스 프레임</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#787774] mb-1">자막 폰트</label>
                    <select
                      value={visualConfig.subtitleFont}
                      onChange={(e) =>
                        setVisualConfig((p) => ({ ...p, subtitleFont: e.target.value as SubtitleFontFamily }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                    >
                      <option value="GmarketSans">지마켓 산스 (쇼츠 추천)</option>
                      <option value="Pretendard">프리텐다드 (모던 고딕)</option>
                      <option value="Black Han Sans">검은고딕 (임팩트)</option>
                      <option value="Song Myung">송명체 (신비/다큐)</option>
                      <option value="Jua">배민 주아체 (감성)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#787774] mb-1">자막 스타일</label>
                    <select
                      value={visualConfig.subtitleStyle}
                      onChange={(e) =>
                        setVisualConfig((p) => ({ ...p, subtitleStyle: e.target.value as SubtitleEffectStyle }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-white"
                    >
                      <option value="yellow_box">옐로우 박스 (시선 강탈)</option>
                      <option value="black_capsule">블랙 반투명 캡슐</option>
                      <option value="white_outline">화이트 외곽선</option>
                      <option value="neon_cyan">사이버 네온 블루</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-[#37352F]">상단 고정 타이틀 배너</label>
                    <input
                      type="checkbox"
                      checked={visualConfig.showTopHeadline}
                      onChange={(e) => setVisualConfig((p) => ({ ...p, showTopHeadline: e.target.checked }))}
                      className="accent-indigo-600"
                    />
                  </div>
                  {visualConfig.showTopHeadline && (
                    <input
                      type="text"
                      value={visualConfig.topHeadlineText}
                      onChange={(e) => setVisualConfig((p) => ({ ...p, topHeadlineText: e.target.value }))}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E3E2DE] bg-[#FBFBFA]"
                    />
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <label className="text-[11px] font-semibold text-[#37352F]">@sajufact 채널 워터마크 표시</label>
                    <input
                      type="checkbox"
                      checked={visualConfig.showWatermark}
                      onChange={(e) => setVisualConfig((p) => ({ ...p, showWatermark: e.target.checked }))}
                      className="accent-indigo-600"
                    />
                  </div>
                </div>

                {/* Primary Render CTA */}
                <button
                  type="button"
                  onClick={handleOpenVideoRenderer}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#191919] via-[#2b2250] to-[#312e81] hover:brightness-110 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer mt-2"
                >
                  <Film className="w-4 h-4 text-amber-300" />
                  <span>60초 릴스·쇼츠 동영상 제작 & 다운로드</span>
                </button>
                <p className="text-[11px] text-center text-[#787774]">
                  MP4/WebM 내보내기, ElevenLabs v4 밀리초 자막 싱크, Safe Zone 미리보기 포함
                </p>
              </div>
            </div>
          </div>

          {/* STEP 3: REELS & SHORTS SNS METADATA PACKAGE */}
          <div className="rounded-2xl bg-white border border-[#E9E9E7] p-5 sm:p-6 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDEDEB] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#191919]">
                  릴스 · 유튜브 쇼츠 업로드 패키지 (자동 생성됨)
                </h3>
                <p className="text-xs text-[#787774]">
                  영상 렌더링 후 바로 복사해서 업로드하거나 SNS 발행 허브로 보낼 수 있습니다.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveToVault}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1F1EF] hover:bg-[#E3E2DE] text-[#37352F] text-xs font-semibold border border-[#E3E2DE] cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>보관함에 저장</span>
                </button>
                <button
                  type="button"
                  onClick={handleGoPublishHub}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>SNS 발행 허브로 보내기</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Instagram Reels */}
              <div className="rounded-xl bg-[#FBFBFA] border border-[#EDEDEB] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <InstagramBadge size="sm" />
                    <span className="text-xs font-bold text-[#191919]">인스타그램 릴스 캡션</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'reels',
                        `${scriptDraft.snsMetadata?.reelsCaption}\n\n${scriptDraft.snsMetadata?.reelsHook}\n\n${(
                          scriptDraft.snsMetadata?.reelsHashtags || []
                        ).join(' ')}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E3E2DE] text-[11px] font-semibold cursor-pointer"
                  >
                    {copiedKey === 'reels' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>전체 복사</span>
                  </button>
                </div>
                <p className="text-xs text-[#37352F] whitespace-pre-line leading-relaxed bg-white p-3 rounded-lg border border-[#EDEDEB]">
                  {scriptDraft.snsMetadata?.reelsCaption}
                </p>
                <div className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-100">
                  {scriptDraft.snsMetadata?.reelsHook}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(scriptDraft.snsMetadata?.reelsHashtags || []).map((tag, i) => (
                    <span key={i} className="text-[11px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      {tag.startsWith('#') ? tag : `#${tag}`}
                    </span>
                  ))}
                </div>
              </div>

              {/* YouTube Shorts */}
              <div className="rounded-xl bg-[#FBFBFA] border border-[#EDEDEB] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <YouTubeBadge size="sm" />
                    <span className="text-xs font-bold text-[#191919]">유튜브 쇼츠 제목 & 고정 댓글</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'shorts',
                        `${scriptDraft.snsMetadata?.shortsTitleCandidates?.[0] || ''}\n\n${
                          scriptDraft.snsMetadata?.shortsDescription || ''
                        }\n\n[고정 댓글]\n${scriptDraft.snsMetadata?.pinnedComment || ''}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E3E2DE] text-[11px] font-semibold cursor-pointer"
                  >
                    {copiedKey === 'shorts' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>전체 복사</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {(scriptDraft.snsMetadata?.shortsTitleCandidates || []).map((t, i) => (
                    <div
                      key={i}
                      onClick={() => copyText(`st-${i}`, t)}
                      className="p-2 rounded-lg bg-white border border-[#EDEDEB] text-xs font-semibold text-[#191919] hover:border-red-300 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{t}</span>
                      <Copy className="w-3 h-3 text-[#787774] shrink-0" />
                    </div>
                  ))}
                </div>

                <div className="text-[11px] text-[#37352F] bg-white p-2.5 rounded-lg border border-[#EDEDEB]">
                  <strong>고정 댓글:</strong> {scriptDraft.snsMetadata?.pinnedComment}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Lazy VideoRendererModal for 60s MP4/WebM Export with ElevenLabs v4 & Auto Subtitles */}
      {isRendererOpen && rendererProject && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center text-white text-sm font-semibold">
              동영상 렌더러 스튜디오를 여는 중입니다...
            </div>
          }
        >
          <VideoRendererModal
            key={`sajufact-render-${renderSessionKey}`}
            isOpen={isRendererOpen}
            onClose={() => setIsRendererOpen(false)}
            project={rendererProject}
            onUpdateProject={(updated) => setRendererProject(updated)}
            onSaveProject={() => handleSaveToVault()}
          />
        </Suspense>
      )}

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 bg-[#1e1b4b] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl border border-indigo-400/40">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};
