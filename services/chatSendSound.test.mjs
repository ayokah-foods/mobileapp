import assert from "node:assert/strict";
import test from "node:test";

const events = [];
class FakeAudioContext {
  state = "suspended";
  currentTime = 1;
  destination = {};
  resume() {
    events.push("resume");
    this.state = "running";
    return Promise.resolve();
  }
  createOscillator() {
    events.push("create");
    return {
      frequency: { setValueAtTime() {} },
      connect() {},
      disconnect() {},
      start() { events.push("start"); },
      stop() { events.push("stop"); },
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {},
      disconnect() {},
    };
  }
}
globalThis.AudioContext = FakeAudioContext;
const { prepareChatSendSound } = await import("./chatSendSound.ts");

test("prepares on user action but plays only when requested", async () => {
  const play = prepareChatSendSound();
  assert.deepEqual(events, ["resume"]);
  await play();
  assert.deepEqual(events, ["resume", "create", "start", "stop"]);
});
