# FOODDiT

**Every ingredient has a story. Know yours.**

FOODDiT is an AI-powered food-label intelligence app. Users photograph packaged food labels and, once the analysis service is connected, receive structured explanations of ingredients, nutrition, allergens, storage guidance, and evidence-backed claims.

## Current status

The project has migrated from its initial Vite web prototype to an **Expo + React Native mobile app foundation**.

Implemented:
- Native React Native application entry point.
- iOS-first dark interface and FOODDiT orange visual identity.
- Native camera capture and photo-library selection through Expo ImagePicker.
- On-device image preview and removal.
- Home, Scan, Saved, and Profile navigation.
- iOS camera and photo-library permission descriptions.
- Expo Application Services build profiles.

Not implemented yet:
- OCR or multimodal label extraction.
- Backend API and AI analysis.
- Evidence retrieval, food recalls, or regulatory data integration.
- Accounts, persistent scan history, and saved products.

The Analyse button deliberately reports that analysis is not connected. It must not present demo content as a real product analysis.

## Stack

- Expo SDK 54
- React Native 0.81
- React 19
- Expo ImagePicker
- React Native Safe Area Context
- Expo Application Services (EAS) configuration

## Run locally

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

Use the Expo Go app to open the development build by scanning the QR code. For native iOS simulator or device builds, use an EAS development build; some native capabilities and production configuration require a development build rather than Expo Go.

## Project principles

- The physical package label is the primary source for product-specific declared facts.
- Never invent unreadable or missing label data.
- Distinguish label facts, verified external facts, AI interpretation, and unknowns.
- Missing values are not zero.
- Do not claim a food is safe based only on a photo.
- Protect uploaded images and never expose API keys in the mobile client.

## Planned analysis architecture

```
Native camera / photo library
          ↓
Image quality checks
          ↓
OCR + multimodal extraction
          ↓
Structured data validation
          ↓
Verified source retrieval
          ↓
Evidence-aware analysis
          ↓
Confidence-labelled report
```

## Environment and security

Secrets belong in server-side environment variables. Never commit API keys or production credentials. The mobile app should call a secured backend for model inference and external data retrieval.
