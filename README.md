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


## AI label analysis setup

FOODDiT uses a server-side vision model through a Supabase Edge Function. The mobile app sends a selected label image to Supabase; the provider key is never included in the app bundle or GitHub repository.

### Required setup

An adult project administrator should manage the provider account, review its terms, obtain the required parent/guardian permissions for any minor users, and configure billing limits before enabling AI. OpenAI's terms require parent or legal guardian permission for users under 18. Apps serving minors also need age-appropriate safeguards and applicable privacy-law compliance.

1. In Supabase, enable **Authentication → Providers → Anonymous Sign-ins**. The app uses anonymous Supabase sessions so the Edge Function can keep JWT verification enabled.
2. Deploy `supabase/functions/analyze-label/index.ts` as the `analyze-label` Edge Function. Keep `verify_jwt = true` in `supabase/config.toml`.
3. In Supabase **Edge Functions → Secrets**, add `OPENAI_API_KEY`. Optionally add `OPENAI_MODEL` (default: `gpt-4o-mini`). Never add the provider key to GitHub, App.js, or an `EXPO_PUBLIC_*` variable.
4. Keep the existing Supabase project URL and publishable key in the app's public configuration. They are client identifiers, not provider secrets.
5. Test with a non-sensitive packaged-food label. Confirm the returned values against the physical package.

The current model call extracts structured information from the photo. It does not yet perform independent evidence retrieval, FSSAI rule verification, recall checks, or product-database matching. Those require separate trusted data integrations. The preliminary Claim Check in the app only screens extracted label text; it is not a legal compliance verdict.

### Privacy and release requirements

- Add clear consent before sending a label photo to the AI provider.
- Explain retention and processing in a privacy notice; the function requests `store: false`.
- Add per-user quotas, abuse protection, request-size limits, and monitoring before public release. Anonymous sign-in alone is not an abuse-control system.
- Do not collect names, account details, faces, or unrelated personal information in label photos.
- Keep food-allergy and medical decisions anchored to the complete physical package and qualified professional advice. The model must never certify food as safe.

Official references:
- OpenAI [Terms of Use](https://platform.openai.com/policies/terms-of-use/)
- OpenAI [under-18 API guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance)
- OpenAI [image input documentation](https://developers.openai.com/api/docs/guides/images-vision)
- OpenAI [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
