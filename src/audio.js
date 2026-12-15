/* 소리 엔진: 외부 라이브러리 없이 Web Audio API로 연주합니다.
 * 음색(합성): 피아노·글로켄슈필·실로폰·마림바·오르골·플루트·클라리넷·트럼펫·바이올린·하프·오르간·현악 합주 (+ 예전 기록의 첼로·8비트)
 * 선율과 반주는 악기를 따로 정할 수 있음(timbre / accTimbre). 아티큘레이션, 점점 세게/여리게, 트레몰로, 울림(ConvolverNode 잔향)
 */
import { DYN_GAIN, FINAL_TAIL } from './music.js'

let ctx = null, master = null, comp = null;
let conv = null, wet = null; // 울림: master → conv → wet → comp
let playing = null; // { nodes:[], timers:[], onEnd }

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    // 마지막 단계의 리미터: ff·점점 세게·울림이 겹쳐도 스피커에서 소리가 깨지지 않게 꼭대기를 누름
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -4; limit.knee.value = 0; limit.ratio.value = 20;
    limit.attack.value = 0.001; limit.release.value = 0.12;
    const out = ctx.createGain(); out.gain.value = 0.92;
    master = ctx.createGain(); master.gain.value = 0.8;
    master.connect(comp); comp.connect(limit); limit.connect(out); out.connect(ctx.destination);
    if (ctx.createConvolver && ctx.createBuffer) {
      conv = ctx.createConvolver();
      wet = ctx.createGain(); wet.gain.value = 0;
      master.connect(conv); conv.connect(wet); wet.connect(comp);
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const freq = m => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- 울림 (잔향) ---------- */
// 잔향 길이(초), 줄어드는 빠르기, 섞는 양, 첫 반사까지의 시간
const REVERB = {
  room: { len: 0.8, decay: 3.2, wet: 0.28, pre: 0.005 },
  hall: { len: 2.8, decay: 2.4, wet: 0.42, pre: 0.02 },
  cave: { len: 5.0, decay: 1.6, wet: 0.62, pre: 0.06 },
};
const irCache = {};
// 잡음이 점점 작아지는 '방의 메아리'를 직접 만들어 씀 (외부 파일 없음)
function impulse(type) {
  if (irCache[type]) return irCache[type];
  const r = REVERB[type], sr = ctx.sampleRate || 44100;
  const n = Math.floor(sr * r.len), pre = Math.floor(sr * r.pre);
  const buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = pre; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i - pre) / (n - pre), r.decay);
  }
  return (irCache[type] = buf);
}
function setReverb(type) {
  if (!conv) return 0;
  const r = REVERB[type];
  const now = ctx.currentTime;
  wet.gain.cancelScheduledValues(now);
  if (!r) { wet.gain.setValueAtTime(0, now); return 0; }
  const ir = impulse(type);
  if (conv.buffer !== ir) conv.buffer = ir;
  wet.gain.setValueAtTime(r.wet, now);
  return r.len;
}

/* ---------- 음 하나 ---------- */
/* o: { vel, timbre, part, list, tail, art, trem, crisp, accent }
 *  tail: 마지막 음이 자연스럽게 사라지도록 더 울리는 시간(초)
 *  art: 'staccato' 짧게 끊기 / 'legato' 부드럽게 잇기 (마지막 음과 트레몰로에는 쓰지 않음)
 */
