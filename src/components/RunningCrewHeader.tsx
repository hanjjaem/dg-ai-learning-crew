'use client';

import React from 'react';
import { CrewMember } from '@/lib/types';

export type CrewTab = 'home' | 'archive' | 'community' | 'attendance';

interface RunningCrewHeaderProps {
  activeTab: CrewTab;
  onSelectTab: (tab: CrewTab) => void;
  members: CrewMember[];
  selectedMemberId: string;
}

const TABS: { id: CrewTab; label: string; short: string }[] = [
  { id: 'home', label: '홈 · 대시보드', short: '홈' },
  { id: 'archive', label: '프롬프트 아카이브', short: '아카이브' },
  { id: 'community', label: '질문 · 자유게시판', short: '게시판' },
  { id: 'attendance', label: '러닝보드 · 출석부', short: '출석부' },
];

export default function RunningCrewHeader({
  activeTab,
  onSelectTab,
  members,
  selectedMemberId,
}: RunningCrewHeaderProps) {
  const currentMember =
    members.find((m) => m.id === selectedMemberId) || members[0];

  const activeIndex = TABS.findIndex((t) => t.id === activeTab);

  // 탭 간 좌우 방향키 이동 (WAI-ARIA 탭 패턴)
  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const offset = e.key === 'ArrowRight' ? 1 : -1;
    const next = TABS[(activeIndex + offset + TABS.length) % TABS.length];
    onSelectTab(next.id);
    requestAnimationFrame(() => document.getElementById(`tab-${next.id}`)?.focus());
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1420px] px-5 py-3 sm:px-8 lg:px-12 md:h-16 md:py-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:h-full md:flex-nowrap">
          {/* 브랜드 */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="order-1 flex cursor-pointer select-none items-center gap-2.5"
            aria-label="AI 러닝크루 2기 홈으로"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-ink text-[11px] font-bold tracking-tight text-white">
              RC
            </span>
            <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">
              AI 러닝크루 <span className="font-medium text-faint">2기</span>
            </span>
          </button>

          {/* 1px 테두리의 알약형 탭 바 (모바일에서는 아래 줄에서 가로 스크롤) */}
          <nav
            role="tablist"
            aria-label="크루 메뉴"
            className="scrollbar-none order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-paper p-1 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:order-2 md:mx-0 md:w-auto md:shrink-0 md:overflow-visible"
            onKeyDown={handleTabKeyDown}
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onSelectTab(tab.id)}
                  className={`h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-ink text-white'
                      : 'text-muted hover:bg-[#f2f2f2] hover:text-ink'
                  }`}
                >
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.short}</span>
                </button>
              );
            })}
          </nav>

          {/* 크루원 프로필 */}
          <div className="order-2 flex h-9 items-center gap-2.5 rounded-full border border-line bg-canvas px-1.5 pr-3 md:order-3">
            <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
              {currentMember?.name?.slice(0, 1) || '나'}
            </span>
            <span className="flex items-center gap-1.5 text-[12px] font-semibold leading-none text-ink">
              {currentMember?.name}
              {currentMember?.role === 'admin' && (
                <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                  총무
                </span>
              )}
            </span>
            <span className="hidden text-[10px] leading-none text-faint sm:inline">
              {currentMember?.department}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
