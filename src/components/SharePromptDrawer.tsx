'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  CheckCircle2,
  AlertCircle,
  Link2,
  Image as ImageIcon,
  Code2,
  Upload,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CrewMember, AIToolType, PromptCategory, ShowcaseType } from '@/lib/types';
import { ChallengeStorage } from '@/lib/storage';
import { validateShareUrl } from '@/lib/calculations';
import { useDialog } from '@/lib/useDialog';
import MemberCombobox from './MemberCombobox';

interface SharePromptDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  members: CrewMember[];
  onSubmissionSuccess: () => void;
}

const CATEGORIES: PromptCategory[] = [
  '보고서/기획',
  '코딩/개발',
  '업무자동화',
  '데이터분석',
  '번역/외국어',
  '기타',
];

const SHOWCASE_TABS: { id: ShowcaseType; label: string; icon: React.ReactNode }[] = [
  { id: 'prompt', label: '대화 링크', icon: <Link2 className="size-3.5" aria-hidden="true" /> },
  { id: 'image', label: '그림', icon: <ImageIcon className="size-3.5" aria-hidden="true" /> },
  { id: 'html', label: 'HTML', icon: <Code2 className="size-3.5" aria-hidden="true" /> },
];

export default function SharePromptDrawer({
  isOpen,
  onClose,
  members,
  onSubmissionSuccess,
}: SharePromptDrawerProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() =>
    ChallengeStorage.getLastMemberId()
  );
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseType>('prompt');

  // 프롬프트 링크 폼 필드
  const [promptUrl, setPromptUrl] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [category, setCategory] = useState<PromptCategory>('업무자동화');
  const [snippet, setSnippet] = useState<string>('');
  const [detectedTool, setDetectedTool] = useState<AIToolType | null>(null);

  // 이미지 아티팩트 필드
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageTool] = useState<AIToolType>('ChatGPT');

  // HTML 아티팩트 필드
  const [htmlCode, setHtmlCode] = useState<string>('');
  const [rawPrompt, setRawPrompt] = useState<string>('');

  const [urlError, setUrlError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useDialog(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setSuccessMessage(null);
      setUrlError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (showcaseTab !== 'prompt' || !promptUrl.trim()) {
      setDetectedTool(null);
      setUrlError(null);
      return;
    }

    const res = validateShareUrl(promptUrl);
    setDetectedTool(res.tool);
    if (!res.valid && res.message) {
      setUrlError(res.message);
    } else {
      setUrlError(null);
    }
  }, [promptUrl, showcaseTab]);

  // 이미지 파일 선택 처리
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUrlError('이미지 파일(PNG, JPG, WebP)만 업로드할 수 있습니다.');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setSuccessMessage(null);

    // 1. 프롬프트 링크 제출
    if (showcaseTab === 'prompt') {
      const validation = validateShareUrl(promptUrl);
      if (!validation.valid) {
        setUrlError(validation.message || '유효한 AI 대화 공유 링크를 입력해주세요.');
        return;
      }

      setIsSubmitting(true);
      try {
        ChallengeStorage.submitShareLink({
          memberId: selectedMemberId,
          promptUrl: promptUrl.trim(),
          title: title.trim() || undefined,
          category,
          promptSnippet: snippet.trim() || undefined,
        });

        handleSuccess('프롬프트 공유가 완료되었습니다!');
      } catch (err: unknown) {
        setUrlError(err instanceof Error ? err.message : '제출 중 오류가 발생했습니다.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // 2. 이미지 전시 제출
    if (showcaseTab === 'image') {
      if (!imagePreview) {
        setUrlError('전시할 이미지 파일을 선택해주세요.');
        return;
      }
      if (!title.trim()) {
        setUrlError('작품 제목을 입력해주세요.');
        return;
      }

      setIsSubmitting(true);
      try {
        ChallengeStorage.submitShowcaseArtifact({
          memberId: selectedMemberId,
          showcaseType: 'image',
          title: title.trim(),
          aiTool: imageTool,
          category,
          imageUrl: imagePreview,
          rawPromptText: rawPrompt.trim(),
          promptSnippet: snippet.trim() || rawPrompt.trim(),
        });

        handleSuccess('이미지 전시 등록이 완료되었습니다!');
      } catch (err: unknown) {
        setUrlError(err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // 3. HTML 아티팩트 제출
    if (showcaseTab === 'html') {
      if (!htmlCode.trim()) {
        setUrlError('전시할 HTML 코드를 입력해주세요.');
        return;
      }
      if (!title.trim()) {
        setUrlError('작품 제목을 입력해주세요.');
        return;
      }

      setIsSubmitting(true);
      try {
        ChallengeStorage.submitShowcaseArtifact({
          memberId: selectedMemberId,
          showcaseType: 'html',
          title: title.trim(),
          aiTool: 'Claude',
          category,
          htmlCode: htmlCode.trim(),
          rawPromptText: rawPrompt.trim(),
          promptSnippet: snippet.trim() || rawPrompt.trim(),
        });

        handleSuccess('인터랙티브 HTML 등록이 완료되었습니다!');
      } catch (err: unknown) {
        setUrlError(err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleSuccess = (msg: string) => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.5, x: 0.8 },
    });

    setSuccessMessage(msg);
    setPromptUrl('');
    setTitle('');
    setSnippet('');
    setImageFile(null);
    setImagePreview(null);
    setHtmlCode('');
    setRawPrompt('');
    onSubmissionSuccess();

    setTimeout(() => {
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  const inputClass =
    'w-full rounded-[10px] border border-line bg-canvas px-3.5 py-2.5 text-[12px] text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:bg-paper focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* 배경 오버레이 */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-fade-in"
      />

      {/* 우측 슬라이드 드로어 */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-drawer-title"
        tabIndex={-1}
        className="absolute inset-y-0 right-0 z-10 flex w-full max-w-lg flex-col border-l border-line bg-paper shadow-2xl animate-slide-left focus:outline-none"
      >
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-4 border-b border-line p-6">
          <div>
            <h2 id="share-drawer-title" className="text-[15px] font-bold text-ink">
              지식 및 산출물 공유
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              프롬프트 링크, 생성 이미지, 인터랙티브 HTML을 크루와 나눠보세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            aria-label="공유 창 닫기"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-muted transition-colors hover:border-[#cfcfcf] hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* 탭 */}
        <div className="border-b border-line bg-canvas px-6 py-3">
          <div
            className="flex items-center gap-1 rounded-full border border-line bg-paper p-1"
            role="tablist"
            aria-label="공유 종류"
          >
            {SHOWCASE_TABS.map((tab) => {
              const isActive = showcaseTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setShowcaseTab(tab.id)}
                  className={`flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                    isActive ? 'bg-ink text-white' : 'text-muted hover:bg-[#f2f2f2] hover:text-ink'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 폼 */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-6">
          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[10px] border border-accent/25 bg-accent-soft p-3 text-[12px] font-semibold text-accent"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          {urlError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[10px] border border-[#e6c9c8] bg-[#fbf3f3] p-3 text-[12px] font-medium text-[#8a3b38]"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{urlError}</span>
            </div>
          )}

          <MemberCombobox
            label="작성자 (본인 확인)"
            members={members}
            selectedMemberId={selectedMemberId}
            onSelectMember={setSelectedMemberId}
          />

          {/* A. 대화 링크 */}
          {showcaseTab === 'prompt' && (
            <>
              <div>
                <label
                  htmlFor="share-url"
                  className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-ink"
                >
                  <span>AI 대화 Share 링크</span>
                  {detectedTool && (
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
                      {detectedTool} 감지됨
                    </span>
                  )}
                </label>
                <div className="relative">
                  <Link2
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
                    aria-hidden="true"
                  />
                  <input
                    id="share-url"
                    type="url"
                    required
                    aria-invalid={Boolean(urlError)}
                    placeholder="https://chatgpt.com/share/..."
                    value={promptUrl}
                    onChange={(e) => setPromptUrl(e.target.value)}
                    className={`${inputClass} pl-10 font-mono`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="share-title" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  프롬프트 제목
                </label>
                <input
                  id="share-title"
                  type="text"
                  placeholder="예: 공공 조례 상충 검토 요약 프롬프트"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="share-snippet" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  핵심 프롬프트 구문 <span className="font-normal text-faint">(선택)</span>
                </label>
                <textarea
                  id="share-snippet"
                  rows={3}
                  placeholder="대화에서 가장 효과적이었던 프롬프트를 붙여넣어 주세요."
                  value={snippet}
                  onChange={(e) => setSnippet(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </>
          )}

          {/* B. 그림 */}
          {showcaseTab === 'image' && (
            <>
              <div>
                <label htmlFor="share-image-title" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  작품 제목
                </label>
                <input
                  id="share-image-title"
                  type="text"
                  required
                  placeholder="예: 2026 동구 초량 불빛 야경 축제 포스터"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <span className="mb-1.5 block text-[12px] font-semibold text-ink">
                  생성 이미지 파일 <span className="font-normal text-faint">(PNG, JPG, WebP)</span>
                </span>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="sr-only"
                  aria-label="생성 이미지 파일 선택"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full cursor-pointer rounded-[12px] border border-dashed border-[#d4d4d4] bg-canvas p-6 text-center transition-colors hover:border-accent hover:bg-accent-soft/40"
                >
                  {imagePreview ? (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreview}
                        alt="업로드한 이미지 미리보기"
                        className="mx-auto max-h-48 rounded-[8px] object-contain"
                      />
                      <p className="text-[11px] font-semibold text-accent">
                        클릭하여 다른 이미지로 변경
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-muted">
                      <Upload className="mx-auto size-6 text-accent" aria-hidden="true" />
                      <div className="text-[12px] font-semibold text-ink">클릭하여 이미지 업로드</div>
                      <p className="text-[11px] text-faint">최대 10MB · Midjourney, DALL·E, 캔바 등</p>
                    </div>
                  )}
                </button>
                {imageFile && <p className="mt-1.5 text-[11px] text-faint">{imageFile.name}</p>}
              </div>

              <div>
                <label htmlFor="share-image-prompt" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  이미지 생성에 사용한 프롬프트
                </label>
                <textarea
                  id="share-image-prompt"
                  rows={3}
                  required
                  placeholder="이미지를 만들 때 AI에 입력한 프롬프트 전문을 적어주세요."
                  value={rawPrompt}
                  onChange={(e) => setRawPrompt(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </>
          )}

          {/* C. HTML */}
          {showcaseTab === 'html' && (
            <>
              <div>
                <label htmlFor="share-html-title" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  웹 위젯 · 대시보드 제목
                </label>
                <input
                  id="share-html-title"
                  type="text"
                  required
                  placeholder="예: 취득세 및 지방세 간이 계산기 위젯"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="share-html-code"
                  className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-ink"
                >
                  <span>인터랙티브 HTML 코드</span>
                  <span className="text-[10px] font-normal text-faint">단일 HTML 파일 권장</span>
                </label>
                <textarea
                  id="share-html-code"
                  rows={8}
                  required
                  placeholder="<!DOCTYPE html><html><head>...</head><body>...</body></html>"
                  value={htmlCode}
                  onChange={(e) => setHtmlCode(e.target.value)}
                  className="w-full rounded-[10px] border border-[#2a2a2a] bg-ink px-3.5 py-2.5 font-mono text-[11px] text-[#9fe3c9] transition-colors focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="share-html-prompt" className="mb-1.5 block text-[12px] font-semibold text-ink">
                  이 HTML을 만든 AI 프롬프트
                </label>
                <textarea
                  id="share-html-prompt"
                  rows={2}
                  placeholder="AI에게 요청했던 지시문을 적어주세요."
                  value={rawPrompt}
                  onChange={(e) => setRawPrompt(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </>
          )}

          {/* 업무 분야 */}
          <fieldset>
            <legend className="mb-1.5 block text-[12px] font-semibold text-ink">업무 분야</legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {CATEGORIES.map((cat) => {
                const isActive = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={isActive}
                    className={`h-9 cursor-pointer rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                      isActive
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-paper text-muted hover:border-[#cfcfcf] hover:text-ink'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-ink text-[13px] font-semibold text-white transition-colors hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-4" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? '등록 중...'
                  : showcaseTab === 'image'
                    ? '그림 갤러리에 전시하기'
                    : showcaseTab === 'html'
                      ? 'HTML 위젯 등록하기'
                      : '오늘의 프롬프트 공유 완료'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
