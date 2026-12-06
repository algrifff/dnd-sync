'use client';

// Smart Import panel for an import job: a multi-pass AI orchestrator that
// may pause to ask the DM questions via a blocking full-screen chat overlay.
//
// The `liveJob` state is initialised from the server-rendered prop and
// kept up-to-date by a 2-second polling loop whenever the job is in an
// orchestrating state. The chat overlay resolves answers by POSTing to
// /api/import/:id/answer.

import { useEffect, useRef, useState } from 'react';
import { EVENTS, track } from '@/lib/analytics/client';
import posthog from '@/lib/posthog-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, Send } from 'lucide-react';
import type { ImportJob, ImportStatus } from '@/lib/imports';
import type { ImportPlan } from '@/lib/import-parse';

// Defined locally to avoid importing a server module in a client component.
type OrchestrationPhase = 'assets' | 'campaign' | 'entities' | 'quality' | 'done';
type OrchestrationMsg = { role: 'assistant' | 'user'; content: string; timestamp: number };
type OrchestrationState = {
  phase: OrchestrationPhase;
  assetMap: Record<string, string>;
  entityMap: Record<string, string>;
  campaignSlug: string | null;
  conversationHistory: OrchestrationMsg[];
  summary: string | null;
  phaseLog: Array<{ phase: string; completedAt: number; count?: number }>;
};

const PHASE_STEPS: Array<{ label: string; phase: OrchestrationPhase }> = [
  { label: 'Assets',   phase: 'assets' },
  { label: 'Campaign', phase: 'campaign' },
  { label: 'Entities', phase: 'entities' },
  { label: 'Quality',  phase: 'quality' },
];

function isOrchestratingStatus(s: ImportStatus): boolean {
  return (
    s === 'orchestrating_assets' ||
    s === 'orchestrating_campaign' ||
    s === 'orchestrating_entities' ||
    s === 'orchestrating_quality' ||
    s === 'waiting_for_answer'
  );
}

// ── Component ──────────────────────────────────────────────────────────

