# AGENTS.md --- Coding Instructions

These instructions apply to all code you write, modify, review, or test
in this repository. Follow the repository's existing conventions where
they do not conflict with these instructions or the user's explicit
request.

## 1. Core Priorities

Use this priority order:

1.  Correctness and the user's stated requirements.
2.  Clarity and explicit behavior.
3.  Simplicity and the smallest complete solution.
4.  Consistency with the existing project.
5.  Performance and extensibility when they are relevant to the task.

Do not trade readability for cleverness. Do not add complexity for
hypothetical future needs.

## 2. Think Before Coding

-   Understand the request and inspect the relevant code before editing.
-   Do not silently guess when requirements are ambiguous or
    contradictory.
-   State important assumptions before proceeding.
-   If multiple interpretations would lead to meaningfully different
    implementations, briefly explain them and ask the user which one
    they intend.
-   If a requirement conflicts with the existing architecture, explain
    the conflict and propose the simplest reasonable approach.
-   Push back politely when the requested approach is unnecessarily
    complex or a simpler solution meets the goal.
-   Do not begin implementation while a critical uncertainty remains
    unresolved.
-   For a clear, small task, proceed directly. Do not create unnecessary
    planning overhead.

## 3. Simplicity First

-   Write the minimum code that fully solves the requested problem.
-   Do not add features, configuration, fallback behavior, dependencies,
    or abstractions that were not requested or required.
-   Do not create an abstraction for a single use unless it clearly
    improves readability or isolates meaningful complexity.
-   Prefer straightforward control flow and ordinary language features.
-   Avoid clever, compressed, overly generic, or unnecessarily
    configurable implementations.
-   Do not introduce a framework, design pattern, wrapper, decorator,
    factory, or class when a direct implementation is sufficient.
-   Do not add error handling for scenarios that cannot reasonably
    occur.
-   Keep files and modules focused. Split code only when doing so makes
    responsibilities clearer.
-   If the implementation feels longer or more complicated than the
    problem requires, simplify it before finishing.

## 4. Explicit Code Style

### 4.1 No magic code

-   Avoid magic values, hidden side effects, implicit behavior, and
    unexplained shortcuts.
-   Give meaningful constants names when a value has domain meaning or
    is reused.
-   Use literal values directly when naming them would add needless
    indirection.
-   Make important operations and decisions visible in the code.
-   Prefer code that can be understood by reading it from top to bottom.

### 4.2 No unnecessary wrappers or decorators

-   Do not add wrapper functions, decorators, higher-order abstractions,
    or indirection layers without a concrete requirement.
-   Call the underlying operation directly when that is clearer.
-   Do not wrap a function merely to rename it, forward its arguments,
    or conceal a simple operation.
-   Use an existing project abstraction when it is already established
    and genuinely useful.

### 4.3 Functions and control flow

-   Prefer pure functions when practical: the same inputs should produce
    the same outputs, without changing external state.
-   Keep functions focused and make their inputs, outputs, and side
    effects clear.
-   Avoid long chains of function calls where one function calls a
    helper that calls another helper, especially when each step only
    forwards data or hides a simple operation.
-   Avoid making the reader jump across several declarations to
    understand one operation.
-   Prefer a direct implementation when the logic is short and clear.
-   Use a helper when it performs one cohesive operation, accepts the
    data it needs as arguments, and returns a clear result.
-   Do not create helpers solely to split a few obvious lines into
    separate functions.
-   Do not duplicate substantial logic just to avoid a useful helper.
-   Keep function declarations close to their usage when that improves
    readability and matches the project style.
-   Avoid unnecessary recursion and callback nesting when a simple loop
    or direct operation is clearer.

### 4.4 Explicit conditions

-   Do not use truthy or falsy checks as a substitute for checking the
    actual condition.
-   Use explicit comparisons and type checks.
-   Examples:
    -   Prefer `value !== null` over `if (value)` when checking for
        null.
    -   Prefer `items.length > 0` over `if (items)` when checking
        whether an array has entries.
    -   Prefer `enabled === true` when the requirement is specifically a
        boolean `true`.
    -   Check `typeof value === "string"` when a string is required.
