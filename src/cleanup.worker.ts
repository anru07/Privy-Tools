import {
  cleanupText,
  type TextCleanupOptions,
  type TextCleanupResult,
} from "../packages/text/src";

export interface CleanupWorkerRequest {
  id: number;
  value: string;
  options: TextCleanupOptions;
}

export interface CleanupWorkerResponse {
  id: number;
  result?: TextCleanupResult;
}

self.onmessage = ({ data }: MessageEvent<CleanupWorkerRequest>) => {
  try {
    const result = cleanupText(data.value, data.options);
    self.postMessage({ id: data.id, result } satisfies CleanupWorkerResponse);
  } catch {
    self.postMessage({ id: data.id } satisfies CleanupWorkerResponse);
  }
};

self.postMessage("ready");
