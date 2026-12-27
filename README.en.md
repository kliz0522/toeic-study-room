# TOEIC Study Room

[繁體中文](README.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

I wanted one place to study vocabulary from my notes, read examples and revisit mistakes while preparing for the TOEIC test. Star a word to give it priority in a later quiz and check the explanation after answering.

The original site has **three actual users**, the developer and two friends. This is a maintainer-reported count. The standalone open-source edition uses original practice material and starts with empty local records. It is an unofficial study tool with no affiliation with ETS.

## Run locally

Install [Node.js](https://nodejs.org/) 24 LTS. Run the following command from the project directory. The app uses built-in modules and requires no packages or API keys.

```sh
node server/start.mjs
```

Open [Study Room](http://127.0.0.1:4173/) and select 我的練習 (My practice). Press Ctrl+C to stop the server. If the port is busy, use `PORT=4175 node server/start.mjs` and open port 4175. Browser storage is separate for each port.

## Study workflow

- 閱讀 (Reading) offers 20 vocabulary or grammar questions per session and a 10-question cloze quiz across two passages. Review explanations and mistakes after answering.
- 聽力 (Listening) uses the device's local English voice for 10 questions. You can read transcripts after answering if a voice is unavailable.
- 星號 (Stars) lets you search and expand word cards. Add vocabulary with the plus button and swipe left to delete custom entries.
- 排名 (Ranking) shows weekly results and history for profiles in this browser. Anyone using the same browser can switch profiles.
- The 2027 New Year theme includes light and dark modes, fireworks, a glass dock and animated dialogs. Rendering depends on the device.

The [demo bank](web/bank.mjs) contains 45 headwords, 24 grammar questions, four cloze passages and 12 listening questions. Profiles and rankings are local. The original site handles cross-device sync, messaging, push notifications and online dictionary lookup.

## Usage statistics

Statistics are off by default. Restart with `STUDY_STATS=1 node server/start.mjs` to enable them. Open 使用統計 (Usage statistics) from the profile picker or ranking page. The start date is the Taiwan date when the statistics database was created. Only new completions count. Active profiles approximate people. See the [privacy notes](docs/privacy.md).

## Development

Run `node --test` for question, scoring and statistics checks. The interface starts at `web/index.html`. The local server and statistics live in `server/`. Planned work includes more original exercises, keyboard accessibility and user-controlled backups.

[Maintenance](docs/maintenance.md) · [Assets](docs/assets.md) · [MIT License](LICENSE)

The code and original learning materials in this repository are available under the MIT License.
