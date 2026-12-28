# Setup of the Code comments policy

## Before you use this file

If `SKILL.md` of this Skill is not in your context window, read it before you use this file. `SKILL.md` gives the terms and the values of each Setting.

This is the default Code comments policy:

```markdown
# Code comments policy

- Comment style: project
- Documentation comments: useful
- New TODO comments: on
```

The Operator cannot answer when you have no question tool, or when a call of the question tool gives an error.

## When the Code comments policy is not there

Do these steps before the task:

1. Find the values in the prompt. When the prompt gives a value for each Setting, use these values. When the prompt says "use the default code comments policy", use the default values. In these 2 cases, ask no question and go to step 4.
2. If the Operator cannot answer, do not write the Code comments policy. Do the task with the default values. In your final message, give the default Code comments policy as the proposed Code comments policy. Skip steps 3 to 6.
3. Show the default Code comments policy to the Operator. Then ask one question. Give the options `Use defaults` (Recommended) and `Choose each setting`. When the Operator selects `Choose each setting`, ask one question for each Setting. If a call of the question tool gives an error, do step 2.
4. Write the Code comments policy with the title and one line for each Setting, in the sequence of the default Code comments policy.
5. Do not stage or commit the Code comments policy, because the Operator controls this commit.
6. Do the task with the new Code comments policy.

## When a Setting has no line

Do these steps before the task:

1. For each Setting that has no line, ask the Operator one question. If the Operator cannot answer, use the default value.
2. Add one line for each of these Settings, in the sequence of the default Code comments policy. Do not change the other lines.
3. Do not stage or commit the Code comments policy, because the Operator controls this commit.
4. Do the task with the changed Code comments policy.
