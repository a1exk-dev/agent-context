# Setup of the Code comments policy

## Before you use this file

If `SKILL.md` of this Skill is not in your context window, read it before you use this file. `SKILL.md` gives the terms, and the values and the default value of each Setting.

## When you find the values in the prompt

- When the prompt gives a value for a Setting, use that value. Do not ask the Operator about that Setting, because the prompt gives the decision of the Operator.
- When the prompt says "use the default code comments policy", use the default value for each Setting that has no other value in the prompt. The prompt then gives a value for each Setting.

## When the Code comments policy is not there

Do these steps before the task:

1. Make the proposed Code comments policy in the form of the next code block. For each Setting, use the value from the prompt. When the prompt gives no value for a Setting, use the default value.

   ```markdown
   # Code comments policy

   - Comment style: <value>
   - Documentation comments: <value>
   - New TODO comments: <value>
   - Convert existing proposal: <value>
   ```

2. If the prompt gives a value for each Setting, go to step 5.
3. If the Operator cannot answer, do not write the Code comments policy. Do the task with the values of the proposed Code comments policy. In your final message, give the proposed Code comments policy. Skip steps 4 to 7.
4. Show the proposed Code comments policy to the Operator. Then ask one question. Give the options `Use defaults` (Recommended) and `Choose each setting`. When the Operator selects `Use defaults`, keep the proposed Code comments policy. When the Operator selects `Choose each setting`, ask one question for each Setting that has no value in the prompt. Then put these answers in the proposed Code comments policy. If a call of the question tool gives an error, do step 3.
5. Write the Code comments policy with the text of the proposed Code comments policy.
6. Do not stage or commit the Code comments policy, because the Operator controls this commit.
7. Do the task with the new Code comments policy.

## When a Setting has no line

Do these steps before the task:

1. For each Setting that has no line, use the value from the prompt. When the prompt gives no value for the Setting, ask the Operator one question about the Setting. If the Operator cannot answer, use the default value.
2. Add one line for each of these Settings, in the sequence of the table in `SKILL.md`. Do not change the other lines.
3. Do not stage or commit the Code comments policy, because the Operator controls this commit.
4. Do the task with the changed Code comments policy.
