import fs from "fs";
import path from "path";
import * as mm from "music-metadata";
import NodeID3 from "node-id3";

const MUSICBRAINZ = "https://musicbrainz.org/ws/2/recording";
const ACOUSTICBRAINZ = "https://acousticbrainz.org/api/v1";

const HEADERS = {
  "User-Agent": "personal-mp3-enricher/0.1"
};

async function musicbrainzLookup(title: string, artist: string) {
  const q = `recording:"${title}" AND artist:"${artist}"`;
  const url = `${MUSICBRAINZ}?query=${encodeURIComponent(q)}&fmt=json&limit=1`;

  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return null;
  const json = await res.json();

  return json.recordings?.[0] || null;
}

async function acousticbrainz(mbid: string) {
  try {
    const lowRes = await fetch(`${ACOUSTICBRAINZ}/${mbid}/low-level`);
    const highRes = await fetch(`${ACOUSTICBRAINZ}/${mbid}/high-level`);
    const low = lowRes.ok ? await lowRes.json() : null;
    const high = highRes.ok ? await highRes.json() : null;

    return {
      bpm: low?.rhythm?.bpm,
      genre: high?.genre_rosamerica?.value
    };
  } catch {
    return {};
  }
}

async function enrichFile(filePath: string) {
  const meta = await mm.parseFile(filePath);
  const { title, artist, album, genre, bpm } = meta.common;

  if (!title || !artist) {
    console.log("Skipping (no title/artist):", path.basename(filePath));
    return;
  }

  // If nothing is missing, don’t waste API calls
  if (album && genre && bpm) {
    console.log("Already complete:", title);
    return;
  }

  const recording = await musicbrainzLookup(title, artist);
  if (!recording) {
    console.log("No MusicBrainz match:", title);
    return;
  }

  const tags: any = {};

  // Album from MusicBrainz
  if (!album) {
    const mbAlbum = recording.releases?.[0]?.title;
    if (mbAlbum) tags.album = mbAlbum;
  }

  // BPM + genre from AcousticBrainz
  if (!bpm || !genre) {
    const ab = await acousticbrainz(recording.id);

    if (!bpm && ab.bpm) {
      tags.bpm = Math.round(ab.bpm).toString();
    }

    if (!genre && ab.genre) {
      tags.genre = ab.genre;
    }
  }

  if (Object.keys(tags).length === 0) {
    console.log("Nothing to enrich:", title);
    return;
  }

  NodeID3.update(tags, filePath);
  console.log("Enriched:", title, tags);

  await Bun.sleep(1000); // polite enough
}

async function scanDir(dir: string) {
  if (!fs.existsSync(dir)) {
    console.error(`Directory not found: ${dir}`);
    process.exitCode = 1;
    return;
  }
  for (const file of fs.readdirSync(dir)) {
    const full = path.join(dir, file);
    if (full.toLowerCase().endsWith(".mp3")) {
      await enrichFile(full);
    }
  }
}

const targetDir = process.argv[2] || "./test/";
scanDir(targetDir).catch((err) => {
  console.error("Enrich failed:", err);
  process.exitCode = 1;
});
