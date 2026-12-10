'use client';

import React, { useState, useEffect, useCallback } from 'react';
import RunningCrewHeader, { CrewTab } from '@/components/RunningCrewHeader';
import RunningCrewHero from '@/components/RunningCrewHero';
import PromptArchiveView from '@/components/PromptArchiveView';
import CommunityBoard from '@/components/CommunityBoard';
import AttendanceBoard from '@/components/AttendanceBoard';
import SharePromptDrawer from '@/components/SharePromptDrawer';
import DailySummaryModal from '@/components/DailySummaryModal';
import PromptRow from '@/components/PromptRow';
import ArtifactViewerModal from '@/components/ArtifactViewerModal';
import { CrewMember, PromptSubmission, DailyReport, MemberSummary } from '@/lib/types';
import { ChallengeStorage, INITIAL_MEMBERS, INITIAL_SUBMISSIONS } from '@/lib/storage';
import { ArrowRight, Plus } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<CrewTab>('home');
  const [isShareDrawerOpen, setIsShareDrawerOpen] = useState<boolean>(false);
  const [selectedArtifact, setSelectedArtifact] = useState<PromptSubmission | null>(null);

  const [members, setMembers] = useState<CrewMember[]>(INITIAL_MEMBERS);
  // 서버 렌더링과 첫 클라이언트 렌더를 같게 유지하고, 저장된 데이터는 마운트 후에 반영합니다.
  const [selectedMemberId, setSelectedMemberId] = useState<string>(INITIAL_MEMBERS[13].id);
  const [submissions, setSubmissions] = useState<PromptSubmission[]>(INITIAL_SUBMISSIONS);
  const [dailyReport, setDailyReport] = useState<DailyReport>(() =>
    ChallengeStorage.getDailyReport(undefined, {
      members: INITIAL_MEMBERS,
      submissions: INITIAL_SUBMISSIONS,
    })
  );
  const [memberSummaries, setMemberSummaries] = useState<MemberSummary[]>(() =>
    ChallengeStorage.getMemberSummaries({
      members: INITIAL_MEMBERS,
      submissions: INITIAL_SUBMISSIONS,
    })
  );

  const refreshData = useCallback(() => {
    const mems = ChallengeStorage.getMembers();
    const subs = ChallengeStorage.getSubmissions();
    const report = ChallengeStorage.getDailyReport();
    const summaries = ChallengeStorage.getMemberSummaries();

    setMembers(mems);
    setSubmissions(subs);
    setDailyReport(report);
    setMemberSummaries(summaries);
  }, []);

  useEffect(() => {
    refreshData();
    setSelectedMemberId(ChallengeStorage.getLastMemberId());
  }, [refreshData]);

  const handleSelectMember = (id: string) => {
    setSelectedMemberId(id);
    ChallengeStorage.setLastMemberId(id);
  };

  const currentMember =
    members.find((m) => m.id === selectedMemberId) || members[0];
  const isAdmin = currentMember?.role === 'admin';

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-canvas font-sans text-ink">
      {/* 1. 상단 러닝크루 헤더 */}
      <RunningCrewHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={members}
        selectedMemberId={selectedMemberId}
      />

      {/* 2. 메인 워크스페이스 */}
      <main
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="mx-auto w-full max-w-[1420px] flex-1 space-y-14 px-5 py-10 sm:px-8 lg:px-12 lg:py-12"
      >
        {/* 탭 1: 홈 · 대시보드 */}
        {activeTab === 'home' && (
          <div className="space-y-16">
            <RunningCrewHero
              dailyReport={dailyReport}
              memberSummaries={memberSummaries}
              submissions={submissions}
              onOpenShareDrawer={() => setIsShareDrawerOpen(true)}
              onExplorePrompts={() => setActiveTab('archive')}
            />

            {/* 최근 팀 활동 */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.03em] text-ink sm:text-[22px]">
                    최근 팀 활동
                  </h2>
                  <p className="mt-1 text-[12px] text-muted">
                    동료들이 최근에 공유한 프롬프트와 산출물입니다.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('archive')}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-ink transition-colors hover:text-accent"
                >
                  <span>전체 보기</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              {submissions.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-line bg-paper py-14 text-center">
                  <p className="text-[13px] font-semibold text-ink">아직 공유된 프롬프트가 없습니다.</p>
                  <p className="mt-1 text-[12px] text-muted">
                    오늘 사용한 프롬프트 하나면 크루의 첫 기록이 됩니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsShareDrawerOpen(true)}
                    className="mx-auto mt-3 flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    첫 프롬프트 공유하기
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {submissions.slice(0, 5).map((sub) => (
                    <PromptRow
                      key={sub.id}
                      submission={sub}
                      onReactionAdded={refreshData}
                      onSelectArtifact={setSelectedArtifact}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* 탭 2: 프롬프트 아카이브 */}
        {activeTab === 'archive' && (
          <PromptArchiveView
            submissions={submissions}
            onRefresh={refreshData}
            currentMemberId={selectedMemberId}
          />
        )}

        {/* 탭 3: 질문 · 자유게시판 */}
        {activeTab === 'community' && <CommunityBoard members={members} />}

        {/* 탭 4: 러닝보드 · 출석부 */}
        {activeTab === 'attendance' && (
          <AttendanceBoard dailyReport={dailyReport} memberSummaries={memberSummaries} />
        )}
      </main>

      {/* 3. 프롬프트 공유 드로어 */}
      <SharePromptDrawer
        isOpen={isShareDrawerOpen}
        onClose={() => setIsShareDrawerOpen(false)}
        members={members}
        onSubmissionSuccess={refreshData}
      />

      {/* 4. 총무 전용 요약 모달 */}
      {isAdmin && (
        <DailySummaryModal
          dailyReport={dailyReport}
          submissions={submissions}
          memberSummaries={memberSummaries}
        />
      )}

      {/* 5. 아티팩트 뷰어 모달 */}
      <ArtifactViewerModal
        submission={selectedArtifact}
        onClose={() => setSelectedArtifact(null)}
        onReactionAdded={refreshData}
      />
    </div>
  );
}
