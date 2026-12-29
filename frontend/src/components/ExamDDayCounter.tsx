import { type FormEvent, type KeyboardEvent, useEffect, useMemo, useState } from 'react';
import './ExamDDayCounter.css';

interface ExamItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
}

const STORAGE_KEY = 'study-planner-exam-ddays';

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultExams(): ExamItem[] {
  const today = new Date();
  const addDays = (days: number) => {
    const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return formatDateInput(next);
  };

  return [
    { id: 'sample-1', title: '정보처리기사 필기', date: addDays(14) },
    { id: 'sample-2', title: '토익(TOEIC) 정기시험', date: addDays(42) },
  ];
}

function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
}

function getDiffDays(targetDateStr: string, baseDateStr: string): number {
  const [baseYear, baseMonth, baseDay] = baseDateStr.split('-').map(Number);
  const [targetYear, targetMonth, targetDay] = targetDateStr.split('-').map(Number);
  const baseUtc = Date.UTC(baseYear, baseMonth - 1, baseDay);
  const targetUtc = Date.UTC(targetYear, targetMonth - 1, targetDay);
  return (targetUtc - baseUtc) / (1000 * 60 * 60 * 24);
}

function formatDisplayDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekday = WEEKDAYS_KO[date.getDay()];
  return `${year}년 ${month}월 ${day}일 (${weekday})`;
}

function formatDDayLabel(diffDays: number): string {
  if (diffDays === 0) return 'D-Day';
  if (diffDays > 0) return `D-${diffDays}`;
  return `D+${Math.abs(diffDays)}`;
}

function getUrgencyTone(diffDays: number): 'today' | 'urgent' | 'soon' | 'calm' | 'past' {
  if (diffDays === 0) return 'today';
  if (diffDays < 0) return 'past';
  if (diffDays <= 7) return 'urgent';
  if (diffDays <= 30) return 'soon';
  return 'calm';
}

function getEncouragement(diffDays: number): string {
  if (diffDays === 0) return '오늘이 바로 시험일! 차분하게 실력을 발휘하세요.';
  if (diffDays < 0) return '수고하셨어요. 다음 목표를 향해 가볼까요?';
  if (diffDays <= 3) return '마지막 스퍼트! 오답 노트와 핵심 개념만 점검해요.';
  if (diffDays <= 7) return '일주일 남았어요. 실전 감각을 끌어올릴 시간이에요.';
  if (diffDays <= 30) return '꾸준함이 가장 큰 무기예요. 오늘 계획도 완주해 봐요!';
  return '여유롭게 기초부터 탄탄히 다져 나가요.';
}

function loadExams(): ExamItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultExams();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getDefaultExams();
    return parsed.filter(
      (item): item is ExamItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ExamItem).id === 'string' &&
        typeof (item as ExamItem).title === 'string' &&
        typeof (item as ExamItem).date === 'string' &&
        isValidDateString((item as ExamItem).date),
    );
  } catch {
    return getDefaultExams();
  }
}

function EditIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export default function ExamDDayCounter() {
  const [exams, setExams] = useState<ExamItem[]>(loadExams);
  const [todayKey, setTodayKey] = useState<string>(() => formatDateInput(new Date()));
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 30);
    return formatDateInput(next);
  });
  const [formOpen, setFormOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [exams]);

  useEffect(() => {
    let timerId: number;

    const syncToday = () => {
      const nextKey = formatDateInput(new Date());
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    };

    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      const delayMs = Math.max(nextMidnight.getTime() - now.getTime() + 50, 1000);
      timerId = window.setTimeout(() => {
        syncToday();
        scheduleMidnightRefresh();
      }, delayMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncToday();
      }
    };

    scheduleMidnightRefresh();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const enrichedExams = useMemo(() => {
    return exams
      .map((exam) => ({
        ...exam,
        diffDays: getDiffDays(exam.date, todayKey),
      }))
      .sort((a, b) => {
        const aPast = a.diffDays < 0 ? 1 : 0;
        const bPast = b.diffDays < 0 ? 1 : 0;
        if (aPast !== bPast) return aPast - bPast;
        return aPast === 0 ? a.diffDays - b.diffDays : b.diffDays - a.diffDays;
      });
  }, [exams, todayKey]);

  const featuredExam = enrichedExams[0] ?? null;
  const otherExams = featuredExam ? enrichedExams.slice(1) : [];

  const handleToggleAddForm = () => {
    setFormOpen((prev) => {
      const next = !prev;
      if (next) setEditingId(null);
      return next;
    });
  };

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !date) return;

    const newExam: ExamItem = {
      id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()),
      title: trimmed,
      date,
    };
    setExams((prev) => [...prev, newExam]);
    setTitle('');
    setFormOpen(false);
  };

  const handleStartEdit = (exam: ExamItem) => {
    setFormOpen(false);
    setEditingId(exam.id);
    setEditTitle(exam.title);
    setEditDate(exam.date);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditDate('');
  };

  const handleResetEdit = (exam: ExamItem) => {
    setEditTitle(exam.title);
    setEditDate(exam.date);
  };

  const handleSaveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingId) return;
    const trimmed = editTitle.trim();
    if (!trimmed || !editDate) return;

    setExams((prev) =>
      prev.map((exam) =>
        exam.id === editingId ? { ...exam, title: trimmed, date: editDate } : exam,
      ),
    );
    handleCancelEdit();
  };

  const handleEditKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const handleDelete = (id: string) => {
    if (editingId === id) {
      handleCancelEdit();
    }
    setExams((prev) => prev.filter((exam) => exam.id !== id));
  };

  const featuredTone = featuredExam ? getUrgencyTone(featuredExam.diffDays) : 'calm';

  return (
    <section className="dday-card" aria-label="시험 D-Day 카운터">
      <div className="dday-header">
        <div className="dday-title-group">
          <span className="dday-eyebrow">EXAM COUNTDOWN</span>
          <h2 className="dday-heading">시험 D-Day</h2>
        </div>
        <button
          type="button"
          className={`dday-toggle-btn ${formOpen ? 'is-open' : ''}`}
          onClick={handleToggleAddForm}
        >
          {formOpen ? '닫기' : '+ 시험 추가'}
        </button>
      </div>

      {formOpen && (
        <form className="dday-form" onSubmit={handleAdd}>
          <div className="dday-field">
            <label htmlFor="exam-title">시험 이름</label>
            <input
              id="exam-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: SQLD, 중간고사"
              maxLength={40}
              required
            />
          </div>
          <div className="dday-field">
            <label htmlFor="exam-date">시험 날짜</label>
            <input
              id="exam-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="dday-submit-btn">
            등록
          </button>
        </form>
      )}

      {featuredExam ? (
        <div className={`dday-hero tone-${featuredTone}`}>
          <div className="dday-hero-top">
            <span className="dday-hero-pill">
              {featuredExam.diffDays < 0 ? '종료된 시험' : '가장 가까운 시험'}
            </span>
            <div className="dday-actions">
              <button
                type="button"
                className="dday-icon-btn dday-hero-action"
                onClick={() => handleStartEdit(featuredExam)}
                aria-label={`${featuredExam.title} 수정`}
                title="수정"
              >
                <EditIcon />
              </button>
              <button
                type="button"
                className="dday-icon-btn dday-delete-btn dday-hero-action"
                onClick={() => handleDelete(featuredExam.id)}
                aria-label={`${featuredExam.title} 삭제`}
                title="삭제"
              >
                ×
              </button>
            </div>
          </div>

          {editingId === featuredExam.id ? (
            <form
              className="dday-inline-form dday-hero-form"
              onSubmit={handleSaveEdit}
              onKeyDown={handleEditKeyDown}
            >
              <div className="dday-field">
                <label htmlFor="edit-hero-title">시험 이름</label>
                <input
                  id="edit-hero-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  maxLength={40}
                  autoFocus
                  required
                />
              </div>
              <div className="dday-field">
                <label htmlFor="edit-hero-date">시험 날짜</label>
                <input
                  id="edit-hero-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                />
              </div>
              <div className="dday-inline-buttons">
                <button type="submit" className="dday-save-btn">
                  저장
                </button>
                <button
                  type="button"
                  className="dday-reset-btn"
                  onClick={() => handleResetEdit(featuredExam)}
                  disabled={
                    editTitle === featuredExam.title && editDate === featuredExam.date
                  }
                >
                  초기화
                </button>
                <button type="button" className="dday-cancel-btn" onClick={handleCancelEdit}>
                  취소
                </button>
              </div>
            </form>
          ) : (
            <div className="dday-hero-body">
              <div className="dday-hero-info">
                <p className="dday-hero-name">{featuredExam.title}</p>
                <p className="dday-hero-date">{formatDisplayDate(featuredExam.date)}</p>
                <p className="dday-hero-note">{getEncouragement(featuredExam.diffDays)}</p>
              </div>
              <div className="dday-hero-count" aria-live="polite">
                {formatDDayLabel(featuredExam.diffDays)}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="dday-empty">
          <p className="dday-empty-title">등록된 시험 일정이 없어요</p>
          <p className="dday-empty-desc">
            우측 상단의 &ldquo;+ 시험 추가&rdquo; 버튼으로 목표 시험을 등록해 보세요.
          </p>
        </div>
      )}

      {otherExams.length > 0 && (
        <ul className="dday-list" aria-label="기타 시험 목록">
          {otherExams.map((exam) => {
            const tone = getUrgencyTone(exam.diffDays);
            const isEditing = editingId === exam.id;

            return (
              <li
                key={exam.id}
                className={`dday-list-item ${isEditing ? 'is-editing' : ''}`}
              >
                {isEditing ? (
                  <form
                    className="dday-inline-form"
                    onSubmit={handleSaveEdit}
                    onKeyDown={handleEditKeyDown}
                  >
                    <div className="dday-field">
                      <label htmlFor={`edit-title-${exam.id}`}>시험 이름</label>
                      <input
                        id={`edit-title-${exam.id}`}
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={40}
                        autoFocus
                        required
                      />
                    </div>
                    <div className="dday-field">
                      <label htmlFor={`edit-date-${exam.id}`}>시험 날짜</label>
                      <input
                        id={`edit-date-${exam.id}`}
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="dday-inline-buttons">
                      <button type="submit" className="dday-save-btn">
                        저장
                      </button>
                      <button
                        type="button"
                        className="dday-reset-btn"
                        onClick={() => handleResetEdit(exam)}
                        disabled={editTitle === exam.title && editDate === exam.date}
                      >
                        초기화
                      </button>
                      <button
                        type="button"
                        className="dday-cancel-btn"
                        onClick={handleCancelEdit}
                      >
                        취소
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <span className={`dday-badge tone-${tone}`}>
                      {formatDDayLabel(exam.diffDays)}
                    </span>
                    <div className="dday-item-info">
                      <span className="dday-item-title">{exam.title}</span>
                      <span className="dday-item-date">{formatDisplayDate(exam.date)}</span>
                    </div>
                    <div className="dday-actions">
                      <button
                        type="button"
                        className="dday-icon-btn"
                        onClick={() => handleStartEdit(exam)}
                        aria-label={`${exam.title} 수정`}
                        title="수정"
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        className="dday-icon-btn dday-delete-btn"
                        onClick={() => handleDelete(exam.id)}
                        aria-label={`${exam.title} 삭제`}
                        title="삭제"
                      >
                        ×
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
