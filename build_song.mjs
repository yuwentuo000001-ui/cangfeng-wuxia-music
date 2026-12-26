import fs from 'fs';
import path from 'path';

const OUT_DIR = '/home/antigravity/cangfeng';
fs.mkdirSync(OUT_DIR, { recursive: true });

// ============================================================
// 1. 音乐基础工具与音高映射
// ============================================================
const NOTE_MAP = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3,
  E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10, B: 11,
};

function n(name) {
  const m = /^([A-G][#b]?)(-?\d+)$/.exec(name);
  if (!m) throw new Error(`Invalid note: ${name}`);
  return (parseInt(m[2], 10) + 1) * 12 + NOTE_MAP[m[1]];
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const BPM = 132;
const BEATS_PER_BAR = 4;
const TOTAL_BARS = 64;
const TOTAL_BEATS = TOTAL_BARS * BEATS_PER_BAR; // 256 beats (~116.36s)

const SECTIONS = [
  { id: 'intro', name: '引子 · 夜伏', startBar: 1, endBar: 8, desc: '暗夜潜行，琵琶轻点，大鼓远鸣' },
  { id: 'a', name: 'A段 · 窃步', startBar: 9, endBar: 24, desc: '竹笛亮出机敏主旋律，梆子与大鼓切分推进' },
  { id: 'b', name: 'B段 · 暗悟', startBar: 25, endBar: 40, desc: '二胡苍劲主奏，弦乐铺开，渐悟心法' },
  { id: 'bridge', name: '过门 · 蓄势', startBar: 41, endBar: 44, desc: '齐奏骤停、鼓点滚奏与五声疾扫，一触即发' },
  { id: 'c', name: 'C段 · 破境', startBar: 45, endBar: 60, desc: '竹笛二胡齐鸣，全编制爆发，功成气贯长虹' },
  { id: 'outro', name: '尾声 · 藏锋', startBar: 61, endBar: 64, desc: '动机回响，收招定音，余韵归鞘' },
];

// 实时简谱乐句字幕（按小节分段，1=F，D羽调式 6=D）
const SCORE_PHRASES = [
  { startBar: 1, endBar: 4, section: '引子 · 夜伏', jianpu: '（低音弦乐铺底 · 琵琶暗夜十六分潜行律动）', lyric: '【器乐引入】月落檐角，步踏无声' },
  { startBar: 5, endBar: 8, section: '引子 · 夜伏', jianpu: '竹笛气声：6 - - - | 5 6 1 - | 2 . 1 6, 5, | 3, - - 0', lyric: '【器乐引入】屏息凝神，静听风动' },
  { startBar: 9, endBar: 12, section: 'A段 · 窃步', jianpu: '6 - 3 2 | 1 . 6, 5, 6, | 1 2 3 - | 2 1 6, - || 5, - 2 1 | 5, 6, 1 2 | 3 - 2 1 | 6, - - 0', lyric: '借一缕月影翻过高墙，听檐下劲风暗藏锋芒' },
  { startBar: 13, endBar: 16, section: 'A段 · 窃步', jianpu: '1 - 5 3 | 2 . 1 2 3 | 5 - 3 2 | 1 2 3 - || 2 1 2 3 | 2 1 6, 5, | 3 - - - | 3 2 1 7,', lyric: '步点青石轻如絮，一招一式记心上，暗自思量' },
  { startBar: 17, endBar: 20, section: 'A段 · 窃步', jianpu: '6 - 3 2 | 1 . 6, 5, 6, | 1 2 3 5 | 3 2 1 6, || 5, - 2 1 | 5, 6, 1 2 | 3 2 1 2 | 3 - - 0', lyric: '身随影动不留行迹，眼观六路化虚为实' },
  { startBar: 21, endBar: 24, section: 'A段 · 窃步', jianpu: '4 - 3 2 | 1 6, 5, 6, | 5 - 3 2 | 1 2 3 5 || 3 2 1 2 | 3 2 1 7, | 6, - - - | 6, - 0 0', lyric: '掌起微澜意先至，藏拙不露真本事' },
  { startBar: 25, endBar: 28, section: 'B段 · 暗悟', jianpu: '（二胡主奏）3 - - 2 | 3 5 3 2 | 1 - - 6, | 5, 6, 1 2 || 4 - 3 2 | 1 6, 5, 6, | 3 - - - | 2 1 6, 5,', lyric: '江湖路远，莫问师承何方；气沉丹田，静水深流自长' },
  { startBar: 29, endBar: 32, section: 'B段 · 暗悟', jianpu: '2 - 1 2 | 3 5 6 5 | 3 - 2 1 | 6, 1 2 3 || 4 3 2 1 | 2 - 3 2 | 3 - - - | 3 - 0 0', lyric: '千锤百炼在无声处，破茧之前且敛光' },
  { startBar: 33, endBar: 36, section: 'B段 · 暗悟', jianpu: '（二胡高八度+竹笛应答）3 - - 2 | 3 5 6 5 | 1 - - 6, | 5, 6, 1 2 || 4 - 5 4 | 3 2 1 2 | 3 - - - | 3 5 3 2', lyric: '融汇百家成一脉，吐纳天地入胸怀' },
  { startBar: 37, endBar: 40, section: 'B段 · 暗悟', jianpu: '2 - 1 2 | 3 5 6 1\' | 6 - 5 3 | 2 1 2 3 || 4 3 2 1 | 2 3 5 3 | 3 - - - | 3 - - 0', lyric: '灵台清明风云起，只待今朝破阵来' },
  { startBar: 41, endBar: 44, section: '过门 · 蓄势', jianpu: '（重音骤停 · 琵琶疾走 · 大鼓渐强滚奏 · 五声冲顶刮奏）', lyric: '【器乐蓄势】风起云涌，蓄力待发！' },
  { startBar: 45, endBar: 48, section: 'C段 · 破境', jianpu: '（竹笛二胡齐鸣）3 - 5 6 | 6 - 5 3 | 2 - 3 5 | 3 - 2 1 || 5 - 3 2 | 1 2 3 5 | 6 - 5 3 | 2 - - 0', lyric: '一朝破境啸长风，千山万壑任纵横！拳风扫落满天霜，剑气惊鸿！' },
  { startBar: 49, endBar: 52, section: 'C段 · 破境', jianpu: '6 - 1\' 6 | 5 3 2 1 | 2 - 3 2 | 1 6, 5, 6, || 4 - 3 2 | 5 - 3 2 | 6 - - - | 6 - 5 3', lyric: '扶摇直上九万里，不负暗夜十年功！藏锋出鞘定乾坤，气贯长虹！' },
  { startBar: 53, endBar: 56, section: 'C段 · 破境', jianpu: '3 - 5 6 | 1\' - 6 5 | 2 - 3 5 | 3 5 6 5 || 5 - 3 2 | 1 2 3 5 | 3 - 2 1 | 6, - - 0', lyric: '行云流水自成章，刚柔并济不可挡！看我单骑闯江湖，豪情万丈！' },
  { startBar: 57, endBar: 60, section: 'C段 · 破境', jianpu: '4 - 3 2 | 1 2 3 5 | 5 - 6 5 | 3 2 1 2 || 3 - 5 3 | 2 3 5 3 | 6 - - - | 6 - - 0', lyric: '风云色变听我令，功成拂衣归苍茫！' },
  { startBar: 61, endBar: 64, section: '尾声 · 藏锋', jianpu: '6 - 3 2 | 1 . 6, 5, 6, | （琵琶下行收招）6 5 3 2 1 6, | 6!（重击定音收势）', lyric: '【收势余韵】事了拂衣去，深藏身与名。' },
];

// ============================================================
// 2. 编排全曲 5 大声部（完全原创旋律、和声、打击乐织体）
// ============================================================
const tracks = {
  dizi: [],       // 竹笛（高音主旋律与灵动装饰）
  erhu: [],       // 二胡（苍劲抒情主奏与副旋律应答）
  pipa: [],       // 琵琶/古筝（颗粒感十六分疾走、扫弦与轮指）
  strings: [],    // 管弦乐弦乐群+低音（电影配乐气势铺底）
  percussion: [], // 中国大鼓 / 堂鼓 / 梆子木鱼 / 铜钹
};

function addNote(track, startBeat, durBeats, pitch, vel = 0.8, extra = {}) {
  const midi = typeof pitch === 'string' ? n(pitch) : pitch;
  tracks[track].push({
    beat: Number(startBeat.toFixed(4)),
    dur: Number(durBeats.toFixed(4)),
    midi,
    vel: Number(Math.max(0.05, Math.min(1.0, vel)).toFixed(3)),
    ...extra,
  });
}

function addPerc(startBeat, kind, vel = 0.85) {
  // kind: 'taiko' (36), 'tom' (43), 'wood_hi' (76), 'wood_lo' (77), 'crash' (49), 'rim' (37)
  const midiMap = { taiko: 36, tom: 43, wood_hi: 76, wood_lo: 77, crash: 49, rim: 37 };
  tracks.percussion.push({
    beat: Number(startBeat.toFixed(4)),
    dur: kind === 'crash' ? 2.5 : 0.4,
    midi: midiMap[kind],
    kind,
    vel: Number(Math.max(0.05, Math.min(1.0, vel)).toFixed(3)),
  });
}

// 辅助：按序列写入一条乐句 [pitch, dur, vel?, extra?]
function writePhrase(track, startBar, events) {
  let cursor = (startBar - 1) * BEATS_PER_BAR;
  for (const ev of events) {
    const [pitch, dur, vel = 0.82, extra = {}] = ev;
    if (pitch !== null && pitch !== 'R') {
      addNote(track, cursor, dur, pitch, vel, extra);
    }
    cursor += dur;
  }
}

// ---------- A. 弦乐和声骨架（64小节） ----------
// 每小节定义：[bass, chordNotes[], style]
const CHORD_PROGRESSION = [];
function setBars(fromBar, toBar, chords) {
  for (let b = fromBar; b <= toBar; b++) {
    CHORD_PROGRESSION[b] = chords[(b - fromBar) % chords.length];
  }
}

const C_Dm   = { name: 'Dm',   bass: 'D2',  pad: ['D3', 'A3', 'D4', 'F4'], arp: ['D3', 'A3', 'D4', 'F4', 'A4'] };
const C_Dm5  = { name: 'D5',   bass: 'D2',  pad: ['D3', 'A3', 'D4'],       arp: ['D3', 'A3', 'F3', 'A3', 'G3', 'A3', 'F3', 'E3'] };
const C_C    = { name: 'C',    bass: 'C2',  pad: ['C3', 'G3', 'C4', 'E4'], arp: ['C3', 'G3', 'C4', 'E4', 'G4'] };
const C_F    = { name: 'F',    bass: 'F2',  pad: ['F3', 'C4', 'F4', 'A4'], arp: ['F3', 'C4', 'F4', 'A4', 'C5'] };
const C_Gm   = { name: 'Gm',   bass: 'G2',  pad: ['G3', 'D4', 'G4', 'Bb4'],arp: ['G3', 'D4', 'G4', 'Bb4', 'D5'] };
const C_Am   = { name: 'Am',   bass: 'A2',  pad: ['A3', 'E4', 'A4', 'C5'], arp: ['A3', 'E4', 'A4', 'C5', 'E5'] };
const C_Bb   = { name: 'Bb',   bass: 'Bb1', pad: ['Bb2', 'F3', 'Bb3', 'D4'],arp: ['Bb2', 'F3', 'Bb3', 'D4', 'F4'] };
const C_Asus = { name: 'Asus4',bass: 'A1',  pad: ['A2', 'E3', 'A3', 'D4'], arp: ['A2', 'E3', 'A3', 'D4', 'E4'] };
const C_A    = { name: 'A',    bass: 'A1',  pad: ['A2', 'E3', 'A3', 'C#4'],arp: ['A2', 'E3', 'A3', 'E4', 'A4'] };

// Intro (1-8)
setBars(1, 6, [C_Dm5]);
CHORD_PROGRESSION[7] = C_Bb;
CHORD_PROGRESSION[8] = C_Asus;

// A1 (9-16)
setBars(9, 16, [C_Dm, C_Dm, C_C, C_Dm, C_F, C_C, C_Gm, C_Asus]);
// A2 (17-24)
setBars(17, 24, [C_Dm, C_Dm, C_C, C_Am, C_Bb, C_C, C_Asus, C_Dm]);
// B1 (25-32)
setBars(25, 32, [C_Dm, C_C, C_Bb, C_Am, C_Gm, C_Dm, C_Bb, C_Asus]);
// B2 (33-40)
setBars(33, 40, [C_Dm, C_C, C_Bb, C_Am, C_Gm, C_Dm, C_Bb, C_A]);
// Bridge (41-44)
setBars(41, 44, [C_Dm, C_C, C_Bb, C_Asus]);
// C1 (45-52)
setBars(45, 52, [C_Dm, C_Bb, C_C, C_F, C_Dm, C_Gm, C_Bb, C_Dm]);
// C2 (53-60)
setBars(53, 60, [C_Dm, C_Bb, C_C, C_Am, C_Bb, C_C, C_Asus, C_Dm]);
// Outro (61-64)
setBars(61, 64, [C_Dm5, C_Dm5, C_Dm, C_Dm5]);

// 生成弦乐轨（Strings）
for (let bar = 1; bar <= TOTAL_BARS; bar++) {
  const b0 = (bar - 1) * 4;
  const ch = CHORD_PROGRESSION[bar];
  if (bar <= 8) {
    // 引子：深沉低音长弓铺底
    const v = bar <= 4 ? 0.35 : 0.45;
    addNote('strings', b0, 3.9, ch.bass, v + 0.08);
    addNote('strings', b0, 3.9, ch.pad[0], v);
    if (bar >= 5) addNote('strings', b0, 3.9, ch.pad[1], v - 0.05);
  } else if (bar <= 24) {
    // A段：有呼吸感的两拍推进低音 + 轻盈中音铺垫
    addNote('strings', b0, 1.85, ch.bass, 0.52);
    addNote('strings', b0 + 2, 1.85, ch.bass, 0.48);
    for (const p of ch.pad.slice(0, 3)) {
      addNote('strings', b0, 3.8, p, 0.32);
    }
  } else if (bar <= 40) {
    // B段：宽广抒情管弦铺陈，B2更厚重
    const boost = bar >= 33 ? 0.14 : 0.0;
    addNote('strings', b0, 3.9, ch.bass, 0.56 + boost);
    for (const p of ch.pad) {
      addNote('strings', b0, 3.9, p, 0.40 + boost);
    }
    if (bar >= 33) {
      // 高八度弦乐托底
      addNote('strings', b0, 3.9, n(ch.pad[1]) + 12, 0.34);
    }
  } else if (bar <= 44) {
    // 过门：41-42 重音断奏，43-44 渐强全奏拉满
    if (bar === 41 || bar === 42) {
      addNote('strings', b0, 0.9, ch.bass, 0.85);
      for (const p of ch.pad) addNote('strings', b0, 0.9, p, 0.72);
    } else {
      addNote('strings', b0, 3.9, ch.bass, 0.78);
      for (const p of ch.pad) addNote('strings', b0, 3.9, p, 0.65);
    }
  } else if (bar <= 60) {
    // C段高潮：宏大武侠大片弦乐群（节奏低音 + 饱满和声）
    addNote('strings', b0, 1.4, ch.bass, 0.82);
    addNote('strings', b0 + 1.5, 0.45, ch.bass, 0.68);
    addNote('strings', b0 + 2.0, 1.9, ch.bass, 0.78);
    for (const p of ch.pad) {
      addNote('strings', b0, 3.85, p, 0.58);
    }
    addNote('strings', b0, 3.85, n(ch.pad[0]) + 12, 0.42);
  } else if (bar <= 62) {
    addNote('strings', b0, 3.8, ch.bass, 0.38);
    addNote('strings', b0, 3.8, ch.pad[0], 0.28);
  } else if (bar === 63) {
    addNote('strings', b0, 1.8, ch.bass, 0.40);
  } else if (bar === 64) {
    // 最后一拍干脆利落收势定音
    addNote('strings', b0, 1.2, 'D2', 0.92);
    addNote('strings', b0, 1.2, 'D3', 0.82);
    addNote('strings', b0, 1.2, 'A3', 0.78);
    addNote('strings', b0, 1.2, 'D4', 0.82);
  }
}

// ---------- B. 琵琶 / 古筝织体（颗粒感驱动核心） ----------
const INTRO_OSTINATO = ['D3', 'A3', 'F3', 'A3', 'G3', 'A3', 'F3', 'E3'];
for (let bar = 1; bar <= TOTAL_BARS; bar++) {
  const b0 = (bar - 1) * 4;
  const ch = CHORD_PROGRESSION[bar];
  if (bar <= 8) {
    // 引子：神秘潜行的八分/十六分混合拨弦（第1-4小节轻巧，第5-8小节加密）
    for (let i = 0; i < 8; i++) {
      const vel = (i === 0 ? 0.68 : (i % 2 === 0 ? 0.52 : 0.40)) * (bar <= 4 ? 0.85 : 1.0);
      addNote('pipa', b0 + i * 0.5, 0.42, INTRO_OSTINATO[i], vel);
      if (bar >= 5 && (i === 3 || i === 7)) {
        // 增加轻功碎步十六分装饰
        addNote('pipa', b0 + i * 0.5 + 0.25, 0.22, 'D4', 0.42);
      }
    }
  } else if (bar <= 24) {
    // A段：俏皮紧凑的颗粒分解（类似偷艺脚步节奏）
    const pat = [
      ch.arp[0], ch.arp[1], ch.arp[2], ch.arp[1],
      ch.arp[3], ch.arp[2], ch.arp[1], ch.arp[2],
    ];
    for (let i = 0; i < 8; i++) {
      const accent = (i === 0 || i === 3 || i === 6) ? 0.72 : 0.50;
      addNote('pipa', b0 + i * 0.5, 0.40, pat[i], accent);
    }
    // 呼吸小节（Bar 12, 20, 24）插入琵琶清脆快拨答句
    if (bar === 12 || bar === 20) {
      const fill = ['D4', 'F4', 'G4', 'A4', 'C5', 'A4', 'G4', 'F4'];
      fill.forEach((p, idx) => addNote('pipa', b0 + 2.0 + idx * 0.25, 0.23, p, 0.68 + idx * 0.02));
    }
  } else if (bar <= 40) {
    // B段：前8小节流动分解，后8小节转为密集十六分轮指感推进
    if (bar <= 32) {
      for (let i = 0; i < 8; i++) {
        const note = ch.arp[i % ch.arp.length];
        addNote('pipa', b0 + i * 0.5, 0.45, note, i % 4 === 0 ? 0.65 : 0.46);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const idx = [0, 1, 2, 1, 3, 2, 1, 2, 4, 3, 2, 3, 1, 2, 3, 2][i];
        const note = ch.arp[idx % ch.arp.length];
        addNote('pipa', b0 + i * 0.25, 0.23, note, i % 4 === 0 ? 0.72 : 0.48);
      }
    }
  } else if (bar === 41) {
    // 过门 1：强扫弦 + 快速五声疾走
    ['D3', 'A3', 'D4', 'F4'].forEach((p, i) => addNote('pipa', b0 + i * 0.03, 0.6, p, 0.85));
    const run = ['D4', 'F4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4', 'A4'];
    run.forEach((p, i) => addNote('pipa', b0 + 1.5 + i * 0.25, 0.23, p, 0.66 + i * 0.025));
  } else if (bar === 42) {
    ['C3', 'G3', 'C4', 'E4'].forEach((p, i) => addNote('pipa', b0 + i * 0.03, 0.6, p, 0.85));
    const run = ['E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4', 'C5'];
    run.forEach((p, i) => addNote('pipa', b0 + 1.5 + i * 0.25, 0.23, p, 0.70 + i * 0.025));
  } else if (bar === 43) {
    // 密集轮指渐强
    for (let i = 0; i < 16; i++) {
      const p = i % 2 === 0 ? 'Bb3' : 'F4';
      addNote('pipa', b0 + i * 0.25, 0.22, p, 0.58 + i * 0.02);
    }
  } else if (bar === 44) {
    // 五声音阶跨两八度上冲刮奏直奔高潮！
    const gliss = [
      'A3', 'C4', 'D4', 'F4', 'G4', 'A4', 'C5', 'D5',
      'F5', 'G5', 'A5', 'C6', 'D6', 'F6', 'G6', 'A6',
    ];
    gliss.forEach((p, i) => addNote('pipa', b0 + i * 0.25, 0.28, p, 0.62 + i * 0.022));
  } else if (bar <= 60) {
    // C段高潮：强力节奏扫弦 + 高速颗粒伴奏
    // 第1拍和第3拍有力扫弦（微错开制造真实琵琶扫弦感）
    [0, 2.0].forEach(offset => {
      ch.arp.slice(0, 4).forEach((p, i) => {
        addNote('pipa', b0 + offset + i * 0.025, 0.45, p, 0.78);
      });
    });
    // 中间穿插十六分疾走推波助澜
    [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.5, 2.75, 3.0, 3.25, 3.5, 3.75].forEach((offset, i) => {
      const p = ch.arp[(i + 1) % ch.arp.length];
      addNote('pipa', b0 + offset, 0.22, p, offset % 1 === 0.5 ? 0.68 : 0.52);
    });
  } else if (bar <= 62) {
    // 尾声回响引子律动
    for (let i = 0; i < 8; i++) {
      addNote('pipa', b0 + i * 0.5, 0.40, INTRO_OSTINATO[i], (bar === 61 ? 0.56 : 0.44));
    }
  } else if (bar === 63) {
    // 利落下行收招五声跑动
    const closeRun = ['D5', 'C5', 'A4', 'G4', 'F4', 'D4', 'C4', 'A3'];
    closeRun.forEach((p, i) => addNote('pipa', b0 + i * 0.375, 0.34, p, 0.72 - i * 0.03));
  } else if (bar === 64) {
    // 终极一记干脆扫弦定音
    ['D3', 'A3', 'D4', 'F4', 'A4', 'D5'].forEach((p, i) => {
      addNote('pipa', b0 + i * 0.022, 1.4, p, 0.94);
    });
  }
}

// ---------- C. 中国打击乐轨（大鼓 + 堂鼓 + 梆子木鱼 + 铜钹） ----------
for (let bar = 1; bar <= TOTAL_BARS; bar++) {
  const b0 = (bar - 1) * 4;
  if (bar <= 4) {
    // 引子前半：极轻的木鱼打更感 + 每两小节一声远方低沉大鼓
    if (bar % 2 === 1) addPerc(b0, 'taiko', 0.48);
    addPerc(b0 + 1.0, 'wood_lo', 0.35);
    addPerc(b0 + 2.5, 'wood_hi', 0.32);
    addPerc(b0 + 3.0, 'wood_lo', 0.35);
  } else if (bar <= 8) {
    // 引子后半：鼓点渐显，第8小节小滚奏引入A段
    addPerc(b0, 'taiko', 0.62);
    addPerc(b0 + 1.5, 'taiko', 0.50);
    addPerc(b0 + 2.0, 'tom', 0.52);
    addPerc(b0 + 1.0, 'wood_hi', 0.44);
    addPerc(b0 + 3.0, 'wood_lo', 0.46);
    if (bar === 8) {
      [2.5, 2.75, 3.0, 3.25, 3.5, 3.75].forEach((off, i) => {
        addPerc(b0 + off, i % 2 === 0 ? 'tom' : 'taiko', 0.58 + i * 0.06);
      });
    }
  } else if (bar <= 24) {
    // A段：核心武侠切分步法节奏（咚 . . . 哒 . 咚 哒 | 咚 . 哒 . 哒 . 咚 哒）
    if (bar === 9) addPerc(b0, 'crash', 0.72);
    addPerc(b0 + 0.0, 'taiko', 0.84);
    addPerc(b0 + 1.0, 'tom', 0.62);
    addPerc(b0 + 1.5, 'taiko', 0.74);
    addPerc(b0 + 2.0, 'taiko', 0.80);
    addPerc(b0 + 3.0, 'tom', 0.66);
    addPerc(b0 + 3.5, 'taiko', 0.72);

    // 梆子木鱼勾勒机敏灵动颗粒
    addPerc(b0 + 0.5, 'wood_hi', 0.54);
    addPerc(b0 + 1.0, 'wood_lo', 0.48);
    addPerc(b0 + 1.75, 'wood_hi', 0.50);
    addPerc(b0 + 2.5, 'wood_hi', 0.56);
    addPerc(b0 + 3.0, 'wood_lo', 0.50);
    addPerc(b0 + 3.75, 'wood_hi', 0.58);

    // 每4小节末尾鼓点小插花
    if (bar % 4 === 0) {
      addPerc(b0 + 3.25, 'tom', 0.72);
      addPerc(b0 + 3.5, 'taiko', 0.82);
      addPerc(b0 + 3.75, 'tom', 0.76);
    }
  } else if (bar <= 40) {
    // B段：B1 稍微沉稳舒展突出二胡，B2 加密推高张力
    const dense = bar >= 33;
    if (bar === 33) addPerc(b0, 'crash', 0.68);
    addPerc(b0 + 0.0, 'taiko', dense ? 0.84 : 0.72);
    addPerc(b0 + 1.5, 'taiko', dense ? 0.74 : 0.58);
    addPerc(b0 + 2.0, 'tom', dense ? 0.72 : 0.55);
    addPerc(b0 + 3.0, 'taiko', dense ? 0.78 : 0.62);
    if (dense) {
      addPerc(b0 + 0.5, 'wood_hi', 0.50);
      addPerc(b0 + 2.5, 'wood_hi', 0.54);
      addPerc(b0 + 3.5, 'tom', 0.70);
    } else {
      addPerc(b0 + 1.0, 'rim', 0.45);
      addPerc(b0 + 3.0, 'rim', 0.45);
    }
    if (bar === 40) {
      [2.5, 2.75, 3.0, 3.25, 3.5, 3.75].forEach((off, i) => {
        addPerc(b0 + off, 'taiko', 0.65 + i * 0.055);
      });
    }
  } else if (bar <= 44) {
    // 过门：41-42 重击骤停，43-44 战鼓雷鸣渐强滚奏
    if (bar === 41 || bar === 42) {
      addPerc(b0, 'taiko', 0.96);
      addPerc(b0, 'crash', 0.82);
      addPerc(b0 + 3.5, 'tom', 0.72);
      addPerc(b0 + 3.75, 'taiko', 0.80);
    } else {
      const baseStep = bar === 43 ? 0.5 : 0.25;
      for (let t = 0; t < 4; t += baseStep) {
        const progress = ((bar - 43) * 4 + t) / 8;
        addPerc(b0 + t, (t * 4) % 2 === 0 ? 'taiko' : 'tom', 0.58 + progress * 0.40);
      }
    }
  } else if (bar <= 60) {
    // C段高潮：大鼓轰鸣 + 铜钹点睛 + 梆子疾打
    if (bar === 45 || bar === 49 || bar === 53 || bar === 57) {
      addPerc(b0, 'crash', 0.88);
    }
    addPerc(b0 + 0.0, 'taiko', 0.95);
    addPerc(b0 + 0.75, 'tom', 0.72);
    addPerc(b0 + 1.0, 'taiko', 0.82);
    addPerc(b0 + 1.5, 'taiko', 0.88);
    addPerc(b0 + 2.0, 'taiko', 0.92);
    addPerc(b0 + 2.5, 'tom', 0.76);
    addPerc(b0 + 3.0, 'taiko', 0.86);
    addPerc(b0 + 3.5, 'taiko', 0.90);
    addPerc(b0 + 3.75, 'tom', 0.80);

    addPerc(b0 + 0.5, 'wood_hi', 0.60);
    addPerc(b0 + 1.5, 'wood_lo', 0.58);
    addPerc(b0 + 2.5, 'wood_hi', 0.62);
    addPerc(b0 + 3.5, 'wood_hi', 0.64);

    if (bar === 59) {
      // 终极三连大鼓推向最后高潮
      addPerc(b0 + 2.0, 'taiko', 0.96);
      addPerc(b0 + 2.5, 'taiko', 0.96);
      addPerc(b0 + 3.0, 'taiko', 0.98);
      addPerc(b0 + 3.5, 'taiko', 1.00);
    }
    if (bar === 60) {
      addPerc(b0, 'crash', 0.94);
    }
  } else if (bar <= 62) {
    addPerc(b0, 'taiko', 0.52);
    addPerc(b0 + 2.0, 'wood_lo', 0.42);
    addPerc(b0 + 3.0, 'wood_hi', 0.40);
  } else if (bar === 63) {
    addPerc(b0 + 2.5, 'wood_hi', 0.64);
    addPerc(b0 + 3.0, 'wood_lo', 0.68);
    addPerc(b0 + 3.5, 'tom', 0.74);
  } else if (bar === 64) {
    addPerc(b0, 'taiko', 1.00);
    addPerc(b0, 'crash', 0.92);
  }
}

// ---------- D. 竹笛主旋律轨（Dizi，清亮灵动，带倚音与颤音） ----------
// 引子 Bar 5-8：远处气声长音试探
writePhrase('dizi', 5, [
  ['D5', 3.5, 0.58, { vib: true }], ['R', 0.5],
  ['C5', 0.5, 0.56], ['D5', 0.5, 0.60], ['F5', 2.5, 0.64, { vib: true }], ['R', 0.5],
  ['G5', 1.5, 0.66], ['F5', 0.5, 0.62], ['D5', 1.0, 0.60], ['C5', 1.0, 0.56],
  ['A4', 3.0, 0.62, { vib: true }], ['R', 1.0],
]);

// A1 段 Bar 9-16：核心原创主题 B（灵动机敏、五度跳进、呼吸利落）
writePhrase('dizi', 9, [
  // Bar 9: 6 - 3 2 | 1 . 6, 5, 6, (高音区 D5->A5->G5 | F5. D5 C5 D5)
  ['D5', 1.0, 0.84], ['A5', 0.5, 0.88, { grace: 'G5' }], ['G5', 0.5, 0.82],
  ['F5', 0.75, 0.84], ['D5', 0.25, 0.76], ['C5', 0.5, 0.78], ['D5', 0.5, 0.82],
  // Bar 10: 1 2 3 - | 2 1 6, -
  ['F5', 0.5, 0.82], ['G5', 0.5, 0.84], ['A5', 1.0, 0.88, { vib: true }],
  ['G5', 0.5, 0.80], ['F5', 0.5, 0.78], ['D5', 1.0, 0.82],
  // Bar 11: 5, - 2 1 | 5, 6, 1 2
  ['C5', 1.0, 0.78], ['G5', 0.5, 0.86], ['F5', 0.5, 0.82],
  ['C5', 0.5, 0.76], ['D5', 0.5, 0.80], ['F5', 0.5, 0.82], ['G5', 0.5, 0.84],
  // Bar 12: 3 - 2 1 | 6, - - 0 (后两拍留给琵琶答句)
  ['A5', 1.0, 0.88], ['G5', 0.5, 0.80], ['F5', 0.5, 0.78], ['D5', 1.25, 0.82], ['R', 0.75],
  // Bar 13: 1 - 5 3 | 2 . 1 2 3
  ['F5', 1.0, 0.84], ['C6', 0.5, 0.92, { grace: 'A5' }], ['A5', 0.5, 0.86],
  ['G5', 0.75, 0.84], ['F5', 0.25, 0.78], ['G5', 0.5, 0.82], ['A5', 0.5, 0.86],
  // Bar 14: 5 - 3 2 | 1 2 3 -
  ['C6', 1.0, 0.92, { vib: true }], ['A5', 0.5, 0.84], ['G5', 0.5, 0.82],
  ['F5', 0.5, 0.80], ['G5', 0.5, 0.84], ['A5', 1.0, 0.88, { vib: true }],
  // Bar 15: 2 1 2 3 | 2 1 6, 5,
  ['G5', 0.5, 0.84], ['F5', 0.5, 0.80], ['G5', 0.5, 0.86], ['A5', 0.5, 0.88],
  ['G5', 0.5, 0.82], ['F5', 0.5, 0.78], ['D5', 0.5, 0.80], ['C5', 0.5, 0.76],
  // Bar 16: 3 - - - | 3 2 1 7,
  ['A5', 2.0, 0.88, { vib: true }], ['A5', 0.5, 0.84], ['G5', 0.5, 0.82], ['F5', 0.5, 0.78], ['E5', 0.5, 0.76],
]);

// A2 段 Bar 17-24：主旋律发展变奏，尾句收稳主音
writePhrase('dizi', 17, [
  // Bar 17
  ['D5', 1.0, 0.86], ['A5', 0.5, 0.90, { grace: 'G5' }], ['G5', 0.5, 0.84],
  ['F5', 0.75, 0.86], ['D5', 0.25, 0.78], ['C5', 0.5, 0.80], ['D5', 0.5, 0.84],
  // Bar 18: 变奏上冲 C6
  ['F5', 0.5, 0.84], ['G5', 0.5, 0.86], ['A5', 0.5, 0.90], ['C6', 0.5, 0.92],
  ['A5', 0.5, 0.86], ['G5', 0.5, 0.82], ['F5', 0.5, 0.80], ['D5', 0.5, 0.82],
  // Bar 19
  ['C5', 1.0, 0.80], ['G5', 0.5, 0.86], ['F5', 0.5, 0.82],
  ['C5', 0.5, 0.78], ['D5', 0.5, 0.82], ['F5', 0.5, 0.84], ['G5', 0.5, 0.86],
  // Bar 20
  ['A5', 0.5, 0.88], ['G5', 0.5, 0.84], ['F5', 0.5, 0.82], ['G5', 0.5, 0.84], ['A5', 1.25, 0.88], ['R', 0.75],
  // Bar 21 (Bb 和弦，加入特色音 Bb5 增色)
  ['Bb5', 1.0, 0.90, { grace: 'A5' }], ['A5', 0.5, 0.86], ['G5', 0.5, 0.84],
  ['F5', 0.5, 0.82], ['D5', 0.5, 0.80], ['C5', 0.5, 0.78], ['D5', 0.5, 0.82],
  // Bar 22 (C 和弦)
  ['C6', 1.0, 0.92], ['A5', 0.5, 0.86], ['G5', 0.5, 0.84],
  ['F5', 0.5, 0.82], ['G5', 0.5, 0.84], ['A5', 0.5, 0.88], ['C6', 0.5, 0.90],
  // Bar 23 (Asus4)
  ['A5', 0.5, 0.88], ['G5', 0.5, 0.84], ['F5', 0.5, 0.82], ['G5', 0.5, 0.84],
  ['A5', 0.5, 0.88], ['G5', 0.5, 0.84], ['F5', 0.5, 0.80], ['E5', 0.5, 0.78],
  // Bar 24 (Dm 落地)
  ['D5', 2.5, 0.88, { vib: true }], ['R', 1.5],
]);

// B 段 Bar 25-40：前8小节退居二线做飘逸点缀，后8小节与二胡高音复调对答
writePhrase('dizi', 28, [
  ['R', 2.0], ['A5', 0.5, 0.66], ['G5', 0.5, 0.62], ['F5', 0.5, 0.60], ['D5', 0.5, 0.58],
]);
writePhrase('dizi', 32, [
  ['R', 2.0], ['E5', 0.5, 0.66], ['G5', 0.5, 0.70], ['A5', 1.0, 0.76, { vib: true }],
]);
writePhrase('dizi', 33, [
  ['R', 2.0], ['A5', 0.5, 0.72], ['C6', 0.5, 0.76], ['D6', 1.0, 0.78, { vib: true }],
  ['C6', 1.0, 0.74], ['A5', 0.5, 0.70], ['G5', 0.5, 0.68], ['F5', 1.5, 0.72], ['R', 0.5],
  ['R', 1.0], ['Bb5', 1.0, 0.76], ['A5', 0.5, 0.72], ['G5', 0.5, 0.70], ['F5', 1.0, 0.72],
  ['A5', 2.0, 0.78, { vib: true }], ['C6', 0.5, 0.80], ['A5', 0.5, 0.76], ['G5', 1.0, 0.74],
  ['R', 2.0], ['G5', 0.5, 0.74], ['A5', 0.5, 0.78], ['C6', 0.5, 0.82], ['D6', 0.5, 0.86],
  ['F6', 1.5, 0.88, { vib: true }], ['D6', 0.5, 0.84], ['C6', 1.0, 0.80], ['A5', 1.0, 0.78],
  ['Bb5', 0.5, 0.80], ['A5', 0.5, 0.78], ['G5', 0.5, 0.76], ['F5', 0.5, 0.74], ['G5', 1.0, 0.80], ['A5', 1.0, 0.84],
  ['A5', 3.0, 0.86, { vib: true }], ['R', 1.0],
]);

// C1 段 Bar 45-52：高潮破境主题 C（高音穿云，气贯长虹！）
writePhrase('dizi', 45, [
  // Bar 45: 3 - 5 6 | 6 - 5 3
  ['A5', 1.0, 0.92, { grace: 'G5' }], ['C6', 0.5, 0.94], ['D6', 0.5, 0.96],
  ['D6', 1.0, 0.96, { vib: true }], ['C6', 0.5, 0.90], ['A5', 0.5, 0.88],
  // Bar 46: 2 - 3 5 | 3 - 2 1
  ['G5', 1.0, 0.88], ['A5', 0.5, 0.90], ['C6', 0.5, 0.92],
  ['A5', 1.0, 0.90, { vib: true }], ['G5', 0.5, 0.86], ['F5', 0.5, 0.84],
  // Bar 47: 5 - 3 2 | 1 2 3 5
  ['C6', 1.0, 0.94], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86],
  ['F5', 0.5, 0.86], ['G5', 0.5, 0.88], ['A5', 0.5, 0.92], ['C6', 0.5, 0.94],
  // Bar 48: 6 - 5 3 | 2 - - 0
  ['D6', 1.0, 0.96], ['C6', 0.5, 0.90], ['A5', 0.5, 0.88], ['G5', 1.5, 0.88, { vib: true }], ['R', 0.5],
  // Bar 49: 6 - 1' 6 | 5 3 2 1 (冲上全曲最高音 F6!)
  ['D6', 1.0, 0.96], ['F6', 0.5, 1.00, { grace: 'D6' }], ['D6', 0.5, 0.96],
  ['C6', 0.5, 0.92], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86], ['F5', 0.5, 0.84],
  // Bar 50: 2 - 3 2 | 1 6, 5, 6,
  ['G5', 1.0, 0.88], ['A5', 0.5, 0.90], ['G5', 0.5, 0.86],
  ['F5', 0.5, 0.84], ['D5', 0.5, 0.82], ['C5', 0.5, 0.80], ['D5', 0.5, 0.84],
  // Bar 51: 4 - 3 2 | 5 - 3 2 (Bb -> C 豪迈上扬)
  ['Bb5', 1.0, 0.92], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86],
  ['C6', 1.0, 0.94], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86],
  // Bar 52: 6 - - - | 6 - 5 3
  ['D6', 2.5, 0.96, { vib: true }], ['D6', 0.5, 0.92], ['C6', 0.5, 0.88], ['A5', 0.5, 0.86],
]);

