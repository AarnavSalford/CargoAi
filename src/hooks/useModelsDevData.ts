import { useEffect, useState } from "react";
import { SUPPORTED_PROVIDERS } from "@/lib/ai-providers";

export interface ModelsDevModel {
  id: string;
  name: string;
  family?: string;
  reasoning: boolean;
  tool_call: boolean;
  modalities?: { input?: string[]; output?: string[] };
  limit?: { context?: number; output?: number };
  cost?: { input?: number; output?: number };
}

export interface ModelsDevProvider {
  id: string;
  name: string;
  models: Record<string, ModelsDevModel>;
}

type ModelsDevData = Record<string, ModelsDevProvider>;

interface UseModelsDevResult {
  providers: ModelsDevProvider[];
  getModelsForProvider: (providerId: string) => ModelsDevModel[];
  getProviderName: (providerId: string) => string;
  loading: boolean;
  error: string | null;
}

let cachedData: ModelsDevData | null = null;

export function useModelsDevData(): UseModelsDevResult {
  const [data, setData] = useState<ModelsDevData | null>(cachedData);
  const [loading, setLoading] = useState(!cachedData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cachedData) return;

    let cancelled = false;
    fetch("https://models.dev/api.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ModelsDevData>;
      })
      .then((json) => {
        if (cancelled) return;
        cachedData = json;
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to fetch models");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const supported = SUPPORTED_PROVIDERS;

  const providers: ModelsDevProvider[] = data
    ? Object.values(data).filter((p) => supported.includes(p.id))
    : [];

  const getModelsForProvider = (providerId: string): ModelsDevModel[] => {
    if (!data) return [];
    const provider = data[providerId];
    if (!provider?.models) return [];
    return Object.values(provider.models);
  };

  const getProviderName = (providerId: string): string => {
    if (!data) return providerId;
    return data[providerId]?.name ?? providerId;
  };

  return { providers, getModelsForProvider, getProviderName, loading, error };
}
