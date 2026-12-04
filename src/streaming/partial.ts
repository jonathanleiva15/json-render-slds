// Partial JSON from a model's streaming response (written for Gemini): while the model writes its answer (an object
// with top-level lists: screens, fields, relatedLists, stages, blocks…), cut the text at the last list item that has
// already closed and add the missing closing brackets. That way the front end builds the pieces that already arrived
// without waiting for the whole answer. It's incremental: each chunk is scanned only once.

/**
 * Cuts a JSON object that arrives in chunks at the last complete item of each top-level list (or the last complete
 * top-level value) and closes it, so you can parse and use what already arrived.
 *
 * @example
 * const cutter = new JsonCutter()
 * for await (const chunk of modelStream) {
 *   const json = cutter.push(chunk)
 *   if (json) render(JSON.parse(json))
 * }
 */
export class JsonCutter {
  private text = ''
  private stack: string[] = []
  private inString = false
  private escape = false
  /** Last position where we can cut without breaking anything, and the closers needed there. */
  private cut = 0
  private closers = ''
  private delivered = 0

  /** Adds a chunk; returns valid JSON with everything complete so far, or null if no new item closed. */
  push(chunk: string): string | null {
    const from = this.text.length
    this.text += chunk
    for (let i = from; i < this.text.length; i++) {
      const ch = this.text[i]
      if (this.inString) {
        if (this.escape) this.escape = false
        else if (ch === '\\') this.escape = true
        else if (ch === '"') {
          this.inString = false
          // a bare string inside a top-level list (for example "openQuestions") is a complete item
          if (this.inTopLevelList()) this.mark(i + 1)
        }
        continue
      }
      if (ch === '"') this.inString = true
      else if (ch === '{' || ch === '[') this.stack.push(ch)
      else if (ch === '}' || ch === ']') {
        this.stack.pop()
        // an item of a top-level list closed, or a whole value of the root object
        if (this.stack.length === 1 || this.inTopLevelList()) this.mark(i + 1)
      }
    }
    if (this.cut <= this.delivered) return null
    this.delivered = this.cut
    return this.text.slice(0, this.cut) + this.closers
  }

  private inTopLevelList() {
    return this.stack.length === 2 && this.stack[0] === '{' && this.stack[1] === '['
  }

  private mark(pos: number) {
    this.cut = pos
    this.closers = this.stack.slice().reverse().map((c) => (c === '{' ? '}' : ']')).join('')
  }
}
