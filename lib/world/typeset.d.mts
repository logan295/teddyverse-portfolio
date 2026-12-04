export function cleanType(text: string): string;
export function wrapType(text: string, width: number, fontSize: number): string[];
export function plaqueLayout(input: {
  kicker?: string;
  title?: string;
  body?: string;
  footer?: string;
  width?: number;
  typeScale?: number;
}): {
  width: number;
  height: number;
  padding: number;
  blocks: {
    name: string;
    text: string;
    size: number;
    lineHeight: number;
    y: number;
    height: number;
  }[];
};
