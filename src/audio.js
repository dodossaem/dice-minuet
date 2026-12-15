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

/* ---------- 치는·튕기는 악기: 음마다 소리를 미리 계산해 둠 ----------
 * 실제 막대·줄처럼 배음마다 사라지는 빠르기가 다르고(높은 배음이 먼저 사라짐),
 * 처음에 채로 치는 짧은 '탁' 소리가 들어감. 하프는 줄 튕김 방식(Karplus-Strong)으로 만듦.
 * [배음 비율, 크기, 사라지는 시간(초)] */
const MODAL = {
  glock:    { oct: 2, click: 0.25, cut: 9000, parts: [[1, 1, 2.4], [2.76, 0.3, 0.7], [5.4, 0.12, 0.25], [8.93, 0.05, 0.1]] },
  xylo:     { oct: 2, click: 0.45, cut: 7000, parts: [[1, 1, 0.42], [3, 0.35, 0.14], [6.0, 0.1, 0.05], [9.7, 0.04, 0.03]] },
  marimba:  { oct: 1, click: 0.12, cut: 3500, parts: [[1, 1, 0.95], [4, 0.22, 0.18], [9.2, 0.04, 0.05]] },
  musicbox: { oct: 2, click: 0.2, cut: 10000, parts: [[1, 1, 1.9], [2, 0.08, 0.9], [4.1, 0.18, 0.35], [10.2, 0.06, 0.08]] },
};
const pcmCache = {};
function rendered(timbre, midi) {
  const key = timbre + midi;
  if (pcmCache[key]) return pcmCache[key];
  const sr = ctx.sampleRate || 44100;
  let buf;
  if (timbre === 'harp') {
    // 줄 튕김: 잡음 한 묶음을 줄 길이만큼 돌리며 조금씩 부드럽게 → 하프·기타 같은 소리
    const f = freq(midi), len = Math.floor(sr * (midi < 55 ? 2.6 : 1.9));
    buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0), N = Math.max(2, Math.round(sr / f));
    const ring = new Float32Array(N);
    let prev = 0;
    for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; prev = prev * 0.55 + r * 0.45; ring[i] = prev; } // 손가락으로 뜯은 부드러운 시작
    const loss = Math.pow(0.001, 1 / (f * (midi < 55 ? 2.4 : 1.7))); // 약 2초에 걸쳐 사라짐
    let p = 0;
    for (let i = 0; i < len; i++) {
      const a = ring[p], b = ring[(p + 1) % N];
      d[i] = a;
      ring[p] = (a + b) * 0.5 * loss;
      p = (p + 1) % N;
    }
  } else {
    const m = MODAL[timbre], f = freq(midi) * m.oct;
    const longest = Math.max(...m.parts.map(x => x[2]));
    const len = Math.floor(sr * Math.min(3.2, longest * 3.2));
    buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    m.parts.forEach(([ratio, amp, dec]) => {
      const fr = f * ratio;
      if (fr > sr * 0.45) return;
      const w = 2 * Math.PI * fr / sr, k = Math.exp(-1 / (dec * sr / 3)); // dec초 동안 약 1/20로 줄어듦
      let e = amp;
      for (let i = 0; i < len; i++) { d[i] += Math.sin(w * i) * e; e *= k; }
    });
    // 채로 치는 순간의 짧은 '탁' 소리 (5~8ms)
    const cl = Math.floor(sr * 0.007);
    let lp = 0;
    const a = Math.min(0.95, m.cut / sr * 2 * Math.PI);
    for (let i = 0; i < cl; i++) { lp += a * ((Math.random() * 2 - 1) - lp); d[i] += lp * m.click * (1 - i / cl); }
    // 막 친 순간의 날카로운 시작을 아주 살짝 부드럽게
    const att = Math.floor(sr * 0.0015);
    for (let i = 0; i < att; i++) d[i] *= i / att;
  }
  // 크기를 맞춤
  const d = buf.getChannelData(0);
  let mx = 0;
  for (let i = 0; i < d.length; i++) mx = Math.max(mx, Math.abs(d[i]));
  if (mx > 0) for (let i = 0; i < d.length; i++) d[i] /= mx;
  return (pcmCache[key] = buf);
}

