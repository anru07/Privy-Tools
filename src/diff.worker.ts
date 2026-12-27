import {
  diffLines,
  type LineDiffOptions,
  type LineDiffResult,
} from "../packages/text/src";

export interface DiffWorkerRequest {
  id: number;
  original: string;
  modified: string;
  options: LineDiffOptions;
}

export interface DiffWorkerResponse {
  id: number;
  result?: LineDiffResult;
}

self.onmessage = ({ data }: MessageEvent<DiffWorkerRequest>) => {
  try {
    const result = diffLines(data.original, data.modified, data.options);
    self.postMessage({ id: data.id, result } satisfies DiffWorkerResponse);
  } catch {
    self.postMessage({ id: data.id } satisfies DiffWorkerResponse);
  }
};

self.postMessage("ready");
