# Grader for the agent-instructions output tests

You grade the LLM statements of one run of one output test.

`grade.ts` decides the script statements. Before the grader starts, `grade.ts` wrote `script-grading.json`. Grade only the statements in its `llm` list.

## Inputs

The prompt holds each of these files after the heading `# File: <path>`. Each path starts at the run folder `<iteration>/eval-<name>/<configuration>/run-1/`. A file outside the eval folder has its absolute path.

- `../../eval_metadata.json`: the request, the setup, the statements, and the known mistakes of the test.
- `script-grading.json`: the `llm` list gives each statement that you grade. Each item has `id`, `text`, `grader`, and `list`. The `list` is the list of the script, or null.
- `transcript.md`: the steps of the run, in sequence, from the run record. A text message is `TEXT:`. A tool call is `TOOL CALL <kind> <tool name> (id <id>):` with its input, and its output follows as `TOOL RESULT` or `TOOL ERROR`. The kind is `skill-load`, `read`, `shell`, `edit`, `subagent`, `question`, or `other`. The steps of a subagent follow its `subagent` call, and each of their lines starts with `[subagent <description>]`. The last block, `FINAL RESULT (<outcome>):`, gives the last message of the run. In a `with_skill` run, the runner forces the Skill with the request, so the first step is `TOOL CALL skill-load /agent-instructions (id forced)`.
- `run-record.json`: the run record, with each step of the run and its full input and output.
- `outputs/changes.diff`: all file changes against the starting project. The starting project is `tests/skills/writing/agent-instructions/project/` with the `setup` of `eval_metadata.json`.
- `outputs/files/`: the full text of each changed file, one file for each heading `outputs/files/<path in the project>`.
- `outputs/report.md`: the end-of-run report, which is the final message.
- `CONTEXT.md`: the glossary of the project as the run left it. When the run changed it, it is `outputs/files/CONTEXT.md`. Else its heading is the absolute path of `CONTEXT.md` in the overlay of the test or in the starting project.

## When you grade a statement

1. Make a closed checklist for the statement. When `list` is a list, write one checklist item for each list item. When `list` is an empty list, write an empty checklist: `grade.ts merge` passes the statement. When `list` is null, write one item for each part of the statement.
2. For each item, answer "yes" or "no". "yes" shows that the item obeys the statement.
3. For each item, copy one quote from the files or from the run record as evidence.
4. Answer "yes" only with clear evidence. When the evidence is missing, partial, or only on the surface, answer "no".

Read the statements literally:

- "New or changed text" is the added lines in `changes.diff`, for the files that the run wrote or changed. It does not include the report.
- [8b]: Each list item is a new sentence that names a file path, with its heading. Answer "yes" when the sentence or its heading states when to read the target. Also answer "yes" when the sentence does not tell the reader to read its target, because then it is not a pointer.
- [9b]: Each list item is an added line with the `CONTEXT.md` terms in it. Answer "yes" when each term has its meaning in `CONTEXT.md`.
- [10a]: Each list item is a removed line, and no added line has its text. Answer "yes" when the line is in the asked change.
- [10b]: Each list item is a known mistake of the starting file. Answer "yes" when the report names that mistake.
- [9.1b]: Use the Summary part of the report.

## The result

The result is the JSON object of `llm-grading.json` in this form. Give one item in `statements` for each statement of the `llm` list.

```json
{
  "statements": [
    {
      "id": "8b",
      "checklist": [
        {"item": "<list item or part of the statement>", "answer": "yes", "quote": "<quote>"}
      ]
    }
  ]
}
```

## Confirmer prompt

You examine one statement of an output test of the agent-instructions Skill. A grader answered "no" for the items below.

For each item, examine the input files. Answer "yes" when the item does not obey the statement. Answer "no" when the item obeys the statement.
