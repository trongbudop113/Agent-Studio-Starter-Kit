import {HeadlessAdapter} from '@agent-studio/provider-headless';
import type {HeadlessOptions} from '@agent-studio/provider-headless';
export class ClaudeCodeAdapter extends HeadlessAdapter {constructor(options:HeadlessOptions){super('claude-code',options);}}
// Trusted host must verify flags against its exact CLI version before use.
export function claudePrintArguments():readonly string[]{return Object.freeze(['-p','--output-format','stream-json','--verbose','--include-partial-messages','--tools','','--disallowedTools','*']);}
