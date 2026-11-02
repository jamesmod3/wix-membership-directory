# Testing

* install the form widget: create a member only page and put the widget on there
    - if member has proper subscription, they can submit
    - subqequent submissions are idempotent - a single member can only submit a single form record via upsert
    - the bio shows a live preview matching the public profile, and blocks going over the plan's word limit
    - the photo upload accepts an image and replaces the old URL field (5 MB max)
    - the "Profile URL" slug auto-fills from the organization name (or first + last name), is editable, and a duplicate gets `-2`, `-3`, etc.
    - after saving, "View your public profile" links to `/provider/{profileSlug}`
* install the repeater widget: you just connect it to the correct dataset
    - ensure that the fields match
* dynamic pages
    - URL structure is `/provider/{profileSlug}`
    - the back button lands on `/find-providers`
* directory go-live
    - `/find-providers` is linked in navigation/footer
    - search indexing is enabled (no `noindex`/`nofollow`), and the page is in the sitemap
* order confirmation
    - after purchasing a plan, the confirmation page and the confirmation email both link to the profile form
    - the purchase-notification automation is drafted but NOT published until Danielle signs off