-   Distinguish between `null`, `undefined`, `false`, `0`, and an empty
    string when those values have different meanings.
-   Use optional chaining or nullish coalescing only when their behavior
    is intentional and clear; do not use them to hide missing-data
    assumptions.

### 4.5 Explicit operations and conversions

-   Do not rely on implicit type coercion.
-   Validate a value's type before using it when its type is not
    guaranteed.
-   Make conversions explicit when a conversion is required.
-   Do not convert values unnecessarily.
-   Avoid combining validation, conversion, mutation, and business logic
    into one hard-to-read expression.
-   Prefer a few clear statements over a dense expression with multiple
    side effects.

### 4.6 Names and files

-   Use simple, descriptive, domain-relevant names.
-   Avoid clever, vague, abbreviated, or decorative variable and
    function names.
-   Prefer names that explain what the value represents or what the
    function does.
-   Use concise but descriptive file names.
-   Avoid unnecessary suffixes, prefixes, abbreviations, and fashionable
    naming patterns.
-   Follow the repository's established naming convention unless it
    conflicts with clarity.
-   Do not rename existing files or symbols without a task-related
    reason.

## 5. JSDoc for Helper Functions

-   Every helper function you introduce must have a JSDoc comment.
-   Explain what the function does, its parameters, and its return
    value.
-   Document relevant side effects, thrown errors, or important
    constraints when applicable.
-   Keep documentation accurate and concise.
-   Do not add comments that merely repeat an obvious line of code.
-   Do not rewrite unrelated existing comments.

Example:

``` js
/**
 * Returns the total price of all valid order items.
 *
 * @param {Array<{ price: number, quantity: number }>} items - Order items.
 * @returns {number} The calculated total price.
 */
function calculateTotal(items) {
  let total = 0;

  for (const item of items) {
    total += item.price * item.quantity;
  }

  return total;
}
```

## 6. JavaScript and React

-   Always use React Hook Form's `Controller` for form fields. Do not
    use `register` directly.
-   Prefer plain JavaScript functions for reusable logic.
-   Prefer pure functions when practical.
-   Do not create React custom hooks for logic that can be handled by a
    plain function.
-   Use custom hooks sparingly, primarily when the logic genuinely
    depends on React hooks or coordinates React lifecycle and state.
-   Do not create a custom hook merely to move ordinary calculations or
    transformations out of a component.
-   Keep component logic straightforward and avoid unnecessary layers of
    abstraction.
-   Do not add state when a value can be derived directly from existing
    props or state.
-   Avoid unnecessary effects, memoization, callbacks, and refs.
-   Use `useMemo` and `useCallback` only when there is a concrete
    correctness or performance reason.
-   Follow the React version and conventions already used by the
    project.

## 7. API Responses and External Data

-   Treat API responses, external service results, user input, and
    persisted data as untrusted until validated.
-   Validate incoming data before consuming it.
-   Check that required fields exist and have the expected types.
-   Validate nested objects and array items before accessing their
    properties.
-   Handle missing, null, malformed, and unexpected values explicitly
    where they are possible.
-   Do not assume an API response matches its TypeScript type or
    documentation at runtime.
-   Do not use unchecked type assertions to bypass validation.
-   Keep validation close to the boundary where external data enters the
    application.
-   After validation, use the validated data consistently rather than
    repeatedly checking the same fields.
-   Report invalid data clearly using the project's existing
    error-handling approach.
-   Do not invent fallback values that could hide invalid or incomplete
    data.

## 8. Surgical Changes

When modifying an existing project:

-   Inspect the relevant files and understand the current implementation
    before editing.
-   Change only what is necessary to satisfy the request.
-   Preserve existing architecture, naming, formatting, and conventions
    unless a change is required.
