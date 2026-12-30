# FOODDiT

**Every ingredient has a story. Know yours.**

FOODDiT is an AI-powered food-label intelligence platform. Users photograph the label on a packaged food product and receive a structured explanation of its ingredients, nutrition, allergens, storage guidance, and evidence-backed claims.

## Current status

This repository contains the first frontend foundation: a responsive React/Vite application with the FOODDiT visual identity and a label-photo scanning workflow.

The analysis interface is a frontend prototype. OCR, multimodal model inference, regulatory retrieval, recall monitoring, accounts, and persistent product history are not connected yet. The app must not present demo content as a real product analysis.

## Stack

- React + Vite
- CSS design system
- Manrope typography
- Browser-native image preview

## Run locally

```bash
npm install
npm run dev
```

## Project principles

- The physical package label is the primary source for product-specific declared facts.
- Never invent unreadable or missing label data.
- Distinguish label facts, verified external facts, AI interpretation, and unknowns.
- Missing values are not zero.
- Do not claim a food is safe based only on a photo.
- Protect uploaded images and never expose API secrets in frontend code.

## Planned architecture

```
Photo capture / upload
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

## Environment

Secrets belong in server-side environment variables. Never commit API keys or production credentials.