function voice(midi, t, dur, o) {
  const { timbre, part, list } = o;
  const tail = o.tail || 0;
  const f = freq(midi);
  const art = o.tail || o.trem ? 'normal' : o.art;
  // 소리 내는 길이: 스타카토·행진곡 반주는 짧게, 레가토는 다음 음과 살짝 겹치게
  let sound = dur;
  if (art === 'staccato' || o.crisp) sound = Math.max(0.07, Math.min(dur * 0.45, 0.26));
  else if (art === 'legato') sound = dur * 1.12;

  const out = ctx.createGain(); // 음색의 소리 모양
  const shape = ctx.createGain(); // 아티큘레이션·트레몰로
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.connect(out); out.connect(shape); shape.connect(master);
  const oscs = [];
  const add = (type, mult, g) => {
    const os = ctx.createOscillator(); os.type = type; os.frequency.value = f * mult;
    const gg = ctx.createGain(); gg.gain.value = g; os.connect(gg); gg.connect(filt); oscs.push(os);
    return os;
  };
  // 느린 떨림(비브라토·트레몰로)용 저주파 발진기
  const lfo = (rate, depth, params) => {
    const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = rate;
    const gg = ctx.createGain(); gg.gain.value = depth; os.connect(gg);
    params.forEach(p => gg.connect(p)); oscs.push(os);
  };
  // 낮은 음은 조금 더 크게 (귀가 낮은 음을 작게 느끼는 것 보정)
  const lowBoost = midi < 55 ? 1.35 : 1;
  const peak = o.vel * lowBoost * (part === 'acc' ? 0.5 : 0.42) * (o.accent ? 1.25 : 1);
  const g = out.gain;
  const atk = art === 'legato' ? 0.03 : 0; // 레가토는 시작을 부드럽게
  let end;
  // 이어지는 소리(현악기·바이올린·플루트·클라리넷·트럼펫·오르간·첼로·8비트): 소리 내는 길이만큼 유지한 뒤 놓음
  const sustained = (level, attack, release) => {
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(level, t + attack + atk);
    g.setValueAtTime(level, t + Math.max(attack + atk + 0.01, sound - 0.04));
    end = t + sound + release + tail;
    g.linearRampToValueAtTime(0.0001, end);
  };
  // 튕기거나 치는 소리(피아노·글로켄슈필·실로폰·오르골·하프·마림바): 저절로 사라짐
  const struck = (level, ring) => {
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(level, t + 0.004 + atk);
    end = t + ring + tail;
    g.exponentialRampToValueAtTime(0.0001, end);
  };

  if (timbre === 'violin') {
    const a = add('sawtooth', 1, 0.5), b = add('sawtooth', 1.002, 0.25);
    filt.frequency.value = 3200; filt.Q.value = 0.8;
    lfo(5.6, f * 0.007, [a.frequency, b.frequency]);
    sustained(peak * 0.8, 0.07, 0.2);
  } else if (timbre === 'clarinet') {
    // 홀수 배음이 많은 소리: 사각파를 부드럽게 깎음
    const a = add('square', 1, 0.42);
    add('sine', 1, 0.3);
    filt.frequency.value = 2200;
    lfo(4.8, f * 0.003, [a.frequency]);
    sustained(peak * 0.85, 0.05, 0.12);
  } else if (timbre === 'trumpet') {
    // 금관: 소리가 시작될 때 밝아졌다가 조금 가라앉음
    add('sawtooth', 1, 0.55); add('sawtooth', 2, 0.12);
    filt.Q.value = 1.5;
    filt.frequency.setValueAtTime(600, t);
    filt.frequency.linearRampToValueAtTime(Math.min(6000, f * 9), t + 0.05);
    filt.frequency.linearRampToValueAtTime(Math.min(4000, f * 6), t + 0.25);
    sustained(peak * 0.75, 0.035, 0.1);
  } else if (timbre === 'organ') {
    // 파이프 오르간: 여러 배음을 겹친 소리, 누르는 동안 그대로 유지
    add('sine', 1, 0.5); add('sine', 2, 0.3); add('sine', 3, 0.14); add('sine', 4, 0.1); add('sine', 0.5, 0.18);
    filt.frequency.value = 6000;
    sustained(peak * 0.75, 0.015, 0.08);
  } else if (timbre === 'glock') {
    // 글로켄슈필: 맑은 쇳소리, 오래 울림
    add('sine', 1, 0.7); add('sine', 2.76, 0.22); add('sine', 5.4, 0.08);
    filt.frequency.value = 12000;
    struck(peak * 1.0, Math.min(2.4, 1.2 + sound * 0.5));
  } else if (timbre === 'xylo') {
    // 실로폰: 나무 막대, 짧고 또렷하게
    add('sine', 1, 0.8); add('sine', 3, 0.25); add('sine', 6.2, 0.06);
    filt.frequency.value = 9000;
    struck(peak * 1.15, midi < 60 ? 0.45 : 0.3);
  } else if (timbre === 'strings') {
    add('sawtooth', 1, 0.5); add('sawtooth', 1.004, 0.35);
    filt.frequency.value = 1800;
    sustained(peak * 0.8, 0.09, 0.25);
  } else if (timbre === 'cello') {
    const a = add('sawtooth', 1, 0.55), b = add('sawtooth', 1.003, 0.3);
    add('sine', 0.5, 0.25);
    filt.frequency.value = 950; filt.Q.value = 1.2;
    lfo(5, f * 0.005, [a.frequency, b.frequency]);
    sustained(peak * 0.95, 0.12, 0.3);
  } else if (timbre === 'flute') {
    const a = add('sine', 1, 0.85);
    add('triangle', 2, 0.06);
    filt.frequency.value = 5000;
    lfo(5.2, f * 0.006, [a.frequency]);
    sustained(peak * 0.9, 0.07, 0.12);
  } else if (timbre === 'chip') {
    add('square', 1, 0.35);
    filt.frequency.value = 6000;
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak * 0.7, t + 0.005);
    g.setValueAtTime(peak * 0.7, t + Math.max(0.02, sound * 0.85));
    end = tail ? t + sound + tail * 0.6 : t + sound * 0.9 + 0.02;
    g.linearRampToValueAtTime(0.0001, end);
  } else if (timbre === 'musicbox') {
    add('sine', 1, 0.8); add('sine', 4, 0.12); add('sine', 2, 0.15);
    filt.frequency.value = 9000;
    struck(peak * 1.1, Math.min(2.2, 0.6 + sound * 0.8));
  } else if (timbre === 'harp') {
    add('triangle', 1, 0.7); add('sine', 2, 0.2); add('sine', 3, 0.06);
    filt.frequency.setValueAtTime(Math.min(9000, f * 10), t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(500, f * 2.5), t + 0.4);
    struck(peak * 1.05, (midi < 55 ? 2.4 : 1.7) * (art === 'staccato' ? 0.35 : 1));
  } else if (timbre === 'marimba') {
    add('sine', 1, 0.9); add('sine', 3.93, 0.1); add('sine', 10, 0.02);
    filt.frequency.value = 7000;
    struck(peak * 1.15, midi < 55 ? 0.9 : 0.55);
  } else { // piano
    add('triangle', 1, 0.75); add('sine', 2, 0.18); add('sine', 3, 0.05);
    filt.frequency.setValueAtTime(Math.min(8000, f * 8), t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + 1.2);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak, t + 0.006 + atk);
    const hold = midi < 55 ? 2.6 : 1.8;
    end = tail ? t + sound + 0.6 + tail : t + Math.min(hold, sound + 0.6);
    g.exponentialRampToValueAtTime(peak * 0.35, t + Math.min(0.5, sound));
    g.exponentialRampToValueAtTime(0.0001, end);
  }

  const sg = shape.gain;
  if (o.trem) {
    // 트레몰로: 소리 크기를 1초에 약 9번 떨게 함
    sg.setValueAtTime(0.55, t);
    lfo(9, 0.42, [sg]);
  } else if (art === 'staccato' || o.crisp) {
    // 짧게 끊기: 정한 길이에서 빠르게 줄임 (튕기는 음색은 원래 울림을 자름)
    const cut = t + sound;
    sg.setValueAtTime(1, t);
    sg.setValueAtTime(1, cut);
    sg.linearRampToValueAtTime(0.0001, cut + 0.06);
    end = Math.min(end, cut + 0.07);
  }
  oscs.forEach(os => { os.start(t); os.stop(end + 0.05); list.push(os); });
}