// C2 段 Bar 53-60：升华再现，酣畅收官
writePhrase('dizi', 53, [
  // Bar 53
  ['A5', 1.0, 0.94], ['C6', 0.5, 0.96], ['D6', 0.5, 0.98],
  ['F6', 1.0, 1.00, { vib: true }], ['D6', 0.5, 0.94], ['C6', 0.5, 0.92],
  // Bar 54
  ['G5', 1.0, 0.90], ['A5', 0.5, 0.92], ['C6', 0.5, 0.94],
  ['A5', 0.5, 0.90], ['C6', 0.5, 0.92], ['D6', 0.5, 0.96], ['C6', 0.5, 0.92],
  // Bar 55
  ['C6', 1.0, 0.94], ['A5', 0.5, 0.90], ['G5', 0.5, 0.88],
  ['F5', 0.5, 0.86], ['G5', 0.5, 0.88], ['A5', 0.5, 0.92], ['C6', 0.5, 0.94],
  // Bar 56
  ['A5', 1.0, 0.92], ['G5', 0.5, 0.88], ['F5', 0.5, 0.86], ['D5', 1.5, 0.88], ['R', 0.5],
  // Bar 57
  ['Bb5', 1.0, 0.94], ['A5', 0.5, 0.90], ['G5', 0.5, 0.88],
  ['F5', 0.5, 0.86], ['G5', 0.5, 0.88], ['A5', 0.5, 0.92], ['C6', 0.5, 0.94],
  // Bar 58
  ['C6', 1.0, 0.96], ['D6', 0.5, 0.98], ['C6', 0.5, 0.94],
  ['A5', 0.5, 0.90], ['G5', 0.5, 0.88], ['F5', 0.5, 0.86], ['G5', 0.5, 0.88],
  // Bar 59 (Asus4 -> A 终极蓄力)
  ['A5', 1.0, 0.94], ['C6', 0.5, 0.96], ['A5', 0.5, 0.92],
  ['G5', 0.5, 0.90], ['A5', 0.5, 0.94], ['C6', 0.5, 0.96], ['A5', 0.5, 0.94],
  // Bar 60 (Dm 辉煌落定)
  ['D6', 3.5, 1.00, { vib: true }], ['R', 0.5],
]);

