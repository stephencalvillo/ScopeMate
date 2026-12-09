import type { FollowUpQuestion } from "@/types";

type AnswerFields = Pick<FollowUpQuestion, "answer" | "skipped">;

export function hasFollowUpAnswer(question: AnswerFields): boolean {
  return (
    !question.skipped &&
    typeof question.answer === "string" &&
    question.answer.trim() !== ""
  );
}

export function allFollowUpQuestionsAnswered(
  questions: AnswerFields[]
): boolean {
  return questions.every(hasFollowUpAnswer);
}
