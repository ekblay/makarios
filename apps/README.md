# Frappe apps

Each directory here is one Frappe app, created with `bench new-app`. See the build plan for what each holds.

The plan is to link them into a bench with `bench get-app --soft-link <path>`. This has not been tried. `bench get-app` from a Git URL expects one app at the repository root, so if linking does not work well, step 0 should decide between one repository per app and a single app.
