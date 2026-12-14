'use strict';

const fs = require('fs');
const path = require('path');
const CIEpisodes = require('./ci-episode-schema.js');

const EP_ROOT = path.join(__dirname, 'episodes');

function buildBlueprintEpisode(blueprint) {
  const outDir = path.join(EP_ROOT, blueprint.id);
  const thumbDir = path.join(outDir, 'thumbs');
  const worstDir = path.join(outDir, 'worst');
  fs.mkdirSync(thumbDir, { recursive: true });
  fs.mkdirSync(worstDir, { recursive: true });

  const dataDir = '/studio/episodes/' + blueprint.id;
  const { episode, frames, anchors } = CIEpisodes.compileEpisodeDataset(blueprint, dataDir, 'jpg');

  fs.writeFileSync(path.join(outDir, 'episode.json'), JSON.stringify(episode, null, 2));
  fs.writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify(frames));
  fs.writeFileSync(path.join(outDir, 'anchors.json'), JSON.stringify(anchors));
  fs.writeFileSync(path.join(outDir, 'blueprint.json'), JSON.stringify(blueprint, null, 2));

  console.log(
    `Compiled ${blueprint.id}: ${episode.meta.shots} shots, ${episode.meta.frames} frames (${episode.meta.duration}s), ${episode.meta.anchors} anchors, ${episode.worst.length} worst frames.`
  );
  return { episode, frames, anchors };
}

function main() {
  const blueprints = CIEpisodes.listBlueprints();
  for (const bp of blueprints) {
    buildBlueprintEpisode(bp);
  }
}

if (require.main === module) {
  main();
}

module.exports = { buildBlueprintEpisode };