/* song: buildSong 결과
 * opts: { onBar(bar), onEnd(full) }
 */
export function play(song, opts) {
  stop();
  ensure();
  opts = opts || {};
  const s = song.settings || {};
  const spb = 60 / song.bpm;
  const t0 = ctx.currentTime + 0.08;
  // 셈여림: 점점 크게(p→f) / 점점 작게(f→p)는 곡의 처음부터 끝까지 고르게 바뀜
  const span = Math.max(1, (song.totalBeats || 24) - 3);
  const DYN_ORDER = ['pp', 'p', 'mf', 'f', 'ff'];
  const velAt = (beat) => {
    const k = Math.min(1, beat / span);
    if (s.dyn === 'cresc') return DYN_GAIN.p + (DYN_GAIN.f - DYN_GAIN.p) * k; // 예전 기록
    if (s.dyn === 'decresc') return DYN_GAIN.f + (DYN_GAIN.p - DYN_GAIN.f) * k;
    // 셈여림 변화: 정한 셈여림에서 두 단계 세게(cresc.) 또는 두 단계 여리게(dim.)까지 고르게
    const i = DYN_ORDER.indexOf(s.dyn), from = DYN_GAIN[s.dyn] || 0.65;
    if (i < 0 || !s.dynChange || s.dynChange === 'none') return from;
    const to = DYN_GAIN[DYN_ORDER[Math.max(0, Math.min(4, i + (s.dynChange === 'cresc' ? 2 : -2)))]];
    return from + (to - from) * k;
  };
  setReverb(s.rev);
  const nodes = [], timers = [];
  song.events.forEach(ev => {
    voice(ev.midi, t0 + ev.beat * spb, ev.dur * spb, {
      vel: velAt(ev.beat), timbre: ev.part === 'acc' ? s.accTimbre || s.timbre : s.timbre, part: ev.part, list: nodes,
      tail: ev.final ? FINAL_TAIL : 0, art: s.art, trem: ev.trem, crisp: ev.crisp, accent: ev.accent,
    });
  });
  for (let bar = 0; bar < 8; bar++) {
    timers.push(setTimeout(() => opts.onBar && opts.onBar(bar), (0.08 + bar * 3 * spb) * 1000));
  }
  // 마지막 음이 사라질 때까지 기다린 뒤 끝난 것으로 봄 ('끝까지 듣기' 포함). 잔향은 그 뒤에도 자연스럽게 남음
  const tail = song.events.some((ev) => ev.final) ? FINAL_TAIL : 0;
  const total = (0.08 + song.totalBeats * spb + 0.6 + tail) * 1000;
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
  // 멈추면 남은 잔향도 바로 줄임
  if (wet) { wet.gain.cancelScheduledValues(now); wet.gain.setValueAtTime(wet.gain.value, now); wet.gain.linearRampToValueAtTime(0, now + 0.15); }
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
