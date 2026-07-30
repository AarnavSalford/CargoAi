import {
  Attachment,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
} from "@/components/ai-elements/attachments";
import type { AttachmentData } from "@/components/ai-elements/attachments";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
  ConversationDownload,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageBranch,
  MessageBranchContent,
  MessageBranchNext,
  MessageBranchPage,
  MessageBranchPrevious,
  MessageBranchSelector,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorLogo,
  ModelSelectorName,
  ModelSelectorTrigger,
} from "@/components/ai-elements/model-selector";
import type { PromptInputMessage } from "@/components/ai-elements/prompt-input";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { Source, Sources, SourcesContent, SourcesTrigger } from "@/components/ai-elements/sources";

import {
  CheckIcon,
  ArrowUp,
  FolderOpen,
  GitBranch,
  ChevronDown,
  Cpu,
  Copy,
  Check,
  Square,
} from "lucide-react";
import { useCallback, useMemo, useState, useRef } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { modelConfigCollection } from "@/store/modelConfig.store";
import { useModelConfigUIStore } from "@/store/modelConfig.store";
import { useModelsDevData } from "@/hooks/useModelsDevData";
import { eq, useLiveQuery } from "@tanstack/react-db";
import { SettingsSheetTrigger } from "@/components/settings-sheet";
import type { MessageType } from "@/types";
import { chatsCollection, useChatStore } from "@/store/chats.store";
import type { ModelMessage } from "ai";
import { createModel } from "@/lib/ai-providers";
import { useProjectStore } from "@/store/project.store";
import { projectCollection } from "@/store/projects.store";
import { createAgent } from "@/lib/agent";
import { listDir } from "@/lib/fs";
import { AgentToolsView } from "./tools-view";

interface DynamicModel {
  id: string;
  name: string;
  chefSlug: string;
  chef: string;
}

const suggestions = [
  "What are the latest trends in AI?",
  "How does machine learning work?",
  "Explain quantum computing",
  "Best practices for React development",
  "Tell me about TypeScript benefits",
  "How to optimize database queries?",
  "What is the difference between SQL and NoSQL?",
  "Explain cloud computing basics",
];

const AttachmentItem = ({
  attachment,
  onRemove,
}: {
  attachment: AttachmentData;
  onRemove: (id: string) => void;
}) => {
  const handleRemove = useCallback(() => {
    onRemove(attachment.id);
  }, [onRemove, attachment.id]);

  return (
    <Attachment data={attachment} onRemove={handleRemove}>
      <AttachmentPreview />
      <AttachmentRemove />
    </Attachment>
  );
};

const PromptInputAttachmentsDisplay = () => {
  const attachments = usePromptInputAttachments();

  const handleRemove = useCallback(
    (id: string) => {
      attachments.remove(id);
    },
    [attachments],
  );

  if (attachments.files.length === 0) {
    return null;
  }

  return (
    <Attachments variant="inline">
      {attachments.files.map((attachment) => (
        <AttachmentItem attachment={attachment} key={attachment.id} onRemove={handleRemove} />
      ))}
    </Attachments>
  );
};

const ModelItem = ({
  m,
  isSelected,
  onSelect,
}: {
  m: DynamicModel;
  isSelected: boolean;
  onSelect: (id: string) => void;
}) => {
  const handleSelect = useCallback(() => {
    onSelect(m.id);
  }, [onSelect, m.id]);

  return (
    <ModelSelectorItem onSelect={handleSelect} value={m.id}>
      <ModelSelectorLogo provider={m.chefSlug} />
      <ModelSelectorName>{m.name}</ModelSelectorName>
      {isSelected ? <CheckIcon className="ml-auto size-4" /> : <div className="ml-auto size-4" />}
    </ModelSelectorItem>
  );
};

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Response copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="p-1.5 rounded-lg border border-white/[0.06] bg-neutral-900/90 hover:bg-neutral-800/90 text-neutral-400 hover:text-white cursor-pointer transition-all duration-200 shadow-sm flex items-center justify-center hover:scale-105"
      title="Copy response"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-400 animate-in fade-in zoom-in duration-200" />
      ) : (
        <Copy className="h-3.5 w-3.5 transition-transform duration-200" />
      )}
    </button>
  );
};

