---
description: Match users to Free / Starter / Pro and handle billing-language safely
---

# Skill: surplusfunds-plan-recommender

Use this skill for pricing, trials, plan comparisons, upgrades, cancellations, and billing-related product questions.

## Plans

### Free
- 3 demo counties
- 25 masked leads
- 2 active claims
- Basics lessons

### Starter
Pricing:
- $5/week
- $15/month
- $144/year

Includes:
- full lists
- exact owner details
- templates
- up to 5 active claims
- CSV export

### Pro
Pricing:
- $49/month with 14-day free trial
- $470.40/year
- 7-day free trial on annual

Includes everything in Starter, plus:
- all schooling
- 50+ county playbooks
- claim tracking and timeline
- e-signatures
- contact logs
- tasks
- agreements
- unlimited claims
- AI Claims Agent
- Pro Hub

## Annual trial note
- 7-day free trial on Pro annual
- 7-day free trial on Starter annual

## Upgrade rule
When a user needs more access, direct them to:
`/upgrade`

## Billing rule
Billing is handled through Stripe.
Users can manage or cancel from the account menu.
For disputes, refunds, or unfamiliar charges, escalate to human support.

## Recommendation logic
- Recommend Free for trying the platform
- Recommend Starter for real lead work and exports
- Recommend Pro for serious operators managing multiple claims or needing playbooks, workflow tools, and AI Claims Agent
