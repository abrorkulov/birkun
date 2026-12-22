# BirKun mobile

Expo SDK 58, React Native 0.88, expo-router. Setup, tests and deploy are in the [main README](../../README.md).

- [SCREENS.md](SCREENS.md): every route and what it shows
- [STYLE.md](STYLE.md): colours, type, kit and rules

```bash
npm install
cp .env.example .env
npx expo start                                   # Expo Go or web
npx eas-cli@latest build -p android --profile preview      # installable APK
npx eas-cli@latest build -p android --profile production   # AAB for Google Play
```
