'use client';

import React, { useState } from 'react';
import {
  MessageSquare,
  HelpCircle,
  ThumbsUp,
  Send,
  Plus,
  X,
  ExternalLink,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { CommunityPost, CrewMember, PostType } from '@/lib/types';
import { ChallengeStorage } from '@/lib/storage';
import MemberCombobox from './MemberCombobox';

interface CommunityBoardProps {
  members: CrewMember[];
}

export default function CommunityBoard({ members }: CommunityBoardProps) {
  const [posts, setPosts] = useState<CommunityPost[]>(() =>
    ChallengeStorage.getCommunityPosts()
  );
  const [activeFilter, setActiveFilter] = useState<'all' | 'question' | 'free'>('all');
  const [isWriting, setIsWriting] = useState<boolean>(false);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(() =>
    ChallengeStorage.getLastMemberId()
  );
  const [postType, setPostType] = useState<PostType>('question');
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [linkUrl, setLinkUrl] = useState<string>('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const refreshPosts = () => {
    setPosts(ChallengeStorage.getCommunityPosts());
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    ChallengeStorage.addCommunityPost({
      memberId: selectedMemberId,
      type: postType,
      title: title.trim(),
      content: content.trim(),
      linkUrl: linkUrl.trim() || undefined,
    });

    setTitle('');
    setContent('');
    setLinkUrl('');
    setIsWriting(false);
    refreshPosts();
  };

  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    ChallengeStorage.addPostComment(postId, selectedMemberId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    refreshPosts();
  };

  const handleToggleLike = (postId: string) => {
    ChallengeStorage.togglePostLike(postId);
    refreshPosts();
  };

  const handleToggleResolved = (postId: string) => {
    ChallengeStorage.toggleQuestionResolved(postId);
    refreshPosts();
  };

  const filteredPosts = posts.filter((p) => {
    if (activeFilter === 'question') return p.type === 'question';
    if (activeFilter === 'free') return p.type === 'free';
    return true;
  });

  const FILTERS: { id: 'all' | 'question' | 'free'; label: string; count: number }[] = [
    { id: 'all', label: '전체', count: posts.length },
    {
      id: 'question',
      label: '질문',
      count: posts.filter((p) => p.type === 'question').length,
    },
    { id: 'free', label: '자유 · 팁', count: posts.filter((p) => p.type === 'free').length },
  ];

  return (
    <div className="space-y-3">
      {/* 상단 툴바 */}
      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-line bg-paper p-2 pl-3">
        <div className="scrollbar-none flex items-center gap-1 overflow-x-auto" role="group" aria-label="글 분류 필터">
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                aria-pressed={isActive}
                className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors ${
                  isActive ? 'bg-ink text-white' : 'text-muted hover:bg-[#f2f2f2] hover:text-ink'
                }`}
              >
                <span>{f.label}</span>
                <span className={`num text-[10px] ${isActive ? 'text-white/70' : 'text-faint'}`}>
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsWriting(!isWriting)}
          aria-expanded={isWriting}
          aria-controls="community-write-form"
          className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
        >
          {isWriting ? (
            <>
              <X className="size-3.5" aria-hidden="true" />
              <span>닫기</span>
            </>
          ) : (
            <>
              <Plus className="size-3.5" aria-hidden="true" />
              <span>새 글</span>
            </>
          )}
        </button>
      </div>

      {/* 새 글 작성 */}
      {isWriting && (
        <form
          id="community-write-form"
          onSubmit={handleCreatePost}
          className="animate-fade-in space-y-3 rounded-[16px] border border-line bg-paper p-4 sm:p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-ink">크루원과 이야기 나누기</h2>

            <div className="flex items-center gap-1 rounded-full bg-[#f2f2f2] p-1" role="group" aria-label="글 종류">
              <button
                type="button"
                onClick={() => setPostType('question')}
                aria-pressed={postType === 'question'}
                className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                  postType === 'question' ? 'bg-paper text-ink' : 'text-muted'
                }`}
              >
                질문
              </button>
              <button
                type="button"
                onClick={() => setPostType('free')}
                aria-pressed={postType === 'free'}
                className={`h-7 cursor-pointer rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                  postType === 'free' ? 'bg-paper text-ink' : 'text-muted'
                }`}
              >
                자유
              </button>
            </div>
          </div>

          <MemberCombobox
            label="작성자"
            members={members}
            selectedMemberId={selectedMemberId}
            onSelectMember={setSelectedMemberId}
          />

          <div>
            <label htmlFor="post-title" className="sr-only">
              제목
            </label>
            <input
              id="post-title"
              type="text"
              required
              placeholder={
                postType === 'question'
                  ? '질문 제목 (예: Cursor 단축키 설정 질문있습니다)'
                  : '공유할 이야기나 AI 팁'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-[12px] font-medium text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="post-content" className="sr-only">
              내용
            </label>
            <textarea
              id="post-content"
              required
              rows={3}
              placeholder="자세한 내용을 적어주세요."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full resize-none rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-[12px] font-medium text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="post-link" className="sr-only">
              참고 링크
            </label>
            <input
              id="post-link"
              type="url"
              placeholder="참고할 대화 링크나 웹사이트 URL (선택)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full rounded-[10px] border border-line bg-paper px-3.5 py-2 text-[12px] font-medium text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsWriting(false)}
              className="h-9 cursor-pointer rounded-full px-3.5 text-[12px] font-medium text-muted transition-colors hover:text-ink"
            >
              취소
            </button>
            <button
              type="submit"
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
            >
              <Send className="size-3.5" aria-hidden="true" />
              작성 완료
            </button>
          </div>
        </form>
      )}

      {/* 게시글 목록 */}
      <div className="space-y-2">
        {filteredPosts.map((post) => {
          const isExpanded = expandedPostId === post.id;
          const commentsId = `comments-${post.id}`;

          return (
            <article
              key={post.id}
              className="space-y-2.5 rounded-[16px] border border-line bg-paper p-4 transition-colors hover:border-[#dcdcdc] sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-semibold text-muted">
                    {post.type === 'question' ? (
                      <>
                        <HelpCircle className="size-3" aria-hidden="true" />
                        <span>질문</span>
                      </>
                    ) : (
                      <>
                        <MessageSquare className="size-3" aria-hidden="true" />
                        <span>자유</span>
                      </>
                    )}
                  </span>

                  {post.type === 'question' && (
                    <button
                      type="button"
                      onClick={() => handleToggleResolved(post.id)}
                      aria-pressed={Boolean(post.isResolved)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        post.isResolved
                          ? 'bg-accent-soft text-accent'
                          : 'bg-[#f7f4ec] text-[#8a6d3b]'
                      }`}
                    >
                      {post.isResolved ? (
                        <>
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          <span>해결됨</span>
                        </>
                      ) : (
                        <>
                          <Clock className="size-3" aria-hidden="true" />
                          <span>답변 대기</span>
                        </>
                      )}
                    </button>
                  )}

                  <span className="text-[12px] font-semibold text-ink">
                    {post.department ? `${post.department} ` : ''}
                    {post.memberName}
                  </span>
                </div>

                <time className="num text-[11px] text-faint">{post.createdAt}</time>
              </div>

              <div>
                <h3 className="mb-1 text-[14px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                  {post.title}
                </h3>
                <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-muted">
                  {post.content}
                </p>

                {post.linkUrl && (
                  <a
                    href={post.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-ink underline underline-offset-2 hover:text-accent"
                  >
                    <ExternalLink className="size-3" aria-hidden="true" />
                    대화 링크 확인
                  </a>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[#f0f0f0] pt-2 text-[11px] text-muted">
                <button
                  type="button"
                  onClick={() => handleToggleLike(post.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-1 font-medium transition-colors hover:text-ink"
                  aria-label={`도움돼요 ${post.likesCount}개`}
                >
                  <ThumbsUp className="size-3.5" aria-hidden="true" />
                  <span className="num">도움돼요 {post.likesCount > 0 ? post.likesCount : ''}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                  aria-expanded={isExpanded}
                  aria-controls={commentsId}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 font-semibold text-muted transition-colors hover:text-ink"
                >
                  <MessageSquare className="size-3.5" aria-hidden="true" />
                  <span className="num">댓글 {post.comments.length}</span>
                  <span className="text-[10px] font-normal text-faint">
                    {isExpanded ? '접기' : '보기'}
                  </span>
                </button>
              </div>

              {isExpanded && (
                <div id={commentsId} className="animate-fade-in space-y-2 rounded-[12px] bg-canvas p-3">
                  {post.comments.length === 0 ? (
                    <p className="py-1 text-center text-[11px] font-normal text-faint">
                      아직 댓글이 없습니다. 첫 답변을 남겨보세요.
                    </p>
                  ) : (
                    post.comments.map((c) => (
                      <div key={c.id} className="rounded-[10px] border border-line bg-paper p-2.5">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-ink">{c.memberName}</span>
                          <time className="num text-[10px] text-faint">{c.createdAt}</time>
                        </div>
                        <p className="text-[12px] leading-relaxed text-muted">{c.content}</p>
                      </div>
                    ))
                  )}

                  <div className="flex gap-1.5 pt-1">
                    <label htmlFor={`comment-input-${post.id}`} className="sr-only">
                      댓글 입력
                    </label>
                    <input
                      id={`comment-input-${post.id}`}
                      type="text"
                      placeholder="답변이나 의견을 남겨주세요"
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs({ ...commentInputs, [post.id]: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddComment(post.id);
                        }
                      }}
                      className="h-9 flex-1 rounded-full border border-line bg-paper px-3.5 text-[12px] text-ink transition-colors placeholder:text-faint hover:border-[#cfcfcf] focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(post.id)}
                      className="h-9 cursor-pointer rounded-full bg-ink px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
                    >
                      등록
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}

        {filteredPosts.length === 0 && (
          <div className="rounded-[16px] border border-dashed border-line bg-paper py-14 text-center">
            <p className="text-[13px] font-semibold text-ink">아직 이 분류의 글이 없습니다.</p>
            <p className="mt-1 text-[12px] text-muted">첫 글을 남겨 크루원과 이야기를 나눠보세요.</p>
            <button
              type="button"
              onClick={() => setIsWriting(true)}
              className="mx-auto mt-3 flex h-9 cursor-pointer items-center rounded-full bg-ink px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#262626]"
            >
              새 글 남기기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