// 尾声 Bar 61-64：回响主题前两小节，最后干脆甩音收势
writePhrase('dizi', 61, [
  ['D5', 1.0, 0.68], ['A5', 0.5, 0.72], ['G5', 0.5, 0.66],
  ['F5', 0.75, 0.66], ['D5', 0.25, 0.60], ['C5', 0.5, 0.58], ['D5', 0.5, 0.60],
  ['F5', 0.5, 0.58], ['G5', 0.5, 0.56], ['A5', 1.5, 0.54, { vib: true }], ['R', 1.5],
  ['R', 4.0],
  ['D6', 0.8, 0.94, { grace: 'A5' }], ['R', 3.2],
]);

// ---------- E. 二胡轨（Erhu，A段应答、B段绝对主角、C段八度齐鸣） ----------
// A2 段 Bar 17-24：二胡在中音区以柔和复调呼应竹笛
writePhrase('erhu', 17, [
  ['D4', 2.0, 0.66, { vib: true }], ['F4', 1.0, 0.64], ['A4', 1.0, 0.68],
  ['D5', 1.5, 0.70], ['C5', 0.5, 0.66], ['A4', 2.0, 0.68, { vib: true }],
  ['G4', 2.0, 0.66], ['E4', 1.0, 0.64], ['G4', 1.0, 0.68],
  ['A4', 2.5, 0.72, { vib: true }], ['R', 1.5],
  ['Bb4', 2.0, 0.74, { vib: true }], ['A4', 1.0, 0.70], ['F4', 1.0, 0.68],
  ['G4', 2.0, 0.72], ['C5', 2.0, 0.74, { vib: true }],
  ['A4', 2.0, 0.74], ['G4', 1.0, 0.70], ['E4', 1.0, 0.68],
  ['D4', 3.0, 0.76, { vib: true }], ['R', 1.0],
]);

