import assert from "node:assert/strict";
import test from "node:test";
import { allFollowUpQuestionsAnswered, hasFollowUpAnswer } from "./answered";

test("hasFollowUpAnswer requires a non-blank, non-skipped answer", () => {
  assert.equal(hasFollowUpAnswer({ answer: "Mid-range", skipped: false }), true);
  assert.equal(hasFollowUpAnswer({ answer: "12x14", skipped: false }), true);
  assert.equal(hasFollowUpAnswer({ answer: null, skipped: false }), false);
  assert.equal(hasFollowUpAnswer({ answer: "", skipped: false }), false);
  assert.equal(hasFollowUpAnswer({ answer: "   ", skipped: false }), false);
  assert.equal(hasFollowUpAnswer({ answer: null, skipped: true }), false);
});

test("allFollowUpQuestionsAnswered waits for every question", () => {
  assert.equal(
    allFollowUpQuestionsAnswered([
      { answer: "Mid-range", skipped: false },
      { answer: null, skipped: false },
    ]),
    false
  );
  assert.equal(
    allFollowUpQuestionsAnswered([
      { answer: "Mid-range", skipped: false },
      { answer: "Within a month", skipped: false },
    ]),
    true
  );
  assert.equal(
    allFollowUpQuestionsAnswered([
      { answer: "Mid-range", skipped: false },
      { answer: " ", skipped: false },
    ]),
    false
  );
});

test("allFollowUpQuestionsAnswered is true when there are no questions", () => {
  assert.equal(allFollowUpQuestionsAnswered([]), true);
});
