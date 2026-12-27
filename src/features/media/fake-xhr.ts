import { vi } from 'vitest';

/** Replaces XMLHttpRequest in tests of uploads; `answer` ends the oldest open request. */
export function fakeXhr() {
  const open: FakeRequest[] = [];
  class FakeRequest extends EventTarget {
    upload = new EventTarget();
    status = 0;
    responseText = '';
    url = '';
    body: FormData | null = null;
    open(_method: string, url: string) {
      this.url = url;
    }
    send(body: FormData) {
      this.body = body;
      open.push(this);
    }
    abort() {
      open.splice(open.indexOf(this), 1);
      this.dispatchEvent(new Event('abort'));
    }
    getResponseHeader() {
      return 'req_test';
    }
  }
  vi.stubGlobal('XMLHttpRequest', FakeRequest);
  return {
    /** Requests that wait for an answer. */
    open,
    answer: (status: number, body: unknown) => {
      const request = open.shift()!;
      request.status = status;
      request.responseText = JSON.stringify(body);
      request.dispatchEvent(new Event('load'));
      return request;
    }
  };
}
