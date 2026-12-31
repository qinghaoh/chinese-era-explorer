/// <reference types="vite/client" />

// @types/opencc-js only declares the main entry
declare module 'opencc-js/t2cn' {
  export { Converter } from 'opencc-js';
}
