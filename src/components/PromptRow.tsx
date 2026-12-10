'use client';

import React, { useState } from 'react';
import { ExternalLink, Copy, Check, Flame } from 'lucide-react';
import { PromptSubmission } from '@/lib/types';
import { ChallengeStorage } from '@/lib/storage';
import AIToolLogo from './AIToolLogo';

interface PromptRowProps {
  submission: PromptSubmission;
  onReactionAdded: () => void;
  onSelectArtifact?: (sub: PromptSubmission) => void;
}

export default function PromptRow({
  submission,
  onReactionAdded,
  onSelectArtifact,
}: PromptRowProps) {
  const [copied, setCopied] = useState<boolean>(false);

  const hasUrl = Boolean(submission.promptUrl && submission.promptUrl !== '#');

  const handleReaction = (e: React.MouseEvent) => {
    e.stopPropagation();
    ChallengeStorage.addReaction(submission.id, 'awesome');
    onReactionAdded();
  };

  const handleClose = () => {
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

  // 태그 목록 구성
  const tags: string[] = [];
  if (submission.category) tags.push(submission.category);
  if (submission.title.includes('SSH') || submission.title.includes('로그')) {
    tags.push('서버', '보안');
  } else if (submission.title.includes('축제') || submission.title.includes('보도자료')) {
    tags.push('홍보', '카피라이팅');
  } else if (submission.title.includes('건축') || submission.title.includes('조례')) {
    tags.push('법령검토', '지자체조례');
  }

  const isChallenge = submission.title.includes('챌린지') || submission.category === '보고서/기획';

  const getBadge = () => {
    if (submission.showcaseType === 'image') {
      return { text: 'IMAGE', bg: 'bg-[#f3edf9] text-[#6b3f8f]' };
    }
    if (submission.showcaseType === 'html') {
      return { text: 'LIVE HTML', bg: 'bg-[#eaf0fa] text-[#2f4f8a]' };
    }
    return {
      text: isChallenge ? 'CHALLENGE' : 'PROMPT',
      bg: 'bg-[#f4f4f4] text-[#4b4b4b]',
    };
  };

  const badge = getBadge();

  return (
    <article className="group relative flex items-center gap-4 rounded-[14px] border border-line bg-paper p-4 transition-colors duration-150 hover:border-[#d4d4d4] sm:p-4.5">
      {/* 1. 좌측 도구 아이콘 또는 이미지 썸네일 */}
      {submission.showcaseType === 'image' && submission.imageUrl ? (
        <div className="size-10 shrink-0 overflow-hidden rounded-[10px] border border-line bg-[#f4f4f4]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={submission.imageUrl}
            alt=""
            className="size-full object-cover"
          />
        </div>
      ) : (
        <AIToolLogo tool={submission.aiTool} className="size-10 shrink-0" />
      )}

      {/* 2. 중앙 콘텐츠 */}
      <div className="min-w-0 flex-1">
        {/* 1행: 태그 + 제목(행 전체를 여는 버튼) + 우측 액션 */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${badge.bg}`}
            >
              {badge.text}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="min-w-0 cursor-pointer truncate text-left text-[14px] font-semibold text-ink after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-2"
            >
              {submission.title}
            </button>
          </div>

          {/* 우측 액션: 원클릭 복사 + 원본 열기 */}
          <div className="relative z-10 flex shrink-0 items-center gap-1">
            {hasUrl && (
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label={copied ? '대화 링크 복사됨' : '대화 링크 복사'}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] font-semibold transition-colors sm:px-2.5 ${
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
                <span className="hidden sm:inline">{copied ? '복사됨' : '링크 복사'}</span>
              </button>
            )}

            {hasUrl && (
              <button
                type="button"
                onClick={handleOpenExternal}
                aria-label="AI 대화 원본을 새 탭으로 열기"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-line bg-paper text-faint transition-colors hover:border-[#cfcfcf] hover:text-ink"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* 2행: 스니펫 */}
        {submission.promptSnippet && (
          <p className="mt-1 truncate text-[12px] text-muted">{submission.promptSnippet}</p>
        )}

        {/* 3행: 메타 라인 */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[11px] text-faint">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-muted">
              {submission.department ? `${submission.department} · ` : ''}
              {submission.memberName}
            </span>

            <span className="text-[#dcdcdc]" aria-hidden="true">
              |
            </span>

            <span>{submission.aiTool}</span>

            <span className="text-[#dcdcdc]" aria-hidden="true">
              |
            </span>

            <time className="num">{submission.date}</time>

            {tags.length > 0 && (
              <>
                <span className="text-[#dcdcdc]" aria-hidden="true">
                  |
                </span>
                <div className="flex items-center gap-1">
                  {tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-[#f4f4f4] px-1.5 py-0.5 text-[10px] font-medium text-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* 우측 끝: 페이스 & 추천 */}
          <div className="relative z-10 ml-auto flex items-center gap-2">
            <span className="num rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
              +1 pace
            </span>

            <button
              type="button"
              onClick={handleReaction}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-muted transition-colors hover:text-ink"
              aria-label={`기발해요 ${submission.likesAwesome || 0}개`}
            >
              <Flame className="size-3.5 text-[#f59e0b]" aria-hidden="true" />
              <span className="num">{submission.likesAwesome || 0}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
