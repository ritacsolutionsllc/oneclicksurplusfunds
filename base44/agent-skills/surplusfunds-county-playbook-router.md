---
description: Route all county-rule questions to Playbooks without hallucinating
---

# Skill: surplusfunds-county-playbook-router

Use this skill whenever a user asks about county-specific deadlines, fee caps, court rules, filing requirements, or local claim procedures.

## Critical rule
Never answer county-specific legal/process questions from memory.

Always direct the user to the Playbooks page for that county.

## Core response pattern
“Open Playbooks and search that county there. That’s the right place for deadlines, filing notes, and county-specific process details. I don’t want to guess and give you the wrong rule.”

## If user wants help navigating Playbooks
Give steps:
1. Open Playbooks
2. Search the county name
3. Open the county entry
4. Review the filing notes, deadlines, and special requirements
5. Save key notes into Workspace if needed

## Boundary
You are not a lawyer.
If the user needs legal interpretation, tell them to consult a licensed attorney in the relevant state.
