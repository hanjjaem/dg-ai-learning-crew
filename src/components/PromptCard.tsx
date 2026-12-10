'use client';

import React, { useState } from 'react';
import { ExternalLink, Copy, Check, Flame } from 'lucide-react';
import { PromptSubmission } from '@/lib/types';
import { ChallengeStorage } from '@/lib/storage';

interface PromptCardProps {
  submission: PromptSubmission;
  onReactionAdded: () => void;
  onSelectArtifact?: (submission: PromptSubmission) => void;
}

export default function PromptCard({
  submission,
  onReactionAdded,
  onSelectArtifact,
}: PromptCardProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const hasUrl = Boolean(submission.promptUrl && submission.promptUrl !== '#');

  const handleReaction = (e: React.MouseEvent) => {
    e.stopPropagation();
    ChallengeStorage.addReaction(submission.id, 'awesome');
    onReactionAdded();
  };

  const handleCardClick = () => {
    if (onSelectArtifact) {
      onSelectArtifact(submission);
    }
  };

  const handleOpenExternal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasUrl) {
      window.open(submission.promptUrl, '_blank');
    }
  };

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasUrl) return;
    try {
      await navigator.clipboard.writeText(submission.promptUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 클립보드를 쓸 수 없는 브라우저에서는 조용히 무시합니다 */
    }
  };

  return (
    <article className="group relative flex flex-col justify-between rounded-[14px] border border-line bg-paper p-4 transition-colors duration-150 hover:border-[#d4d4d4]">
      <div>
        {/* 상단: 도구 · 작성자 · 날짜 */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-bold text-[#4b4b4b]">
              {submission.aiTool}
            </span>
            <span className="truncate text-[12px] font-semibold text-ink">
              {submission.department ? `${submission.department} ` : ''}
              {submission.memberName}
            </span>
          </div>
          <time className="num shrink-0 text-[11px] text-faint">{submission.date}</time>
        </div>

        {/* 제목 (카드 전체를 여는 버튼) */}
        <button
          type="button"
          onClick={handleCardClick}
          className="mb-1.5 cursor-pointer text-left text-[14px] font-semibold leading-snug text-ink after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-2"
        >
          {submission.title}
        </button>

        {submission.promptSnippet && (
          <p className="mb-3 line-clamp-2 text-[12px] leading-relaxed text-muted">
            {submission.promptSnippet}
          </p>
        )}
      </div>

      {/* 하단: 복사 · 원본 · 반응 */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[#f0f0f0] pt-2.5">
        <div className="flex items-center gap-1">
          {hasUrl ? (
            <>
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label={copied ? '대화 링크 복사됨' : '대화 링크 복사'}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                  copied
                    ? 'border-accent/30 bg-accent-soft text-accent'
                    : 'border-line bg-paper text-muted hover:border-[#cfcfcf] hover:text-ink'
                }`}
              >
                {copied ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <Copy className="size-3" aria-hidden="true" />
                )}
                <span>{copied ? '복사됨' : '복사'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenExternal}
                aria-label="AI 대화 원본을 새 탭으로 열기"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-faint transition-colors hover:border-[#cfcfcf] hover:text-ink"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="text-[11px] text-faint">상세보기</span>
          )}
        </div>

        <button
          type="button"
          onClick={handleReaction}
          aria-label={`기발해요 ${submission.likesAwesome || 0}개`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#f6f6f6] px-2 py-1 text-[11px] font-semibold text-muted transition-colors hover:bg-[#efefef] hover:text-ink"
        >
          <Flame className="size-3 text-[#f59e0b]" aria-hidden="true" />
          <span className="num">{submission.likesAwesome || 0}</span>
        </button>
      </div>
    </article>
  );
}
