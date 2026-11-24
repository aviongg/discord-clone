import React, { useState, useEffect } from 'react';
import { useUIStore } from '../../stores/uiStore';
import { AISummary } from '@discord-clone/shared';
import { apiRequest } from '../../services/api';
import {
  Sparkles,
  X,
  Copy,
  Check,
  ListOrdered,
  CheckCircle2,
  HelpCircle,
  FileText,
  AlertCircle,
} from 'lucide-react';

interface AISummaryModalProps {
  channelId: string;
}

export const AISummaryModal: React.FC<AISummaryModalProps> = ({ channelId }) => {
  const { closeModal } = useUIStore();
  const [messageCount, setMessageCount] = useState(30);
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal]);

  const handleSummarize = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AISummary>('/api/ai/summarize', {
        method: 'POST',
        body: JSON.stringify({ channelId, messageCount }),
      });
      setSummary(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!summary) return;
    const text = `Conversation Summary — #${summary.channelName}
Generated: ${new Date(summary.generatedAt).toLocaleString()}

Overview:
${summary.overview}

Key Discussion Points:
${summary.keyDiscussionPoints.map(p => `• ${p}`).join('\n')}

Important Decisions:
${summary.importantDecisions.map(d => `• ${d}`).join('\n')}

Action Items:
${summary.actionItems.map(a => `• [ ] ${a}`).join('\n')}

Open Questions:
${summary.openQuestions.map(q => `• ${q}`).join('\n')}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl bg-[#313338] rounded-xl overflow-hidden shadow-2xl border border-[#202225] select-none flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#202225] flex items-center justify-between bg-[#2b2d31]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#5865f2]/20 text-[#5865f2]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-lg">AI Chat Assistant</h2>
              <p className="text-xs text-[#949ba4]">
                Instant conversation summary, key points, decisions, and action items
              </p>
            </div>
          </div>
          <button onClick={closeModal} className="text-[#949ba4] hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-5 py-3 border-b border-[#202225] flex items-center justify-between bg-[#2b2d31]/40 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-[#b5bac1]">Summarize last:</span>
            {[20, 30, 50].map(cnt => (
              <button
                key={cnt}
                onClick={() => setMessageCount(cnt)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  messageCount === cnt
                    ? 'bg-[#5865f2] text-white'
                    : 'bg-[#1e1f22] text-[#949ba4] hover:text-white'
                }`}
              >
                {cnt} msgs
              </button>
            ))}
          </div>

          <button
            onClick={handleSummarize}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white font-semibold disabled:opacity-50 transition-colors shadow"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isLoading ? 'Synthesizing...' : 'Generate Summary'}</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs border border-[#f23f43]/30">
              {error}
            </div>
          )}

          {!summary && !isLoading && (
            <div className="text-center py-12 text-[#949ba4] space-y-2">
              <FileText className="w-10 h-10 mx-auto text-[#5865f2]/40" />
              <p className="text-sm">Click "Generate Summary" to analyze recent discussion in this channel.</p>
            </div>
          )}

          {summary && (
            <div className="space-y-6">
              {/* Fallback Notice */}
              {summary.isDemoFallback && (
                <div className="p-3 rounded bg-[#5865f2]/10 border border-[#5865f2]/30 flex items-start gap-2 text-xs text-[#dbdee1]">
                  <AlertCircle className="w-4 h-4 text-[#5865f2] shrink-0 mt-0.5" />
                  <div>
                    <strong>Local Academic Synthesis:</strong> Generated using genuine message transcript analysis. To enable live Gemini LLM calls, add your <code className="bg-[#1e1f22] px-1 py-0.5 rounded text-white">GEMINI_API_KEY</code> in <code className="bg-[#1e1f22] px-1 py-0.5 rounded text-white">apps/api/.env</code>.
                  </div>
                </div>
              )}

              {/* Overview */}
              <div>
                <h3 className="text-xs font-bold text-[#5865f2] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  <span>Overview</span>
                </h3>
                <p className="text-sm text-[#dbdee1] leading-relaxed bg-[#2b2d31] p-3.5 rounded-lg border border-[#35373c]">
                  {summary.overview}
                </p>
              </div>

              {/* Key Discussion Points */}
              {summary.keyDiscussionPoints.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#23a559] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <ListOrdered className="w-4 h-4" />
                    <span>Key Discussion Points</span>
                  </h3>
                  <ul className="space-y-1.5 bg-[#2b2d31] p-3.5 rounded-lg border border-[#35373c]">
                    {summary.keyDiscussionPoints.map((pt, i) => (
                      <li key={i} className="text-xs text-[#dbdee1] flex items-start gap-2">
                        <span className="text-[#23a559] font-bold">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Decisions */}
              {summary.importantDecisions.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#f0b232] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Important Decisions</span>
                  </h3>
                  <ul className="space-y-1.5 bg-[#2b2d31] p-3.5 rounded-lg border border-[#35373c]">
                    {summary.importantDecisions.map((dec, i) => (
                      <li key={i} className="text-xs text-[#dbdee1] flex items-start gap-2">
                        <span className="text-[#f0b232] font-bold">✓</span>
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Items */}
              {summary.actionItems.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#5865f2] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    <span>Action Items</span>
                  </h3>
                  <ul className="space-y-1.5 bg-[#2b2d31] p-3.5 rounded-lg border border-[#35373c]">
                    {summary.actionItems.map((act, i) => (
                      <li key={i} className="text-xs text-[#dbdee1] flex items-start gap-2">
                        <span className="w-3.5 h-3.5 rounded border border-[#5865f2] shrink-0 mt-0.5" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Open Questions */}
              {summary.openQuestions.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#dbdee1] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" />
                    <span>Open Questions</span>
                  </h3>
                  <ul className="space-y-1.5 bg-[#2b2d31] p-3.5 rounded-lg border border-[#35373c]">
                    {summary.openQuestions.map((q, i) => (
                      <li key={i} className="text-xs text-[#dbdee1] flex items-start gap-2">
                        <span className="text-[#949ba4] font-bold">?</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {summary && (
          <div className="p-4 border-t border-[#202225] bg-[#2b2d31] flex items-center justify-between">
            <span className="text-xs text-[#949ba4]">
              Generated at {new Date(summary.generatedAt).toLocaleTimeString()}
            </span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#35373c] hover:bg-[#404249] text-white text-xs font-semibold transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-[#23a559]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Summary'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
