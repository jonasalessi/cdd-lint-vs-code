// 0-based line and UTF-16 character of the document.
export type TextPosition = { line: number; character: number };

export type ContentChange = { start: TextPosition; end: TextPosition; text: string };
