import { describe, expect, it } from 'vitest';
import { rejectApplicationSchema, toRejection } from './reject-application';
import { emptyChange, requestChangesSchema, toRequestedChanges } from './request-changes';

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('reject schema', () => {
  it('needs a reason, and a note for a fake document and Other', () => {
    expect(messages(rejectApplicationSchema.safeParse({ reason: '', note: '' }))).toEqual([
      'Pick a reason'
    ]);
    for (const reason of ['fake_document', 'other']) {
      expect(messages(rejectApplicationSchema.safeParse({ reason, note: '  ' }))).toEqual([
        'Write an internal note for this reason'
      ]);
    }
    expect(rejectApplicationSchema.safeParse({ reason: 'not_eligible', note: '' }).success).toBe(
      true
    );
  });

  it('sends no empty note', () => {
    expect(toRejection({ reason: 'vendor_withdrew', note: ' ' })).toEqual({
      reason: 'vendor_withdrew',
      note: null
    });
  });
});

describe('request changes schema', () => {
  it('shows every missing answer at once', () => {
    const changes = [emptyChange('pan_card'), { item: '', reason: 'other', message: '' }];
    expect(messages(requestChangesSchema.safeParse({ changes }))).toEqual(
      expect.arrayContaining([
        'Pick a reason',
        'Pick what the vendor must change',
        'Write a message when the reason is Other'
      ])
    );
    expect(requestChangesSchema.safeParse({ changes: [] }).success).toBe(false);
  });

  it('allows 300 letters and trims', () => {
    const change = (message: string) => ({ item: 'pan_card', reason: 'other', message });
    expect(requestChangesSchema.safeParse({ changes: [change('x'.repeat(300))] }).success).toBe(
      true
    );
    expect(requestChangesSchema.safeParse({ changes: [change('x'.repeat(301))] }).success).toBe(
      false
    );
    expect(toRequestedChanges({ changes: [change(' Blurred ')] })[0]?.message).toBe('Blurred');
  });
});
