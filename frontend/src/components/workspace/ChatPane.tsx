import React, { useEffect, useRef, useState } from 'react';
import { PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import { useSscaStore } from '../../store/useSscaStore';
import { sendChatApi, uploadFilesApi } from '../../lib/api';
import { detectAutomationTrigger } from '../../lib/automationIntent';
import { ChatInputBar } from './ChatInputBar';
import { ChatMessageCard } from './ChatMessageCard';

export const ChatPane: React.FC = () => {
  const {
    sidebarOpen,
    setSidebarOpen,
    conversations,
    activeConversationId,
    highlightMessageId,
    setActiveConversation,
    artifacts,
    activeArtifactId,
    setActiveArtifact,
    setMcpModalOpen,
    setKnowledgeModalOpen,
    mcpConfig,
    voiceEnabled,
    micActive,
    setMicActive,
    volume,
    setVolume,
    setCheckingActive,
    linkedAutomationChatId,
    evokeAutomationFromChat,
    refreshWorkspace,
  } = useSscaStore();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const msgRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeConv = conversations.find((c) => c.id === activeConversationId) || null;
  const messages = activeConv?.messages || [];

  useEffect(() => {
    if (highlightMessageId && msgRefs.current[highlightMessageId]) {
      msgRefs.current[highlightMessageId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightMessageId, activeConversationId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || sending) return;
    setSending(true);
    setInput('');
    try {
      const res = await sendChatApi({
        conversation_id: activeConversationId,
        prompt,
      });
      await refreshWorkspace();
      if (res.conversation_id) setActiveConversation(res.conversation_id);
      if (res.artifact?.id) setActiveArtifact(res.artifact.id);

      const isLinked = !linkedAutomationChatId || linkedAutomationChatId === res.conversation_id;
      const trigger = detectAutomationTrigger(prompt);
      if (isLinked && trigger) {
        const detected = trigger.matchedTools;
        evokeAutomationFromChat({
          action: 'Agent Tool Execution Triggered from Chat',
          detail: detected.length
            ? `Synced agent tools (${detected.join(', ')}) from chat prompt.`
            : 'MRV and Carbon Tax agent pipeline synchronized.',
          addToolIds: detected,
        });
      }

      if (voiceEnabled && 'speechSynthesis' in window && res.assistant_message?.content) {
        const u = new SpeechSynthesisUtterance(res.assistant_message.content.slice(0, 320));
        u.volume = volume;
        window.speechSynthesis.speak(u);
      }
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = '';

    const hasReport = files.some((f) => /\.(pdf|docx?|PDF|DOCX?)$/.test(f.name));
    setCheckingActive(true);
    try {
      const res = await uploadFilesApi(files, hasReport);
      await refreshWorkspace();

      const uploaded = res.document;
      const isLinked = !linkedAutomationChatId || linkedAutomationChatId === activeConversationId;
      if (isLinked && uploaded) {
        evokeAutomationFromChat({
          action: `Ingested ${uploaded.file_name} via Chat`,
          detail: `MindSpore classified as "${uploaded.category.replace(/_/g, ' ')}" (${Math.round((uploaded.mindspore_confidence || 0.9) * 100)}% confidence), added ${Math.round((res.added_tco2e || 0) * 100) / 100} tCO2e.`,
          docId: uploaded.id,
          filesProcessed: 1,
          tco2eAdded: Math.round((res.added_tco2e || 0) * 100) / 100,
          anomaliesFound: (uploaded.anomalies || []).length,
        });
      }
    } finally {
      setTimeout(() => setCheckingActive(false), 600);
    }
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-glossy-bg relative flex h-full flex-1 flex-col overflow-hidden">
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          title="Open sidebar"
          className="absolute left-3 top-3 z-20 rounded-lg bg-[#0E1A1F] p-1.5 text-slate-400 transition hover:bg-[#14242B] hover:text-white"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      )}

      {!activeArtifactId && artifacts.length > 0 && (
        <button
          onClick={() => setActiveArtifact(artifacts[0].id)}
          title="Open preview panel"
          className="absolute right-3 top-3 z-20 rounded-lg border border-[#1D323B] bg-[#0E1A1F] p-1.5 text-slate-300 transition hover:border-[#C8F904] hover:text-[#C8F904]"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      )}

      {isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
          <div className="mb-8 text-center">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-white">
              What are we auditing today?
            </h1>
          </div>

          <div className="w-full max-w-[740px]">
            <ChatInputBar
              input={input}
              onInputChange={setInput}
              sending={sending}
              mcpConnected={mcpConfig.connected}
              micActive={micActive}
              volume={volume}
              showQuickChips
              onSubmit={handleSend}
              onQuickPrompt={(p) => setInput(p)}
              onUpload={handleFileUpload}
              onOpenKnowledge={() => setKnowledgeModalOpen(true)}
              onToggleMic={() => setMicActive(!micActive)}
              onToggleVolume={() => setVolume(volume > 0 ? 0 : 0.8)}
              onOpenMcp={() => setMcpModalOpen(true)}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="mx-auto max-w-[740px] space-y-6">
              {messages.map((m) => (
                <div key={m.id} ref={(el) => { msgRefs.current[m.id] = el; }}>
                  <ChatMessageCard
                    message={m}
                    highlighted={highlightMessageId === m.id}
                    onOpenArtifact={(id) => setActiveArtifact(id)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="px-6 pb-5 pt-2">
            <div className="mx-auto max-w-[740px]">
              <ChatInputBar
                input={input}
                onInputChange={setInput}
                sending={sending}
                mcpConnected={mcpConfig.connected}
                micActive={micActive}
                volume={volume}
                showQuickChips
                onSubmit={handleSend}
                onQuickPrompt={(p) => setInput(p)}
                onUpload={handleFileUpload}
                onOpenKnowledge={() => setKnowledgeModalOpen(true)}
                onToggleMic={() => setMicActive(!micActive)}
                onToggleVolume={() => setVolume(volume > 0 ? 0 : 0.8)}
                onOpenMcp={() => setMcpModalOpen(true)}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