// B1 段 Bar 25-32：二胡绝对主角！中音区深沉苍劲、运弓连绵
writePhrase('erhu', 25, [
  // Bar 25: 3 - - 2 | 3 5 3 2
  ['A4', 1.5, 0.84, { vib: true, slide: 'G4' }], ['G4', 0.5, 0.78],
  ['A4', 0.5, 0.82], ['C5', 0.5, 0.86], ['A4', 0.5, 0.82], ['G4', 0.5, 0.78],
  // Bar 26: 1 - - 6, | 5, 6, 1 2
  ['F4', 1.5, 0.82, { vib: true }], ['D4', 0.5, 0.76],
  ['C4', 0.5, 0.74], ['D4', 0.5, 0.78], ['F4', 0.5, 0.80], ['G4', 0.5, 0.82],
  // Bar 27: 4 - 3 2 | 1 6, 5, 6, (Bb 和弦苍凉感)
  ['Bb4', 1.0, 0.88, { vib: true, slide: 'A4' }], ['A4', 0.5, 0.84], ['G4', 0.5, 0.80],
  ['F4', 0.5, 0.80], ['D4', 0.5, 0.76], ['C4', 0.5, 0.74], ['D4', 0.5, 0.78],
  // Bar 28: 3 - - - | 2 1 6, 5,
  ['A4', 2.0, 0.86, { vib: true }], ['G4', 0.5, 0.80], ['F4', 0.5, 0.78], ['D4', 0.5, 0.76], ['C4', 0.5, 0.74],
  // Bar 29: 2 - 1 2 | 3 5 6 5
  ['G4', 1.0, 0.84], ['F4', 0.5, 0.80], ['G4', 0.5, 0.82],
  ['A4', 0.5, 0.86], ['C5', 0.5, 0.88], ['D5', 0.5, 0.90], ['C5', 0.5, 0.86],
  // Bar 30: 3 - 2 1 | 6, 1 2 3
  ['A4', 1.0, 0.86, { vib: true }], ['G4', 0.5, 0.82], ['F4', 0.5, 0.80],
  ['D4', 0.5, 0.78], ['F4', 0.5, 0.80], ['G4', 0.5, 0.84], ['A4', 0.5, 0.86],
  // Bar 31: 4 3 2 1 | 2 - 3 2
  ['Bb4', 0.5, 0.88], ['A4', 0.5, 0.84], ['G4', 0.5, 0.82], ['F4', 0.5, 0.80],
  ['G4', 1.0, 0.84], ['A4', 0.5, 0.86], ['G4', 0.5, 0.82],
  // Bar 32: 3 - - - | 3 - 0 0
  ['A4', 3.0, 0.90, { vib: true }], ['R', 1.0],
]);