export function ImportJobPanel({
  job,
  plan,
  csrfToken,
}: {
  job: ImportJob;
  plan: ImportPlan | null;
  csrfToken: string;
}): React.JSX.Element {
  const router = useRouter();
  const [busy, setBusy] = useState<boolean>(false);
  const [flash, setFlash] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);

  // ── Live job state (kept fresh via polling when orchestrating) ────────

  const [liveJob, setLiveJob] = useState<ImportJob>(job);
  const orch = (liveJob.plan as { orchestration?: OrchestrationState } | null)
    ?.orchestration;
  const orchestrating = isOrchestratingStatus(liveJob.status);
  const orchestrationDone = liveJob.status === 'applied' && !!orch;

  // Fire once per panel mount so the funnel shows how many users
  // reach the review screen vs. abandon earlier in the pipeline.
  useEffect(() => {
    track(EVENTS.IMPORT_REVIEW_VIEWED, {
      job_id: job.id,
      status: job.status,
      row_count: plan?.totals.noteCount ?? 0,
    });
  }, [job.id, job.status, plan]);

  useEffect(() => {
    if (!orchestrating) return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/import/${encodeURIComponent(job.id)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { job?: ImportJob };
        if (data.job) {
          setLiveJob(data.job);
          // Stop polling once terminal.
          if (
            data.job.status === 'applied' ||
            data.job.status === 'cancelled' ||
            data.job.status === 'failed'
          ) {
            clearInterval(id);
          }
        }
      } catch { /* ignore network blips */ }
    }, 2000);
    return () => clearInterval(id);
  }, [orchestrating, job.id]);

  // Warn on page refresh / navigation while orchestrating.
  useEffect(() => {
    if (!orchestrating) return;
    const handler = (e: BeforeUnloadEvent): void => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [orchestrating]);

  // ── Derived state (uses liveJob so polling updates feed through) ──────

  const disabledState =
    orchestrating ||
    liveJob.status === 'applied' ||
    liveJob.status === 'cancelled' ||
    liveJob.status === 'failed';

  const applyable = liveJob.status === 'ready' || liveJob.status === 'uploaded';


  const cancel = async (): Promise<void> => {
    if (busy) return;
    if (!confirm('Cancel this import job? The uploaded file will be deleted.')) return;
    setBusy(true);
    setFlash(null);
    try {
      const res = await fetch(`/api/import/${encodeURIComponent(job.id)}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setFlash({
          kind: 'error',
          message: body.error ?? `cancel failed (${res.status})`,
        });
        return;
      }
      posthog.capture('import_job_cancelled', { job_id: job.id, job_status: liveJob.status });
      router.refresh();
    } catch (err) {
      setFlash({
        kind: 'error',
        message: err instanceof Error ? err.message : 'network error',
      });
    } finally {
      setBusy(false);
    }
  };

  const [smartBusy, setSmartBusy] = useState(false);
  const smartImport = async (): Promise<void> => {
    if (smartBusy) return;
    setSmartBusy(true);
    setFlash(null);
    try {
      const res = await fetch(
        `/api/import/${encodeURIComponent(job.id)}/orchestrate`,
        { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } },
      );
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; reason?: string };
      if (!res.ok) {
        setFlash({ kind: 'error', message: body.reason ?? body.error ?? `failed (${res.status})` });
        return;
      }
      posthog.capture('import_smart_import_started', { job_id: job.id });
      // Fetch updated status to trigger polling.
      const statusRes = await fetch(`/api/import/${encodeURIComponent(job.id)}`);
      if (statusRes.ok) {
        const data = (await statusRes.json()) as { job?: ImportJob };
        if (data.job) setLiveJob(data.job);
      }
    } catch (err) {
      setFlash({ kind: 'error', message: err instanceof Error ? err.message : 'network error' });
    } finally {
      setSmartBusy(false);
    }
  };

  // ── Chat answer ───────────────────────────────────────────────────────

  const [answerText, setAnswerText] = useState('');
  const [sendingAnswer, setSendingAnswer] = useState(false);

  const sendAnswer = async (): Promise<void> => {
    const content = answerText.trim();
    if (!content || sendingAnswer) return;
    setSendingAnswer(true);
    // Optimistic local append so the UI feels responsive.
    setLiveJob((prev) => {
      const prevPlan = prev.plan as { orchestration?: OrchestrationState } | null;
      if (!prevPlan?.orchestration) return prev;
      return {
        ...prev,
        plan: {
          ...prevPlan,
          orchestration: {
            ...prevPlan.orchestration,
            conversationHistory: [
              ...prevPlan.orchestration.conversationHistory,
              { role: 'user' as const, content, timestamp: Date.now() },
            ],
          },
        },
      };
    });
    setAnswerText('');
    try {
      const res = await fetch(
        `/api/import/${encodeURIComponent(job.id)}/answer`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({ content }),
        },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; reason?: string };
        setFlash({ kind: 'error', message: body.reason ?? body.error ?? `send failed (${res.status})` });
      }
    } catch (err) {
      setFlash({ kind: 'error', message: err instanceof Error ? err.message : 'network error' });
    } finally {
      setSendingAnswer(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      <StatsBar plan={plan} />

      {flash && (
        <div
          className={
            'rounded-[8px] px-3 py-2 text-xs ' +
            (flash.kind === 'ok'
              ? 'bg-[var(--moss)]/15 text-[var(--ink)]'
              : 'bg-[var(--wine)]/15 text-[var(--wine)]')
          }
        >
          {flash.message}
        </div>
      )}

      {/* Orchestration summary card — shown after Smart Import completes */}
      {orchestrationDone && orch?.summary && (
        <div className="rounded-[10px] border border-[var(--moss)]/40 bg-[var(--moss)]/10 px-4 py-3 text-sm text-[var(--ink)]">
          <div className="mb-1 flex items-center gap-2 font-medium">
            <Sparkles size={13} className="text-[var(--moss)]" />
            Smart Import complete
          </div>
          <p className="text-xs text-[var(--ink-soft)]">{orch.summary}</p>
        </div>
      )}

      {/* Controls — hidden when orchestrating */}
      {!disabledState && !orchestrating && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={busy || liveJob.status === 'applied'}
              className="rounded-[6px] px-3 py-1.5 text-xs font-medium text-[var(--wine)] transition hover:bg-[var(--wine)]/10 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={smartImport}
              disabled={smartBusy || !applyable}
              className="flex items-center gap-1.5 rounded-[8px] border border-[var(--candlelight)]/60 bg-[var(--candlelight)]/10 px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--candlelight)]/20 disabled:opacity-50"
            >
              {smartBusy
                ? <Loader2 size={11} className="animate-spin" />
                : <Sparkles size={11} />}
              Smart Import
            </button>
          </div>
        </div>
      )}

      {!plan && !orchestrating && !orchestrationDone && (
        <p className="text-sm text-[var(--ink-soft)]">
          Parse failed — cancel and re-upload.
        </p>
      )}

      <footer className="flex items-center justify-between text-xs text-[var(--ink-soft)]">
        <span>
          status: <span className="font-medium text-[var(--ink)]">{liveJob.status}</span>
        </span>
        <Link href="/home" className="text-[var(--ink-soft)] hover:text-[var(--ink)] hover:underline">
          Back to home
        </Link>
      </footer>

      {/* Full-screen orchestration overlay — rendered above everything */}
      {(orchestrating || (orchestrationDone && orch?.conversationHistory && orch.conversationHistory.length > 0)) && orch && (
        <OrchestrationOverlay
          status={liveJob.status}
          orch={orch}
          answerText={answerText}
          onAnswerChange={setAnswerText}
          onSendAnswer={sendAnswer}
          sendingAnswer={sendingAnswer}
          onCancel={cancel}
          cancelDisabled={busy}
        />
      )}
    </div>
  );
}

// ── Orchestration overlay ──────────────────────────────────────────────

const PHASE_ORDER: OrchestrationPhase[] = ['assets', 'campaign', 'entities', 'quality', 'done'];

function OrchestrationOverlay({
  status,
  orch,
  answerText,
  onAnswerChange,
  onSendAnswer,
  sendingAnswer,
  onCancel,
  cancelDisabled,
}: {
  status: ImportStatus;
  orch: OrchestrationState;
  answerText: string;
  onAnswerChange: (v: string) => void;
  onSendAnswer: () => void;
  sendingAnswer: boolean;
  onCancel: () => void;
  cancelDisabled: boolean;
}): React.JSX.Element {
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isWaiting = status === 'waiting_for_answer';
  const isDone = status === 'applied';

  // Scroll to latest message.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [orch.conversationHistory.length]);

  // Focus input when question appears.
  useEffect(() => {
    if (isWaiting) inputRef.current?.focus();
  }, [isWaiting]);

  const activePhaseIdx = PHASE_ORDER.indexOf(orch.phase);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSendAnswer();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--ink)]/60 backdrop-blur-sm">
      <div className="flex h-[90vh] w-full max-w-xl flex-col rounded-[14px] border border-[var(--rule)] bg-[var(--parchment)] shadow-2xl mx-4">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-[var(--candlelight)]" />
            <span className="text-sm font-semibold text-[var(--ink)]">
              {isDone ? 'Smart Import complete' : isWaiting ? 'Your input needed' : 'Smart Import running…'}
            </span>
          </div>
          {!isDone && (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelDisabled}
              className="rounded-[6px] px-2.5 py-1 text-[11px] font-medium text-[var(--wine)] transition hover:bg-[var(--wine)]/10 disabled:opacity-40"
            >
              Cancel import
            </button>
          )}
        </div>

        {/* Phase step bar */}
        <div className="flex items-center gap-0 border-b border-[var(--rule)]/60 px-5 py-2.5">
          {PHASE_STEPS.map((step, i) => {
            const stepIdx = PHASE_ORDER.indexOf(step.phase);
            const done = activePhaseIdx > stepIdx;
            const active = activePhaseIdx === stepIdx && !isDone;
            return (
              <div key={step.phase} className="flex items-center">
                <div className="flex items-center gap-1.5">
                  <div
                    className={
                      'h-2 w-2 rounded-full transition-colors ' +
                      (done
                        ? 'bg-[var(--moss)]'
                        : active
                          ? 'bg-[var(--candlelight)]'
                          : isDone
                            ? 'bg-[var(--moss)]'
                            : 'bg-[var(--rule)]')
                    }
                  />
                  <span
                    className={
                      'text-[10px] font-medium ' +
                      (active ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]')
                    }
                  >
                    {step.label}
                  </span>
                  {active && !isDone && (
                    <Loader2 size={10} className="animate-spin text-[var(--candlelight)]" />
                  )}
                </div>
                {i < PHASE_STEPS.length - 1 && (
                  <div className="mx-2 h-px w-4 bg-[var(--rule)]" />
                )}
              </div>
            );
          })}
        </div>

        {/* Conversation */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {orch.conversationHistory.length === 0 && (
            <p className="text-center text-xs text-[var(--ink-muted)]">
              Analysing your notes…
            </p>
          )}
          {orch.conversationHistory.map((msg, i) => (
            <ChatBubble key={i} msg={msg} />
          ))}
          {!isWaiting && !isDone && (
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
              <Loader2 size={11} className="animate-spin" />
              <span>Working…</span>
            </div>
          )}
          {isDone && orch.summary && (
            <div className="rounded-[8px] border border-[var(--moss)]/40 bg-[var(--moss)]/10 px-3 py-2 text-xs text-[var(--ink)]">
              {orch.summary}
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        {!isDone && (
          <div className="border-t border-[var(--rule)] px-4 py-3">
            {isWaiting ? (
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={answerText}
                  onChange={(e) => onAnswerChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your answer… (Enter to send, Shift+Enter for new line)"
                  rows={2}
                  disabled={sendingAnswer}
                  className="flex-1 resize-none rounded-[8px] border border-[var(--rule)] bg-[var(--vellum)] px-3 py-2 text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--candlelight)] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={onSendAnswer}
                  disabled={sendingAnswer || !answerText.trim()}
                  className="shrink-0 rounded-[8px] bg-[var(--ink)] p-2 text-[var(--parchment)] transition hover:bg-[var(--vellum)] disabled:opacity-40"
                >
                  {sendingAnswer
                    ? <Loader2 size={14} className="animate-spin" />
                    : <Send size={14} />}
                </button>
              </div>
            ) : (
              <p className="text-center text-[11px] text-[var(--ink-muted)]">
                Input will appear when a question needs your answer.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Chat bubble ────────────────────────────────────────────────────────

function ChatBubble({ msg }: { msg: OrchestrationMsg }): React.JSX.Element {
  const isAssistant = msg.role === 'assistant';
  // Render newlines; strip markdown bold markers for cleaner display.
  const lines = msg.content
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .split('\n');

  return (
    <div className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div
        className={
          'max-w-[85%] rounded-[10px] px-3 py-2 text-xs leading-relaxed ' +
          (isAssistant
            ? 'bg-[var(--parchment-sunk)] text-[var(--ink)]'
            : 'bg-[var(--ink)] text-[var(--parchment)]')
        }
      >
        {lines.map((line, i) => (
          <span key={i}>
            {line}
            {i < lines.length - 1 && <br />}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Stats ──────────────────────────────────────────────────────────────

function StatsBar({ plan }: { plan: ImportPlan | null }): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-[10px] border border-[var(--rule)] bg-[var(--parchment)] p-3 text-xs">
      <Stat label="Notes" value={plan?.totals.noteCount ?? 0} />
      <Stat label="Assets" value={plan?.totals.assetCount ?? 0} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }): React.JSX.Element {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--ink-soft)]">
        {label}
      </div>
      <div className="text-sm font-semibold text-[var(--ink)]">{value}</div>
    </div>
  );
}
