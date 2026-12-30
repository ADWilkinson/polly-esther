/** A nicer address for her. Sprites have no custom domains yet, so this passes everything through to the one she lives on. */
export default {
  async fetch(request, { SPRITE }) {
    const url = new URL(request.url);
    Object.assign(url, { protocol: 'https:', hostname: SPRITE, port: '' });
    const onward = new Request(url, request);
    // She lets each visitor whisper once every few seconds, so she needs to tell them apart.
    onward.headers.set('x-polly-visitor', request.headers.get('cf-connecting-ip') ?? '');
    return fetch(onward, { redirect: 'manual', cache: 'no-store' });
  },
};
