import {
  inspectMetadata,
  stripMetadata,
  type MetadataInspectionResult,
  type StripMetadataResult,
} from "../packages/metadata/src";

export type MetadataWorkerRequest =
  | { id: number; action: "inspect"; bytes: Uint8Array }
  | {
      id: number;
      action: "strip";
      bytes: Uint8Array;
      keepColorProfile: boolean;
    };

export type MetadataWorkerResponse =
  | { id: number; action: "inspect"; result: MetadataInspectionResult }
  | { id: number; action: "strip"; result: StripMetadataResult };

self.onmessage = ({ data }: MessageEvent<MetadataWorkerRequest>) => {
  if (data.action === "inspect") {
    const result = inspectMetadata(data.bytes);
    self.postMessage({
      id: data.id,
      action: "inspect",
      result,
    } satisfies MetadataWorkerResponse);
    return;
  }
  const result = stripMetadata(data.bytes, {
    keepColorProfile: data.keepColorProfile,
  });
  self.postMessage({
    id: data.id,
    action: "strip",
    result,
  } satisfies MetadataWorkerResponse);
};

self.postMessage("ready");
