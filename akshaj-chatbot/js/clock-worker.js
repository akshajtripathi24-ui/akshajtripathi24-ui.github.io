// A steady tick. Browsers slow down the timers of a page in the background, but not a worker's, so timers still ring on time.
setInterval(() => postMessage(0), 500);
