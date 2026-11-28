# MediSim — Πλατφόρμα Ιατρικής Προσομοίωσης & Πιστοποίησης

Πλατφόρμα αυτοαξιολόγησης και πιστοποίησης ιατρικής επάρκειας (3 πυλώνες: Βασικές Επιστήμες, Πρόσφατες Εξελίξεις 2020–2025, Προσομοίωση Εικονικού Ασθενούς) με υποστήριξη 46 ελληνικών ιατρικών ειδικοτήτων.

## Τοπική Εκτέλεση

**Προαπαιτούμενα:** Node.js ≥ 20

1. Εγκατάσταση πακέτων:
   ```bash
   npm install
   ```
2. Δημιουργία `.env.local` (με βάση το `.env.example`):
   ```env
   GEMINI_API_KEY="ΤΟ_ΚΛΕΙΔΙ_ΣΟΥ"
   ```
   *(Χωρίς `GEMINI_API_KEY`, η εφαρμογή λειτουργεί αυτόματα σε Λειτουργία Επίδειξης / Demo Mode.)*
3. Εκκίνηση:
   ```bash
   npm run dev
   ```
   Άνοιξε το http://localhost:3000.

## Deployment στο Render

Το repository περιλαμβάνει έτοιμο `render.yaml` Blueprint (Frankfurt region, `/api/health` check):

1. Σύνδεσε το GitHub repository στο [Render](https://dashboard.render.com/) ως **Blueprint** (ή **Web Service**).
2. Πρόσθεσε το `GEMINI_API_KEY` στα **Environment Variables** του Render.
3. Το Render θα εκτελέσει αυτόματα:
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Start Command:** `npm start`
