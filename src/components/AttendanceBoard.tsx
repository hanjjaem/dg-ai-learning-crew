'use client';

import React from 'react';
import {
  Trophy,
  Flame,
  Users,
  Wallet,
  Download,
  HeartHandshake,
  CheckCircle2,
  MinusCircle,
} from 'lucide-react';
import { DailyReport, MemberSummary } from '@/lib/types';
import { formatCurrency } from '@/lib/calculations';

interface AttendanceBoardProps {
  dailyReport: DailyReport;
  memberSummaries: MemberSummary[];
}

export default function AttendanceBoard({
  dailyReport,
  memberSummaries,
}: AttendanceBoardProps) {
  // 연속 스트릭 탑 3 크루원 추출
  const topStreaks = [...memberSummaries]
    .sort((a, b) => b.consecutiveStreak - a.consecutiveStreak || b.totalSubmissions - a.totalSubmissions)
    .slice(0, 3);

  // 보증금 확인 현황
  const paidCount = memberSummaries.filter((s) => s.member.depositPaid).length;
  const totalTargetAmount = memberSummaries.length * 80000;
  const currentCollectedAmount = paidCount * 80000;
  const collectionRate = memberSummaries.length > 0 ? Math.round((paidCount / memberSummaries.length) * 100) : 0;
  const pendingCount = memberSummaries.length - paidCount;

  const handleDownloadCSV = () => {
    const headers = [
      '소속 부서',
      '이름',
      '역할',
      '보증금 확인',
      '보증금 금액',
      '총 제출 횟수',
      '후원 횟수',
      '크루 후원금',
      '보증금 잔액',
      '연속 스트릭',
      '오늘 인증 여부',
    ];

    const rows = memberSummaries.map((s) => [
      s.member.department,
      s.member.name,
      s.member.role === 'admin' ? '총무' : '크루원',
      s.member.depositPaid ? '확인 완료' : '확인 전',
      s.member.depositPaid ? '80,000원' : '0원',
      s.totalSubmissions,
      s.missedCount,
      `${s.penaltyAmount}원`,
      `${s.remainingBalance}원`,
      `${s.consecutiveStreak}일`,
      s.submittedToday ? '인증 완료' : '아직',
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `러닝크루_2기_출석후원표_${dailyReport.date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3">
      {/* 1. 2기 보증금 확인 현황 */}
      <div className="rounded-[16px] border border-line bg-paper p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <HeartHandshake className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[14px] font-bold text-ink">2기 보증금(80,000원) 확인 현황</h2>
                <span className="num rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent">
                  {paidCount}/{memberSummaries.length}명 확인 ({collectionRate}%)
                </span>
              </div>
              <p className="num mt-0.5 text-[12px] text-muted">
                확인된 보증금 {formatCurrency(currentCollectedAmount)} · 전체 {formatCurrency(totalTargetAmount)}
              </p>
            </div>
          </div>

          <span className="self-start text-[12px] font-medium text-muted sm:self-auto">
            {pendingCount > 0 ? `아직 확인 전 ${pendingCount}명` : '전원 확인 완료'}
          </span>
        </div>

        {/* 진행 바 (transform 기반) */}
        <div
          className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f0]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={collectionRate}
          aria-label="보증금 확인 비율"
        >
          <div
            className="absolute inset-0 origin-left rounded-full bg-accent transition-transform duration-500 ease-out motion-reduce:transition-none"
            style={{ transform: `scaleX(${collectionRate / 100})` }}
          />
        </div>
      </div>

      {/* 2. 명예의 전당 */}
      <div className="rounded-[16px] bg-ink p-5 text-white">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="size-4 text-[#b9dfd1]" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#e6f2ee]">
              연속 참여 streak top 3
            </h2>
          </div>
          <span className="text-[11px] text-[#a3a3a3]">러닝 페이스를 이끄는 크루원</span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {topStreaks.map((item, idx) => (
            <div
              key={item.member.id}
              className="flex items-center justify-between rounded-[12px] border border-white/10 bg-white/[0.06] p-3"
            >
              <div className="flex items-center gap-2">
                <span className="num flex size-5 items-center justify-center rounded-full bg-white text-[11px] font-bold text-ink">
                  {idx + 1}
                </span>
                <div>
                  <div className="text-[12px] font-semibold text-white">{item.member.name}</div>
                  <div className="text-[10px] text-[#a3a3a3]">{item.member.department}</div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b9dfd1]">
                <Flame className="size-3.5" aria-hidden="true" />
                <span className="num">{item.consecutiveStreak}일</span> 연속
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 3대 핵심 지표 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-line bg-paper p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Users className="size-3.5" aria-hidden="true" />
            <span>오늘의 참여</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="num text-[20px] font-bold leading-none text-ink">
              {dailyReport.submittedMembers.length}/{dailyReport.totalMembersCount}명
            </span>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent">
              {dailyReport.submissionRate > 0 ? `${dailyReport.submissionRate}% 참여` : '아직 시작 전'}
            </span>
          </div>
        </div>

        <div className="rounded-[14px] border border-line bg-paper p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <MinusCircle className="size-3.5" aria-hidden="true" />
            <span>오늘 쉬어간 크루</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="num text-[20px] font-bold leading-none text-ink">
              {dailyReport.missedMembers.length}명
            </span>
            <span className="rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-semibold text-muted">
              1회 2,000원 후원
            </span>
          </div>
        </div>

        <div className="rounded-[14px] border border-line bg-paper p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Wallet className="size-3.5" aria-hidden="true" />
            <span>오늘 쌓인 크루 후원금</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="num text-[20px] font-bold leading-none text-ink">
              {formatCurrency(dailyReport.totalPenaltyPool)}
            </span>
            <span className="text-[10px] text-faint">자동 적립</span>
          </div>
        </div>
      </div>

      {/* 4. 전체 정산표 */}
      <div className="rounded-[16px] border border-line bg-paper p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              실시간 출석부 · 크루 후원 장부
            </h2>
            <p className="mt-0.5 text-[11px] text-faint">
              총무 개입 없이 23:59에 자동으로 정산됩니다.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-3.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#262626]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            CSV 다운로드
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[11px]">
            <caption className="sr-only">
              크루원별 보증금 확인, 오늘 인증, 후원 횟수와 보증금 잔액
            </caption>
            <thead>
              <tr className="border-b border-line text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
                <th scope="col" className="w-[26%] whitespace-nowrap px-3 py-2.5 font-semibold">
                  소속 · 크루원
                </th>
                <th scope="col" className="w-[11%] whitespace-nowrap py-2.5 text-center font-semibold">
                  보증금
                </th>
                <th scope="col" className="w-[11%] whitespace-nowrap py-2.5 text-center font-semibold">
                  오늘 인증
                </th>
                <th scope="col" className="w-[12%] whitespace-nowrap py-2.5 text-center font-semibold">
                  최근 5일
                </th>
                <th scope="col" className="w-[8%] whitespace-nowrap py-2.5 text-center font-semibold">
                  연속
                </th>
                <th scope="col" className="w-[8%] whitespace-nowrap py-2.5 text-center font-semibold">
                  총 제출
                </th>
                <th scope="col" className="w-[9%] whitespace-nowrap py-2.5 text-center font-semibold">
                  후원
                </th>
                <th scope="col" className="w-[13%] whitespace-nowrap px-3 py-2.5 text-right font-semibold">
                  보증금 잔액
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {memberSummaries.map((s) => (
                <tr key={s.member.id} className="transition-colors hover:bg-canvas">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f4f4f4] text-[11px] font-bold text-muted">
                        {s.member.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span className="font-semibold text-ink">{s.member.name}</span>
                          {s.member.role === 'admin' && (
                            <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-[9px] font-bold text-accent">
                              총무
                            </span>
                          )}
                        </div>
                        <span className="block whitespace-nowrap text-[10px] text-faint">{s.member.department}</span>
                      </div>
                    </div>
                  </td>

                  <td className="py-2.5 text-center">
                    {s.member.depositPaid ? (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        <CheckCircle2 className="size-3" aria-hidden="true" />8만 확인
                      </span>
                    ) : (
                      <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-medium text-muted">
                        확인 전
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 text-center">
                    {s.submittedToday ? (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        인증 완료
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[10px] font-medium text-muted">
                        아직
                      </span>
                    )}
                  </td>

                  <td className="py-2.5">
                    <div
                      className="flex items-center justify-center gap-1"
                      role="img"
                      aria-label={`최근 5일 중 ${s.recentDaysStatus.filter((d) => d.submitted).length}일 인증`}
                    >
                      {s.recentDaysStatus.map((day) => (
                        <span
                          key={day.date}
                          title={`${day.date}: ${day.submitted ? '인증' : '쉬어감'}`}
                          className={`size-3 rounded-[3px] ${
                            day.submitted ? 'bg-accent' : 'bg-[#ebebeb]'
                          }`}
                        />
                      ))}
                    </div>
                  </td>

                  <td className="num py-2.5 text-center font-semibold text-muted">
                    {s.consecutiveStreak}일
                  </td>

                  <td className="num py-2.5 text-center text-muted">{s.totalSubmissions}회</td>

                  <td className="num py-2.5 text-center">
                    {s.missedCount > 0 ? (
                      <span className="font-semibold text-ink">{s.missedCount}회</span>
                    ) : (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                        개근
                      </span>
                    )}
                  </td>

                  <td className="num px-3 py-2.5 text-right font-semibold text-ink">
                    {formatCurrency(s.remainingBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
