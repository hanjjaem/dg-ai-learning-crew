'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Eye,
  Flame,
  Calendar,
  User,
  Building2,
} from 'lucide-react';
import { PromptSubmission } from '@/lib/types';
import { ChallengeStorage } from '@/lib/storage';
import { useDialog } from '@/lib/useDialog';

interface ArtifactViewerModalProps {
  submission: PromptSubmission | null;
  onClose: () => void;
  onReactionAdded?: () => void;
}

export default function ArtifactViewerModal({
  submission,
  onClose,
  onReactionAdded,
}: ArtifactViewerModalProps) {
  const [activeView, setActiveView] = useState<'preview' | 'code'>('preview');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  const isOpen = Boolean(submission);
  const panelRef = useDialog(isOpen, onClose);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!submission || !mounted) return null;

  const isImage = submission.showcaseType === 'image';
  const isHtml = submission.showcaseType === 'html';

  const handleCopyPrompt = async () => {
    const textToCopy = submission.rawPromptText || submission.promptSnippet || '';
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      /* 클립보드를 쓸 수 없는 브라우저에서는 조용히 무시합니다 */
    }
  };

  const handleCopyCode = async () => {
    if (!submission.htmlCode) return;
    try {
      await navigator.clipboard.writeText(submission.htmlCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      /* 클립보드를 쓸 수 없는 브라우저에서는 조용히 무시합니다 */
    }
  };

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    ChallengeStorage.addReaction(submission.id, 'awesome');
    if (onReactionAdded) onReactionAdded();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px] animate-fade-in sm:p-6"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="artifact-modal-title"
        tabIndex={-1}
        className="relative my-auto flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[18px] border border-line bg-paper shadow-2xl focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#4b4b4b]">
                {isImage ? 'Image' : isHtml ? 'Live HTML' : 'Prompt'}
              </span>

              <span className="flex items-center gap-1 text-[11px] text-muted">
                <Building2 className="size-3" aria-hidden="true" />
                {submission.department}
              </span>
              <span className="text-[11px] text-[#dcdcdc]" aria-hidden="true">
                ·
              </span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-ink">
                <User className="size-3" aria-hidden="true" />
                {submission.memberName}
              </span>
              <span className="text-[11px] text-[#dcdcdc]" aria-hidden="true">
                ·
              </span>
              <span className="flex items-center gap-1 text-[11px] text-muted">
                <Calendar className="size-3" aria-hidden="true" />
                <time className="num">{submission.date}</time>
              </span>
            </div>

            <h2
              id="artifact-modal-title"
              className="text-[16px] font-bold leading-snug tracking-[-0.02em] text-ink sm:text-[18px]"
            >
              {submission.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-1 sm:flex">
              <span className="text-[11px] font-semibold text-ink">{submission.aiTool}</span>
            </div>

            {submission.promptUrl && submission.promptUrl !== '#' && (
              <a
                href={submission.promptUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="원본 대화를 새 탭으로 열기"
                className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-[#cfcfcf] hover:text-ink"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              data-autofocus
              aria-label="상세 보기 닫기"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-muted transition-colors hover:border-[#cfcfcf] hover:text-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 본문 */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-canvas p-5 sm:p-6">
          {/* 이미지 */}
          {isImage && submission.imageUrl && (
            <div className="flex items-center justify-center overflow-hidden rounded-[12px] border border-line bg-paper p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={submission.imageUrl}
                alt={submission.title}
                className="max-h-[440px] w-auto max-w-full rounded-[8px] object-contain"
              />
            </div>
          )}

          {/* HTML */}
          {isHtml && submission.htmlCode && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-ink">인터랙티브 웹 위젯</span>
                <div
                  className="flex items-center gap-1 rounded-full border border-line bg-paper p-1"
                  role="tablist"
                  aria-label="HTML 보기 방식"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'preview'}
                    onClick={() => setActiveView('preview')}
                    className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                      activeView === 'preview' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>실행 화면</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeView === 'code'}
                    onClick={() => setActiveView('code')}
                    className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                      activeView === 'code' ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Code2 className="size-3.5" aria-hidden="true" />
                    <span>HTML 소스</span>
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-[12px] border border-line bg-paper">
                {activeView === 'preview' ? (
                  <div className="relative">
                    <iframe
                      srcDoc={submission.htmlCode}
                      sandbox="allow-scripts"
                      title="HTML 위젯 실행 화면"
                      className="h-[400px] w-full border-0 bg-paper"
                    />
                    <div className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-ink/85 px-2 py-1 font-mono text-[10px] text-white">
                      Sandbox Isolated
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <div className="max-h-[400px] overflow-x-auto bg-ink p-4 font-mono text-[11px] text-[#9fe3c9]">
                      <pre className="whitespace-pre-wrap">{submission.htmlCode}</pre>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="absolute right-3 top-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                    >
                      {copiedCode ? (
                        <Check className="size-3.5 text-[#9fe3c9]" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedCode ? '복사됨' : 'HTML 복사'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 프롬프트 전문 */}
          <div className="space-y-2.5 rounded-[12px] border border-line bg-paper p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">
                제작에 사용된 AI 프롬프트
              </span>

              <button
                type="button"
                onClick={handleCopyPrompt}
                className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                  copiedPrompt
                    ? 'border-accent/30 bg-accent-soft text-accent'
                    : 'border-line bg-paper text-ink hover:border-[#cfcfcf]'
                }`}
              >
                {copiedPrompt ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5 text-faint" aria-hidden="true" />
                )}
                <span>{copiedPrompt ? '복사됨' : '프롬프트 복사'}</span>
              </button>
            </div>

            <div className="max-h-[240px] select-text overflow-y-auto whitespace-pre-wrap rounded-[10px] border border-line bg-canvas p-4 font-mono text-[11px] leading-relaxed text-ink">
              {submission.rawPromptText || submission.promptSnippet || '등록된 프롬프트 내용이 없습니다.'}
            </div>
          </div>

          {/* 소감 & 추천 */}
          <div className="flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-paper p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
              <span className="font-semibold text-ink">소감 · 팁</span>
              <span>{submission.summaryNote || submission.promptSnippet || '동료들과 공유된 산출물입니다.'}</span>
            </div>

            <button
              type="button"
              onClick={handleLike}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-end rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-semibold text-ink transition-colors hover:border-[#cfcfcf] hover:bg-canvas sm:self-auto"
            >
              <Flame className="size-3.5 text-[#f59e0b]" aria-hidden="true" />
              <span className="num">기발해요 {submission.likesAwesome || 0}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
