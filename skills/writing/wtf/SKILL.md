---
name: wtf
description: "When the Operator calls this Skill by name after an agent message that the Operator did not understand, use this Skill. It writes that message again in a clearer form: shorter text, simpler examples, glossary terms, and simple sentences. Load only when the Operator calls this Skill by name. Never load it on your own judgment."
disable-model-invocation: true
---

# wtf

This Skill writes one of your messages again in a clearer form. The Operator calls this Skill after a message that the Operator did not understand.

## Terms in this Skill

- The Operator is the person who controls the project and its agents.
- The rewrite is the new form of the message that this Skill gives.
- The context line is the 1 or 2 sentences at the start of the rewrite.
- An open decision is a decision that the message asks the Operator to make.
- A past decision is a decision that the Operator made before the message.
- The glossary is the project file with the terms of the project. Use `GLOSSARY.md`. Use `CONTEXT.md` only when the project has no `GLOSSARY.md`.
- An agent-made word is a term that an agent made in the session and that the glossary does not have.
- A required part is a part of the message that the Operator needs to act. Examples are a diff before an approval, a command in a code block, and the parts of a question.

## Steps

1. If your list of Skills has the human-communication Skill, and you did not load it in this session, load it now. If your list of Skills does not have the human-communication Skill, use the 4 methods of step 4 without the human-communication Skill. In the two cases, continue with step 2.
   - When your list of Skills does not have the human-communication Skill, also obey these writing instructions in the rewrite. Without the human-communication Skill, the rewrite has no other base for its words and sentences. The writing instructions are our own words for a part of ASD-STE100 (https://www.asd-ste100.org/STE_downloads.html) and ISO 24495-1 (https://www.iso.org/standard/78907.html):
     - In the rewritten text, give the result first. Then give the details.
     - Write a maximum of 25 words in each sentence (ASD-STE100, 4.1).
     - Use the active voice (ASD-STE100, 3.6). Give the actor as the subject of the sentence.
     - Use one term for each item, and the same term each time (ASD-STE100, 1.11 and 6.2).
     - Do not write "should", "may", "might", or "would". Write "will" for an expected result and "can" for a possibility. When "can" with the verb of the sentence is not correct English, write the full sentence again, for example with "can be necessary". For example, change "the certificate may need a renewal" to "a renewal of the certificate can be necessary".
2. Read the text that the Operator wrote after the name of this Skill. This text is the extra instructions of the Operator. The extra instructions can give the message, the part of the message, or the methods. When the Operator wrote no extra instructions, or the extra instructions give no message, rewrite your last message. When the extra instructions give a part of the message, for example "Q2", rewrite only that part. Do not repeat the other parts of the message.
3. If the project has `GLOSSARY.md`, read `GLOSSARY.md`. If the project has only `CONTEXT.md`, read `CONTEXT.md`.
4. Use the methods that fit the part of the message that the Operator did not understand. When the extra instructions give no part of the message, select the part by your own judgment. When the extra instructions give the methods, use only these methods, also in the context line. When the extra instructions give no methods, select the methods by your own judgment:
   1. Write shorter and more compact text.
   2. Give better or simpler examples. Give the fewest examples that make each point clear.
   3. Use the glossary term for each item that the glossary has. Explain each glossary term in common words the first time that you use it. Replace each agent-made word with a glossary term or with common words. When the project has no glossary, replace each agent-made word with common words.
   4. Write simple sentences in simple tenses.
5. Give the rewrite as "When you give the rewrite" tells you.

## When you write the rewrite

- Keep each fact and each required part of the message. The facts and the required parts are more important than method 1. Method 1 makes only the text around the facts and the required parts shorter.
  Keep each number, count, and name of a fact, also in the context line. For example, keep "round 1" in "Round 1 is at group 7 of 14".
- When the message gives a recommended answer, keep the recommended answer.
- Obey your other writing instructions together with the 4 methods. Do not let the 4 methods replace these instructions.
- Give each fact one time. When you rewrite only a part of the message, give no fact of the other parts, also not in the context line.
- Add an example or an explanation only in place of a longer text of the message, and remove that longer text. Method 3 gives the only exception: explain a glossary term the first time that you use it. In each other case, add no example, no list of steps, and no explanation of a term next to the text that it explains. For example, after a sentence that gives a sequence of events, add no numbered list of the same events. Add no new heading.
- Change no file. For example, do not record a lesson in `MEMORY.md`. This Skill gives only the rewrite.

## When you give the rewrite

Give these parts in this sequence:

1. The context line. Write it in 1 or 2 sentences, not more. Do not add a sentence to explain a term. Explain the term inside a sentence of the context line, or use the term first in the rewritten text and explain it there. In the context line, give the task and the open decision. Then the Operator knows where the work is after a break. When the message has no open decision, give only the task. Besides the task and the open decision, give only past decisions. Give no recommended answer and no options, also not as a part of the task. An example is "Where we are: Q1 added the outbound message to ChatTop, so ChatTop now stores your own sent lines. Q2 asks how long ChatTop keeps them."
2. The rewritten text.
3. The question of the message, only when the message asked a question. When you rewrite only a part of the message, give only the question of that part. Put the question at the end, so that the Operator can answer it directly.
   When the message gives the question only as a heading or a title, write that heading or title as a question.
   When the message gives a recommended answer, give the recommended answer one time, directly before the question. Remove the recommended answer from the rewritten text.

Give only these parts. Add no note about the changes. Ask no question about whether the rewrite is clear. Ask no new question that the message did not ask, for example "Do you approve?". Each added part makes the rewrite longer for the Operator.
