FORM / DIRECTORY POLISH (2026-12-14)
1. [x] Membership form grouping: consistent spacing between fields; hint text and bio preview
       now sit tight with their field; fieldsets use a uniform vertical rhythm.
2. [x] Membership directory responsive layout: no horizontal overflow on mobile
       (stacked search controls, single-column grid, wrapping long text) and the grid
       fills the available desktop width (no 1200px cap).
3. [x] Image upload help text: square (1:1), at least 400 × 400 px, centered,
       accepted formats and 5 MB limit.

DESIGN FOR THE DYNAMIC PAGES
1. [x] social links align with links above.
2. [x] links open in new tab. (looks to be working)
3. [x] mailto link not working? (apparently you can't do that)
4. [x] back button goes to anchor link. — directory widget now has `id="directory"`.
5. [x] increase title width.

FORM WIDGET CHANGES
1. [x] indicate bio is how it will display (on the form widget).
       Helper text + live preview that matches the public profile, including line breaks.
       Bio is now capped at the plan's word limit.
2. [x] add link to form and to email — documented in README ("Getting members to the form").
       Order confirmation page link + order confirmation email/automation.
3. [x] show a link to the provider page at bottom of form widget.
       Appears after the profile is saved (and when editing an existing profile).

DATA FLOW CHANGES
1. [x] logo uri should be uploaded instead of a link.
       File upload in the form -> `/api/upload-photo` -> Wix Media Manager.
2. [x] org name is not universal to all plans - so how do we devise the URL?
       New `profileSlug` field ("Profile URL"). Auto-populated from the org name,
       otherwise first + last name. Members can edit it. Duplicates get -2, -3, etc.

SITE-SIDE STEPS (Wix dashboard/editor — not app code)
- [x] Enable `SCOPE.DC-MEDIA.MANAGE-MEDIAMANAGER`, release a major version, and update the app.
       Done in v6.0.0, deployed to nmdn.org on 2026-11-01.
- [x] Confirm the **Membership Directory Entries** collection now has **Profile URL**.
- [x] Test the photo upload end-to-end on the production form.
- [x] Test a new profile save (slug auto-fill, provider link, bio preview/word cap).
- [x] Set the provider dynamic page URL to `/provider/{profileSlug}`.
- [x] Backfill slugs for existing entries.
- [x] Add the **Members Directory** widget to `/find-providers`.
- [x] Point the dynamic page's back button at `/find-providers`.
- [ ] GO LIVE: make `/find-providers` publicly discoverable.
       Unhide the navigation/footer link and turn search indexing back on
       (remove `noindex`/`nofollow`, allow crawlers/sitemap). Coordinate with
       Danielle and only publish after she signs off.
- [x] Enable "Include a link in the order confirmation page" on every pricing plan.
- [ ] Publish the purchase-notification email in Pricing Plans Settings → Automations.
       The form link has been added, but the automation is **draft/unpublished**.
       BLOCKED: needs Danielle's approval first — she may have in-flight changes
       that shouldn't be overwritten. Publish only after she reviews it.
- [ ] Final production smoke test after the email is published (see TESTING.md).
- [ ] Optional: add redirects for old `/provider/{organization name}` URLs, if any were public/indexed.
- [ ] Make the membership directory desktop-friendly (it's currently one-column)
