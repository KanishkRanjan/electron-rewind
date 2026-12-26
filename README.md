# Electron Rewind 2026

Open index.html in a browser. To share contributor links publicly, upload this directory to any static web host. No application build or server-side runtime is required. The optional refresh script requires Python 3.9 or later and a signed-in GitHub CLI for public GraphQL data.

## Snapshot

The packaged snapshot covers January 1 through December 24, 2026 UTC. It contains 1,812 pull requests merged into the main branch of electron/electron and 137 distinct authors with GitHub User accounts. The PR total includes bot accounts. Stable version details come from the Electron release schedule.

To refresh, pass a completed UTC date in 2026:

    python3 refresh.py 2026-12-24

You can set GITHUB_TOKEN to use the authenticated API rate limit. The script gathers additions, deletions, reviews, closing references and filed issues with details.py. It reconciles each month's results and replaces the snapshot only after all months succeed. Review the release table independently if carrying the site into a new edition.

Merge ranks exclude bot authors and share places for ties. Review totals count individual pre-merge submissions, while teammate rankings count distinct PRs. Maintainer labels use Electron working group membership at refresh time.

The landing page uses art.js. The interactive player and video.js share a full-bleed scene renderer. The 768 × 432 illustration coordinates in motion.js anchor the changing paths to stationary artwork. backdrops.js supplies the five backgrounds made for animation. The computer, satellite, wrench and crew reuse the corresponding full panoramas. stage.js frames each illustration for the viewport and paints the wave transitions. The story and the downloadable posters have separate layouts. The leaderboard ranks human contributors by merges or reviews given. Contributors who only reviewed PRs have a shorter story and a card based on their review activity. Their monthly chart groups distinct reviewed PRs by merge date. The community story uses the original four. The PNG editor defaults to Orbit (cover.js). The eight additional full-width illustrations in panoramas.js load when a story or the card editor opens. Anton and Barlow Condensed ExtraBold are bundled under the SIL Open Font License (Anton-OFL.txt and Barlow-OFL.txt). The story supports pause, replay, arrow keys and Escape. Reduced motion starts playback paused. The final scene stays open until you choose an action. Copy link includes the selected cover and image format.

## Video export

Choose **Save video** in the card editor or the personal finale. Pick Story (1080 × 1920) or Feed (1080 × 1350), select or clear **Include music and sound effects**, then choose **Create video**. The speaker button remembers your playback preference and sets the initial export choice. Preview the result, download it, or use the device share sheet when available. Closing the window discards the temporary video. The PNG settings are independent.

Video rendering runs locally on HTTPS or localhost. The encoder uses WebCodecs at 30 fps, preferring H.264 in MP4 and falling back to VP9 in WebM. If neither encoder is available the site explains how to try another browser. Stereo exports use AAC in MP4 or Opus in WebM. Silent exports omit the audio track. The timeline includes the telescope intro, wave transitions and 6.4 seconds of the looping finale. Videos omit playback controls, the review crew and reviews received. The code reviews chapter appears only for contributors who gave reviews.

The video dialog loads the unmodified browser bundle from [Mediabunny 1.66.8](https://www.npmjs.com/package/mediabunny/v/1.66.8) on demand. Its [source is included in the upstream release](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz) under [MPL 2.0](Mediabunny-LICENSE.txt). The bundled file is dist/bundles/mediabunny.min.cjs renamed to mediabunny-1.66.8.min.js. There is no build step.

The original retro score and effects were created with Sound. The on-demand audio-data.js file contains compressed music, launch, wave and firework audio. sound.js schedules the cues for playback and mixes the same timeline locally for video export.
