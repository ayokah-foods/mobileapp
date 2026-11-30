let context: AudioContext | undefined;

export function prepareChatSendSound(): () => Promise<void> {
  try {
    if (!context || context.state === "closed") context = new AudioContext();
    const audio = context;
    const ready = (audio.state === "running" ? Promise.resolve() : audio.resume())
      .then(() => true)
      .catch((error: unknown) => {
        console.warn("Chat send sound is unavailable.", error);
        return false;
      });

    return async () => {
      if (!(await ready)) return;
      if (audio.state !== "running") {
        console.warn("Chat send sound is unavailable: audio is suspended.");
        return;
      }
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const start = audio.currentTime;
      tone.type = "sine";
      tone.frequency.setValueAtTime(740, start);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.08, start + 0.01);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      tone.connect(volume);
      volume.connect(audio.destination);
      tone.onended = () => {
        tone.disconnect();
        volume.disconnect();
      };
      tone.start(start);
      tone.stop(start + 0.12);
    };
  } catch (error) {
    console.warn("Chat send sound is unavailable.", error);
    return async () => {};
  }
}
