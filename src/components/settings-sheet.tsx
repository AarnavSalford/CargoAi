import { useState, useCallback, useMemo } from "react";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ModelSelectorLogo } from "@/components/ai-elements/model-selector";
import { modelConfigCollection, type ModelConfig } from "@/store/modelConfig.store";
import { useModelsDevData } from "@/hooks/useModelsDevData";
import { SUPPORTED_PROVIDERS } from "@/lib/ai-providers";
import { useLiveQuery } from "@tanstack/react-db";
import crypto from "isomorphic-webcrypto";
import { Settings, Trash2, Eye, EyeOff, Check, Plus, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";

function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `••••••••${key.slice(-4)}`;
}

interface ProviderCardProps {
  config: ModelConfig;
  providerName: string;
  onSetActive: (id: string) => void;
  onRemove: (id: string) => void;
}

function ProviderCard({ config, providerName, onSetActive, onRemove }: ProviderCardProps) {
  const [showKey, setShowKey] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
        config.isActive
          ? "border-primary/30 bg-primary/5"
          : "border-border bg-card/50 hover:bg-card",
      )}
    >
      <ModelSelectorLogo provider={config.providerId} className="size-5 shrink-0" />
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-[13px] font-medium text-foreground truncate">{providerName}</span>
        <span className="text-[11px] text-muted-foreground font-mono truncate">
          {showKey ? config.apiKey : maskKey(config.apiKey)}
        </span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => setShowKey((s) => !s)}
          title={showKey ? "Hide key" : "Show key"}
        >
          {showKey ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
        </Button>
        {!config.isActive && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onSetActive(config.id)}
            title="Set active"
          >
            <Check className="size-3" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => onRemove(config.id)}
          title="Remove"
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-3" />
        </Button>
      </div>
      {config.isActive && (
        <span className="text-[10px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-md shrink-0">
          Active
        </span>
      )}
    </motion.div>
  );
}

interface SettingsSheetProps {
  children: React.ReactNode;
}

export function SettingsSheet({ children }: SettingsSheetProps) {
  const [open, setOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [apiKey, setApiKey] = useState("");

  const { data: configs } = useLiveQuery((q) => q.from({ configs: modelConfigCollection }));

  const { getProviderName, loading, error } = useModelsDevData();

  const configuredIds = useMemo(() => new Set(configs.map((c) => c.providerId)), [configs]);

  const availableProviders = useMemo(
    () =>
      SUPPORTED_PROVIDERS.filter((id) => !configuredIds.has(id)).map((id) => ({
        id,
        name: getProviderName(id),
      })),
    [configuredIds, getProviderName],
  );

  const handleAdd = useCallback(() => {
    if (!selectedProvider || !apiKey.trim()) return;
    const isFirst = configs.length === 0;
    modelConfigCollection.insert({
      id: crypto.randomUUID(),
      providerId: selectedProvider,
      apiKey: apiKey.trim(),
      isActive: isFirst,
    });
    setSelectedProvider("");
    setApiKey("");
  }, [selectedProvider, apiKey, configs.length]);

  const handleSetActive = useCallback(
    (id: string) => {
      for (const c of configs) {
        if (c.id === id && !c.isActive) {
          modelConfigCollection.update(c.id, (draft) => {
            draft.isActive = true;
          });
        } else if (c.id !== id && c.isActive) {
          modelConfigCollection.update(c.id, (draft) => {
            draft.isActive = false;
          });
        }
      }
    },
    [configs],
  );

  const handleRemove = useCallback(
    (id: string) => {
      const config = configs.find((c) => c.id === id);
      modelConfigCollection.delete(id);
      if (config?.isActive && configs.length > 1) {
        const remaining = configs.find((c) => c.id !== id);
        if (remaining) {
          modelConfigCollection.update(remaining.id, (draft) => {
            draft.isActive = true;
          });
        }
      }
    },
    [configs],
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="flex flex-col overflow-hidden">
        <SheetHeader>
          <SheetTitle>Model Settings</SheetTitle>
          <SheetDescription>Configure AI provider API keys</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-destructive text-xs p-2 rounded-lg bg-destructive/10 border border-destructive/20">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>Failed to load models: {error}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          )}

          {configs.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground/60 font-medium px-1">
                Configured Providers
              </span>
              <AnimatePresence mode="popLayout">
                {configs.map((config) => (
                  <ProviderCard
                    key={config.id}
                    config={config}
                    providerName={getProviderName(config.providerId)}
                    onSetActive={handleSetActive}
                    onRemove={handleRemove}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          {!loading && availableProviders.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground/60 font-medium px-1">
                Add Provider
              </span>
              <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select provider…" />
                </SelectTrigger>
                <SelectContent>
                  {availableProviders.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <div className="flex items-center gap-2">
                        <ModelSelectorLogo provider={p.id} className="size-3" />
                        {p.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="password"
                placeholder="API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <Button
                variant="default"
                size="sm"
                className="w-full"
                disabled={!selectedProvider || !apiKey.trim()}
                onClick={handleAdd}
              >
                <Plus className="size-3.5" />
                Add Provider
              </Button>
            </div>
          )}

          {!loading && availableProviders.length === 0 && configs.length > 0 && (
            <p className="text-xs text-muted-foreground/50 text-center py-4">
              All supported providers configured
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function SettingsSheetTrigger() {
  return (
    <SettingsSheet>
      <Button variant="ghost" size="icon-sm" title="Model Settings">
        <Settings className="size-4" />
      </Button>
    </SettingsSheet>
  );
}
