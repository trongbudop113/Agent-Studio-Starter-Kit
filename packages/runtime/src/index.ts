import {ProviderRegistry} from '@agent-studio/provider-sdk';
export {WorkflowCoordinator} from './workflow.js';
export type {UnlaunchedSupervisor} from './workflow.js';
import {ExecutionService} from '@agent-studio/agent-core';
import type {ExecutionJournal} from '@agent-studio/agent-core';
import {CodexAdapter} from '@agent-studio/provider-codex';
import type {CodexAdapterOptions} from '@agent-studio/provider-codex';

export interface CodexRuntimeOptions {
  readonly journal:ExecutionJournal;
  readonly adapter:CodexAdapterOptions;
  // Trusted composition supplies this decision; never accept it from a prompt.
  readonly policy:{readonly status:'verified';readonly reason:string};
}
/** Explicit opt-in composition. The caller owns the journal lifetime and factory.
 * No login, model call or registry mutation occurs until execute/auth is requested.
 * An event committed as cancelled does not mean remote shutdown acknowledged it.
 */
export function createCodexRuntime(options:CodexRuntimeOptions):Readonly<{service:ExecutionService;adapter:CodexAdapter}> {
  if(options?.policy?.status!=='verified'||typeof options.policy.reason!=='string'||
    !options.policy.reason.trim()||options.policy.reason.length>1024)throw new Error('CODEX_POLICY_VERIFICATION_REQUIRED');
  const adapter=new CodexAdapter(options.adapter),registry=new ProviderRegistry();
  registry.register({id:'codex',state:'enabled',policy:'verified',reason:options.policy.reason,adapter});
  return Object.freeze({service:new ExecutionService(registry,options.journal),adapter});
}
