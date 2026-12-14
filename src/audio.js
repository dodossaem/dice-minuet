/* 소리 엔진: 외부 라이브러리 없이 Web Audio API로 연주합니다. */
import { DYN_GAIN } from './music.js'

let ctx = null, master = null, comp = null;
let playing = null; // { nodes:[], timers:[], onEnd }

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.8;
    master.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const freq = m => 440 * Math.pow(2, (m - 69) / 12);

// 음색별 한 음 연주
function voice(midi, t, dur, vel, timbre, part, list) {
  const f = freq(midi);
  const out = ctx.createGain();
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  out.connect(master);
  filt.connect(out);
  const oscs = [];
  const add = (type, mult, g) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * mult;
    const gg = ctx.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(filt); oscs.push(o);
  };
  let end;
  // 낮은 음은 조금 더 크게 (귀가 낮은 음을 작게 느끼는 것 보정)
  const lowBoost = midi < 55 ? 1.35 : 1;
  const peak = vel * lowBoost * (part === 'acc' ? 0.5 : 0.42);
  const g = out.gain;
  if (timbre === 'strings') {
    add('sawtooth', 1, 0.5); add('sawtooth', 1.004, 0.35);
    filt.frequency.value = 1800;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak * 0.8, t + 0.09);
    g.setValueAtTime(peak * 0.8, t + Math.max(0.1, dur - 0.05));
    end = t + dur + 0.25;
    g.linearRampToValueAtTime(0.0001, end);
  } else if (timbre === 'musicbox') {
    add('sine', 1, 0.8); add('sine', 4, 0.12); add('sine', 2, 0.15);
    filt.frequency.value = 9000;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak * 1.1, t + 0.004);
    end = t + Math.min(2.2, 0.6 + dur * 0.8);
    g.exponentialRampToValueAtTime(0.0001, end);
  } else if (timbre === 'chip') {
    add('square', 1, 0.35);
    filt.frequency.value = 6000;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak * 0.7, t + 0.005);
    g.setValueAtTime(peak * 0.7, t + Math.max(0.02, dur * 0.85));
    end = t + dur * 0.9 + 0.02;
    g.linearRampToValueAtTime(0.0001, end);
  } else { // piano
    add('triangle', 1, 0.75); add('sine', 2, 0.18); add('sine', 3, 0.05);
    filt.frequency.setValueAtTime(Math.min(8000, f * 8), t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + 1.2);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak, t + 0.006);
    const hold = midi < 55 ? 2.6 : 1.8;
    end = t + Math.min(hold, dur + 0.6);
    g.exponentialRampToValueAtTime(peak * 0.35, t + Math.min(0.5, dur));
    g.exponentialRampToValueAtTime(0.0001, end);
  }
  oscs.forEach(o => { o.start(t); o.stop(end + 0.05); list.push(o); });
}

/* song: Music.buildSong 결과
 * opts: { onBar(bar), onEnd() }
 */
export function play(song, opts) {
  stop();
  ensure();
  opts = opts || {};
  const spb = 60 / song.bpm;
  const t0 = ctx.currentTime + 0.08;
  const vel = DYN_GAIN[song.settings.dyn] || 0.65;
  const nodes = [], timers = [];
  song.events.forEach(ev => {
    voice(ev.midi, t0 + ev.beat * spb, ev.dur * spb, vel, song.settings.timbre, ev.part, nodes);
  });
  for (let bar = 0; bar < 8; bar++) {
    timers.push(setTimeout(() => opts.onBar && opts.onBar(bar), (0.08 + bar * 3 * spb) * 1000));
  }
  const total = (0.08 + song.totalBeats * spb + 0.6) * 1000;
  // onEnd(true) = played to the end, onEnd(false) = stopped early
  timers.push(setTimeout(() => { const cb = opts.onEnd; playing = null; cb && cb(true); }, total));
  playing = { nodes, timers, onEnd: opts.onEnd };
}

export function stop() {
  if (!playing) return;
  const p = playing; playing = null;
  p.timers.forEach(clearTimeout);
  const now = ctx ? ctx.currentTime : 0;
  p.nodes.forEach(o => { try { o.stop(now + 0.02); } catch (e) {} });
  p.onEnd && p.onEnd(false);
}

// 주사위 굴림 효과음
export function click() {
  ensure();
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.05);
  g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.07);
}

export const isPlaying = () => !!playing
