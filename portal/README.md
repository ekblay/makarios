# Portal prototype

Imported from a Replit project. The screens are worth keeping. `server.ts` is to be replaced by calls to Frappe (build plan, steps 5 and 6).

## Run

```bash
npm install
```

```bash
npm run dev
```

The site is on port 5000 and the API on 3001. macOS AirPlay Receiver also uses port 5000, so turn it off or change the port in `vite.config.ts`.

Demo logins are offered on the login page outside production.

## Check

```bash
npm test
```

```bash
npm run build
```

Neither has been run since the import.

## Known problems

- A new non-school business is shown 10 customers it does not have.
- Every business gets the "Makarios School" plan and school setup and training content.
- The trial is 30 days; the spec recommends 14 for Ghana.
- The page title still says "school".
- Do not put real customer data in it.
