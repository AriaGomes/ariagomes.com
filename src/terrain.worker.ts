import { sculpt, type GridData } from "./terrain";
self.onmessage = ({ data }: MessageEvent<GridData>) => {
  const result = sculpt(data);
  const buffers = result.rocks.flatMap(({ body, fragment }) => [
    body.points.buffer,
    body.colors.buffer,
    fragment.points.buffer,
    fragment.colors.buffer,
  ]);
  self.postMessage(result, { transfer: [result.land.buffer, ...buffers] });
};