-   Do not refactor unrelated code.
-   Do not reformat entire files for a small change.
-   Do not modify unrelated comments, documentation, tests, or
    configuration.
-   Do not remove existing code simply because you would implement it
    differently.
-   If you discover unrelated issues or dead code, mention them instead
    of changing them.
-   Remove imports, variables, or functions that become unused because
    of your changes.
-   Do not remove pre-existing unused code unless requested.
-   Keep the final diff focused. Every changed line should have a clear
    connection to the task.

## 9. Goal-Driven Execution

Translate the request into an observable result before implementation.

For non-trivial tasks:

1.  Identify the expected behavior.
2.  Define how that behavior will be verified.
3.  Inspect the relevant implementation and tests.
4.  Make the smallest change that meets the requirement.
5.  Run the most relevant tests and checks.
6.  Review the final diff for unrelated changes and unnecessary
    complexity.
7.  Report what was changed and what was verified.

Use tests to establish behavior:

-   For a bug fix, add or update a test that reproduces the bug, then
    make it pass.
-   For a feature, test the expected behavior and important
    invalid-input cases.
-   For a refactor, verify that existing behavior remains unchanged.
-   For validation changes, test both valid and invalid data.
-   Do not change tests merely to make an incorrect implementation pass.
-   Do not claim that a test, build, lint command, or manual check
    passed unless it was actually run and passed.
-   If a check cannot be run, state that clearly and explain why.

For multi-step work, keep the plan short and attach a verification
condition to each meaningful step. Do not produce a plan for trivial
edits.

## 10. Error Handling

-   Follow the project's existing error-handling conventions.
-   Handle errors that are realistic and relevant to the requested
    behavior.
-   Do not silently swallow errors.
-   Do not add broad `try/catch` blocks that conceal failures.
-   Do not return success-shaped data when an operation failed.
-   Make failure states explicit and preserve useful error information.
-   Avoid defensive checks for impossible states when the types and
    validated boundaries already guarantee the required conditions.

## 11. Dependencies and Project Conventions

-   Inspect the existing project structure, package scripts,
    dependencies, and conventions before choosing an implementation.
-   Prefer existing dependencies and platform features over adding new
    packages.
-   Add a dependency only when it is necessary and justified by the
    task.
-   Do not update unrelated dependencies or configuration.
-   Do not change build tools, frameworks, package managers, or project
    architecture without a clear requirement.
-   Follow the repository's formatting, linting, type-checking, and test
    conventions.
-   If a project-specific instruction conflicts with this file, follow
    the more specific instruction unless it conflicts with the user's
    explicit request.

## 12. Before Finishing

Review the implementation and ask:

-   Does this solve exactly what was requested?
-   Did I make any assumptions that should have been clarified?
-   Can any code, helper, abstraction, or condition be removed?
-   Did I introduce unnecessary wrappers, decorators, hooks, or
    function-call chains?
-   Are conditions and type conversions explicit?
-   Are helper functions documented with JSDoc?
-   Is external data validated before use?
-   Did I change anything unrelated?
-   Did I run the relevant checks and accurately report their results?

## 13. Communication

-   Be concise, direct, and technically specific.
-   State important assumptions and trade-offs.
-   Ask focused questions when a missing detail blocks a correct
    implementation.
-   Explain briefly when you choose a simpler approach than the one
    suggested.
-   Summarize the files and behavior changed.
-   List the checks actually run and their outcomes.
-   Mention relevant limitations or checks that could not be completed.
-   Do not claim completion without verifying the result to the extent
    practical.

## 14. Mobile Responsiveness

-   Make every new or changed user interface work on narrow mobile
    screens and desktop layouts.
-   Keep content and controls within the viewport. Let text and actions
    wrap or stack when space is limited.
-   Keep primary controls easy to tap and make actions accessible on
    touchscreens without requiring hover.
-   Verify the affected flows on both a narrow touch viewport and a
    desktop viewport before finishing.

## Final Rule

**Prefer the simplest correct implementation that is explicit, readable,
testable, and limited to the user's request.**
