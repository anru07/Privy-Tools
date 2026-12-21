# Counter architecture

Vite builds a React editor and a dedicated module worker. CSS custom properties
define both themes without a styling dependency. The editor uses a 150 ms
debounce, checks UTF-16 length and assigns each edit a revision. Clear and
pagehide invalidate pending counts. The worker calls the pure text module
and returns only the revision and aggregate numbers or a failure marker.
The UI ignores stale replies. A running task can finish after Clear.

The library uses platform Unicode boundaries and UTF-8 encoding. Its ESM and
declarations build separately. No framework is required by a consumer.
Use SemVer for the module and keep it private until publication is approved.
