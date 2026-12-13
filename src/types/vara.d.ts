declare module 'vara' {
  interface VaraTextBlock {
    text: string;
    fontSize?: number;
    strokeWidth?: number;
    color?: string;
    id?: string | number;
    duration?: number;
    textAlign?: 'left' | 'center' | 'right';
    x?: number;
    y?: number;
    autoAnimation?: boolean;
    queued?: boolean;
    delay?: number;
    letterSpacing?: number | Record<string, number>;
  }

  type VaraOptions = Omit<VaraTextBlock, 'text' | 'id' | 'x' | 'y'>;

  export default class Vara {
    constructor(selector: string, fontUrl: string, texts: VaraTextBlock[], options?: VaraOptions);
    ready(callback: () => void): void;
    animationEnd(callback: (id: string | number, obj: unknown) => void): void;
    draw(id: string | number): void;
    playAll(): void;
  }
}