/* 이어지는 악기의 배음 구성 (PeriodicWave): 배음 1,2,3...의 크기 */
const SPECTRA = {
  // 파이프 오르간: 8'·4'·2⅔'·2' 스톱을 함께 당긴 소리
  organ:   [1, 0.7, 0.32, 0.42, 0.06, 0.18, 0.02, 0.12],
  // 트럼펫: 배음이 많고 밝은 금관
  trumpet: [1, 0.9, 0.78, 0.62, 0.5, 0.4, 0.3, 0.22, 0.15, 0.1, 0.07, 0.05],
  // 바이올린: 톱니 모양에 가깝고, 3~5배음이 조금 강함(몸통 울림)
  violin:  [1, 0.55, 0.62, 0.5, 0.42, 0.22, 0.2, 0.14, 0.12, 0.08, 0.07, 0.05, 0.04, 0.03],
};
const waveCache = {};
function wave(name) {
  if (waveCache[name]) return waveCache[name];
  const h = SPECTRA[name], re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1);
  h.forEach((a, i) => { im[i + 1] = a; });
  return (waveCache[name] = ctx.createPeriodicWave(re, im));
}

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

  // 주기 파형(PeriodicWave)으로 소리를 내는 발진기
  const addWave = (name, mult, gain) => {
    const os = ctx.createOscillator(); os.setPeriodicWave(wave(name)); os.frequency.value = f * mult;
    const gg = ctx.createGain(); gg.gain.value = gain; os.connect(gg); gg.connect(filt); oscs.push(os);
    return os;
  };
  // 시작하고 조금 뒤에 생기는 비브라토 (현악기·관악기 연주자처럼)
  const vibrato = (rate, cents, delay, params) => {
    const os = ctx.createOscillator(); os.type = 'sine'; os.frequency.value = rate;
    const gg = ctx.createGain(); const depth = f * (Math.pow(2, cents / 1200) - 1);
    gg.gain.setValueAtTime(0, t); gg.gain.setValueAtTime(0, t + delay); gg.gain.linearRampToValueAtTime(depth, t + delay + 0.25);
    os.connect(gg); params.forEach(p => gg.connect(p)); oscs.push(os);
  };
  // 미리 계산한 소리(치는·튕기는 악기)
  const pcm = (level) => {
    const src = ctx.createBufferSource(); src.buffer = rendered(timbre, midi);
    src.connect(filt); oscs.push(src);
    filt.frequency.value = 18000;
    g.setValueAtTime(level, t);
    const natural = t + src.buffer.duration;
    // 마지막 음은 끝까지, 다른 음은 다음 음들과 섞여 탁해지지 않게 적당히 자름
    const keep = tail ? natural : Math.min(natural, t + Math.max(sound + 0.5, 0.6));
    g.setValueAtTime(level, Math.max(t + 0.01, keep - 0.12));
    g.linearRampToValueAtTime(0.0001, keep);
    end = keep;
  };

  if (timbre === 'violin') {
    // 바이올린: 활로 긋는 부드러운 시작 + 늦게 들어오는 비브라토 + 몸통 울림(가운데 음역 강조)
    const a = addWave('violin', 1, 0.55), b = addWave('violin', 1.0015, 0.2);
    filt.frequency.value = 5200; filt.Q.value = 0.5;
    const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 2800; body.gain.value = 4; body.Q.value = 1;
    filt.disconnect(); filt.connect(body); body.connect(out);
    vibrato(5.8, 14, 0.12, [a.frequency, b.frequency]);
    sustained(peak * 0.85, 0.09, 0.18);
  } else if (timbre === 'clarinet') {
    // 홀수 배음이 많은 소리: 사각파를 부드럽게 깎음
    const a = add('square', 1, 0.42);
    add('sine', 1, 0.3);
    filt.frequency.value = 2200;
    lfo(4.8, f * 0.003, [a.frequency]);
    sustained(peak * 0.85, 0.05, 0.12);
  } else if (timbre === 'trumpet') {
    // 트럼펫: 숨을 불어 넣는 순간 음이 살짝 아래에서 올라오고, 소리가 확 밝아졌다가 조금 가라앉음
    const a = addWave('trumpet', 1, 0.6);
    a.frequency.setValueAtTime(f * 0.985, t); a.frequency.linearRampToValueAtTime(f, t + 0.04);
    filt.Q.value = 0.9;
    filt.frequency.setValueAtTime(Math.min(1500, f * 3), t);
    filt.frequency.linearRampToValueAtTime(Math.min(7000, f * 12), t + 0.04);
    filt.frequency.linearRampToValueAtTime(Math.min(4500, f * 8), t + 0.3);
    vibrato(5.2, 8, 0.25, [a.frequency]);
    sustained(peak * 0.7, 0.03, 0.08);
  } else if (timbre === 'organ') {
    // 파이프 오르간: 여러 스톱을 겹친 소리, 누르는 동안 크기가 그대로이고 살짝 겹쳐 울림
    addWave('organ', 1, 0.5); addWave('organ', 1.0012, 0.22);
    filt.frequency.value = 7000;
    // 파이프에 바람이 들어가는 짧은 '쉬익'(chiff): 시작할 때만 높은 배음이 잠깐 보임
    const ch = add('sine', 3, 0); ch.disconnect();
    const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, t); cg.gain.linearRampToValueAtTime(0.12, t + 0.015); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    ch.connect(cg); cg.connect(filt);
    sustained(peak * 0.7, 0.03, 0.07);
  } else if (timbre === 'glock' || timbre === 'xylo' || timbre === 'marimba' || timbre === 'musicbox' || timbre === 'harp') {
    // 글로켄슈필(쇠막대)·실로폰(단단한 나무)·마림바(공명관이 있는 나무)·오르골(쇠 빗살)·하프(줄 튕김)
    const lv = { glock: 0.95, xylo: 1.05, marimba: 1.15, musicbox: 0.95, harp: 1.1 }[timbre];
    pcm(peak * lv);
  } else if (timbre === 'strings') {
    // 현악 합주: 조금씩 다른 높이의 여러 현이 함께, 천천히 부풀어 오르는 시작
    const a = add('sawtooth', 1, 0.3), b = add('sawtooth', 1.0045, 0.25), c = add('sawtooth', 0.9958, 0.25);
    add('sawtooth', 0.5, 0.08);
    filt.frequency.value = 2400; filt.Q.value = 0.4;
    vibrato(5.1, 9, 0.15, [a.frequency]); vibrato(5.7, 9, 0.2, [b.frequency]); vibrato(4.8, 9, 0.18, [c.frequency]);
    sustained(peak * 0.85, 0.16, 0.32);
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
  // 뺀 악기(바이올린·하프·현악)로 저장된 예전 기록은 비슷한 악기로 연주
  const MEL_SUB = { violin: 'flute', harp: 'piano', strings: 'flute', cello: 'organ' }, ACC_SUB = { harp: 'piano', strings: 'organ', violin: 'organ', cello: 'organ' };
  const melT = MEL_SUB[s.timbre] || s.timbre;
  const accT = ACC_SUB[s.accTimbre || s.timbre] || s.accTimbre || melT;
  const nodes = [], timers = [];
  song.events.forEach(ev => {
    voice(ev.midi, t0 + ev.beat * spb, ev.dur * spb, {
      vel: velAt(ev.beat), timbre: ev.part === 'acc' ? accT : melT, part: ev.part, list: nodes,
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
