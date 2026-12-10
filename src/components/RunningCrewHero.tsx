'use client';

import React from 'react';
import { DailyReport, MemberSummary, PromptSubmission } from '@/lib/types';
import { ArrowRight, Plus } from 'lucide-react';

interface RunningCrewHeroProps {
  dailyReport: DailyReport;
  memberSummaries: MemberSummary[];
  submissions: PromptSubmission[];
  onOpenShareDrawer: () => void;
  onExplorePrompts: () => void;
}

// 28일 최근 활동 Mock 데이터 (8월 7일 ~ 9월 3일)
const LAST_28_DAYS = [
  { date: '8/7', tip: '8/7 · 챌린지 1건', level: 1 },
  { date: '8/8', tip: '8/8 · 챌린지 2건', level: 3 },
  { date: '8/9', tip: '8/9 · 공유 1건', level: 2 },
  { date: '8/10', tip: '8/10 · 활동 3건', level: 4 },
  { date: '8/11', tip: '8/11 · 활동 1건', level: 2 },
  { date: '8/12', tip: '8/12 · 활동 1건', level: 1 },
  { date: '8/13', tip: '8/13 · 활동 없음', level: 0 },
  { date: '8/14', tip: '8/14 · 활동 1건', level: 2 },
  { date: '8/15', tip: '8/15 · 활동 4건', level: 4 },
  { date: '8/16', tip: '8/16 · 활동 2건', level: 3 },
  { date: '8/17', tip: '8/17 · 활동 2건', level: 3 },
  { date: '8/18', tip: '8/18 · 활동 1건', level: 1 },
  { date: '8/19', tip: '8/19 · 활동 없음', level: 0 },
  { date: '8/20', tip: '8/20 · 활동 1건', level: 2 },
  { date: '8/21', tip: '8/21 · 활동 2건', level: 3 },
  { date: '8/22', tip: '8/22 · 활동 4건', level: 4 },
  { date: '8/23', tip: '8/23 · 활동 1건', level: 2 },
  { date: '8/24', tip: '8/24 · 활동 1건', level: 1 },
  { date: '8/25', tip: '8/25 · 활동 2건', level: 3 },
  { date: '8/26', tip: '8/26 · 활동 1건', level: 2 },
  { date: '8/27', tip: '8/27 · 활동 3건', level: 4 },
  { date: '8/28', tip: '8/28 · 활동 2건', level: 3 },
  { date: '8/29', tip: '8/29 · 활동 2건', level: 3 },
  { date: '8/30', tip: '8/30 · 활동 4건', level: 4 },
  { date: '8/31', tip: '8/31 · 활동 1건', level: 2 },
  { date: '9/1', tip: '9/1 · 활동 2건', level: 3 },
  { date: '9/2', tip: '9/2 · 활동 4건', level: 4 },
  { date: '9/3', tip: '9/3 · 활동 3건', level: 3 },
];

