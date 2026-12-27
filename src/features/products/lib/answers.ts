import type { Attribute } from '@/features/catalog-masters/attributes/types';
import type { ProductBody } from '../types';

/** Answers as typed or picked, by attribute id. Empty or missing = no answer. */
export type Answers = Record<string, string>;
type AnswerBody = NonNullable<ProductBody['attributes']>[number];

export const YES = 'yes';
export const NO = 'no';
const MAX_TEXT = 60;
const MAX_NUMBER = 9_999_999;

const typed = (answers: Answers, { id }: Attribute) => (answers[id] ?? '').trim();
export const isAnswered = (answers: Answers, attribute: Attribute) =>
  typed(answers, attribute) !== '';

/** What is wrong with an answer, or null. No answer is never wrong here (see gaps.ts). */
export function answerProblem(answers: Answers, attribute: Attribute): string | null {
  const text = typed(answers, attribute);
  if (text === '') return null;
  if (attribute.type === 'text') {
    return text.length > MAX_TEXT ? `Enter up to ${MAX_TEXT} letters` : null;
  }
  if (attribute.type !== 'number') return null;

  const min = attribute.min_value ?? 0;
  const max = attribute.max_value ?? MAX_NUMBER;
  const value = Number(text);
  const pattern = attribute.built_in ? /^\d+$/ : /^\d+(?:\.\d{1,3})?$/;
  if (pattern.test(text) && value >= min && value <= max) return null;
  const range = `${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}`;
  return attribute.built_in
    ? `Enter a whole number, ${range}`
    : `Enter a number, ${range}, with up to 3 decimals`;
}

function toValue(attribute: Attribute, text: string): AnswerBody['value'] {
  if (attribute.type === 'number') return Number(text);
  return attribute.type === 'boolean' ? text === YES : text;
}

/** Only what is asked in this category is sent; other answers stay as they are in the database. */
export const toAnswerBody = (answers: Answers, asked: Attribute[]): AnswerBody[] =>
  asked.map((attribute) => {
    const text = typed(answers, attribute);
    return { attribute_id: attribute.id, value: text === '' ? null : toValue(attribute, text) };
  });

type SavedAnswer = { attribute_id: string; value: string | number | boolean };

export const fromSavedAnswers = (saved: SavedAnswer[]): Answers =>
  Object.fromEntries(
    saved.map(({ attribute_id: id, value }) => [
      id,
      typeof value === 'boolean' ? (value ? YES : NO) : String(value)
    ])
  );
