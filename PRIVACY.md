# Counter privacy

Opening the site requests HTML, CSS, JavaScript, the worker and an icon from
the host, which may log request metadata such as IP addresses. The app uses
system fonts, no analytics, no cookies and no draft storage. It passes text
to a dedicated worker in the browser. Spellcheck and autocomplete are
disabled on the editor. Clear empties the field and invalidates outstanding
results. The page also clears the editor on pagehide. This does not guarantee
memory erasure. The browser, extensions, keyboard and clipboard may retain
data. Copy counts writes labels and numbers only on request.

To check, run the production preview, wait for Ready, clear the browser
Network panel and edit synthetic text. Check for requests, then disconnect
and edit again. Reload requires the site. Development mode uses a separate
live-reload connection.
