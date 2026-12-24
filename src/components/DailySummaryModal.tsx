'use client';

import React, { useState } from 'react';
import { Copy, Check, X, Share2 } from 'lucide-react';
import { DailyReport, PromptSubmission, MemberSummary } from '@/lib/types';
import { getKoreanDayOfWeek } from '@/lib/calculations';
import { useDialog } from '@/lib/useDialog';

interface DailySummaryModalProps {
  dailyReport: DailyReport;
  submissions: PromptSubmission[];
  memberSummaries: MemberSummary[];
}

export default function DailySummaryModal({
  dailyReport,
  submissions,
}: DailySummaryModalProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const panelRef = useDialog(isOpen, () => setIsOpen(false));

  const dayOfWeek = getKoreanDayOfWeek(dailyReport.date);
  const todayTopPrompts = submissions.slice(0, 3);
  const totalMembers = dailyReport.totalMembersCount;

  // 긴 URL을 걷어내고 단톡방에 바로 붙일 수 있는 요약 텍스트
  const generateCleanNoticeText = (): string => {
    const lines: string[] = [
      `📢 [AI 러닝크루 2기] ${dailyReport.date}(${dayOfWeek}) 오늘의 기록`,
      `━━━━━━━━━━━━━━━━━`,
      `오늘 참여: ${dailyReport.submissionRate}% (${dailyReport.submittedMembers.length}/${totalMembers}명)`,
      ``,
    ];

    if (todayTopPrompts.length > 0) {
      lines.push(`💡 오늘의 베스트 프롬프트`);
      todayTopPrompts.forEach((p, idx) => {
        const dept = p.department ? `[${p.department}] ` : '';
        lines.push(`${idx + 1}. ${p.title} (${p.aiTool} · ${dept}${p.memberName})`);
      });
      lines.push(``);
    }

    if (dailyReport.missedMembers.length > 0) {
      lines.push(
        `🌱 오늘의 크루 후원: ${dailyReport.missedMembers.length}명 · 1인 2,000원씩 크루 후원금으로 적립`
      );
      const missedNames = dailyReport.missedMembers
        .map((m) => `${m.department ? `[${m.department}] ` : ''}${m.name}`)
        .join(', ');
      lines.push(`쉬어간 크루: ${missedNames}`);
      lines.push(``);
    } else {
      lines.push(`🎉 오늘은 전원 참여! 후원금이 쌓이지 않았어요 🥳`);
      lines.push(``);
    }

    lines.push(`👉 대화 원본 보러가기: https://dg-ai-challenge.vercel.app`);
    lines.push(`━━━━━━━━━━━━━━━━━`);

    return lines.join('\n');
  };

  const handleCopy = async () => {
    const text = generateCleanNoticeText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* 클립보드를 쓸 수 없는 브라우저에서는 조용히 무시합니다 */
    }
  };

  return (
    <>
      {/* 우측 하단 플로팅 트리거 (총무 전용) */}
      <aside aria-label="단톡방 공유 요약" className="fixed bottom-6 right-6 z-30">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[12px] font-semibold text-white shadow-lg shadow-black/10 transition-colors hover:bg-[#262626]"
        >
          <Share2 className="size-3.5" aria-hidden="true" />
          <span>단톡방 공유 요약</span>
        </button>
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px] animate-fade-in">
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="summary-modal-title"
            tabIndex={-1}
            className="w-full max-w-md rounded-[18px] border border-line bg-paper p-5 shadow-xl focus:outline-none"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 id="summary-modal-title" className="text-[13px] font-bold text-ink">
                  단톡방 공유 요약
                </h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  긴 URL 없이 오늘의 기록만 정돈한 텍스트입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                data-autofocus
                aria-label="요약 창 닫기"
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-[#cfcfcf] hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-3 max-h-[46vh] select-all overflow-y-auto whitespace-pre-wrap rounded-[10px] border border-line bg-canvas p-3.5 font-mono text-[11px] leading-relaxed text-ink">
              {generateCleanNoticeText()}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-[#9fe3c9]" aria-hidden="true" />
                  <span>클립보드에 복사했어요</span>
                </>
              ) : (
                <>
                  <Copy className="size-4 text-white/70" aria-hidden="true" />
                  <span>원클릭 텍스트 복사</span>
                </>
              )}
            </button>
            <p aria-live="polite" className="sr-only">
              {copied ? '요약 텍스트를 클립보드에 복사했습니다.' : ''}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
