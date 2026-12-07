import {HeadlessAdapter} from '@agent-studio/provider-headless';
import type {HeadlessOptions} from '@agent-studio/provider-headless';
export class GeminiAdapter extends HeadlessAdapter {constructor(options:HeadlessOptions){super('gemini',options);}}
export function geminiPrintArguments():readonly string[]{return Object.freeze(['--output-format','stream-json']);}
