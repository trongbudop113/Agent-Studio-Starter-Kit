import {safeGitPath} from './git-contract.js';
export function allowedGitTextPath(path:string):boolean{return safeGitPath(path)&&(/\.(?:tsx?|jsx?|mjs|cjs|json|md|txt|css|scss|html|py|go|rs|java|kt|kts|c|cc|cpp|h|hpp|sh|ya?ml|toml|sql|xml)$/i.test(path)||/(?:^|\/)(?:README|LICENSE|Makefile|Dockerfile)$/.test(path));}
export {assertSafeArtifactText as assertSafeGitText} from '@agent-studio/provider-sdk/text-safety';
