# Membership Directory

A Wix CLI app that lets members submit their profile via a form and stores it in a CMS collection — no manual page creation needed for each member.

## The Problem

New members fill out a subscription form. Danielle has to manually copy their details onto a public page. Repeat for every member. Not scalable.

Wix doesn't expose subscription form data programmatically, so we can't hook into the existing flow.

## The Solution

A new **members-only form** (custom element widget) that submits directly to a CMS collection. Member profiles stack up in the collection automatically. The public site reads from that collection via dynamic pages / repeaters.

| Component | What it does |
|---|---|
| **Members Data Collection** | CMS collection storing organization name, contact details, profile URL slug, title, bio, uploaded photo, email, phone, website, social links, join date, published flag |
| **Member Profile Form** (widget) | Members fill this out to create/edit their profile, including a photo upload and their public profile URL |
| **Members Directory** (dashboard page) | Admin table to publish/unpublish, delete, and review submissions |
| **Photo Upload Endpoint** | `/api/upload-photo` — validates and uploads member photos to the site's Media Manager |
| **Data Store** (abstraction) | Switches between `@wix/data` (live) and `localStorage` (Editor/dev) — instant iteration without preview deploys |

## Philosophy

- **Code over config.** Everything lives in `src/`. Adding or removing the app on a site is a deploy — no manual Editor click-through.
- **Reversible.** This app installs and uninstalls cleanly. Uninstall the app → widget disappears, collection stays (data preserved). No permanent site modifications.
- **Portable.** Deploy to any Wix site. Per-site setup: create one page, add one widget, connect one repeater. That's it.

## Pre-deploy: Dev Center Permissions

Before deploying to any site, the app must have these scopes enabled:

1. Go to [Wix Dev Center](https://manage.wix.com/studio/custom-apps/) → select this app → **Develop → Permissions**
2. Add these scopes:

| Scope | Required for |
|---|---|
| `SCOPE.DC-DATA.READ` | Reading CMS collections (directory widget) |
| `SCOPE.DC-DATA.WRITE` | Writing to CMS collections (profile form) |
| `WIX_MEMBERS.READ_MEMBER` | Identifying members — enables one-profile-per-member enforcement via `memberId` |
| `SCOPE.DC-MEDIA.MANAGE-MEDIAMANAGER` | Uploading profile photos/logos to the site's Media Manager (via `/api/upload-photo`). Adding this permission requires a **major** app release and then updating the app on the site. |

## Setup (per site)

### 1. Members-only profile page
Create a members-only page called `/membership-directory-profile` in the Editor. The **Member Profile Form** widget auto-adds to every page when the app is installed — it's invisible elsewhere and only renders on this page.

### 2. Public directory page
Create a public `/find-providers` page. Add the **Members Directory** widget to it (or connect a repeater to the `@jameslaymusic/membership-directory/membership-directory-entries` collection, filtered by `published: true`).

> **Launch state:** `/find-providers` is currently hidden from navigation and set to `noindex`/`nofollow`. It must be made discoverable before launch — see the GO LIVE item in `TODO.md`.

The directory widget renders an anchor with `id="directory"`, so other pages can link to `/find-providers#directory` if needed.

### 3. Public provider pages (dynamic pages)
Each profile gets a public page at `/provider/{profileSlug}`.

- The `profileSlug` field ("Profile URL" in the CMS) is generated automatically from the organization name, or from the member's first + last name when there is no organization name.
- Members can edit the slug on the form, so the URL is human-friendly for every plan level. Collisions are resolved automatically by appending `-2`, `-3`, etc.
- In the Wix Editor, open the provider dynamic page and set its URL structure to `/provider/{profileSlug}` (choose the **Profile URL** field from the collection).
- On the dynamic page, set the back button's link to `/find-providers` (or `/find-providers#directory` if you want it to scroll to the widget). The directory widget needs to be on that page; if you use a repeater instead, add an anchor named `directory` in the Editor.
- Existing entries created before this change have no slug. Add one in Content Manager (or have the member open and re-save their profile) so their page resolves.

### 4. Getting members to the form
Members are motivated (they paid) but they still need to find the form. Set up both paths after purchase:

- **Order confirmation page** (recommended): For each pricing plan, in the dashboard go to **Catalog → Pricing Plans → [the plan]** and enable **"Include a link in the order confirmation page"**. Set the link to `/membership-directory-profile`.
- **Order confirmation email**: In the dashboard go to **Pricing Plans Settings → Automations tab**, then click **Edit Automation** next to the notification for "a client purchases a plan". Add the form link (`/membership-directory-profile`) to the message text. Wix sends these through Wix Automations, so the page link and the email both land in the member's inbox/page right after checkout.
- **Site navigation**: Add a "My Profile" link in the site's main menu pointing to `/membership-directory-profile`.
- **Welcome email**: Include the link in any onboarding email you send manually.

Initial setup can be verified in the Wix Dashboard → Content Manager — look for the **Membership Directory Entries** collection.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Hot-reload dev server — widget uses localStorage, no preview needed for UI/form changes |
| `npm run preview` | Build + verify + deploy preview build to test site (needed to test CMS integration) |
| `npm run build` | Production build (required before `release` — `wix release` uploads the existing `dist/`) |
| `npm run verify-build` | Fails if `dist/` is missing the new `profileSlug` schema (guard against releasing stale output) |
| `npm run release` | Build + verify + release to production (`npm run release -- --version-type major` for permission/schema changes) |

## Roadmap

- [x] Members CMS data collection (auto-created via Data Collection extension)
- [x] Member profile form widget (create/edit, scoped by `_owner`)
- [x] Admin dashboard page (link to Content Manager)
- [x] Data store abstraction (localStorage in dev, Wix Data in prod)
- [x] DC-DATA permissions configured in Dev Center
- [x] Deploy app (v6.0.0 live on nmdn.org)
- [x] Public dynamic pages for members (`/provider/{profileSlug}`)
- [x] Public members directory widget
- [ ] Finish site-side config: make `/find-providers` public/indexable, and publish the purchase-email automation (blocked on Danielle's review; see TODO.md)
