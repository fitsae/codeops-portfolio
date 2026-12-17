import { parentPort, workerData } from 'node:worker_threads';

const ms = Number(workerData.ms);
const end = Date.now() + ms;
while (Date.now() < end) {
  // busy work, off the main thread
}
parentPort?.postMessage({ spunMs: ms });
