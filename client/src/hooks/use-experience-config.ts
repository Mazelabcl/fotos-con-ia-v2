/**
 * useExperienceConfig - Generic config loader for any experience type.
 *
 * Loads configuration from the appropriate API endpoint based on experience type,
 * with fallback to defaults. Also provides background styling.
 */

import { useState, useEffect, useCallback } from 'react';

export type ExperienceType =
  | 'event'           // eventConfigurations
  | 'aidentiy'        // aidentiyConfigurations
  | 'bravecto'        // bravectoConfigurations
  | 'iris'            // Stored in eventConfigurations with specific config
  | 'action-figure'   // Stored in eventConfigurations with specific config
  | 'form-photo-video'; // formPhotoVideoConfigurations

const API_ENDPOINTS: Record<string, string> = {
  'event': '/api/event-configurations/active',
  'aidentiy': '/api/aidentiy-config',
  'bravecto': '/api/bravecto-config',
  'form-photo-video': '/api/fpv-config',
};

export interface UseExperienceConfigReturn<T> {
  config: T | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  getBackgroundStyle: () => React.CSSProperties;
}

/**
 * Load configuration for an experience.
 * @param type The experience type (determines which API to call)
 * @param defaults Default config to merge with loaded config
 * @param clientId Optional client ID for client-specific configs
 */
export function useExperienceConfig<T extends Record<string, any>>(
  type: ExperienceType,
  defaults: T,
  clientId?: string
): UseExperienceConfigReturn<T> {
  const [config, setConfig] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      let url = API_ENDPOINTS[type];
      if (!url) {
        // For types without dedicated endpoints, use defaults
        setConfig(defaults);
        return;
      }

      if (clientId) {
        url += `?client=${encodeURIComponent(clientId)}`;
      }

      const response = await fetch(url);

      if (!response.ok) {
        if (response.status === 404) {
          // No active config, use defaults
          setConfig(defaults);
          return;
        }
        throw new Error(`Failed to load config: ${response.statusText}`);
      }

      const data = await response.json();

      if (data) {
        // Merge with defaults to fill any missing fields
        const merged = { ...defaults } as any;
        for (const key of Object.keys(data)) {
          if (data[key] !== null && data[key] !== undefined) {
            merged[key] = data[key];
          }
        }
        setConfig(merged as T);
      } else {
        setConfig(defaults);
      }
    } catch (err: any) {
      console.error(`Error loading ${type} config:`, err);
      setError(err.message);
      setConfig(defaults);
    } finally {
      setIsLoading(false);
    }
  }, [type, clientId, defaults]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const getBackgroundStyle = useCallback((): React.CSSProperties => {
    const bgImage = config?.interfaceBackgroundImage;
    if (bgImage) {
      return {
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      };
    }
    return {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    };
  }, [config]);

  return {
    config,
    isLoading,
    error,
    reload: loadConfig,
    getBackgroundStyle,
  };
}
