import { CURATED_VIDEOS } from '../src/data/resources.js';

const key = process.env.YOUTUBE_API_KEY;
if (!key) {
  console.error('Set YOUTUBE_API_KEY to fetch video metadata from the YouTube Data API.');
  process.exit(1);
}

const ids = [...new Set(CURATED_VIDEOS.map(video => new URL(video.url).searchParams.get('v')).filter(Boolean))];
const metadata = {};
function formatDuration(iso) {
  const [, hours = '0', minutes = '0', seconds = '0'] = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso) ?? [];
  return Number(hours) ? `${hours}:${minutes.padStart(2, '0')}:${seconds.padStart(2, '0')}`
    : `${Number(minutes)}:${seconds.padStart(2, '0')}`;
}

for (let index = 0; index < ids.length; index += 50) {
  const url = new URL('https://www.googleapis.com/youtube/v3/videos');
  url.search = new URLSearchParams({ part: 'snippet,contentDetails,status', id: ids.slice(index, index + 50).join(','), key });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`YouTube Data API returned HTTP ${response.status}`);
  for (const { id, snippet, contentDetails, status } of (await response.json()).items) {
    const thumbnail = snippet.thumbnails.maxres || snippet.thumbnails.standard || snippet.thumbnails.high;
    metadata[id] = {
      title: snippet.title, channel: snippet.channelTitle, duration: formatDuration(contentDetails.duration),
      thumbnail: thumbnail?.url, embeddable: status.embeddable,
    };
  }
}
console.log(JSON.stringify(metadata, null, 2));
