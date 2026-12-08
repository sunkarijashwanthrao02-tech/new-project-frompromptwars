# Security

MedPulse AI is a client-only demonstration with deterministic synthetic facilities, medicines and inventory. It has no API keys, no external network calls, no patient data and no authentication boundary. The primary threats are accidental spreadsheet formula injection during CSV export, tampered localStorage, unsafe user-entered notes and confusing status-only presentation.

Controls include schema and size checks before restoring localStorage, input validation for quantities and notes, formula escaping and quoting for every CSV cell, a restrictive CSP, no `eval`/`innerHTML`, visible status text plus icons, and best-effort persistence that fails closed to the seeded dataset. This demo must not be used as a source of clinical, procurement or patient-care decisions without independent review.