// B2 段 Bar 33-40：二胡高八度激昂拉奏，推向过门
writePhrase('erhu', 33, [
  ['A5', 1.5, 0.90, { vib: true, slide: 'G5' }], ['G5', 0.5, 0.84],
  ['A5', 0.5, 0.88], ['C6', 0.5, 0.92], ['D6', 0.5, 0.94], ['C6', 0.5, 0.90],
  ['F5', 1.5, 0.86, { vib: true }], ['D5', 0.5, 0.82],
  ['C5', 0.5, 0.80], ['D5', 0.5, 0.84], ['F5', 0.5, 0.86], ['G5', 0.5, 0.88],
  ['Bb5', 1.0, 0.92, { vib: true }], ['C6', 0.5, 0.94], ['Bb5', 0.5, 0.90],
  ['A5', 0.5, 0.88], ['G5', 0.5, 0.84], ['F5', 0.5, 0.82], ['G5', 0.5, 0.84],
  ['A5', 2.0, 0.92, { vib: true }], ['A5', 0.5, 0.88], ['C6', 0.5, 0.92], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86],
  ['G5', 1.0, 0.88], ['F5', 0.5, 0.84], ['G5', 0.5, 0.86],
  ['A5', 0.5, 0.90], ['C6', 0.5, 0.92], ['D6', 0.5, 0.96], ['F6', 0.5, 0.98],
  ['D6', 1.0, 0.96, { vib: true }], ['C6', 0.5, 0.92], ['A5', 0.5, 0.88],
  ['G5', 0.5, 0.86], ['F5', 0.5, 0.84], ['G5', 0.5, 0.86], ['A5', 0.5, 0.90],
  ['Bb5', 0.5, 0.92], ['A5', 0.5, 0.88], ['G5', 0.5, 0.86], ['F5', 0.5, 0.84],
  ['G5', 0.5, 0.86], ['A5', 0.5, 0.90], ['C6', 0.5, 0.94], ['A5', 0.5, 0.92],
  ['A5', 3.5, 0.96, { vib: true }], ['R', 0.5],
]);

