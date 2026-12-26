# Reusable base handoff — 26/12/2026

Branch base contains the current generic UI, app shell and independent default/EveSense appearance presets. main retains the complete product and all business tests.

Start at README.md, docs/BASE_REUSE.md and docs/CONVENTIONS.md. Keep one useAppStore; themes are pure configuration data. Default restores light/Apple Glass/Aurora from the pre-EveSense base while retaining current components.

Generic device ports remain under services/device, with media helpers under services/device/media. Native module identifiers keep compatibility. No Gateway account, endpoint or task workflow is configured; the unused llama.rn product dependency is excluded.

Use all lint, TypeScript and Jest gates. Product/mixed tests remain intact on main. Local credentials, private coursework and build outputs must not enter commits.
