import {safeGitPath} from './git-contract.js';
export function allowedGitTextPath(path:string):boolean{return safeGitPath(path)&&(/\.(?:tsx?|jsx?|mjs|cjs|json|md|txt|css|scss|html|py|go|rs|java|kt|kts|c|cc|cpp|h|hpp|sh|ya?ml|toml|sql|xml)$/i.test(path)||/(?:^|\/)(?:README|LICENSE|Makefile|Dockerfile)$/.test(path));}
export function assertSafeGitText(text:string):void{
 if(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text)||/[\uFEFF\u202a-\u202e\u2066-\u2069]/.test(text)||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||text.replace(/\r\n/g,'').includes('\r'))throw Error('unsupported-file');
 if(/-----BEGIN[^\r\n]*PRIVATE KEY-----|\bBearer\s+[A-Za-z0-9._~+\/-]{12,}|\bsk-[A-Za-z0-9_-]{12,}|\bgh[pousr]_[A-Za-z0-9_]{12,}|\bgithub_pat_[A-Za-z0-9_]{12,}|\bAKIA[A-Z0-9]{16}\b|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/i.test(text)||/["'`]?(?:api[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|secret)["'`]?\s*[:=]\s*["'`]?[A-Za-z0-9._~+\/-]{8,}/i.test(text))throw Error('sensitive-content');
}
