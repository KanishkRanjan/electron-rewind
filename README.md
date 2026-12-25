# Electron Rewind 2026

Open index.html in a browser. To share contributor links publicly, upload this directory to any static web host. No application build or server-side runtime is required. The optional refresh script requires Python 3.9 or later and a signed-in GitHub CLI for public GraphQL data.

## Snapshot

The packaged snapshot covers January 1 through December 24, 2026 UTC. It contains 1,812 pull requests merged into the main branch of electron/electron and 137 distinct authors with GitHub User accounts. The PR total includes bot accounts. Stable version details come from the Electron release schedule.

To refresh, pass a completed UTC date in 2026:

    python3 refresh.py 2026-12-24

You can set GITHUB_TOKEN to use the authenticated API rate limit. The script gathers additions, deletions, reviews, closing references and filed issues with details.py. It reconciles each month's results and replaces the snapshot only after all months succeed. Review the release table independently if carrying the site into a new edition.

Merge ranks exclude bot authors and share places for ties. Review totals count individual pre-merge submissions, while teammate rankings count distinct PRs. Maintainer labels use Electron working group membership at refresh time.

The landing page uses art.js. The contributor story has nine animated illustrations. stage.js composes motion.js artwork with viewport-sized skies, live waves, chapter transitions and the lunar finale. The story and the downloadable posters have separate layouts. The leaderboard ranks human contributors by merges or reviews given. Contributors who only reviewed PRs have a shorter story and a card based on their review activity. Their monthly chart groups distinct reviewed PRs by merge date. The community story uses the original four. The artwork in scenes.js and chapters.js also supplies eight covers for the PNG editor. Barlow Condensed ExtraBold is bundled under the SIL Open Font License in Barlow-OFL.txt. The story supports pause, replay, arrow keys and Escape. Reduced motion starts playback paused. The final scene stays open until you choose an action. Copy link includes the selected cover and image format.
