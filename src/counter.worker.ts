import { countText } from "../packages/text/src";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ id: data.id, stats: countText(data.value) });
  } catch {
    self.postMessage({ id: data.id, stats: null });
  }
};
self.postMessage("ready");