const ChatScreen = () => {
  const { selectedModelId, setSelectedModelId: setModel } = useModelConfigUIStore();

  const selectedChatId = useChatStore((state) => state.selectedChatId);
  const { data: activeChats = [] } = useLiveQuery(
    (q) =>
      q.from({ chats: chatsCollection }).where(({ chats }) => eq(chats.id, selectedChatId ?? "")),
    [selectedChatId],
  );
  const activeChat = activeChats[0] || null;
  const messages = activeChat?.messages ?? [];

  const selectedProjectId = useProjectStore((state) => state.selectedProjectId);
  const { data: projects = [] } = useLiveQuery(
    (q) =>
      q
        .from({ projects: projectCollection })
        .where(({ projects }) => eq(projects.id, selectedProjectId ?? "")),
    [selectedProjectId],
  );
  const currentProject = projects[0] || null;

  const { data: modelConfigs } = useLiveQuery((q) => q.from({ configs: modelConfigCollection }));
  const { getModelsForProvider, getProviderName } = useModelsDevData();

  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [text, setText] = useState<string>("");
  const [status, setStatus] = useState<"submitted" | "streaming" | "ready" | "error">("ready");
  const [, setStreamingMessageId] = useState<string | null>(null);

  const resolversRef = useRef<Map<string, (approved: boolean) => void>>(new Map());

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStatus("ready");
    setStreamingMessageId(null);
  }, []);

  const handleResolveApproval = useCallback(
    (approvalId: string, approved: boolean) => {
      const resolve = resolversRef.current.get(approvalId);
      if (resolve) {
        resolve(approved);
        resolversRef.current.delete(approvalId);

        chatsCollection.update(selectedChatId, (draft) => {
          const idx = draft.messages.findIndex((m) =>
            m.tools?.some((t) => t.approvalId === approvalId),
          );
          if (idx !== -1) {
            const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
            if (msg.tools) {
              const tool = msg.tools.find((t) => t.approvalId === approvalId);
              if (tool) {
                tool.status = approved ? "input-available" : "output-error";
                if (!approved) {
                  tool.error = "User rejected execution";
                }
              }
              draft.messages[idx] = msg;
            }
          }
        });
      }
    },
    [selectedChatId],
  );

  const activeConfig = useMemo(
    () => modelConfigs.find((c) => c.isActive) ?? modelConfigs[0] ?? null,
    [modelConfigs],
  );

  const dynamicModels = useMemo(() => {
    if (!activeConfig) return [];
    return getModelsForProvider(activeConfig.providerId).map((m) => ({
      id: m.id,
      name: m.name,
      chefSlug: activeConfig.providerId,
      chef: getProviderName(activeConfig.providerId),
    }));
  }, [activeConfig, getModelsForProvider, getProviderName]);

  const model = selectedModelId ?? dynamicModels[0]?.id ?? "";

  const selectedModelData = useMemo(
    () => dynamicModels.find((m) => m.id === model),
    [model, dynamicModels],
  );

  const modelInstance = useMemo(() => {
    const activeApiKey = activeConfig?.apiKey ?? "";
    const activeProvider = activeConfig?.providerId ?? "";
    const activeModelId = selectedModelData?.id ?? "";

    if (!activeApiKey || !activeProvider || !activeModelId) {
      return null;
    }

    try {
      return createModel({
        apiKey: activeApiKey,
        provider: activeProvider,
        model: activeModelId,
      });
    } catch (error) {
      console.error("Error creating modelInstance:", error);
      return null;
    }
  }, [activeConfig, selectedModelData]);

  const streamAgentResponse = useCallback(
    async (assistantMessageId: string, userPrompt: string) => {
      if (!selectedChatId || !modelInstance || !currentProject) return;

      setStatus("streaming");
      setStreamingMessageId(assistantMessageId);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const requestApproval = async (toolName: string, params: Record<string, unknown>) => {
          const approvalId = `approve-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

          chatsCollection.update(selectedChatId, (draft) => {
            const idx = draft.messages.findIndex((m) =>
              m.versions.some((v) => v.id === assistantMessageId),
            );
            if (idx !== -1) {
              const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
              if (!msg.tools) {
                msg.tools = [];
              }
              // Check if the tool call was already yielded by the stream tool-call part
              const existing = msg.tools.find(
                (t) =>
                  t.name === toolName &&
                  Object.keys(t.parameters).every(
                    (k) => String(t.parameters[k]) === String((params as any)[k]),
                  ) &&
                  !t.approvalId,
              );

              if (existing) {
                existing.status = "awaiting-approval";
                existing.approvalId = approvalId;
              } else {
                // If not yielded yet, push it directly
                msg.tools.push({
                  name: toolName,
                  description: "",
                  status: "awaiting-approval",
                  parameters: params,
                  result: undefined,
                  error: undefined,
                  approvalId: approvalId,
                });
              }
              draft.messages[idx] = msg;
            }
          });

          return new Promise<boolean>((resolve) => {
            resolversRef.current.set(approvalId, resolve);
          });
        };

        // Fetch a summary of top-level files in the project root to give the model immediate context
        let projectFilesSummary = "";
        try {
          const files = await listDir(currentProject.directory, ".", false);
          projectFilesSummary = files
            .map((f) => `- ${f.name} (${f.is_dir ? "directory" : "file"})`)
            .join("\n");
        } catch (e) {
          console.warn("Could not list project root:", e);
        }

        const agent = createAgent(
          modelInstance,
          currentProject.directory,
          requestApproval,
          projectFilesSummary,
        );

        // Filter out the assistant message currently being generated (which is empty)
        // and also ensure we don't have duplicates or empty messages.
        const baseHistory = messages
          .filter((m) => {
            const lastVersion = m.versions[m.versions.length - 1];
            // Exclude the currently streaming assistant message
            if (m.from === "assistant" && lastVersion?.id === assistantMessageId) {
              return false;
            }
            // Exclude the current user message if it is already in messages
            if (m.from === "user" && lastVersion?.content === userPrompt) {
              return false;
            }
            return true;
          })
          .map((m) => {
            const activeVersion = m.versions[m.versions.length - 1];
            return {
              role: (m.from === "user" ? "user" : "assistant") as "user" | "assistant",
              content: activeVersion?.content ?? "",
            };
          });

        const history: ModelMessage[] = [
          ...baseHistory,
          { role: "user" as const, content: userPrompt },
        ];

        const response = await agent.stream({
          messages: history,
          abortSignal: controller.signal,
        });

        let accumulatedContent = "";
        let accumulatedReasoning = "";

        for await (const part of response.fullStream) {
          if (part.type === "text-delta") {
            accumulatedContent += part.text;
            chatsCollection.update(selectedChatId, (draft) => {
              const idx = draft.messages.findIndex((m) =>
                m.versions.some((v) => v.id === assistantMessageId),
              );
              if (idx !== -1) {
                const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
                const version = msg.versions.find((v) => v.id === assistantMessageId);
                if (version) {
                  version.content = accumulatedContent;
                  draft.messages[idx] = msg;
                }
              }
            });
          } else if (part.type === "reasoning-delta") {
            accumulatedReasoning += part.text;
            chatsCollection.update(selectedChatId, (draft) => {
              const idx = draft.messages.findIndex((m) =>
                m.versions.some((v) => v.id === assistantMessageId),
              );
              if (idx !== -1) {
                const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
                if (!msg.reasoning) {
                  msg.reasoning = { content: "", duration: 0 };
                }
                msg.reasoning.content = accumulatedReasoning;
                draft.messages[idx] = msg;
              }
            });
          } else if (part.type === "tool-call") {
            const toolCall = part;
            chatsCollection.update(selectedChatId, (draft) => {
              const idx = draft.messages.findIndex((m) =>
                m.versions.some((v) => v.id === assistantMessageId),
              );
              if (idx !== -1) {
                const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
                if (!msg.tools) {
                  msg.tools = [];
                }

                // Check if the tool call was already pushed (by requestApproval)
                const existingIndex = msg.tools.findIndex(
                  (t) =>
                    t.name === toolCall.toolName &&
                    Object.keys(t.parameters).every(
                      (k) => String(t.parameters[k]) === String((toolCall.input as any)[k]),
                    ),
                );

                if (existingIndex !== -1) {
                  // Update the existing one with toolCallId
                  msg.tools[existingIndex].toolCallId = toolCall.toolCallId;
                } else {
                  // Otherwise, push a new one
                  msg.tools.push({
                    name: toolCall.toolName,
                    description: "",
                    status: "input-available",
                    parameters: toolCall.input as Record<string, unknown>,
                    result: undefined,
                    error: undefined,
                    toolCallId: toolCall.toolCallId,
                  });
                }
                draft.messages[idx] = msg;
              }
            });
          } else if (part.type === "tool-result") {
            const toolResult = part;
            chatsCollection.update(selectedChatId, (draft) => {
              const idx = draft.messages.findIndex((m) =>
                m.versions.some((v) => v.id === assistantMessageId),
              );
              if (idx !== -1) {
                const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
                if (msg.tools) {
                  const tool = msg.tools.find((t) => t.toolCallId === toolResult.toolCallId);
                  if (tool) {
                    tool.status = "output-available";
                    tool.result =
                      typeof toolResult.output === "string"
                        ? toolResult.output
                        : JSON.stringify(toolResult.output);
                    draft.messages[idx] = msg;
                  }
                }
              }
            });
          } else if (part.type === "tool-error") {
            const toolError = part;
            chatsCollection.update(selectedChatId, (draft) => {
              const idx = draft.messages.findIndex((m) =>
                m.versions.some((v) => v.id === assistantMessageId),
              );
              if (idx !== -1) {
                const msg = JSON.parse(JSON.stringify(draft.messages[idx])) as MessageType;
                if (msg.tools) {
                  const tool = msg.tools.find((t) => t.toolCallId === toolError.toolCallId);
                  if (tool) {
                    tool.status = "output-error";
                    tool.error = String(toolError.error);
                    draft.messages[idx] = msg;
                  }
                }
              }
            });
          }
        }
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "AbortError" || error.message.includes("abort"))
        ) {
          toast.success("Generation stopped");
        } else {
          console.error("Error streaming from agent:", error);
          toast.error("Error during agent execution: " + String(error));
        }
      } finally {
        setStatus("ready");
        setStreamingMessageId(null);
        abortControllerRef.current = null;
      }
    },
    [selectedChatId, modelInstance, currentProject, messages],
  );

  const addUserMessage = useCallback(
    async (content: string) => {
      if (!selectedChatId) return;

      if (!modelInstance) {
        toast.error("No active model configuration. Please check settings.");
        return;
      }

      const userMessage: MessageType = {
        from: "user",
        key: `user-${Date.now()}`,
        versions: [
          {
            content,
            id: `user-${Date.now()}`,
          },
        ],
      };

      chatsCollection.update(selectedChatId, (draft) => {
        draft.messages.push(userMessage);
        if (draft.title === "New Chat") {
          draft.title = content.length > 28 ? content.slice(0, 25) + "..." : content;
        }
      });

      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: MessageType = {
        from: "assistant",
        key: `assistant-${Date.now()}`,
        versions: [
          {
            content: "",
            id: assistantMessageId,
          },
        ],
      };

      chatsCollection.update(selectedChatId, (draft) => {
        draft.messages.push(assistantMessage);
      });

      await streamAgentResponse(assistantMessageId, content);
    },
    [selectedChatId, modelInstance, streamAgentResponse],
  );

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      const hasText = Boolean(message.text);
      const hasAttachments = Boolean(message.files?.length);

      if (!(hasText || hasAttachments)) {
        return;
      }

      setStatus("submitted");

      if (message.files?.length) {
        toast.success("Files attached", {
          description: `${message.files.length} file(s) attached to message`,
        });
      }

      addUserMessage(message.text || "Sent with attachments");
      setText("");
    },
    [addUserMessage],
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      setStatus("submitted");
      addUserMessage(suggestion);
    },
    [addUserMessage],
  );

  const handleTextChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
  }, []);

  const handleModelSelect = useCallback(
    (modelId: string) => {
      setModel(modelId);
      setModelSelectorOpen(false);
    },
    [setModel],
  );

  const isSubmitDisabled = useMemo(
    () => status !== "streaming" && status !== "submitted" && !text.trim(),
    [text, status],
  );

  if (!activeChat) {
    return null;
  }

  return (
    <div className="relative flex size-full flex-col divide-y overflow-hidden">
      {messages.length > 0 && <ConversationDownload messages={messages} className="z-10" />}
      <Conversation>
        <ConversationContent className={messages.length === 0 ? "justify-center" : ""}>
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedChatId || "empty"}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex-grow flex flex-col gap-8 w-full"
            >
              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-xl mx-auto w-full select-none">
                  {/* Orb */}
                  <div className="relative mb-6">
                    <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-purple-500/20 rounded-full blur-xl animate-pulse" />
                    <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#131315] shadow-lg">
                      <Cpu className="h-6 w-6 text-blue-400" />
                    </div>
                  </div>

                  {/* Text */}
                  <h2 className="text-[15px] font-bold text-white tracking-tight">
                    Inspect and build your project
                  </h2>
                  <p className="text-xs text-neutral-400 mt-2 max-w-md leading-relaxed text-center">
                    Ask anything about the codebase, optimize algorithms, or configure your dev
                    environment.
                  </p>

                  {/* Suggestions Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full mt-8">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="flex flex-col text-left p-3.5 rounded-xl bg-neutral-900/40 hover:bg-neutral-800/40 border border-white/[0.04] hover:border-white/[0.08] cursor-pointer transition-all group"
                      >
                        <span className="text-[12px] font-medium text-neutral-200 group-hover:text-white transition-colors">
                          {suggestion}
                        </span>
                        <span className="text-[10px] text-neutral-500 group-hover:text-neutral-400 transition-colors mt-1">
                          Click to try this query
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map(({ versions, ...message }) => (
                  <MessageBranch defaultBranch={0} key={message.key}>
                    <MessageBranchContent>
                      {versions.map((version) => (
                        <Message from={message.from} key={`${message.key}-${version.id}`}>
                          <div>
                            {message.sources?.length && (
                              <Sources>
                                <SourcesTrigger count={message.sources.length} />
                                <SourcesContent>
                                  {message.sources.map((source) => (
                                    <Source
                                      href={source.href}
                                      key={source.href}
                                      title={source.title}
                                    />
                                  ))}
                                </SourcesContent>
                              </Sources>
                            )}
                            {message.reasoning && (
                              <Reasoning duration={message.reasoning.duration}>
                                <ReasoningTrigger />
                                <ReasoningContent>{message.reasoning.content}</ReasoningContent>
                              </Reasoning>
                            )}
                            <MessageContent>
                              <MessageResponse>{version.content}</MessageResponse>
                            </MessageContent>
                            <AgentToolsView
                              tools={message.tools}
                              onResolveApproval={handleResolveApproval}
                            />

                            {message.from === "assistant" && (
                              <div className="flex items-center mt-1.5 ml-1 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none group-hover:pointer-events-auto">
                                <CopyButton text={version.content} />
                              </div>
                            )}
                          </div>
                        </Message>
                      ))}
                    </MessageBranchContent>
                    {versions.length > 1 && (
                      <MessageBranchSelector>
                        <MessageBranchPrevious />
                        <MessageBranchPage />
                        <MessageBranchNext />
                      </MessageBranchSelector>
                    )}
                  </MessageBranch>
                ))
              )}
            </motion.div>
          </AnimatePresence>
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="grid shrink-0 gap-4 pt-4">
        <div className="w-full px-4 pb-4 select-none">
          <PromptInput
            globalDrop
            multiple
            onSubmit={handleSubmit}
            className="cargo-prompt-container"
          >
            <PromptInputHeader>
              <PromptInputAttachmentsDisplay />
            </PromptInputHeader>
            <PromptInputBody>
              <PromptInputTextarea
                onChange={handleTextChange}
                value={text}
                placeholder="Ask for follow-up changes or attach images"
              />
            </PromptInputBody>
            <PromptInputFooter className="border-t border-white/5 pt-2 flex items-center justify-between">
              <PromptInputTools className="flex items-center gap-1.5 flex-wrap">
                <PromptInputActionMenu>
                  <PromptInputActionMenuTrigger />
                  <PromptInputActionMenuContent>
                    <PromptInputActionAddAttachments />
                  </PromptInputActionMenuContent>
                </PromptInputActionMenu>

                <ModelSelector onOpenChange={setModelSelectorOpen} open={modelSelectorOpen}>
                  <ModelSelectorTrigger asChild>
                    <PromptInputButton className="cursor-pointer border border-white/5 bg-neutral-900/50 hover:bg-neutral-800">
                      {selectedModelData?.chefSlug && (
                        <ModelSelectorLogo provider={selectedModelData.chefSlug} />
                      )}
                      {selectedModelData?.name ? (
                        <ModelSelectorName>{selectedModelData.name}</ModelSelectorName>
                      ) : (
                        <ModelSelectorName>
                          {activeConfig ? "Select model" : "Configure provider"}
                        </ModelSelectorName>
                      )}
                    </PromptInputButton>
                  </ModelSelectorTrigger>
                  <ModelSelectorContent>
                    <ModelSelectorInput placeholder="Search models..." />
                    <ModelSelectorList>
                      <ModelSelectorEmpty>
                        {activeConfig ? "No models found." : "Add a provider in settings first."}
                      </ModelSelectorEmpty>
                      {activeConfig && dynamicModels.length > 0 && (
                        <ModelSelectorGroup heading={getProviderName(activeConfig.providerId)}>
                          {dynamicModels.map((m) => (
                            <ModelItem
                              isSelected={model === m.id}
                              key={m.id}
                              m={m}
                              onSelect={handleModelSelect}
                            />
                          ))}
                        </ModelSelectorGroup>
                      )}
                    </ModelSelectorList>
                  </ModelSelectorContent>
                </ModelSelector>

                <SettingsSheetTrigger />
              </PromptInputTools>

              <div className="flex items-center gap-2 shrink-0">
                <PromptInputSubmit
                  disabled={isSubmitDisabled}
                  status={status}
                  onStop={handleStop}
                  className="rounded-full bg-blue-600 hover:bg-blue-500 text-white w-7 h-7 flex items-center justify-center p-0 shrink-0 transition-colors border border-blue-500/20 cursor-pointer"
                >
                  {status === "streaming" ? (
                    <Square className="h-2.5 w-2.5 text-white fill-white animate-in zoom-in duration-200" />
                  ) : status === "submitted" ? null : (
                    <ArrowUp className="w-3.5 h-3.5" />
                  )}
                </PromptInputSubmit>
              </div>
            </PromptInputFooter>
          </PromptInput>

          <div className="flex items-center justify-between px-2 mt-2 text-[10px] text-neutral-500 select-none">
            <div className="flex items-center gap-1.5 hover:text-neutral-300 cursor-pointer transition-colors">
              <FolderOpen className="w-3 h-3 text-neutral-500" />
              <span>Local checkout</span>
            </div>
            <div className="flex items-center gap-1 hover:text-neutral-300 cursor-pointer transition-colors">
              <GitBranch className="w-3 h-3 text-neutral-500" />
              <span>main</span>
              <ChevronDown className="w-2.5 h-2.5 text-neutral-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatScreen;
