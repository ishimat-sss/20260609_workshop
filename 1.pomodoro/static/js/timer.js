// Timer core (簡易雛形)
class Timer {
  constructor({ durationSec = 25 * 60, timeProvider = () => Date.now(), scheduler = null, onTick = null, onEnd = null } = {}) {
    this.durationSec = durationSec;
    this.timeProvider = timeProvider;
    this.onTick = onTick;
    this.onEnd = onEnd;

    this._running = false;
    this._startTs = null;
    this._pausedAt = null;
    this._remainingSec = durationSec;

    this._intervalId = null;
    this._scheduler = scheduler || ((fn) => setInterval(fn, 250));
  }

  start() {
    if (this._running) return;
    const now = this.timeProvider();
    this._running = true;
    if (this._pausedAt) {
      // resume
      const pausedDuration = now - this._pausedAt;
      this._startTs += pausedDuration;
      this._pausedAt = null;
    } else {
      this._startTs = now;
    }

    this._tick();
    this._intervalId = this._scheduler(() => this._tick());
  }

  pause() {
    if (!this._running) return;
    this._running = false;
    this._pausedAt = this.timeProvider();
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  }

  reset() {
    this._running = false;
    this._startTs = null;
    this._pausedAt = null;
    this._remainingSec = this.durationSec;
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
    this._notifyTick();
  }

  _tick() {
    if (!this._startTs) return;
    const now = this.timeProvider();
    const elapsedMs = now - this._startTs;
    const elapsedSec = Math.floor(elapsedMs / 1000);
    const remaining = Math.max(0, this.durationSec - elapsedSec);
    this._remainingSec = remaining;
    this._notifyTick();
    if (remaining <= 0) {
      this._finish();
    }
  }

  _notifyTick() {
    if (this.onTick) this.onTick(this._remainingSec);
  }

  _finish() {
    this.pause();
    if (this.onEnd) this.onEnd();
  }

  getRemaining() {
    return this._remainingSec;
  }
}

// DOM wiring (簡易)
document.addEventListener('DOMContentLoaded', () => {
  const startBtn = document.getElementById('startBtn');
  const resetBtn = document.getElementById('resetBtn');
  const timeDisplay = document.querySelector('.time-display');

  const timer = new Timer({ durationSec: 25 * 60, onTick: (rem) => {
    const m = String(Math.floor(rem / 60)).padStart(2, '0');
    const s = String(rem % 60).padStart(2, '0');
    timeDisplay.textContent = `${m}:${s}`;
  }, onEnd: () => {
    timeDisplay.textContent = '00:00';
    alert('セッションが終了しました');
  }});

  startBtn.addEventListener('click', () => {
    if (timer._running) {
      timer.pause();
      startBtn.textContent = '開始';
    } else {
      timer.start();
      startBtn.textContent = '一時停止';
    }
  });

  resetBtn.addEventListener('click', () => {
    timer.reset();
    startBtn.textContent = '開始';
  });
});

// Expose for tests
if (typeof module !== 'undefined') module.exports = { Timer };
