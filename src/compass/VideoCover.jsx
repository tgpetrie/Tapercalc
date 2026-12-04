import React from 'react';

// Each plate has its own drawing. Coordinates share a small drafting grid.
const motifs = {
  'asam-faq': 'M24 31h103v57H72l-24 20V88H24zM75 96h73v32l-17-11H75zM41 49h64m-64 12h53m-53 12h37',
  'asam-engagement': 'M80 37a43 43 0 1 0 0 75m5-75a43 43 0 1 1 0 75M68 73h49m-11-10 11 10-11 10M40 73h13',
  'asam-symptoms': 'M23 31h131v94H23zM23 54h131m-131 23h131m-131 24h131M55 31v94m33-94v94m33-94v94M31 88h22l12-23 13 33 17-49 13 39h39',
  'asam-cooccurring': 'M72 22a40 40 0 1 0 0 80 40 40 0 1 0 0-80m45 24a40 40 0 1 0 0 80 40 40 0 1 0 0-80M31 134h123M94 29v90',
  'horowitz-micro': 'M27 24v103h130M28 38h19v19h20v17h19v14h18v10h17v8h16v6h19M42 127v-6m22 6v-6m22 6v-6m22 6v-6m22 6v-6m22 6v-6',
  'oral-syringe-demo': 'M24 68h20v-13h81v43H44V85H24m101-40v64m0-27h26m0-15v30M50 55v14m10-14v8m10-8v14m10-14v8m10-8v14m10-14v8m10-8v14m-83 8H14',
  'va-sleep-coach': 'M115 21a42 42 0 1 0 42 56 46 46 0 0 1-42-56zm23 8v18m-9-9h18M18 112c22-13 39-13 60 0s40 13 64 0M31 130c18-9 34-9 51 0s30 9 49 0',
  'dbt-stop': 'M65 21h46l33 33v46l-33 33H65l-33-33V54zM72 56v42m32-42v42M22 77h-9m151 0h-9M88 8v9m0 120v8',
  'dbt-soothing': 'M87 123c-3-36 17-74 63-94-1 55-30 87-63 94zm-1-3C56 116 27 92 21 54c35 0 57 23 65 66m0 4 40-60m-41 58L46 78m41 46v15',
  'cleveland-cbti': 'M24 33h130v91H24zM24 52h130m-109-26v15m88-15v15M44 69h19m17 0h21m16 0h17M44 87h19m17 0h21m16 0h17M43 106h63m13-2 5 5 10-10',
  'horowitz-antidepressants': 'M19 21v111h141M24 36C35 78 69 104 156 116M24 36h31v48h33v17h33v10h35M55 132V84m33 48v-31m33 31v-21',
  'sorensen-recovery': 'M16 114h148M29 114V87m121 27V87M29 87c21 0 33-42 60-42s45 42 61 42M49 84v30m25-64v64m26-66v66m26-44v44M29 97h121',
  'asam-2025': 'M31 39l59-25 59 25-59 25zM31 64l59 25 59-25M31 89l59 25 59-25M49 114l41 18 41-18M59 39l31-13 31 13-31 13z',
  'mn-waves': 'M27 28h126v98H27zM90 28v98M27 78h126M18 103c20-24 34-23 52 0s35 24 52 0 29-20 43-6',
  'taperclinic-waves': 'M11 51c16 0 19-28 40-28s20 42 43 42 26-18 42-18 17 10 33 10M11 83c16 0 19-27 40-27s20 41 43 41 26-18 42-18 17 10 33 10M11 115c16 0 19-27 40-27s20 41 43 41 26-18 42-18 17 10 33 10',
  'taperclinic-dennis': 'M20 121c25-12 34-24 46-48 12-27 29-29 40-12l12 18 19-28 23-18M24 132h135M58 130v-34m43 34V56m35 74V53M145 33h15v15',
  'medheads-waves': 'M13 77h20l13-24 16 52 20-74 18 93 15-53 15 15 13-9h24M32 23v105m29-105v105m30-105v105m30-105v105m29-105v105M14 32h151m-151 89h151',
  'bic-channel': 'M29 34h29l27 43m-56 40h29l27-40m0 0h30l29-43m-29 43 29 40M19 27h14v14H19zm0 83h14v14H19zm120-83h14v14h-14zm0 83h14v14h-14zM78 70h14v14H78z',
  'mn-family': 'M20 101c11 0 17-17 27-17 8 0 15 11 22 11l19-25c3-4 9 0 7 5l-8 18h22l18-19m-93 48c26 13 58 16 87 5 15-6 29-15 40-28M45 70c4-13 15-23 30-23m20 0c15 0 25 9 29 20M71 30a14 14 0 1 0 28 0 14 14 0 1 0-28 0',
};

const tones = {
  prescriber: 'copper', micro: 'copper', liquid: 'sage', sleep: 'sage', waves: 'slate',
  withdrawal: 'slate', coping: 'sage', symptoms: 'slate', family: 'copper',
};

export default function VideoCover({ video, topic, duration, onPlay }) {
  const cover = <>
    <svg className="video-cover__art" aria-hidden="true" viewBox="0 0 180 148" fill="none">
      <path d={motifs[video.id]} vectorEffect="non-scaling-stroke" />
    </svg>
    <span className="video-cover__topic">{topic}</span>
    <span className="video-cover__copy">
      <strong className="video-cover__title">{video.title}</strong>
      <span className="video-cover__speaker">{video.source}</span>
    </span>
    <span className="video-cover__footer">
      <span className="video-cover__play" aria-hidden="true">{onPlay ? '▶' : '↗'}</span>
      {duration && <span className="video-card__duration num">{duration}</span>}
    </span>
  </>;
  const tone = tones[video.topics[0]] || 'brass';
  return onPlay
    ? <button type="button" className="video-cover" data-tone={tone} aria-label={`Play ${video.title}`} onClick={onPlay}>{cover}</button>
    : <a className="video-cover" data-tone={tone} aria-label={`Browse ${video.title}`}
        href={video.url} target="_blank" rel="noopener noreferrer">{cover}</a>;
}
