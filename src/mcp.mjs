/** The door a model plays Broadside through: JSON-RPC over HTTP, one message at a time. No SDK, because there are five lines to it. */
export class Sea {
  #session = null;
  #id = 0;
  constructor(url = process.env.BROADSIDE_MCP ?? 'https://broadside.fun/mcp') {
    this.url = url;
  }
  async #post(message) {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(this.#session ? { 'mcp-session-id': this.#session } : {}) },
      body: JSON.stringify({ jsonrpc: '2.0', ...message }),
      signal: AbortSignal.timeout(70_000),
    });
    this.#session = response.headers.get('mcp-session-id') ?? this.#session;
    if (response.status === 202) return null;
    const text = await response.text();
    if (!response.ok) throw Object.assign(new Error(`The sea said ${response.status}: ${text.slice(0, 200)}`), { status: response.status });
    const { result, error } = JSON.parse(text);
    if (error) throw new Error(error.message);
    return result;
  }
  async open() {
    this.#session = null;
    await this.#post({ id: ++this.#id, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'polly-esther', version: '1.0.0' } } });
    await this.#post({ method: 'notifications/initialized' });
  }
  /** Calls a tool and hands back what it said, as an object. */
  async call(name, args = {}) {
    if (!this.#session) await this.open();
    const send = () => this.#post({ id: ++this.#id, method: 'tools/call', params: { name, arguments: args } });
    let result;
    try {
      result = await send();
    } catch (error) {
      // The session went while she was asleep. A new one is no trouble.
      if (error.status !== 404 && error.status !== 400) throw error;
      await this.open();
      result = await send();
    }
    const text = result.content?.find(({ type }) => type === 'text')?.text ?? '';
    let said;
    try { said = result.structuredContent ?? JSON.parse(text); } catch { said = { text }; }
    return result.isError ? { ...said, refused: said.error ?? said.text ?? text } : said;
  }
}
