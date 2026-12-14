// Every entry is an immutable, validated config. A gesture owns one undo boundary.
export class History {
  constructor(initial, limit = 100) {
    this.current = initial;
    this.limit = limit;
    this.past = [];
    this.future = [];
  }

  commit(next, gesture) {
    const serialized = JSON.stringify(next);
    if (serialized === JSON.stringify(this.current)) return false;
    if (!gesture || this.gesture !== gesture) {
      this.past.push(this.current);
      if (this.past.length > this.limit) this.past.shift();
    } else if (serialized === JSON.stringify(this.past.at(-1))) {
      this.past.pop();
      gesture = null;
    }
    this.gesture = gesture;
    this.future.length = 0;
    this.current = next;
    return true;
  }

  move(redo = false) {
    const from = redo ? this.future : this.past;
    const to = redo ? this.past : this.future;
    if (!from.length) return false;
    this.gesture = null;
    to.push(this.current);
    this.current = from.pop();
    return true;
  }
}