// C 段 Bar 45-60：二胡在竹笛低八度（厚重中音区）同步强力齐奏，撑满武侠史诗感！
for (const note of tracks.dizi) {
  if (note.beat >= 44 * 4 && note.beat < 60 * 4) {
    addNote('erhu', note.beat, note.dur, note.midi - 12, Math.min(0.95, note.vel * 0.94), {
      vib: Boolean(note.vib),
    });
  }
}
// 尾声第64小节齐奏定音
addNote('erhu', 63 * 4, 1.0, 'D5', 0.92, { vib: true });

// 排序所有音轨事件
for (const key of Object.keys(tracks)) {
  tracks[key].sort((a, b) => a.beat - b.beat);
}

// 导出标准 JSON（供交互播放器与文档校验复用）
const composition = {
  title: '藏锋',
  subtitle: '听风步 · 原创武侠民乐交响',
  key: 'D 羽调式 (1=F, 6=D)',
  timeSignature: '4/4',
  bpm: BPM,
  totalBars: TOTAL_BARS,
  totalBeats: TOTAL_BEATS,
  durationSec: Number(((TOTAL_BEATS * 60) / BPM).toFixed(2)),
  sections: SECTIONS,
  scorePhrases: SCORE_PHRASES,
  tracks,
};
fs.writeFileSync(path.join(OUT_DIR, 'composition.json'), JSON.stringify(composition, null, 2));

// ============================================================
// 3. 零依赖标准 SMF Format 1 MIDI 编码器 -> cangfeng.mid
// ============================================================
function encodeVarLen(val) {
  let v = val >>> 0;
  const bytes = [v & 0x7f];
  while ((v >>= 7) > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
  }
  return bytes;
}

function makeTrackChunk(events) {
  // events: [{ tick, bytes }]
  events.sort((a, b) => a.tick - b.tick);
  const body = [];
  let prevTick = 0;
  for (const ev of events) {
    const dt = Math.max(0, Math.round(ev.tick - prevTick));
    prevTick = ev.tick;
    body.push(...encodeVarLen(dt), ...ev.bytes);
  }
  body.push(0x00, 0xff, 0x2f, 0x00); // End of Track
  const len = body.length;
  return Buffer.concat([
    Buffer.from('MTrk', 'ascii'),
    Buffer.from([(len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff]),
    Buffer.from(body),
  ]);
}

function buildMidi(comp) {
  const PPQ = 480;
  const usPerBeat = Math.round(60_000_000 / comp.bpm);

  // Track 0: Tempo & Time Signature & Title
  const metaEvents = [
    { tick: 0, bytes: [0xff, 0x03, ...encodeVarLen(Buffer.byteLength('Cangfeng')), ...Buffer.from('Cangfeng', 'ascii')] },
    { tick: 0, bytes: [0xff, 0x51, 0x03, (usPerBeat >>> 16) & 0xff, (usPerBeat >>> 8) & 0xff, usPerBeat & 0xff] },
    { tick: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] }, // 4/4
  ];

  // 5 声部轨道配置 (channel, GM program, pan, volume, name)
  const trackSpecs = [
    { key: 'dizi',       ch: 0, prog: 73,  pan: 58, vol: 112, name: 'Dizi (Bamboo Flute)' },
    { key: 'erhu',       ch: 1, prog: 110, pan: 72, vol: 108, name: 'Erhu (Fiddle)' },
    { key: 'pipa',       ch: 2, prog: 106, pan: 44, vol: 104, name: 'Pipa (Chinese Lute)' },
    { key: 'strings',    ch: 3, prog: 48,  pan: 64, vol: 92,  name: 'Orchestral Strings' },
    { key: 'percussion', ch: 9, prog: 0,   pan: 64, vol: 118, name: 'Chinese Percussion' },
  ];

  const chunks = [makeTrackChunk(metaEvents)];

  for (const spec of trackSpecs) {
    const evs = [];
    const nameBuf = Buffer.from(spec.name, 'ascii');
    evs.push({ tick: 0, bytes: [0xff, 0x03, ...encodeVarLen(nameBuf.length), ...nameBuf] });
    if (spec.ch !== 9) {
      evs.push({ tick: 0, bytes: [0xc0 | spec.ch, spec.prog] });
    }
    evs.push({ tick: 0, bytes: [0xb0 | spec.ch, 7, spec.vol] });
    evs.push({ tick: 0, bytes: [0xb0 | spec.ch, 10, spec.pan] });

    for (const note of comp.tracks[spec.key]) {
      const startTick = Math.round(note.beat * PPQ);
      const durTick = Math.max(24, Math.round(note.dur * PPQ * 0.96));
      const vel = Math.max(1, Math.min(127, Math.round(note.vel * 120)));
      evs.push({ tick: startTick, bytes: [0x90 | spec.ch, note.midi & 0x7f, vel] });
      evs.push({ tick: startTick + durTick, bytes: [0x80 | spec.ch, note.midi & 0x7f, 0] });
    }
    chunks.push(makeTrackChunk(evs));
  }

  const numTracks = chunks.length;
  const header = Buffer.from([
    0x4d, 0x54, 0x68, 0x64, // MThd
    0x00, 0x00, 0x00, 0x06, // length 6
    0x00, 0x01,             // format 1
    (numTracks >>> 8) & 0xff, numTracks & 0xff,
    (PPQ >>> 8) & 0xff, PPQ & 0xff,
  ]);
  return Buffer.concat([header, ...chunks]);
}