export default function RunningCrewHero({
  dailyReport,
  memberSummaries,
  submissions,
  onOpenShareDrawer,
  onExplorePrompts,
}: RunningCrewHeroProps) {
  const paceRate = Math.min(100, Math.max(0, dailyReport.submissionRate ?? 0));
  const markerLeft = Math.min(97, Math.max(3, paceRate));
  const maxStreak = Math.max(...memberSummaries.map((m) => m.consecutiveStreak), 0);
  const totalMembers = dailyReport.totalMembersCount;
  const submittedCount = dailyReport.submittedMembers.length;
  const remainingForFinish = Math.max(0, totalMembers - submittedCount);

  // 셀 레벨에 따른 배경 클래스 (강조색 한 가지의 농도 차)
  const getCellClass = (level: number) => {
    switch (level) {
      case 1:
        return 'bg-[#e4f2ec]';
      case 2:
        return 'bg-[#b9dfd1]';
      case 3:
        return 'bg-[#6fbfa2]';
      case 4:
        return 'bg-accent';
      default:
        return 'bg-[#f0f0f0]';
    }
  };

  return (
    <section className="relative grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
      {/* 히어로 은은한 Glow (장식, 화면 낭독기에서는 숨김) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[420px] overflow-hidden"
      >
        <div className="h-full w-full bg-[radial-gradient(closest-side,rgba(8,122,91,0.10),rgba(8,122,91,0.03)_55%,transparent)]" />
      </div>

      {/* 1. 좌측 메시지 & CTA */}
      <div className="space-y-7 lg:col-span-5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
          AI Running Crew · Season 02
        </div>

        <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[52px] lg:text-[58px]">
          함께 쌓는
          <br />
          AI 학습 페이스
        </h1>

        <p className="max-w-lg text-[15px] leading-relaxed text-muted">
          매일 하나의 프롬프트를 나누며 함께 달립니다. 오늘의 인증은 페이스가 되고,
          연속 참여는 스트릭이 되고, 크루가 쌓은 기록은 완주까지의 거리가 됩니다.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenShareDrawer}
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#262626] active:translate-y-px"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>프롬프트 공유</span>
          </button>

          <button
            type="button"
            onClick={onExplorePrompts}
            className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-paper px-5 text-[13px] font-semibold text-ink transition-colors hover:border-[#cfcfcf] hover:bg-canvas"
          >
            <span>아카이브 둘러보기</span>
            <ArrowRight className="size-4 text-faint" aria-hidden="true" />
          </button>
        </div>

        {/* 하단 인라인 메타데이터 */}
        <dl className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-3 text-[12px] text-muted">
          <div>
            함께 달리는 크루 <span className="num text-[14px] font-bold text-ink">{totalMembers}명</span>
          </div>
          <div aria-hidden="true" className="text-[#d4d4d4]">
            ·
          </div>
          <div>
            최장 연속 <span className="num text-[14px] font-bold text-ink">{maxStreak}일</span>
          </div>
          <div aria-hidden="true" className="text-[#d4d4d4]">
            ·
          </div>
          <div>
            공유된 프롬프트 <span className="num text-[14px] font-bold text-ink">{submissions.length}건</span>
          </div>
        </dl>
      </div>

      {/* 2. 우측 러닝 데이터 패널 */}
      <div className="lg:col-span-7">
        <div className="space-y-7 rounded-[20px] border border-line bg-paper p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
          {/* 패널 헤더 */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
              오늘의 팀 페이스
            </span>
            <span className="num text-[11px] text-faint" suppressHydrationWarning>
              {dailyReport.date}
            </span>
          </div>

          {/* TEAM PACE 숫자 */}
          <div className="flex items-baseline gap-3">
            <span className="num text-[56px] font-extrabold leading-none tracking-[-0.05em] text-ink sm:text-[64px]">
              {paceRate}%
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              <span
                className={`size-1.5 rounded-full ${paceRate > 0 ? 'bg-accent' : 'bg-[#cfcfcf]'}`}
                aria-hidden="true"
              />
              {paceRate >= 100 ? 'Finish' : paceRate > 0 ? 'On pace' : 'Start'}
            </span>
          </div>

          {/* 러닝 트랙 (진행 바는 transform으로만 움직입니다) */}
          <div className="relative h-14 pt-3">
            <div className="absolute inset-x-0 top-5 h-1.5 rounded-full bg-[#f0f0f0]" />

            <div
              className="absolute inset-y-0 left-0 top-5 h-1.5 w-full origin-left rounded-full bg-accent transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `scaleX(${paceRate / 100})` }}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={paceRate}
              aria-label="오늘 팀 페이스"
            />

            <div
              className="absolute top-3 size-5 -translate-x-1/2 rounded-full border-[5px] border-accent bg-paper shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
              style={{ left: `${markerLeft}%` }}
              aria-hidden="true"
            />

            <span className="absolute left-0 top-9 text-[11px] font-medium text-faint">START</span>
            {paceRate > 0 && (
              <span
                className="absolute top-9 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-muted"
                style={{ left: `${markerLeft}%` }}
              >
                현재 페이스
              </span>
            )}
            <span className="absolute right-0 top-0 text-[11px] font-medium text-faint">
              FINISH · <span className="num">{totalMembers}</span>명
            </span>
          </div>

          {/* 3대 핵심 Stats */}
          <dl className="grid grid-cols-3 divide-x divide-line border-y border-line py-5">
            <div className="pr-4">
              <dd className="num block text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
                {submittedCount}
              </dd>
              <dt className="mt-2 block text-[11px] text-muted">오늘 제출</dt>
            </div>

            <div className="px-4">
              <dd className="num block text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
                {submissions.length}
              </dd>
              <dt className="mt-2 block text-[11px] text-muted">프롬프트 공유</dt>
            </div>

            <div className="pl-4">
              <dd className="num block text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
                {maxStreak}
              </dd>
              <dt className="mt-2 block text-[11px] text-muted">연속 참여일</dt>
            </div>
          </dl>

          {/* 최근 28일 활동 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                최근 28일 활동
              </h2>
              <span className="text-[11px] text-faint">활동이 많을수록 진하게</span>
            </div>

            <div
              className="grid grid-cols-14 gap-1 sm:grid-cols-28"
              role="img"
              aria-label="최근 28일 크루 활동 히트맵"
            >
              {LAST_28_DAYS.map((day, idx) => (
                <div
                  key={idx}
                  title={day.tip}
                  className={`aspect-square rounded-[3px] ${getCellClass(day.level)}`}
                />
              ))}
            </div>
          </div>

          {/* 하단 2개 서브 카드 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-canvas p-4">
              <div>
                <span className="block text-[11px] font-semibold text-faint">오늘의 챌린지</span>
                <strong className="mt-0.5 block text-[13px] font-bold text-ink">
                  AI 업무 프롬프트 인증
                </strong>
                <p className="mt-1 text-[11px] text-muted">
                  평일 23:59 마감 · <span className="num">{submittedCount}</span>명 참여
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className="num block text-[18px] font-bold text-ink">
                  {submittedCount}/{totalMembers}
                </span>
                <span className="text-[10px] text-faint">크루원</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-canvas p-4">
              <div>
                <span className="block text-[11px] font-semibold text-faint">완주까지</span>
                <strong className="mt-0.5 block text-[13px] font-bold text-ink">
                  {remainingForFinish > 0 ? (
                    <>
                      <span className="num">{remainingForFinish}</span>개 인증 남음
                    </>
                  ) : (
                    '오늘 전원 완주!'
                  )}
                </strong>
                <p className="mt-1 text-[11px] text-muted">
                  {remainingForFinish > 0
                    ? '오늘 100% 완주까지 조금만 더 달려요.'
                    : '오늘은 후원금이 쌓이지 않았어요.'}
                </p>
              </div>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-paper">
                <span className="num text-[11px] font-bold text-accent">{remainingForFinish}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
