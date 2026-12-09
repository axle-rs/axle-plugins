# Security Policy

The plugins here run inside Axle on developers' machines and in CI, and read the repositories they're added to. Problems in them are serious, and we want to hear about them.

## Supported versions

Only the latest release gets security fixes. Every plugin has the same version as Axle.

## Reporting a vulnerability

Please don't report security problems in public issues, pull requests or discussions. Use GitHub's private reporting instead: open the repository's **Security** tab and click **Report a vulnerability**. Only the maintainers can see the report.

Include:

- what you found, and the versions of the plugin and Axle and the system you found it on
- the steps, or a small repository, that reproduce it
- what an attacker could do with it

A problem in Axle itself, in its cache, its plugin downloads or `axle-server`, belongs in [Axle's repository](https://github.com/axle-rs/axle/security).

## What to expect

You'll get a reply within a week. We'll confirm the problem, tell you how we plan to fix it, and keep you updated until the fix is released. We then publish a security advisory, and credit you in it unless you'd rather stay anonymous. Please give us the chance to release a fix before you make the problem public.