const midiBuf = buildMidi(composition);
fs.writeFileSync(path.join(OUT_DIR, 'cangfeng.mid'), midiBuf);

// ============================================================
// 4. 高保真民乐+交响离线 WAV 合成引擎 -> cangfeng.wav (44.1kHz Stereo)
// ============================================================
const SR = 44100;
const SEC_PER_BEAT = 60 / BPM;
const TOTAL_SAMPLES = Math.ceil((TOTAL_BEATS * SEC_PER_BEAT + 3.2) * SR);
const mixL = new Float32Array(TOTAL_SAMPLES);
const mixR = new Float32Array(TOTAL_SAMPLES);

// 伪随机数生成器（确定性噪声，保证可复现）
let seed = 133742;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
}

// 辅助：按立体声声像写入采样
function addStereoSample(idx, sample, pan) {
  if (idx < 0 || idx >= TOTAL_SAMPLES) return;
  const angle = (pan + 1) * 0.25 * Math.PI; // pan in [-1, 1]
  mixL[idx] += sample * Math.cos(angle);
  mixR[idx] += sample * Math.sin(angle);
}

// 1) 竹笛合成器：清亮泛音 + 气声起吹 + 延迟柔和颤音 + 倚音滑入
function renderDizi(note) {
  const start = Math.floor(note.beat * SEC_PER_BEAT * SR);
  const durSec = note.dur * SEC_PER_BEAT;
  const totalS = Math.floor((durSec + 0.12) * SR);
  const f0 = midiToFreq(note.midi);
  const graceF = note.grace ? midiToFreq(n(note.grace)) : f0 * 0.97;
  const amp = note.vel * 0.24;
  const pan = -0.14;

  let phase = 0;
  let lpNoise = 0;
  for (let i = 0; i < totalS; i++) {
    const t = i / SR;
    // 倚音/起吹滑音（前 45ms）
    let freq = f0;
    if (t < 0.045) {
      const k = t / 0.045;
      freq = graceF + (f0 - graceF) * (k * k);
    }
    // 延迟柔和颤音（笛膜震动感）
    if (note.vib && t > 0.18) {
      const vibDepth = Math.min(1, (t - 0.18) / 0.22) * 0.0085;
      freq *= 1 + Math.sin(2 * Math.PI * 5.6 * t) * vibDepth;
    }
    phase += (2 * Math.PI * freq) / SR;

    // ADSR 包络
    let env = 1;
    if (t < 0.032) env = t / 0.032;
    else if (t > durSec) env = Math.max(0, 1 - (t - durSec) / 0.11);
    else env = 1 - 0.10 * (t / Math.max(0.2, durSec));

    // 竹笛谐波（突出基频与清脆的二/三次笛膜泛音）
    const sig =
      Math.sin(phase) * 0.72 +
      Math.sin(phase * 2) * 0.22 +
      Math.sin(phase * 3) * 0.09 +
      Math.sin(phase * 4) * 0.035;

    // 轻微气声（低通滤波白噪）
    lpNoise = lpNoise * 0.84 + rand() * 0.16;
    const breathEnv = t < 0.06 ? 0.16 : 0.045;
    const out = (sig + lpNoise * breathEnv) * env * amp;
    addStereoSample(start + i, out, pan);
  }
}

// 2) 二胡合成器：温暖锯齿/三角融合 + 双共振峰（模拟蟒皮琴筒）+ 柔韧揉弦与滑音
function renderErhu(note) {
  const start = Math.floor(note.beat * SEC_PER_BEAT * SR);
  const durSec = note.dur * SEC_PER_BEAT;
  const totalS = Math.floor((durSec + 0.16) * SR);
  const f0 = midiToFreq(note.midi);
  const slideFrom = note.slide ? midiToFreq(n(note.slide)) : f0 * 0.985;
  const amp = note.vel * 0.23;
  const pan = 0.20;

  let phase = 0;
  // 简易双二阶共振峰状态（~920Hz 与 ~2300Hz）
  let bp1_1 = 0, bp1_2 = 0;
  let bp2_1 = 0, bp2_2 = 0;
  const f1 = 920 / SR, f2 = 2300 / SR;
  const c1 = 2 * Math.cos(2 * Math.PI * f1), r1 = 0.92;
  const c2 = 2 * Math.cos(2 * Math.PI * f2), r2 = 0.90;

  for (let i = 0; i < totalS; i++) {
    const t = i / SR;
    let freq = f0;
    if (t < 0.07) {
      const k = t / 0.07;
      freq = slideFrom + (f0 - slideFrom) * (1 - (1 - k) * (1 - k));
    }
    if (note.vib && t > 0.14) {
      const vd = Math.min(1, (t - 0.14) / 0.2) * 0.011;
      freq *= 1 + Math.sin(2 * Math.PI * 5.8 * t) * vd;
    }
    phase += freq / SR;
    const p = phase - Math.floor(phase);
    // 模拟拉弦非线性锯齿
    const raw = (2 * p - 1) * 0.65 + Math.sin(2 * Math.PI * p) * 0.45 - 0.18 * Math.sin(4 * Math.PI * p);

    // 琴筒共振峰滤波
    const y1 = raw * 0.15 + r1 * c1 * bp1_1 - r1 * r1 * bp1_2;
    bp1_2 = bp1_1; bp1_1 = y1;
    const y2 = raw * 0.10 + r2 * c2 * bp2_1 - r2 * r2 * bp2_2;
    bp2_2 = bp2_1; bp2_1 = y2;

    let env = 1;
    if (t < 0.065) env = t / 0.065;
    else if (t > durSec) env = Math.max(0, 1 - (t - durSec) / 0.15);
    else env = 0.94 + 0.06 * Math.sin((t / Math.max(0.2, durSec)) * Math.PI);

    const out = (raw * 0.25 + y1 * 0.60 + y2 * 0.35) * env * amp;
    addStereoSample(start + i, out, pan);
  }
}

// 3) 琵琶合成器：Karplus-Strong 拨弦物理建模 + 明亮义甲瞬态起音
function renderPipa(note) {
  const start = Math.floor(note.beat * SEC_PER_BEAT * SR);
  const f0 = midiToFreq(note.midi);
  const durSec = Math.max(note.dur * SEC_PER_BEAT + 0.35, 0.55);
  const totalS = Math.floor(durSec * SR);
  const delayLen = Math.max(2, Math.round(SR / f0));
  const ring = new Float32Array(delayLen);
  const amp = note.vel * 0.26;
  const pan = -0.30;

  // 初始拨弦激励（带高频义甲清晰颗粒）
  let prev = 0;
  for (let j = 0; j < delayLen; j++) {
    const w = rand();
    // 稍微带一点锯齿形态强化基频稳定度
    const saw = (j / delayLen) * 2 - 1;
    prev = 0.55 * w + 0.45 * prev;
    ring[j] = prev * 0.72 + saw * 0.28;
  }

  let idx = 0;
  const damping = 0.9925 - Math.min(0.012, (f0 / 3500) * 0.01);
  for (let i = 0; i < totalS; i++) {
    const nextIdx = (idx + 1) % delayLen;
    const cur = ring[idx];
    const nxt = ring[nextIdx];
    // 琵琶特有的微亮高频衰减
    ring[idx] = (cur * 0.58 + nxt * 0.42) * damping;
    idx = nextIdx;

    const t = i / SR;
    const pickClick = t < 0.005 ? Math.sin(t * 2 * Math.PI * 3200) * (1 - t / 0.005) * 0.25 : 0;
    const tailEnv = t > durSec - 0.08 ? Math.max(0, (durSec - t) / 0.08) : 1;
    const out = (cur + pickClick) * tailEnv * amp;
    addStereoSample(start + i, out, pan);
  }
}

