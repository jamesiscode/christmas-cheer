import React from 'react';
import type PptxGenJSModule from 'pptxgenjs';
import { getSlideText } from '../data/slideDefaults';
import { getResolvedTeacherNote, resolveSlideSongId, SONG_CATALOG } from '../data/songs';
import { DEFAULT_SCHOOL_NAME, PIP_SPOTS } from '../data/teacherNotes';
import { BakedOfflineConfig, PostcardConfig, SongSettings } from '../types/presentation';

export interface DeckExportPayload {
  schoolName: string;
  textOverrides: Record<string, string>;
  postcardConfig: PostcardConfig;
  songSettings: SongSettings;
  deletedSlides: number[];
}

const OFFLINE_TEMPLATE_PATH = '/merry-christmas-offline-template.txt';
const OFFLINE_SOUNDFONT_PATHS = [
  '/soundfonts/acoustic_grand_piano-mp3.js',
  '/soundfonts/celesta-mp3.js',
  '/soundfonts/string_ensemble_1-mp3.js',
  '/soundfonts/acoustic_bass-mp3.js',
] as const;

let cachedOfflineTemplate: string | null = null;
let cachedOfflineSoundfonts: Record<string, string> | null = null;

function safeScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function loadOfflineTemplateAndSoundfonts(): Promise<{
  templateHtml: string;
  soundfonts: Record<string, string>;
}> {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    throw new Error(
      'You are already viewing an Offline HTML file. Open the web version to export a fresh offline copy.',
    );
  }

  const templatePromise =
    cachedOfflineTemplate !== null
      ? Promise.resolve(cachedOfflineTemplate)
      : fetch(OFFLINE_TEMPLATE_PATH, { cache: 'no-cache' }).then(async (res) => {
          if (!res.ok) {
            throw new Error(`Offline template could not be loaded (HTTP ${res.status}).`);
          }
          const html = await res.text();
          if (!html.includes('<div id="root">')) {
            throw new Error('Offline template is incomplete. Rebuild the app and try again.');
          }
          cachedOfflineTemplate = html;
          return html;
        });

  const soundfontsPromise =
    cachedOfflineSoundfonts !== null
      ? Promise.resolve(cachedOfflineSoundfonts)
      : Promise.all(
          OFFLINE_SOUNDFONT_PATHS.map(async (path) => {
            const res = await fetch(path);
            if (!res.ok) {
              throw new Error(`SoundFont asset missing: ${path} (HTTP ${res.status}).`);
            }
            const text = await res.text();
            return [path, text] as const;
          }),
        ).then((entries) => {
          const map: Record<string, string> = {};
          entries.forEach(([path, text]) => {
            map[path] = text;
          });
          cachedOfflineSoundfonts = map;
          return map;
        });

  const [templateHtml, soundfonts] = await Promise.all([templatePromise, soundfontsPromise]);
  return { templateHtml, soundfonts };
}

export async function exportOfflineHtml(payload: DeckExportPayload): Promise<void> {
  const { templateHtml, soundfonts } = await loadOfflineTemplateAndSoundfonts();
  const activeSchool = payload.schoolName.trim() || DEFAULT_SCHOOL_NAME;

  const bakedConfig: BakedOfflineConfig = {
    schoolName: activeSchool,
    textOverrides: payload.textOverrides,
    postcardConfig: payload.postcardConfig,
    songSettings: payload.songSettings,
    deletedSlides: payload.deletedSlides,
    exportedAt: new Date().toISOString(),
  };

  const bakedScriptTag = `<script id="ycps-offline-baked">window.__YCPS_OFFLINE_SOUNDFONTS__=${safeScriptJson(
    soundfonts,
  )};window.__YCPS_BAKED_CONFIG__=${safeScriptJson(bakedConfig)};</script>`;

  let html = templateHtml.replace(
    /<title>[\s\S]*?<\/title>/i,
    () => `<title>Merry Christmas! Open Day ESL Adventure — ${escapeHtmlText(activeSchool)}</title>`,
  );

  // Inject baked state + SoundFonts synchronously before the bundled module script runs
  if (/<script\b/i.test(html)) {
    html = html.replace(/<script\b/i, () => `${bakedScriptTag}\n<script`);
  } else {
    html = html.replace(/<\/head>/i, () => `${bakedScriptTag}\n</head>`);
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerBlobDownload(blob, 'Merry_Christmas_Open_Day_Offline.html');
}

/* ============================================================================
 * PowerPoint (.pptx) Export
 * ========================================================================== */

const TOTAL_SLIDES = 29;
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

const COLORS = {
  cream: 'FFFDF7',
  pine: '165B33',
  pineDark: '0E3420',
  berry: 'D62828',
  gold: 'D97706',
  goldSoft: 'FFFBEB',
  goldText: 'B45309',
  ink: '1C2A22',
  muted: '4A5D52',
  greenSoft: 'EEF5F0',
  redSoft: 'FEF2F2',
  blueSoft: 'EFF6FF',
  sand: 'F5EFE6',
  border: 'D8CFC2',
  white: 'FFFFFF',
};

function stripHex(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  const clean = color.replace('#', '').trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

interface RasterResult {
  data: string;
  width: number;
  height: number;
}

async function svgElementToPng(
  renderToStaticMarkup: (el: React.ReactElement) => string,
  element: React.ReactElement,
  scale = 2,
): Promise<RasterResult> {
  let markup = renderToStaticMarkup(element);

  // Parse viewBox dimensions for crisp proportional sizing
  const vbMatch = /viewBox="([^"]+)"/i.exec(markup);
  let vbW = 360;
  let vbH = 360;
  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      vbW = parts[2];
      vbH = parts[3];
    }
  }

  const pixelW = Math.round(vbW * scale);
  const pixelH = Math.round(vbH * scale);

  if (!/xmlns=/i.test(markup)) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  markup = markup.replace(
    /<svg\b([^>]*)>/i,
    (_m, attrs: string) =>
      `<svg${attrs.replace(/\s(?:width|height)="[^"]*"/gi, '')} width="${pixelW}" height="${pixelH}">`,
  );

  const svgBlob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const blobUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG illustration'));
      image.src = blobUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = pixelW;
    canvas.height = pixelH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, pixelW, pixelH);
    return {
      data: canvas.toDataURL('image/png'),
      width: pixelW,
      height: pixelH,
    };
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

async function getImageNaturalSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1000,
        height: img.naturalHeight || 700,
      });
    img.onerror = () => resolve({ width: 1000, height: 700 });
    img.src = src;
  });
}

function fitInBox(
  imgW: number,
  imgH: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
): { x: number; y: number; w: number; h: number } {
  const ratio = Math.min(boxW / Math.max(1, imgW), boxH / Math.max(1, imgH));
  const w = imgW * ratio;
  const h = imgH * ratio;
  return {
    x: boxX + (boxW - w) / 2,
    y: boxY + (boxH - h) / 2,
    w,
    h,
  };
}

