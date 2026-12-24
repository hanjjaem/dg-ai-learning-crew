'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import { CrewMember } from '@/lib/types';

interface MemberComboboxProps {
  members: CrewMember[];
  selectedMemberId: string;
  onSelectMember: (id: string) => void;
  label?: string;
  className?: string;
}

export default function MemberCombobox({
  members,
  selectedMemberId,
  onSelectMember,
  label,
  className = '',
}: MemberComboboxProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const searchId = useId();
  const labelId = useId();

  const selectedMember = members.find((m) => m.id === selectedMemberId) || members[0];

  // 외부 클릭 시 닫기
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // 열릴 때 검색창 포커스, Esc 로 닫기
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
    setSearchQuery('');
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      e.stopPropagation();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  // 검색 필터링 (이름 또는 부서)
  const filteredMembers = members.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return m.name.toLowerCase().includes(q) || m.department.toLowerCase().includes(q);
  });

  return (
    <div ref={containerRef} className={`relative ${className}`} onKeyDown={handleKeyDown}>
      {label && (
        <span id={labelId} className="mb-1.5 block text-[12px] font-semibold text-ink">
          {label}
        </span>
      )}

      {/* 닫힌 상태의 트리거 */}
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={label ? `${label}: ${selectedMember?.name ?? ''}` : undefined}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] border border-line bg-canvas px-3.5 py-2 text-left transition-colors hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">
            {selectedMember?.name?.slice(0, 1) || '나'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[12px] font-semibold text-ink">
              {selectedMember?.name}
              {selectedMember?.role === 'admin' && (
                <span className="ml-1 text-[10px] font-medium text-faint">(총무)</span>
              )}
            </div>
            <div className="truncate text-[11px] text-faint">{selectedMember?.department}</div>
          </div>
        </div>

        <ChevronDown
          className={`size-4 shrink-0 text-faint transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-ink' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* 팝오버 */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 animate-fade-in overflow-hidden rounded-[14px] border border-line bg-paper p-1.5 shadow-lg">
          <div className="relative mb-1">
            <label htmlFor={searchId} className="sr-only">
              크루원 검색
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <input
              id={searchId}
              ref={searchInputRef}
              type="text"
              placeholder="이름 또는 부서 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-[8px] border border-line bg-canvas py-1.5 pl-8 pr-3 text-[12px] text-ink transition-colors placeholder:text-faint focus:border-accent focus:bg-paper focus:outline-none"
            />
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label="크루원 선택"
            className="scrollbar-none max-h-56 space-y-0.5 overflow-y-auto"
          >
            {filteredMembers.length === 0 ? (
              <div className="p-3 text-center text-[12px] text-faint">
                일치하는 크루원이 없습니다.
              </div>
            ) : (
              filteredMembers.map((m) => {
                const isSelected = m.id === selectedMemberId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectMember(m.id);
                      setIsOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-3 py-2 text-left transition-colors ${
                      isSelected ? 'bg-[#f2f2f2] font-semibold text-ink' : 'text-muted hover:bg-canvas'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          isSelected ? 'bg-ink text-white' : 'bg-[#f2f2f2] text-muted'
                        }`}
                      >
                        {m.name.slice(0, 1)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-semibold leading-snug text-ink">
                          {m.name}
                          {m.role === 'admin' && (
                            <span className="ml-1 text-[10px] font-normal text-faint">(총무)</span>
                          )}
                        </span>
                        <span className="block truncate text-[10px] leading-none text-faint">
                          {m.department}
                        </span>
                      </span>
                    </span>

                    {isSelected && <Check className="size-4 shrink-0 text-ink" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