// 4) 交响弦乐群：3声部微失谐温暖叠奏 + 柔和低通滤波 + 慢起音
function renderStrings(note) {
  const start = Math.floor(note.beat * SEC_PER_BEAT * SR);
  const durSec = note.dur * SEC_PER_BEAT;
  const totalS = Math.floor((durSec + 0.30) * SR);
  const f0 = midiToFreq(note.midi);
  const isBass = note.midi < 52;
  const amp = note.vel * (isBass ? 0.16 : 0.095);
  const pan = isBass ? 0.0 : ((note.midi % 5) - 2) * 0.22;

  const detunes = [0.9965, 1.0, 1.0038];
  const phases = [rand() * 0.5, rand() * 0.5, rand() * 0.5];
  let lp = 0;
  const cutoff = isBass ? 0.12 : 0.22;

  for (let i = 0; i < totalS; i++) {
    const t = i / SR;
    let sum = 0;
    for (let v = 0; v < 3; v++) {
      phases[v] += (f0 * detunes[v]) / SR;
      const p = phases[v] - Math.floor(phases[v]);
      sum += (2 * p - 1) * 0.5 + Math.sin(2 * Math.PI * p) * 0.5;
    }
    lp += (sum / 3 - lp) * cutoff;

    let env = 1;
    const atk = Math.min(0.14, durSec * 0.35);
    if (t < atk) env = t / atk;
    else if (t > durSec) env = Math.max(0, 1 - (t - durSec) / 0.28);

    addStereoSample(start + i, lp * env * amp, pan);
  }
}

// 5) 中国打击乐：中国大鼓 / 堂鼓 / 梆子木鱼 / 铜钹
function renderPercussion(ev) {
  const start = Math.floor(ev.beat * SEC_PER_BEAT * SR);
  const v = ev.vel;

  if (ev.kind === 'taiko') {
    const len = Math.floor(0.68 * SR);
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      // 大鼓标志性音高下坠（135Hz -> 47Hz）
      const f = 47 + 88 * Math.exp(-t * 24);
      phase += (2 * Math.PI * f) / SR;
      const body = Math.sin(phase) * Math.exp(-t * 5.2) + 0.28 * Math.sin(phase * 1.52) * Math.exp(-t * 14);
      lp = lp * 0.88 + rand() * 0.12;
      const hit = lp * Math.exp(-t * 48) * 0.55;
      const s = Math.tanh((body + hit) * 1.35) * v * 0.44;
      addStereoSample(start + i, s, 0.0);
    }
  } else if (ev.kind === 'tom') {
    const len = Math.floor(0.32 * SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const f = 118 + 95 * Math.exp(-t * 36);
      phase += (2 * Math.PI * f) / SR;
      const body = Math.sin(phase) * Math.exp(-t * 11.5);
      const snap = rand() * Math.exp(-t * 65) * 0.35;
      addStereoSample(start + i, (body + snap) * v * 0.30, 0.18);
    }
  } else if (ev.kind === 'wood_hi' || ev.kind === 'wood_lo' || ev.kind === 'rim') {
    const len = Math.floor(0.11 * SR);
    const f1 = ev.kind === 'wood_hi' ? 1380 : ev.kind === 'wood_lo' ? 960 : 740;
    const f2 = f1 * 1.58;
    const pan = ev.kind === 'wood_hi' ? -0.25 : 0.25;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const env = Math.exp(-t * 48);
      const s = (Math.sin(2 * Math.PI * f1 * t) * 0.75 + Math.sin(2 * Math.PI * f2 * t) * 0.25) * env * v * 0.24;
      addStereoSample(start + i, s, pan);
    }
  } else if (ev.kind === 'crash') {
    const len = Math.floor(1.9 * SR);
    const ratios = [1, 1.34, 1.71, 2.13, 2.89, 3.67];
    const base = 310;
    let hpPrev = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const w = rand();
      const hp = w - hpPrev * 0.85;
      hpPrev = w;
      let metal = 0;
      for (let k = 0; k < ratios.length; k++) {
        metal += Math.sin(2 * Math.PI * base * ratios[k] * t + k);
      }
      const env = (t < 0.015 ? t / 0.015 : 1) * Math.exp(-t * 2.1);
      const s = (hp * 0.65 + (metal / ratios.length) * 0.35) * env * v * 0.20;
      addStereoSample(start + i, s, 0.12);
    }
  }
}

// 渲染所有音轨
console.log('Rendering tracks...');
for (const note of tracks.strings) renderStrings(note);
for (const note of tracks.pipa) renderPipa(note);
for (const note of tracks.erhu) renderErhu(note);
for (const note of tracks.dizi) renderDizi(note);
for (const ev of tracks.percussion) renderPercussion(ev);

// Schroeder 立体声厅堂混响（赋予电影配乐级空间感）
console.log('Applying hall reverb & mastering...');
function applyReverb(src, wet = 0.22, offset = 0) {
  const out = new Float32Array(src.length);
  const combDelays = [1557 + offset, 1617 + offset, 1491 + offset, 1422 + offset];
  const combGains = [0.76, 0.74, 0.77, 0.75];
  const combs = combDelays.map(d => ({ buf: new Float32Array(d), idx: 0, lp: 0 }));

  const apDelays = [225 + offset, 556 + offset];
  const aps = apDelays.map(d => ({ buf: new Float32Array(d), idx: 0 }));

  for (let i = 0; i < src.length; i++) {
    const x = src[i];
    let cSum = 0;
    for (let c = 0; c < combs.length; c++) {
      const cb = combs[c];
      const y = cb.buf[cb.idx];
      cb.lp = y * 0.75 + cb.lp * 0.25; // 高频阻尼，模拟真实木质厅堂
      cb.buf[cb.idx] = x + cb.lp * combGains[c];
      cb.idx = (cb.idx + 1) % cb.buf.length;
      cSum += y;
    }
    let y = cSum * 0.25;
    for (let a = 0; a < aps.length; a++) {
      const ap = aps[a];
      const d = ap.buf[ap.idx];
      const w = y + d * 0.5;
      ap.buf[ap.idx] = w;
      ap.idx = (ap.idx + 1) % ap.buf.length;
      y = d - w * 0.5;
    }
    out[i] = x * (1 - wet) + y * wet;
  }
  return out;
}

const revL = applyReverb(mixL, 0.20, 0);
const revR = applyReverb(mixR, 0.20, 23);

// 母带归一化 + 温和软削波防止任何数字削波失真
let peak = 0;
let sumSq = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const l = Math.tanh(revL[i] * 1.15);
  const r = Math.tanh(revR[i] * 1.15);
  revL[i] = l;
  revR[i] = r;
  const m = Math.max(Math.abs(l), Math.abs(r));
  if (m > peak) peak = m;
  sumSq += l * l + r * r;
}
const normGain = peak > 0 ? 0.92 / peak : 1.0;

// 写入标准 16-bit 44.1kHz Stereo WAV 文件
const dataBytes = TOTAL_SAMPLES * 4;
const wav = Buffer.alloc(44 + dataBytes);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + dataBytes, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);  // PCM
wav.writeUInt16LE(2, 22);  // Stereo
wav.writeUInt32LE(SR, 24);
wav.writeUInt32LE(SR * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(dataBytes, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const sL = Math.max(-32767, Math.min(32767, Math.round(revL[i] * normGain * 32767)));
  const sR = Math.max(-32767, Math.min(32767, Math.round(revR[i] * normGain * 32767)));
  wav.writeInt16LE(sL, offset);
  wav.writeInt16LE(sR, offset + 2);
  offset += 4;
}

fs.writeFileSync(path.join(OUT_DIR, 'cangfeng.wav'), wav);

const rms = Math.sqrt((sumSq * normGain * normGain) / (TOTAL_SAMPLES * 2));
console.log(JSON.stringify({
  status: 'ok',
  title: composition.title,
  bpm: BPM,
  bars: TOTAL_BARS,
  durationSec: Number((TOTAL_SAMPLES / SR).toFixed(2)),
  midiBytes: midiBuf.length,
  wavBytes: wav.length,
  peakLinear: Number((peak * normGain).toFixed(3)),
  rmsDb: Number((20 * Math.log10(Math.max(1e-6, rms))).toFixed(2)),
  noteCounts: Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, v.length])),
}, null, 2));
