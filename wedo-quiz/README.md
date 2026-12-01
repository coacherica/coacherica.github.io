# WeDo Transformation quiz: setup guide

## What's in this folder
- `index.html`: the whole website (landing page, quiz, result, booking)
- `google-sheet-script.gs`: saves every lead to a Google Sheet
- `img/`: your photos go here (see step 1)

The page works even before you finish setup. Empty photo slots show a dashed box, and with no Calendly link the booking button opens WhatsApp.

## 1. Add your photos (JPG, under ~400 KB each)
- `img/coach.jpg`: your main photo (portrait, 4:5)
- `img/me-before.jpg` and `img/me-after.jpg`: your own transformation (3:4)
- `img/results/01.jpg`, `02.jpg`, `03.jpg` …: client results. Export from Canva at 1080×1350.
  Then set `resultsCount` in `index.html` to how many you added. The first 6 show up; the rest sit behind "See more results".

Only use client photos you have permission to share.

## 2. Edit your settings
Open `index.html` and find **1. EDIT THESE SETTINGS** near the bottom (inside `<script>`). Fill in:
- `whatsapp`: your number with country code, digits only, e.g. `"6591234567"`
- `instagram` / `tiktok` / `threads`: your profile links
- `calendlyUrl`: optional, see step 3
- `sheetUrl`: optional, see step 4
- `promo`: the yellow bar at the top. Update it for each challenge, or set it to `""` to hide it.

The questions are under **3. QUIZ QUESTIONS**, and the result text and tips for each pillar are under `RESULTS`.

## 3. Calendly booking (optional, 5 min)
1. Make a free Calendly event, e.g. "Free body scan / wellness profile".
2. In that event → **Booking questions** → make the **first** custom question "Quiz result" (multiple lines).
3. Paste the event link into `calendlyUrl`.

Now the calendar appears right on the result page, and your booking email shows the person's weak pillar, scores, location and WhatsApp.
With no Calendly link, the button opens WhatsApp with a pre-written message instead.

## 4. Save leads to Google Sheets (5 min)
1. Create a new Google Sheet → **Extensions → Apps Script**.
2. Delete the sample code, paste in everything from `google-sheet-script.gs`, and save.
3. **Deploy → New deployment → ⚙ → Web app**. Execute as: *Me*. Who has access: *Anyone*. Deploy and approve the permissions.
4. Copy the Web app URL (it ends in `/exec`) and paste it into `sheetUrl` in `index.html`.

5. Reload the Sheet. A **WeDo CRM** menu appears at the top. Click **WeDo CRM → Set up / refresh CRM** once (approve permissions if asked).

You get four tabs:
- **Follow-ups**: who to WhatsApp today. Check it every day.
- **Leads**: one row per person. Use the red columns as your CRM: **Status** (dropdown), **Next follow-up**, **Last contact**, **Notes**. Overdue follow-ups turn red; hot leads are yellow. You can type in DM or walk-in leads by hand too.
- **Dashboard**: how many leads are at each stage, hot leads, joined rate, leads this week, and which platform they came from.
- **Funnel**: start → halfway → lead → booked, so you can see where people drop off.

Shortcut: click on a person's row, then **WeDo CRM → Mark selected lead as contacted today**. It fills in Last contact, sets the next follow-up for 2 days later, and moves "New lead" to "Contacted".

## 5. Put it online for free (GitHub Pages)
1. Make a free account at github.com.
2. **New repository**, named `YOURNAME.github.io` (your username), set to Public.
   Your link will be `https://YOURNAME.github.io`
3. **Add file → Upload files** → drag in `index.html` and the `img` folder → **Commit changes**.
4. **Settings → Pages** → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)` → Save.
5. Wait about a minute, then open your link.

To make a change later, edit `index.html` on your computer and upload it again (it replaces the old one).

## 6. Links for your bio
Add `?src=` so the Sheet shows where each lead came from:
- Instagram: `https://YOURNAME.github.io/?src=ig`
- TikTok: `https://YOURNAME.github.io/?src=tiktok`
- Threads: `https://YOURNAME.github.io/?src=threads`
- WhatsApp status / broadcast: `https://YOURNAME.github.io/?src=wa`

Add `&quiz=1` to open the quiz straight away (good for Story link stickers), e.g. `…/?src=ig&quiz=1`

## Who counts as a "hot lead"?
Someone who wants to start this month, rates their commitment 7+ out of 10, and didn't pick "Not right now" on investing.
Hot leads see the calendar straight away. Everyone else gets their tips plus a softer "When you're ready" booking button.
To change the rule, edit `qualifies()` in `index.html`.

## Singapore vs. overseas
People who pick **Singapore** are offered the free body analysis scan at Hoseh Fitclub.
Everyone else is offered the free online wellness profile through the WeDo Transformation app.
Change the wording in `offerLocal` / `offerOnline` in the settings.
