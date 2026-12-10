'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Link2,
  Image as ImageIcon,
  Code2,
  ChevronDown,
} from 'lucide-react';
import { PromptSubmission, AIToolType, ShowcaseType } from '@/lib/types';
import PromptRow from './PromptRow';
import PromptCard from './PromptCard';
import ArtifactViewerModal from './ArtifactViewerModal';

interface PromptArchiveViewProps {
  submissions: PromptSubmission[];
  onRefresh: () => void;
  filterMode?: 'all' | 'my' | 'bookmark' | 'popular';
  currentMemberId?: string;
}

const AI_TOOLS: (AIToolType | '전체')[] = ['전체', 'ChatGPT', 'Claude', 'Gemini', 'Perplexity'];

const SHOWCASE_TABS: { id: ShowcaseType | 'all'; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: '전체', icon: null },
  { id: 'prompt', label: '프롬프트', icon: <Link2 className="size-3.5" aria-hidden="true" /> },
  { id: 'image', label: '그림', icon: <ImageIcon className="size-3.5" aria-hidden="true" /> },
  { id: 'html', label: 'HTML 위젯', icon: <Code2 className="size-3.5" aria-hidden="true" /> },
];

export default function PromptArchiveView({
  submissions,
  onRefresh,
  filterMode = 'all',
  currentMemberId,
}: PromptArchiveViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTool, setSelectedTool] = useState<AIToolType | '전체'>('전체');
  const [selectedShowcaseType, setSelectedShowcaseType] = useState<ShowcaseType | 'all'>('all');
  const [selectedArtifact, setSelectedArtifact] = useState<PromptSubmission | null>(null);

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 필터링 & 검색 로직
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      if (filterMode === 'my' && sub.memberId !== currentMemberId) return false;
      if (filterMode === 'popular' && (sub.likesAwesome || 0) < 5) return false;

      if (selectedShowcaseType !== 'all') {
        const type = sub.showcaseType || 'prompt';
        if (type !== selectedShowcaseType) return false;
      }

      if (selectedTool !== '전체' && sub.aiTool !== selectedTool) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        sub.title.toLowerCase().includes(q) ||
        (sub.promptSnippet || '').toLowerCase().includes(q) ||
        (sub.rawPromptText || '').toLowerCase().includes(q) ||
        sub.memberName.toLowerCase().includes(q) ||
        (sub.department || '').toLowerCase().includes(q) ||
        sub.category.toLowerCase().includes(q)
      );
    });
  }, [submissions, filterMode, currentMemberId, selectedShowcaseType, selectedTool, searchQuery]);

  // 정렬 로직
  const sortedSubmissions = useMemo(() => {
    const list = [...filteredSubmissions];
    if (sortBy === 'popular') {
      return list.sort((a, b) => b.likesAwesome + b.likesHelpful - (a.likesAwesome + a.likesHelpful));
    }
    return list.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [filteredSubmissions, sortBy]);

  // 페이지네이션
  const itemsPerPage = 10;
  const totalPages = Math.ceil(sortedSubmissions.length / itemsPerPage);
  const paginatedSubmissions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedSubmissions.slice(start, start + itemsPerPage);
  }, [sortedSubmissions, currentPage]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedTool !== '전체' || selectedShowcaseType !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedTool('전체');
    setSelectedShowcaseType('all');
    setCurrentPage(1);
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* 1. 아카이브 헤더 */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
            Knowledge hub &amp; showcase
          </div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.035em] text-ink sm:text-[32px]">
            프롬프트 &amp; AI 산출물 갤러리
          </h1>
          <p className="mt-1.5 text-[13px] text-muted">
            동료들이 실무에서 검증한 프롬프트 대화와 AI 그림, 인터랙티브 HTML 위젯을 모아봅니다.
          </p>
        </div>

        <span className="text-[12px] text-muted">
          총 <strong className="num font-bold text-ink">{sortedSubmissions.length}</strong>건 등록됨
        </span>
      </div>

      {/* 2. 검색 및 필터 */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* 산출물 유형 세그먼트 */}
          <div
            className="flex shrink-0 items-center gap-1 self-start rounded-full border border-line bg-paper p-1"
            role="group"
            aria-label="산출물 유형"
          >
            {SHOWCASE_TABS.map((tab) => {
              const isActive = selectedShowcaseType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedShowcaseType(tab.id);
                    setCurrentPage(1);
                  }}
                  aria-pressed={isActive}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors duration-150 ${
                    isActive ? 'bg-ink text-white' : 'text-muted hover:bg-[#f2f2f2] hover:text-ink'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 검색 */}
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <label htmlFor="archive-search" className="sr-only">
              프롬프트 검색
            </label>
            <input
              id="archive-search"
              type="search"
              placeholder="제목, 내용, 작성자, 부서로 검색"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 w-full rounded-full border border-line bg-paper pl-10 pr-4 text-[12px] text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          {/* AI 도구 필터 */}
          <div
            className="scrollbar-none -mx-1 flex items-center gap-1 overflow-x-auto px-1"
            role="group"
            aria-label="AI 도구 필터"
          >
            {AI_TOOLS.map((tool) => {
              const isActive = selectedTool === tool;
              return (
                <button
                  key={tool}
                  type="button"
                  onClick={() => {
                    setSelectedTool(tool);
                    setCurrentPage(1);
                  }}
                  aria-pressed={isActive}
                  className={`h-7 shrink-0 cursor-pointer rounded-full px-3 text-[12px] font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#f2f2f2] text-ink'
                      : 'text-faint hover:bg-[#f6f6f6] hover:text-ink'
                  }`}
                >
                  {tool}
                </button>
              );
            })}
          </div>

          {/* 정렬 & 뷰 토글 */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="relative">
              <label htmlFor="archive-sort" className="sr-only">
                정렬 기준
              </label>
              <select
                id="archive-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'latest' | 'popular')}
                className="h-8 cursor-pointer appearance-none rounded-full border border-line bg-paper pl-3 pr-8 text-[12px] font-semibold text-ink transition-colors hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
              >
                <option value="latest">최신순</option>
                <option value="popular">인기순</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center gap-1 rounded-full border border-line bg-paper p-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="목록으로 보기"
                aria-pressed={viewMode === 'list'}
                className={`flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  viewMode === 'list' ? 'bg-ink text-white' : 'text-faint hover:bg-[#f2f2f2]'
                }`}
              >
                <List className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="카드로 보기"
                aria-pressed={viewMode === 'grid'}
                className={`flex size-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  viewMode === 'grid' ? 'bg-ink text-white' : 'text-faint hover:bg-[#f2f2f2]'
                }`}
              >
                <LayoutGrid className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 목록 / 그리드 */}
      {paginatedSubmissions.length === 0 ? (
        <div className="space-y-3 rounded-[16px] border border-dashed border-line bg-paper py-16 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-canvas text-faint">
            <Search className="size-5" aria-hidden="true" />
          </div>
          <p className="text-[13px] font-semibold text-ink">
            {hasActiveFilter ? '조건에 맞는 프롬프트가 없습니다.' : '아직 등록된 프롬프트가 없습니다.'}
          </p>
          <p className="text-[12px] text-muted">
            {hasActiveFilter
              ? '검색어나 필터를 바꿔서 다시 찾아보세요.'
              : '오늘 사용한 프롬프트를 첫 번째로 공유해 보세요.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mx-auto mt-1 flex h-9 cursor-pointer items-center rounded-full bg-ink px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
            >
              필터 초기화
            </button>
          )}
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-2">
          {paginatedSubmissions.map((sub) => (
            <PromptRow
              key={sub.id}
              submission={sub}
              onReactionAdded={onRefresh}
              onSelectArtifact={setSelectedArtifact}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {paginatedSubmissions.map((sub) => (
            <PromptCard
              key={sub.id}
              submission={sub}
              onReactionAdded={onRefresh}
              onSelectArtifact={setSelectedArtifact}
            />
          ))}
        </div>
      )}

      {/* 4. 페이지네이션 */}
      {totalPages > 1 && (
        <nav aria-label="페이지 이동" className="flex items-center justify-center gap-1.5 pt-4">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-current={currentPage === page ? 'page' : undefined}
              className={`num flex size-8 cursor-pointer items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                currentPage === page
                  ? 'bg-ink text-white'
                  : 'border border-line bg-paper text-muted hover:bg-canvas'
              }`}
            >
              {page}
            </button>
          ))}
        </nav>
      )}

      {/* 5. 아티팩트 뷰어 모달 */}
      <ArtifactViewerModal
        submission={selectedArtifact}
        onClose={() => setSelectedArtifact(null)}
        onReactionAdded={onRefresh}
      />
    </div>
  );
}
