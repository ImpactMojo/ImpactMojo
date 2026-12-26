# Security policy

## Report a problem

Please do not open a public issue for a security problem. Write to [hello@impactmojo.in](mailto:hello@impactmojo.in) with "Security" in the subject line, and tell us:

- the page, file or address affected
- the steps that show the problem
- what somebody could do with it
- a fix, if you have one in mind

We aim to acknowledge a report within 48 hours and to fix a critical problem within seven days. If you would like credit in the changelog, say so.

## What is supported

The live site at www.impactmojo.in and the `main` branch. A change merged to `main` reaches the live site at the next publish, which is usually the same evening.

## In scope

- Script injection in any page
- A way round sign-in, or into another person's account, progress, orders or submissions
- A key, password or personal record that should be private
- A paid file or module that can be fetched without a plan
- An open redirect
- A dependency with a published vulnerability that affects this site

Please report denial of service, social engineering, and faults inside Supabase, Netlify or another provider to the provider concerned.

## Things that look like a leak and are not

The Supabase address and anonymous key in `js/config.js` are public by design. Row-level security in the database decides what that key can read, and a daily check in CI confirms that private tables refuse it. Please do tell us if you find a table that does not.

## If you fork this repository

The code is under the MIT licence. Use your own Supabase project, put its address and key in `js/config.js`, and set your own secrets for every function in `supabase/functions/` and `netlify/functions/`. The educational content is under CC BY-NC-ND 4.0, so a fork may not republish it for sale, in changed form or as a competing platform. [LICENSE](LICENSE) has the terms. If you find a copy that breaks them, write to [hello@impactmojo.in](mailto:hello@impactmojo.in) with its address.
