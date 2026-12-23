# The Invite Card is drawn in the admin's browser and never names a Contact

The Invite Card (the picture under every WhatsApp invitation, and the downloadable share image) must be a PNG or JPEG: link previews don't render SVG. Rasterising text and fonts on the server needs a WebAssembly renderer, which costs far more than the Workers free plan's 10 ms of CPU per request. So the admin's Design page runs one small same-origin script (`src/card-script.ts`) that draws the card on a canvas from the saved Design, offers it as a download, and uploads it as a PNG to R2 when the host chooses "Use as link preview". Guest pages stay free of JavaScript; only the Design page's CSP allows `script-src 'self'`.

The card is one image per Wedding and never contains a Contact's name or anything from their Invitations. Link previews are fetched and cached by whoever renders the message, so a per-guest card would put guest names into other parties' caches. The guest page's preview tags use the card and the generic page title only.

## Considered options

- **Server-side rendering (satori/resvg in WebAssembly):** no admin script, and the card could update automatically on every save. Rejected for now: it exceeds the free plan's CPU limit and adds about 1 MB to the Worker. Revisit on the paid plan.
- **Per-guest cards with the guest's name,** as some Gulf vendors send: more personal, but a privacy leak through preview caches (see above). The name already appears on the page itself.

## Consequences

- The saved card doesn't change by itself when the Design changes. The host presses "Update link preview" again.
- The admin's CSP differs on one page; everywhere else, scripts stay blocked.
