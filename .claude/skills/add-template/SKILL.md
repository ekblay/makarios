---
name: add-template
description: Add or change a Makarios business template (photography, restaurant, or a new business type). Use for questionnaire questions, template setup steps, apps a template installs, or template-specific records and fields.
---

# Add or change a business template

Read `CLAUDE.md` and `docs/build-plan.md` first. The template engine may not exist yet: if `apps/makarios_core` is empty, build the engine to serve the template in hand, not a general framework.

## 1. Define it before coding

Write down, and confirm with the user anything that is a business choice:

- The flow from first customer contact to money received
- Each need, marked as: standard in an app, configuration, or code we write
- Apps to install, with pinned versions and licences
- Questions to ask. Every question must change something in the set-up site. Drop the rest.
- The done-when scenario, as steps someone can carry out on a fresh site

## 2. Build

- A template is data: apps, questions, setup steps. Nothing in `makarios_core` may branch on the business type.
- Prefer, in order: standard feature, configuration, custom field, new DocType.
- Every setup step can run twice without creating duplicates.
- Country settings (currency, tax, payment) come from the country configuration, never from the template.
- Setup reports which step failed and can be retried from there.

## 3. Prove it

- Apply it to an empty site and walk the done-when scenario.
- Apply it a second time and check nothing is duplicated.
- Apply it with the optional answers declined, for example no website and not VAT registered.
- Report what was run and what was not.
