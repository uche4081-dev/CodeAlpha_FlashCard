# SableDeck — Flashcard Quiz App

SableDeck is a midnight-themed flashcard and multiple-choice study app built with Expo and React Native for the CodeAlpha App Development Task 1.

## Features

- Organises flashcards by topic, including Programming, Web Development, Science and Geography.
- Filters the study deck by topic or studies all topics together.
- Displays a question with four selectable answer choices.
- Lets users check their selected answer and clearly highlights the correct choice.
- Shows whether the selected answer is correct and displays an explanation.
- Adds, edits and deletes flashcards.
- Lets users assign a topic and choose which of the four options is correct when creating or editing a card.
- Navigates between cards using Previous and Next.
- Saves the flashcard collection locally on the device.
- Includes starter multiple-choice cards so the app can be used immediately.
- Keeps the midnight charcoal, deep violet and electric-purple visual design.
- Works offline after dependencies have been installed; no account or flashcard API is required.

## Technology

- Expo SDK 58
- React Native 0.88
- React 19.3
- TypeScript
- AsyncStorage for local persistence
- `babel-preset-expo` for Expo-compatible Babel transforms

## Project structure

```text
SableDeck/
├── App.tsx
├── app.json
├── babel.config.js
├── package.json
├── tsconfig.json
├── src/
│   ├── storage.ts
│   └── types.ts
├── README.md
└── .gitignore
```

## Requirements

- Node.js 22.13 or newer
- npm
- Expo Go compatible with the project's Expo SDK, or an Android emulator

## Install and run

Open a terminal in the inner `SableDeck` project folder (the folder containing `package.json`), install dependencies and start Expo:

```bash
npm install
npx expo start
```

On Windows PowerShell, if `npm` or `npx` is blocked by the script execution policy, use:

```powershell
npm.cmd install
npx.cmd expo start
```

If Metro reports a Babel preset or cache error after installing dependencies, restart with a cleared cache:

```powershell
npx.cmd expo start --clear
```

Scan the QR code with Expo Go to open the app on a compatible device. You can also press `a` in the Expo terminal to launch an available Android emulator.

### Android Expo Go compatibility

This project targets Expo SDK 58. Expo Go on your Android phone must support SDK 58 to open it. If the Play Store version does not support this SDK, check the official Expo Go page for the appropriate Android build:

https://expo.dev/go?device=true&platform=android&sdkVersion=58

Only install Expo Go from the official Expo website or Google Play. The `--tunnel` option can help with network connection problems, but it does not fix an SDK-version mismatch.

## How it works

- `src/storage.ts` loads and saves flashcards using AsyncStorage under the key `@sabledeck/flashcards-v1`.
- On a fresh install, SableDeck creates starter multiple-choice cards in several topics.
- The topic chips on the Study screen filter the cards. Select **All** to study every topic.
- Each multiple-choice card has four options. Select one and tap **Check answer**.
- SableDeck highlights the correct choice and tells the user whether their selection was correct. It also displays an explanation.
- In Manage cards, users can add or edit a card, enter its topic, write four choices, and tap the letter beside the correct choice before saving.
- Previous and Next navigate within the currently selected topic.
- Existing saved flashcards from earlier versions remain available. Cards without multiple-choice options continue to use the Show answer interaction.
- All card changes are saved automatically to local device storage. No backend is required.

## GitHub

The intended GitHub repository is:

https://github.com/uche4081-dev/CodeAlpha_FlashCard

Open the inner `SableDeck` project folder (the folder containing `package.json`) in VS Code. Open Terminal → New Terminal and run these commands one at a time:

```bash
git init
git add .
git commit -m "Add topic-based multiple-choice study to SableDeck"
git branch -M main
git remote add origin https://github.com/uche4081-dev/CodeAlpha_FlashCard.git
git push -u origin main
```

If Git says that `origin` already exists, update it with:

```bash
git remote set-url origin https://github.com/uche4081-dev/CodeAlpha_FlashCard.git
git push -u origin main
```

If GitHub rejects the push because the remote repository already contains commits, do not force-push. Check the repository contents first and merge the existing history before retrying.

Make sure `node_modules/`, `.expo/` and build output are excluded by `.gitignore`; do not upload the `node_modules` folder.

## Project name

SableDeck is the working project name. Trademark and company-register clearance should be completed before commercial release.

---