export async function exportPowerPointDeck(payload: DeckExportPayload): Promise<void> {
  const [
    { default: PptxGenJS },
    { renderToStaticMarkup },
    art,
    { POSTCARD_BACK_IMG },
  ] = await Promise.all([
    import('pptxgenjs'),
    import('react-dom/server'),
    import('../components/StorybookArt'),
    import('../data/postcardAssets'),
  ]);

  const activeSchool = payload.schoolName.trim() || DEFAULT_SCHOOL_NAME;
  const deletedSet = new Set(payload.deletedSlides);
  const activeIndices = Array.from({ length: TOTAL_SLIDES }, (_, i) => i).filter(
    (i) => !deletedSet.has(i),
  );

  const rasterCache = new Map<string, Promise<RasterResult>>();
  const getArtPng = (key: string, elementFactory: () => React.ReactElement, scale = 2) => {
    const cached = rasterCache.get(key);
    if (cached) return cached;
    const p = svgElementToPng(renderToStaticMarkup, elementFactory(), scale);
    rasterCache.set(key, p);
    return p;
  };

  // Pre-render the core illustrations needed for active slides
  const neededArt: Record<string, () => React.ReactElement> = {
    rudolph: () => React.createElement(art.RudolphCardSvg),
    santa: () => React.createElement(art.SantaCardSvg),
    tree: () => React.createElement(art.ChristmasTreeSvg),
    treePip1: () => React.createElement(art.ChristmasTreeSvg, { includePip1: true }),
    gift: () => React.createElement(art.GiftBoxSvg),
    giftPip3: () => React.createElement(art.GiftBoxSvg, { includePip3: true }),
    pipFull: () => React.createElement(art.PipFull, { cheering: true }),
    tinyPip: () => React.createElement(art.TinyPipReferenceSvg),
    bells: () => React.createElement(art.JingleBellsSvg),
    bellsPip5: () => React.createElement(art.JingleBellsSvg, { showPip5: true }),
    rudolphPip5: () => React.createElement(art.RudolphCardSvg, { showPip5: true }),
    carolers: () => React.createElement(art.CarolersSvg),
    story1: () => React.createElement(art.StorySceneSvg, { pageNum: 1 }),
    story2: () => React.createElement(art.StorySceneSvg, { pageNum: 2 }),
    story3: () => React.createElement(art.StorySceneSvg, { pageNum: 3 }),
    story4: () => React.createElement(art.StorySceneSvg, { pageNum: 4 }),
    story5: () => React.createElement(art.StorySceneSvg, { pageNum: 5 }),
    story6: () => React.createElement(art.StorySceneSvg, { pageNum: 6 }),
    snowman: () => React.createElement(art.SnowmanSvg),
    sun: () => React.createElement(art.SunSvg),
    reindeer1: () => React.createElement(art.ReindeerSlotSvg, { variant: 1 }),
    reindeer2: () => React.createElement(art.ReindeerSlotSvg, { variant: 2 }),
    reindeer3: () => React.createElement(art.ReindeerSlotSvg, { variant: 3 }),
    reindeer4: () => React.createElement(art.ReindeerSlotSvg, { variant: 4 }),
    reindeer5: () => React.createElement(art.ReindeerSlotSvg, { isRudolph: true, variant: 5 }),
    puzzle: () => React.createElement(art.ChristmasPuzzleSvg),
    mittens: () => React.createElement(art.MittensSvg),
  };

  await Promise.all(
    Object.entries(neededArt).map(([k, factory]) => getArtPng(k, factory, 2)),
  );

  const backImgUrl = payload.postcardConfig.imageUrl || POSTCARD_BACK_IMG;
  const backImgSize = await getImageNaturalSize(backImgUrl);

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = `Merry Christmas Open Day ESL — ${activeSchool}`;
  pptx.subject = 'Merry Christmas K1-K3 Open Day ESL Presentation';
  pptx.company = activeSchool;

  const t = (slideIdx: number, key: string) => getSlideText(payload.textOverrides, slideIdx, key);

  const addHeaderChrome = (
    slide: PptxGenJSModule.Slide,
    activePos: number,
    activeTotal: number,
    dark = false,
  ) => {
    slide.background = { color: dark ? COLORS.pineDark : COLORS.cream };
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.45,
      y: 0.24,
      w: 5.4,
      h: 0.34,
      rectRadius: 0.5,
      fill: { color: dark ? '204B33' : COLORS.white },
      line: { color: dark ? '4E7A61' : COLORS.border, width: 1 },
    });
    slide.addText(activeSchool, {
      x: 0.58,
      y: 0.24,
      w: 5.14,
      h: 0.34,
      fontFace: 'Nunito',
      fontSize: 10.5,
      bold: true,
      color: dark ? 'FEF3C7' : COLORS.pine,
      valign: 'middle',
      margin: 0,
    });
    slide.addText(`${activePos} / ${activeTotal}`, {
      x: 11.4,
      y: 0.24,
      w: 1.48,
      h: 0.34,
      fontFace: 'Fredoka',
      fontSize: 11,
      bold: true,
      color: dark ? 'FEF3C7' : COLORS.pine,
      align: 'right',
      valign: 'middle',
      margin: 0,
    });
  };

  const addSpeakerNotes = (slide: PptxGenJSModule.Slide, slideIdx: number, extraNote?: string) => {
    const note = getResolvedTeacherNote(
      slideIdx,
      payload.songSettings.repeatMode,
      payload.songSettings.repeatedSongId,
    );
    const tip = note.tip.replace(DEFAULT_SCHOOL_NAME, activeSchool);
    const parts = [
      `Slide ${note.slideNumber}: ${note.title} (${note.mins})`,
      `HK EDB Curriculum Focus: ${note.edb}`,
      `Teacher Cue & Classroom Tip: ${tip}`,
    ];
    if (extraNote) {
      parts.push(extraNote);
    }
    slide.addNotes(parts.join('\n\n'));
  };

  const addCenteredArt = async (
    slide: PptxGenJSModule.Slide,
    artKey: string,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
  ) => {
    const img = await getArtPng(artKey, neededArt[artKey]);
    const pos = fitInBox(img.width, img.height, boxX, boxY, boxW, boxH);
    slide.addImage({
      data: img.data,
      x: pos.x,
      y: pos.y,
      w: pos.w,
      h: pos.h,
    });
  };

  for (let i = 0; i < activeIndices.length; i++) {
    const slideIdx = activeIndices[i];
    const activePos = i + 1;
    const activeTotal = activeIndices.length;
    const slide = pptx.addSlide();

    switch (slideIdx) {
      case 0: {
        addHeaderChrome(slide, activePos, activeTotal, true);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.65,
          w: 4.9,
          h: 0.42,
          rectRadius: 0.5,
          fill: { color: '27523A' },
          line: { color: 'FCD34D', width: 1 },
        });
        slide.addText(`${activeSchool} • Open Day`, {
          x: 0.8,
          y: 1.65,
          w: 4.6,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: 'FDE68A',
          valign: 'middle',
        });
        slide.addText(t(0, '0_0'), {
          x: 0.65,
          y: 2.35,
          w: 7.1,
          h: 2.3,
          fontFace: 'Fredoka',
          fontSize: 44,
          bold: true,
          color: COLORS.cream,
          valign: 'top',
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 4.95,
          w: 3.1,
          h: 0.72,
          rectRadius: 0.2,
          fill: { color: COLORS.berry },
        });
        slide.addText("Let's Start!", {
          x: 0.65,
          y: 4.95,
          w: 3.1,
          h: 0.72,
          fontFace: 'Fredoka',
          fontSize: 20,
          bold: true,
          color: COLORS.white,
          align: 'center',
          valign: 'middle',
        });
        slide.addShape(pptx.ShapeType.ellipse, {
          x: 8.2,
          y: 1.45,
          w: 4.4,
          h: 4.4,
          fill: { color: '1F4C32' },
          line: { color: 'FCD34D', width: 2.5 },
        });
        await addCenteredArt(slide, 'rudolph', 8.5, 1.7, 3.8, 3.9);
        addSpeakerNotes(slide, 0);
        break;
      }

      case 1: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(1, '1_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.68,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(1, '1_1'), {
          x: 0.6,
          y: 1.48,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.muted,
        });
        const stops = [
          { num: 'Stop 1', color: COLORS.berry, bg: COLORS.redSoft, tKey: '1_2', dKey: '1_3' },
          { num: 'Stop 2', color: COLORS.pine, bg: COLORS.greenSoft, tKey: '1_4', dKey: '1_5' },
          { num: 'Stop 3', color: COLORS.gold, bg: COLORS.goldSoft, tKey: '1_6', dKey: '1_7' },
          { num: 'Stop 4', color: '2563EB', bg: COLORS.blueSoft, tKey: '1_8', dKey: '1_9' },
          { num: 'Stop 5', color: COLORS.pine, bg: COLORS.greenSoft, tKey: '1_10', dKey: '1_11' },
          { num: 'Stop ★', color: COLORS.berry, bg: COLORS.redSoft, tKey: '1_12', dKey: '1_13' },
        ];
        stops.forEach((s, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const x = 0.6 + col * 4.1;
          const y = 2.1 + row * 2.45;
          const hasCustomStop1Desc =
            s.dKey === '1_3' && Object.prototype.hasOwnProperty.call(payload.textOverrides, '1_3');
          const desc =
            s.dKey === '1_3' && !hasCustomStop1Desc && payload.songSettings.repeatMode === 'repeat'
              ? SONG_CATALOG[payload.songSettings.repeatedSongId].scheduleStopDesc
              : t(1, s.dKey);

          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y,
            w: 3.9,
            h: 2.15,
            rectRadius: 0.1,
            fill: { color: s.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addText(s.num.toUpperCase(), {
            x: x + 0.24,
            y: y + 0.24,
            w: 3.4,
            h: 0.3,
            fontFace: 'Nunito',
            fontSize: 11,
            bold: true,
            color: s.color,
          });
          slide.addText(t(1, s.tKey), {
            x: x + 0.24,
            y: y + 0.56,
            w: 3.4,
            h: 0.55,
            fontFace: 'Fredoka',
            fontSize: 21,
            bold: true,
            color: COLORS.ink,
          });
          slide.addText(desc, {
            x: x + 0.24,
            y: y + 1.15,
            w: 3.4,
            h: 0.8,
            fontFace: 'Nunito',
            fontSize: 13.5,
            bold: true,
            color: COLORS.muted,
            valign: 'top',
          });
        });
        addSpeakerNotes(slide, 1);
        break;
      }

      case 2: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(2, '2_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.68,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.75,
          w: 5.7,
          h: 4.9,
          rectRadius: 0.1,
          fill: { color: COLORS.greenSoft },
          line: { color: 'A7F3D0', width: 1.5 },
        });
        await addCenteredArt(slide, 'pipFull', 0.85, 2.0, 2.6, 3.6);
        slide.addText('Big Pip!', {
          x: 1.15,
          y: 5.75,
          w: 2.0,
          h: 0.42,
          fontFace: 'Fredoka',
          fontSize: 16,
          bold: true,
          color: COLORS.pine,
          align: 'center',
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 3.85,
          y: 2.55,
          w: 2.15,
          h: 3.2,
          rectRadius: 0.1,
          fill: { color: COLORS.white },
          line: { color: 'FBBF24', width: 2, dashType: 'dash' },
        });
        slide.addText('LOOK FOR THIS!', {
          x: 3.95,
          y: 2.7,
          w: 1.95,
          h: 0.3,
          fontFace: 'Nunito',
          fontSize: 10,
          bold: true,
          color: COLORS.berry,
          align: 'center',
        });
        await addCenteredArt(slide, 'tinyPip', 4.15, 3.1, 1.55, 1.55);
        slide.addText('Tiny Sneaky Pip!', {
          x: 3.95,
          y: 4.8,
          w: 1.95,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 14,
          bold: true,
          color: COLORS.ink,
          align: 'center',
        });

        slide.addText(t(2, '2_1').toUpperCase(), {
          x: 6.65,
          y: 1.78,
          w: 6.0,
          h: 0.36,
          fontFace: 'Nunito',
          fontSize: 13,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(t(2, '2_2'), {
          x: 6.65,
          y: 2.15,
          w: 6.0,
          h: 1.05,
          fontFace: 'Fredoka',
          fontSize: 25,
          bold: true,
          color: COLORS.ink,
        });
        [
          { key: '2_3', bg: COLORS.sand },
          { key: '2_4', bg: COLORS.redSoft },
          { key: '2_5', bg: COLORS.goldSoft },
        ].forEach((r, idx) => {
          const ry = 3.45 + idx * 1.1;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 6.65,
            y: ry,
            w: 6.0,
            h: 0.92,
            rectRadius: 0.08,
            fill: { color: r.bg },
          });
          slide.addText(t(2, r.key), {
            x: 6.9,
            y: ry,
            w: 5.5,
            h: 0.92,
            fontFace: 'Nunito',
            fontSize: 15.5,
            bold: true,
            color: COLORS.ink,
            valign: 'middle',
          });
        });
        addSpeakerNotes(slide, 2);
        break;
      }

      case 3: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(3, '3_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(3, '3_1'), {
          x: 0.6,
          y: 1.45,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });
        const phonics = [
          { letter: 'Ss', sound: '/s/', wKey: '3_2', aKey: '3_3', color: COLORS.berry, bg: COLORS.redSoft, artKey: 'santa' },
          { letter: 'Rr', sound: '/r/', wKey: '3_4', aKey: '3_5', color: COLORS.goldText, bg: COLORS.goldSoft, artKey: 'rudolph' },
          { letter: 'Tt', sound: '/t/', wKey: '3_6', aKey: '3_7', color: COLORS.pine, bg: COLORS.greenSoft, artKey: 'treePip1' },
          { letter: 'Gg', sound: '/g/', wKey: '3_8', aKey: '3_9', color: '2563EB', bg: COLORS.blueSoft, artKey: 'gift' },
        ];
        for (let idx = 0; idx < phonics.length; idx++) {
          const c = phonics[idx];
          const x = 0.6 + idx * 3.08;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.05,
            w: 2.88,
            h: 4.85,
            rectRadius: 0.1,
            fill: { color: c.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addText(`${c.letter}  ${c.sound}`, {
            x,
            y: 2.22,
            w: 2.88,
            h: 0.62,
            fontFace: 'Fredoka',
            fontSize: 28,
            bold: true,
            color: c.color,
            align: 'center',
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.24,
            y: 2.95,
            w: 2.4,
            h: 2.4,
            rectRadius: 0.08,
            fill: { color: COLORS.white },
          });
          await addCenteredArt(slide, c.artKey, x + 0.34, 3.05, 2.2, 2.2);
          slide.addText(t(3, c.wKey), {
            x: x + 0.15,
            y: 5.5,
            w: 2.58,
            h: 0.5,
            fontFace: 'Fredoka',
            fontSize: 24,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          slide.addText(t(3, c.aKey), {
            x: x + 0.15,
            y: 6.02,
            w: 2.58,
            h: 0.7,
            fontFace: 'Nunito',
            fontSize: 13.5,
            bold: true,
            color: COLORS.muted,
            align: 'center',
            valign: 'top',
          });
        }
        addSpeakerNotes(slide, 3);
        break;
      }

      case 4:
      case 12:
      case 26: {
        addHeaderChrome(slide, activePos, activeTotal);
        const effectiveSongId = resolveSlideSongId(
          slideIdx,
          payload.songSettings.repeatMode,
          payload.songSettings.repeatedSongId,
        );
        const meta = SONG_CATALOG[effectiveSongId];
        const roundNum = slideIdx === 4 ? 1 : slideIdx === 12 ? 2 : 3;
        const badge =
          payload.songSettings.repeatMode === 'repeat'
            ? `Practice Song (${roundNum}/3) • ${meta.badgeText}`
            : `Song ${roundNum} • ${meta.badgeText}`;
        const songTitle = t(meta.originalSlideIdx, meta.titleKey);
        const actionTip = t(meta.originalSlideIdx, meta.tipKey);
        const tempoPct = Math.round(payload.songSettings.tempo * 100);

        slide.addText(`${badge}   •   Tempo Preference: ${tempoPct}%`, {
          x: 0.6,
          y: 0.78,
          w: 9.0,
          h: 0.32,
          fontFace: 'Nunito',
          fontSize: 11.5,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(songTitle, {
          x: 0.6,
          y: 1.08,
          w: 11.8,
          h: 0.68,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.92,
          w: 4.8,
          h: 4.9,
          rectRadius: 0.1,
          fill: { color: stripHex(meta.cardBg, COLORS.goldSoft) },
          line: { color: COLORS.border, width: 1 },
        });
        const songArtKey =
          effectiveSongId === 'jingle'
            ? slideIdx === 26
              ? 'bellsPip5'
              : 'bells'
            : effectiveSongId === 'rudolph'
              ? slideIdx === 26
                ? 'rudolphPip5'
                : 'rudolph'
              : 'carolers';
        await addCenteredArt(slide, songArtKey, 0.9, 2.12, 4.2, 3.75);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.9,
          y: 6.02,
          w: 4.2,
          h: 0.56,
          rectRadius: 0.5,
          fill: { color: COLORS.white },
        });
        slide.addText(actionTip, {
          x: 1.05,
          y: 6.02,
          w: 3.9,
          h: 0.56,
          fontFace: 'Nunito',
          fontSize: 13,
          bold: true,
          color: COLORS.pine,
          align: 'center',
          valign: 'middle',
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 5.7,
          y: 1.92,
          w: 7.0,
          h: 4.9,
          rectRadius: 0.1,
          fill: { color: COLORS.sand },
          line: { color: COLORS.border, width: 1 },
        });
        const lyricLines = meta.lyricKeys.map((k, idx) => ({
          text: t(meta.originalSlideIdx, k),
          options: {
            fontFace: 'Fredoka',
            fontSize: effectiveSongId === 'jingle' ? 24 : 25,
            bold: true,
            color:
              meta.lastLineHighlight && idx === meta.lyricKeys.length - 1
                ? COLORS.berry
                : COLORS.ink,
            paraSpaceAfter: 14,
            breakLine: true,
          },
        }));
        slide.addText(lyricLines, {
          x: 6.1,
          y: 2.3,
          w: 6.2,
          h: 4.15,
          valign: 'middle',
        });

        addSpeakerNotes(
          slide,
          slideIdx,
          'Note: Interactive PowerPoint slides do not include built-in SoundFont audio or automatic karaoke highlighting. Lead singing live or play classroom audio alongside this slide.',
        );
        break;
      }

      case 5: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText('MOVEMENT BREAK 1 • STAND UP!', {
          x: 0.6,
          y: 0.78,
          w: 12.1,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: COLORS.goldText,
          align: 'center',
        });
        slide.addText(t(5, '5_0'), {
          x: 0.6,
          y: 1.12,
          w: 12.1,
          h: 0.68,
          fontFace: 'Fredoka',
          fontSize: 33,
          bold: true,
          color: COLORS.pine,
          align: 'center',
        });
        const moves = [
          { num: '★', color: COLORS.gold, bg: COLORS.goldSoft, tKey: '5_1', dKey: '5_2' },
          { num: '❄', color: COLORS.pine, bg: COLORS.greenSoft, tKey: '5_3', dKey: '5_4' },
          { num: '✦', color: '2563EB', bg: COLORS.blueSoft, tKey: '5_5', dKey: '5_6' },
        ];
        moves.forEach((m, idx) => {
          const x = 0.65 + idx * 4.1;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.05,
            w: 3.85,
            h: 4.75,
            rectRadius: 0.1,
            fill: { color: m.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 1.32,
            y: 2.55,
            w: 1.2,
            h: 1.2,
            rectRadius: 0.25,
            fill: { color: m.color },
          });
          slide.addText(m.num, {
            x: x + 1.32,
            y: 2.55,
            w: 1.2,
            h: 1.2,
            fontFace: 'Fredoka',
            fontSize: 36,
            bold: true,
            color: COLORS.white,
            align: 'center',
            valign: 'middle',
          });
          slide.addText(t(5, m.tKey), {
            x: x + 0.25,
            y: 4.05,
            w: 3.35,
            h: 0.72,
            fontFace: 'Fredoka',
            fontSize: 22,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          slide.addText(t(5, m.dKey), {
            x: x + 0.25,
            y: 4.85,
            w: 3.35,
            h: 1.3,
            fontFace: 'Nunito',
            fontSize: 16,
            bold: true,
            color: COLORS.muted,
            align: 'center',
            valign: 'top',
          });
        });
        addSpeakerNotes(slide, 5);
        break;
      }

      case 6:
      case 7:
      case 8:
      case 9:
      case 10:
      case 11: {
        addHeaderChrome(slide, activePos, activeTotal);
        const pageNum = slideIdx - 5; // 1..6
        const badges: Record<number, string> = {
          1: 'Chant: "Shine, shine, red nose, shine!"',
          2: 'Empathy Moment',
          3: 'Prediction Question',
          4: 'Shout: "YES, SANTA!"',
          5: 'Spread Your Wings!',
          6: 'The Happy Ending!',
        };
        const promptStyles: Record<number, { bg: string; border: string; text: string }> = {
          1: { bg: COLORS.goldSoft, border: 'FDE68A', text: '92400E' },
          2: { bg: COLORS.blueSoft, border: 'BFDBFE', text: '1E3A8A' },
          3: { bg: COLORS.redSoft, border: 'FECACA', text: '991B1B' },
          4: { bg: COLORS.greenSoft, border: 'A7F3D0', text: COLORS.pine },
          5: { bg: COLORS.goldSoft, border: 'FDE68A', text: '92400E' },
          6: { bg: COLORS.greenSoft, border: '6EE7B7', text: COLORS.pine },
        };

        slide.addText(`STORY TIME • PAGE ${pageNum} OF 6`, {
          x: 0.6,
          y: 0.78,
          w: 5.5,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 11.5,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(badges[pageNum], {
          x: 7.4,
          y: 0.78,
          w: 5.3,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 11.5,
          bold: true,
          color: pageNum === 3 || pageNum === 6 ? COLORS.berry : COLORS.pine,
          align: 'right',
        });

        await addCenteredArt(slide, `story${pageNum}`, 0.6, 1.3, 6.25, 5.4);

        const titleColor = pageNum === 3 || pageNum === 6 ? COLORS.berry : COLORS.pine;
        slide.addText(t(slideIdx, `${slideIdx}_0`), {
          x: 7.2,
          y: 1.35,
          w: 5.5,
          h: 1.0,
          fontFace: 'Fredoka',
          fontSize: 30,
          bold: true,
          color: titleColor,
        });
        slide.addText(t(slideIdx, `${slideIdx}_1`), {
          x: 7.2,
          y: 2.45,
          w: 5.5,
          h: 1.35,
          fontFace: 'Nunito',
          fontSize: 18,
          bold: true,
          color: COLORS.ink,
          valign: 'top',
        });
        slide.addText(t(slideIdx, `${slideIdx}_2`), {
          x: 7.2,
          y: 3.85,
          w: 5.5,
          h: 1.5,
          fontFace: 'Nunito',
          fontSize: 18,
          bold: true,
          color: COLORS.ink,
          valign: 'top',
        });
        const ps = promptStyles[pageNum];
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 7.2,
          y: 5.55,
          w: 5.5,
          h: 1.1,
          rectRadius: 0.08,
          fill: { color: ps.bg },
          line: { color: ps.border, width: 1.5 },
        });
        slide.addText(t(slideIdx, `${slideIdx}_3`), {
          x: 7.45,
          y: 5.62,
          w: 5.0,
          h: 0.96,
          fontFace: 'Nunito',
          fontSize: 15.5,
          bold: true,
          color: ps.text,
          valign: 'middle',
        });
        addSpeakerNotes(slide, slideIdx);
        break;
      }

      case 13: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(13, '13_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(13, '13_1'), {
          x: 0.6,
          y: 1.46,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });

        const questions = [
          { qKey: '13_2', bg: COLORS.greenSoft, opts: ['Sad', 'Happy!'], x: 0.6 },
          { qKey: '13_3', bg: COLORS.sand, opts: ['Red Nose!', 'Snowball'], x: 6.85 },
        ];
        questions.forEach((q) => {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: q.x,
            y: 2.08,
            w: 5.88,
            h: 4.8,
            rectRadius: 0.1,
            fill: { color: q.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addText(t(13, q.qKey), {
            x: q.x + 0.25,
            y: 2.3,
            w: 5.38,
            h: 0.85,
            fontFace: 'Fredoka',
            fontSize: 22,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          q.opts.forEach((label, oIdx) => {
            const ox = q.x + 0.3 + oIdx * 2.74;
            slide.addShape(pptx.ShapeType.roundRect, {
              x: ox,
              y: 3.35,
              w: 2.54,
              h: 2.95,
              rectRadius: 0.1,
              fill: { color: COLORS.white },
              line: { color: COLORS.border, width: 1.2 },
            });
            slide.addText(label, {
              x: ox + 0.1,
              y: 3.35,
              w: 2.34,
              h: 2.95,
              fontFace: 'Fredoka',
              fontSize: 24,
              bold: true,
              color: COLORS.ink,
              align: 'center',
              valign: 'middle',
            });
          });
        });

        addSpeakerNotes(
          slide,
          13,
          'Answer Key: Q1 = Happy! | Q2 = Red Nose!',
        );
        break;
      }

      case 14: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText('POSITIVE VALUES • BE KIND LIKE RUDOLPH!', {
          x: 0.6,
          y: 0.78,
          w: 12.1,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: COLORS.berry,
          align: 'center',
        });
        slide.addText(t(14, '14_0'), {
          x: 0.6,
          y: 1.12,
          w: 12.1,
          h: 0.68,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
          align: 'center',
        });
        const vals = [
          { num: '1', color: COLORS.gold, bg: COLORS.goldSoft, tKey: '14_1', dKey: '14_2' },
          { num: '2', color: COLORS.berry, bg: COLORS.redSoft, tKey: '14_3', dKey: '14_4' },
          { num: '3', color: COLORS.pine, bg: COLORS.greenSoft, tKey: '14_5', dKey: '14_6' },
        ];
        vals.forEach((v, idx) => {
          const x = 0.65 + idx * 4.1;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.05,
            w: 3.85,
            h: 4.75,
            rectRadius: 0.1,
            fill: { color: v.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.ellipse, {
            x: x + 1.32,
            y: 2.55,
            w: 1.2,
            h: 1.2,
            fill: { color: v.color },
          });
          slide.addText(v.num, {
            x: x + 1.32,
            y: 2.55,
            w: 1.2,
            h: 1.2,
            fontFace: 'Fredoka',
            fontSize: 32,
            bold: true,
            color: COLORS.white,
            align: 'center',
            valign: 'middle',
          });
          slide.addText(t(14, v.tKey), {
            x: x + 0.25,
            y: 4.05,
            w: 3.35,
            h: 0.72,
            fontFace: 'Fredoka',
            fontSize: 22,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          slide.addText(t(14, v.dKey), {
            x: x + 0.25,
            y: 4.85,
            w: 3.35,
            h: 1.3,
            fontFace: 'Nunito',
            fontSize: 16,
            bold: true,
            color: COLORS.muted,
            align: 'center',
            valign: 'top',
          });
        });
        addSpeakerNotes(slide, 14);
        break;
      }

      case 15: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText('MOVEMENT BREAK 2 • STAND UP!', {
          x: 0.6,
          y: 0.78,
          w: 9.0,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(t(15, '15_0'), {
          x: 0.6,
          y: 1.1,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        const actionCards = [
          { tKey: '15_1', dKey: '15_2', color: COLORS.pine, bg: COLORS.greenSoft },
          { tKey: '15_3', dKey: '15_4', color: '2563EB', bg: COLORS.blueSoft },
          { tKey: '15_5', dKey: '15_6', color: '0284C7', bg: 'E0F2FE' },
          { tKey: '15_7', dKey: '15_8', color: COLORS.gold, bg: COLORS.goldSoft },
          { tKey: '15_9', dKey: '15_10', color: COLORS.berry, bg: COLORS.redSoft },
        ];
        actionCards.forEach((c, idx) => {
          const x = 0.6 + idx * 2.46;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.0,
            w: 2.3,
            h: 4.5,
            rectRadius: 0.1,
            fill: { color: c.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.65,
            y: 2.45,
            w: 1.0,
            h: 1.0,
            rectRadius: 0.25,
            fill: { color: c.color },
          });
          slide.addText(String(idx + 1), {
            x: x + 0.65,
            y: 2.45,
            w: 1.0,
            h: 1.0,
            fontFace: 'Fredoka',
            fontSize: 28,
            bold: true,
            color: COLORS.white,
            align: 'center',
            valign: 'middle',
          });
          slide.addText(t(15, c.tKey), {
            x: x + 0.14,
            y: 3.7,
            w: 2.02,
            h: 0.85,
            fontFace: 'Fredoka',
            fontSize: 18,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          slide.addText(t(15, c.dKey), {
            x: x + 0.14,
            y: 4.65,
            w: 2.02,
            h: 1.5,
            fontFace: 'Nunito',
            fontSize: 13.5,
            bold: true,
            color: COLORS.muted,
            align: 'center',
            valign: 'top',
          });
        });
        addSpeakerNotes(
          slide,
          15,
          'Note: Interactive spin wheel animation is not included in PowerPoint. Call out actions 1–5 live for the class!',
        );
        break;
      }

      case 16: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.5,
          w: 5.2,
          h: 5.0,
          rectRadius: 0.1,
          fill: { color: COLORS.greenSoft },
          line: { color: 'A7F3D0', width: 1.5 },
        });
        await addCenteredArt(slide, 'giftPip3', 1.2, 2.0, 4.0, 4.0);
        slide.addText('READY, SET, PLAY!', {
          x: 6.25,
          y: 1.85,
          w: 6.4,
          h: 0.4,
          fontFace: 'Nunito',
          fontSize: 13,
          bold: true,
          color: COLORS.goldText,
        });
        slide.addText(t(16, '16_0'), {
          x: 6.25,
          y: 2.35,
          w: 6.4,
          h: 1.65,
          fontFace: 'Fredoka',
          fontSize: 38,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(16, '16_1'), {
          x: 6.25,
          y: 4.15,
          w: 6.4,
          h: 1.35,
          fontFace: 'Nunito',
          fontSize: 18,
          bold: true,
          color: COLORS.muted,
        });
        addSpeakerNotes(slide, 16);
        break;
      }

      case 17: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(17, '17_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(17, '17_1'), {
          x: 0.6,
          y: 1.45,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 2.08,
          w: 4.1,
          h: 4.7,
          rectRadius: 0.1,
          fill: { color: COLORS.pine },
        });
        slide.addText('?', {
          x: 0.6,
          y: 2.55,
          w: 4.1,
          h: 2.8,
          fontFace: 'Fredoka',
          fontSize: 120,
          bold: true,
          color: 'FCD34D',
          align: 'center',
          valign: 'middle',
        });
        slide.addText('Mystery Friend', {
          x: 0.6,
          y: 5.65,
          w: 4.1,
          h: 0.55,
          fontFace: 'Fredoka',
          fontSize: 20,
          bold: true,
          color: 'D1FAE5',
          align: 'center',
        });

        const clues = [
          { key: '17_2', bg: COLORS.redSoft, border: 'FECACA' },
          { key: '17_3', bg: COLORS.greenSoft, border: 'A7F3D0' },
          { key: '17_4', bg: COLORS.goldSoft, border: 'FDE68A' },
        ];
        clues.forEach((c, idx) => {
          const y = 2.25 + idx * 1.5;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 5.05,
            y,
            w: 7.68,
            h: 1.25,
            rectRadius: 0.08,
            fill: { color: c.bg },
            line: { color: c.border, width: 1.5 },
          });
          slide.addText(t(17, c.key), {
            x: 5.35,
            y,
            w: 7.1,
            h: 1.25,
            fontFace: 'Fredoka',
            fontSize: 24,
            bold: true,
            color: COLORS.ink,
            valign: 'middle',
          });
        });
        addSpeakerNotes(
          slide,
          17,
          'Note: All 3 clues are displayed on the slide in PowerPoint (use PowerPoint Appear animations if you want step-by-step reveal). Answer on next slide: Santa Claus!',
        );
        break;
      }

      case 18: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.3,
          w: 5.4,
          h: 5.4,
          rectRadius: 0.1,
          fill: { color: COLORS.redSoft },
          line: { color: 'FECACA', width: 2.5 },
        });
        await addCenteredArt(slide, 'santa', 1.0, 1.6, 4.6, 4.8);
        slide.addText('TA-DA! YOU GUESSED IT!', {
          x: 6.4,
          y: 1.9,
          w: 6.2,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 13.5,
          bold: true,
          color: COLORS.goldText,
        });
        slide.addText(t(18, '18_0'), {
          x: 6.4,
          y: 2.5,
          w: 6.2,
          h: 1.4,
          fontFace: 'Fredoka',
          fontSize: 48,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(t(18, '18_1'), {
          x: 6.4,
          y: 4.1,
          w: 6.2,
          h: 1.2,
          fontFace: 'Fredoka',
          fontSize: 24,
          bold: true,
          color: COLORS.pine,
        });
        addSpeakerNotes(slide, 18);
        break;
      }

      case 19: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(19, '19_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(19, '19_1'), {
          x: 0.6,
          y: 1.46,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });
        const numColors = [COLORS.pine, COLORS.berry, COLORS.gold, COLORS.pine, COLORS.berry];
        for (let idx = 0; idx < 5; idx++) {
          const x = 0.6 + idx * 2.46;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.1,
            w: 2.3,
            h: 3.65,
            rectRadius: 0.1,
            fill: { color: COLORS.white },
            line: { color: '6EE7B7', width: 2 },
          });
          await addCenteredArt(slide, `reindeer${idx + 1}`, x + 0.2, 2.28, 1.9, 2.3);
          slide.addText(String(idx + 1), {
            x,
            y: 4.75,
            w: 2.3,
            h: 0.8,
            fontFace: 'Fredoka',
            fontSize: 36,
            bold: true,
            color: numColors[idx],
            align: 'center',
          });
        }
        slide.addText(t(19, '19_2'), {
          x: 0.6,
          y: 6.08,
          w: 12.1,
          h: 0.6,
          fontFace: 'Fredoka',
          fontSize: 22,
          bold: true,
          color: COLORS.muted,
          align: 'center',
        });
        addSpeakerNotes(slide, 19);
        break;
      }

      case 20: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(20, '20_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(20, '20_1'), {
          x: 0.6,
          y: 1.46,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });
        const opts = [
          { key: '20_2', bg: COLORS.greenSoft, artKey: 'snowman' },
          { key: '20_3', bg: COLORS.sand, artKey: 'tree' },
          { key: '20_4', bg: COLORS.greenSoft, artKey: 'sun' },
          { key: '20_5', bg: COLORS.sand, artKey: 'gift' },
        ];
        for (let idx = 0; idx < opts.length; idx++) {
          const o = opts[idx];
          const x = 0.6 + idx * 3.08;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.1,
            w: 2.88,
            h: 4.5,
            rectRadius: 0.1,
            fill: { color: o.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.24,
            y: 2.4,
            w: 2.4,
            h: 2.75,
            rectRadius: 0.08,
            fill: { color: COLORS.white },
          });
          await addCenteredArt(slide, o.artKey, x + 0.36, 2.52, 2.16, 2.5);
          slide.addText(t(20, o.key), {
            x: x + 0.15,
            y: 5.4,
            w: 2.58,
            h: 0.85,
            fontFace: 'Fredoka',
            fontSize: 22,
            bold: true,
            color: COLORS.ink,
            align: 'center',
            valign: 'middle',
          });
        }
        addSpeakerNotes(
          slide,
          20,
          'Answer: C (Hot Sun) — Snowman, Christmas Tree, and Gift Box belong to Winter Christmas.',
        );
        break;
      }

      case 21: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(21, '21_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(21, '21_1'), {
          x: 0.6,
          y: 1.46,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });

        const seq = ['tree', 'gift', 'tree', 'gift'] as const;
        for (let idx = 0; idx < seq.length; idx++) {
          const x = 1.0 + idx * 2.3;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.25,
            w: 2.05,
            h: 2.05,
            rectRadius: 0.1,
            fill: { color: idx % 2 === 0 ? COLORS.greenSoft : COLORS.sand },
            line: { color: COLORS.border, width: 1 },
          });
          await addCenteredArt(slide, seq[idx], x + 0.18, 2.42, 1.7, 1.7);
        }
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 10.2,
          y: 2.25,
          w: 2.05,
          h: 2.05,
          rectRadius: 0.1,
          fill: { color: COLORS.white },
          line: { color: COLORS.gold, width: 2.5, dashType: 'dash' },
        });
        slide.addText('?', {
          x: 10.2,
          y: 2.25,
          w: 2.05,
          h: 2.05,
          fontFace: 'Fredoka',
          fontSize: 64,
          bold: true,
          color: COLORS.gold,
          align: 'center',
          valign: 'middle',
        });

        const choices = [
          { x: 2.1, key: '21_2', artKey: 'tree', bg: COLORS.greenSoft, border: '6EE7B7' },
          { x: 6.9, key: '21_3', artKey: 'snowman', bg: COLORS.sand, border: 'FCD34D' },
        ];
        for (const ch of choices) {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: ch.x,
            y: 4.85,
            w: 4.3,
            h: 1.45,
            rectRadius: 0.08,
            fill: { color: ch.bg },
            line: { color: ch.border, width: 2 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: ch.x + 0.2,
            y: 5.05,
            w: 1.05,
            h: 1.05,
            rectRadius: 0.06,
            fill: { color: COLORS.white },
          });
          await addCenteredArt(slide, ch.artKey, ch.x + 0.28, 5.13, 0.9, 0.9);
          slide.addText(t(21, ch.key), {
            x: ch.x + 1.4,
            y: 4.95,
            w: 2.75,
            h: 1.25,
            fontFace: 'Fredoka',
            fontSize: 22,
            bold: true,
            color: COLORS.ink,
            valign: 'middle',
          });
        }
        addSpeakerNotes(slide, 21, 'Answer: A. Christmas Tree (ABAB pattern: Tree, Gift, Tree, Gift, Tree).');
        break;
      }

      case 22: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText('TEAMWORK • PROBLEM SOLVING', {
          x: 0.6,
          y: 0.78,
          w: 7.5,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(t(22, '22_0'), {
          x: 0.6,
          y: 1.1,
          w: 8.5,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 9.85,
          y: 0.98,
          w: 2.88,
          h: 0.62,
          rectRadius: 0.5,
          fill: { color: COLORS.goldSoft },
          line: { color: 'FCD34D', width: 1.5 },
        });
        slide.addText('Puzzle Timer: 04:00', {
          x: 9.85,
          y: 0.98,
          w: 2.88,
          h: 0.62,
          fontFace: 'Fredoka',
          fontSize: 15,
          bold: true,
          color: COLORS.goldText,
          align: 'center',
          valign: 'middle',
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.95,
          w: 6.2,
          h: 4.8,
          rectRadius: 0.1,
          fill: { color: COLORS.greenSoft },
          line: { color: 'A7F3D0', width: 1.5 },
        });
        await addCenteredArt(slide, 'puzzle', 1.5, 2.2, 4.4, 4.3);

        slide.addText(t(22, '22_1'), {
          x: 7.15,
          y: 2.15,
          w: 5.55,
          h: 1.5,
          fontFace: 'Nunito',
          fontSize: 18,
          bold: true,
          color: COLORS.ink,
          valign: 'top',
        });
        slide.addText(
          '• Look carefully at the picture.\n• Find the corner pieces first.\n• Help your friends and take turns.',
          {
            x: 7.15,
            y: 3.75,
            w: 5.55,
            h: 1.7,
            fontFace: 'Nunito',
            fontSize: 17,
            bold: true,
            color: COLORS.muted,
          },
        );
        slide.addText(t(22, '22_2'), {
          x: 7.15,
          y: 5.65,
          w: 5.55,
          h: 0.75,
          fontFace: 'Fredoka',
          fontSize: 22,
          bold: true,
          color: COLORS.berry,
        });
        addSpeakerNotes(
          slide,
          22,
          'Note: PowerPoint displays a static 04:00 cue instead of a live countdown timer.',
        );
        break;
      }

      case 23: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.3,
          w: 5.0,
          h: 5.4,
          rectRadius: 0.1,
          fill: { color: COLORS.redSoft },
          line: { color: 'FECACA', width: 1.5 },
        });
        await addCenteredArt(slide, 'mittens', 0.95, 1.75, 4.3, 4.5);

        slide.addText('MOVEMENT BREAK 3 • PRE-WRITING WARM-UP', {
          x: 6.0,
          y: 1.25,
          w: 6.7,
          h: 0.36,
          fontFace: 'Nunito',
          fontSize: 11.5,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(23, '23_0'), {
          x: 6.0,
          y: 1.68,
          w: 6.7,
          h: 0.95,
          fontFace: 'Fredoka',
          fontSize: 32,
          bold: true,
          color: COLORS.pine,
        });
        [
          { n: '1', key: '23_1', bg: COLORS.greenSoft, badge: COLORS.pine },
          { n: '2', key: '23_2', bg: COLORS.goldSoft, badge: COLORS.gold },
          { n: '3', key: '23_3', bg: COLORS.redSoft, badge: COLORS.berry },
        ].forEach((s, idx) => {
          const y = 2.88 + idx * 1.3;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 6.0,
            y,
            w: 6.7,
            h: 1.08,
            rectRadius: 0.08,
            fill: { color: s.bg },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 6.22,
            y: y + 0.22,
            w: 0.64,
            h: 0.64,
            rectRadius: 0.12,
            fill: { color: s.badge },
          });
          slide.addText(s.n, {
            x: 6.22,
            y: y + 0.22,
            w: 0.64,
            h: 0.64,
            fontFace: 'Fredoka',
            fontSize: 18,
            bold: true,
            color: COLORS.white,
            align: 'center',
            valign: 'middle',
          });
          slide.addText(t(23, s.key), {
            x: 7.05,
            y,
            w: 5.45,
            h: 1.08,
            fontFace: 'Nunito',
            fontSize: 16.5,
            bold: true,
            color: COLORS.ink,
            valign: 'middle',
          });
        });
        addSpeakerNotes(slide, 23);
        break;
      }

      case 24: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(24, '24_0'), {
          x: 0.6,
          y: 0.82,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 31,
          bold: true,
          color: COLORS.pine,
        });
        slide.addText(t(24, '24_1'), {
          x: 0.6,
          y: 1.46,
          w: 12.1,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 16,
          bold: true,
          color: COLORS.goldText,
        });
        const steps = [
          { n: 'Step 1', color: COLORS.gold, bg: COLORS.goldSoft, tKey: '24_2', dKey: '24_3' },
          { n: 'Step 2', color: COLORS.pine, bg: COLORS.greenSoft, tKey: '24_4', dKey: '24_5' },
          { n: 'Step 3', color: '2563EB', bg: COLORS.blueSoft, tKey: '24_6', dKey: '24_7' },
        ];
        steps.forEach((s, idx) => {
          const x = 0.65 + idx * 4.1;
          slide.addShape(pptx.ShapeType.roundRect, {
            x,
            y: 2.1,
            w: 3.85,
            h: 4.7,
            rectRadius: 0.1,
            fill: { color: s.bg },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addShape(pptx.ShapeType.roundRect, {
            x: x + 1.15,
            y: 2.5,
            w: 1.55,
            h: 0.52,
            rectRadius: 0.5,
            fill: { color: s.color },
          });
          slide.addText(s.n, {
            x: x + 1.15,
            y: 2.5,
            w: 1.55,
            h: 0.52,
            fontFace: 'Fredoka',
            fontSize: 16,
            bold: true,
            color: COLORS.white,
            align: 'center',
            valign: 'middle',
          });
          slide.addText(t(24, s.tKey), {
            x: x + 0.25,
            y: 3.55,
            w: 3.35,
            h: 0.85,
            fontFace: 'Fredoka',
            fontSize: 24,
            bold: true,
            color: COLORS.ink,
            align: 'center',
          });
          slide.addText(t(24, s.dKey), {
            x: x + 0.25,
            y: 4.55,
            w: 3.35,
            h: 1.6,
            fontFace: 'Nunito',
            fontSize: 16,
            bold: true,
            color: COLORS.muted,
            align: 'center',
            valign: 'top',
          });
        });
        addSpeakerNotes(slide, 24);
        break;
      }

      case 25: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText(t(25, '25_0'), {
          x: 0.6,
          y: 0.82,
          w: 8.8,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 28,
          bold: true,
          color: COLORS.pine,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 9.85,
          y: 0.88,
          w: 2.88,
          h: 0.56,
          rectRadius: 0.5,
          fill: { color: COLORS.goldSoft },
          line: { color: 'FCD34D', width: 1.5 },
        });
        slide.addText('Craft Timer: 07:00', {
          x: 9.85,
          y: 0.88,
          w: 2.88,
          h: 0.56,
          fontFace: 'Fredoka',
          fontSize: 14.5,
          bold: true,
          color: COLORS.goldText,
          align: 'center',
          valign: 'middle',
        });

        // Left Word Bank
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.68,
          w: 3.35,
          h: 5.2,
          rectRadius: 0.1,
          fill: { color: COLORS.sand },
          line: { color: COLORS.border, width: 1.5 },
        });
        slide.addText(t(25, '25_1'), {
          x: 0.8,
          y: 1.88,
          w: 2.95,
          h: 0.5,
          fontFace: 'Fredoka',
          fontSize: 20,
          bold: true,
          color: COLORS.pine,
          align: 'center',
        });
        const bankItems = [
          { key: '25_2', color: COLORS.berry },
          { key: '25_3', color: COLORS.pine },
          { key: '25_4', color: '2563EB' },
          { key: '25_5', color: COLORS.gold },
          { key: '25_6', color: '7C3AED' },
        ];
        bankItems.forEach((b, idx) => {
          const y = 2.55 + idx * 0.82;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.82,
            y,
            w: 2.9,
            h: 0.66,
            rectRadius: 0.08,
            fill: { color: COLORS.white },
            line: { color: COLORS.border, width: 1 },
          });
          slide.addText(t(25, b.key), {
            x: 0.96,
            y,
            w: 2.62,
            h: 0.66,
            fontFace: 'Fredoka',
            fontSize: 15,
            bold: true,
            color: b.color,
            valign: 'middle',
          });
        });

        // Right Postcard Back + Placed Text Fields
        const cardX = 4.2;
        const cardY = 1.68;
        const cardW = 8.53;
        const cardH = 5.2;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: cardX,
          y: cardY,
          w: cardW,
          h: cardH,
          rectRadius: 0.1,
          fill: { color: COLORS.white },
          line: { color: COLORS.border, width: 1.5 },
        });
        const fittedBack = fitInBox(
          backImgSize.width,
          backImgSize.height,
          cardX + 0.08,
          cardY + 0.08,
          cardW - 0.16,
          cardH - 0.16,
        );
        slide.addImage({
          data: backImgUrl,
          x: fittedBack.x,
          y: fittedBack.y,
          w: fittedBack.w,
          h: fittedBack.h,
        });

        payload.postcardConfig.fields.forEach((f) => {
          const fx = fittedBack.x + (f.x / 100) * fittedBack.w;
          const fy = fittedBack.y + (f.y / 100) * fittedBack.h;
          const fw = (f.w / 100) * fittedBack.w;
          const display = f.text || f.placeholder;
          slide.addText(display, {
            x: fx,
            y: fy,
            w: fw,
            h: f.id === 'message' ? 1.8 : 0.55,
            fontFace: 'Fredoka',
            fontSize: Math.max(13, Math.round(f.size * 0.72)),
            bold: true,
            color: f.text ? stripHex(f.color, COLORS.ink) : '94A3B8',
            valign: 'top',
          });
        });

        addSpeakerNotes(
          slide,
          25,
          'Note: PowerPoint exports this slide as a static model board (drag-and-drop word chips and live 07:00 countdown timer require the web/offline HTML version). Text boxes on the postcard are editable directly in PowerPoint.',
        );
        break;
      }

      case 27: {
        addHeaderChrome(slide, activePos, activeTotal);
        slide.addText('MYSTERY SOLVED!', {
          x: 0.6,
          y: 0.78,
          w: 12.1,
          h: 0.34,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: COLORS.berry,
        });
        slide.addText(t(27, '27_0'), {
          x: 0.6,
          y: 1.1,
          w: 12.1,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 33,
          bold: true,
          color: COLORS.pine,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y: 1.95,
          w: 6.2,
          h: 4.85,
          rectRadius: 0.1,
          fill: { color: COLORS.goldSoft },
          line: { color: 'FCD34D', width: 2.5 },
        });
        await addCenteredArt(slide, 'pipFull', 1.7, 2.1, 4.0, 3.85);
        slide.addText("HOORAY!! I'm Big Pip again! 🎉", {
          x: 0.85,
          y: 6.08,
          w: 5.7,
          h: 0.5,
          fontFace: 'Fredoka',
          fontSize: 22,
          bold: true,
          color: COLORS.pine,
          align: 'center',
        });

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 7.1,
          y: 1.95,
          w: 5.63,
          h: 4.85,
          rectRadius: 0.1,
          fill: { color: COLORS.greenSoft },
          line: { color: 'A7F3D0', width: 1.5 },
        });
        slide.addText(t(27, '27_1'), {
          x: 7.38,
          y: 2.15,
          w: 5.1,
          h: 0.55,
          fontFace: 'Fredoka',
          fontSize: 22,
          bold: true,
          color: COLORS.pine,
        });
        PIP_SPOTS.forEach((spot, idx) => {
          const y = 2.82 + idx * 0.76;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 7.38,
            y,
            w: 5.07,
            h: 0.62,
            rectRadius: 0.08,
            fill: { color: COLORS.white },
            line: { color: 'FCD34D', width: 1 },
          });
          slide.addText(`★  ${spot.description}`, {
            x: 7.55,
            y,
            w: 4.75,
            h: 0.62,
            fontFace: 'Fredoka',
            fontSize: 15,
            bold: true,
            color: COLORS.ink,
            valign: 'middle',
          });
        });
        addSpeakerNotes(slide, 27);
        break;
      }

      case 28:
      default: {
        addHeaderChrome(slide, activePos, activeTotal, true);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: 1.4,
          w: 4.1,
          h: 0.42,
          rectRadius: 0.5,
          fill: { color: '27523A' },
          line: { color: 'FCD34D', width: 1 },
        });
        slide.addText('Thank You for Visiting Today!', {
          x: 0.8,
          y: 1.4,
          w: 3.8,
          h: 0.42,
          fontFace: 'Nunito',
          fontSize: 12,
          bold: true,
          color: 'FDE68A',
          valign: 'middle',
        });
        slide.addText(t(28, '28_0'), {
          x: 0.65,
          y: 2.05,
          w: 6.9,
          h: 2.1,
          fontFace: 'Fredoka',
          fontSize: 42,
          bold: true,
          color: COLORS.cream,
        });
        slide.addText(activeSchool, {
          x: 0.65,
          y: 4.2,
          w: 6.9,
          h: 0.65,
          fontFace: 'Fredoka',
          fontSize: 24,
          bold: true,
          color: 'FCD34D',
        });
        slide.addText(t(28, '28_1'), {
          x: 0.65,
          y: 4.95,
          w: 6.9,
          h: 0.95,
          fontFace: 'Nunito',
          fontSize: 17,
          bold: true,
          color: 'D1FAE5',
        });
        await addCenteredArt(slide, 'santa', 7.85, 2.0, 2.35, 3.0);
        await addCenteredArt(slide, 'pipFull', 10.3, 2.0, 2.35, 3.0);
        addSpeakerNotes(slide, 28);
        break;
      }
    }
  }

  await pptx.writeFile({ fileName: 'Merry_Christmas_Open_Day_ESL.pptx' });
}
