// Phase 0 fail-closed decision helper. It never authenticates or executes Claude.
export function claudeScope({mode='native-interactive',auth='native-managed',bare=false,
  ownerApprovedApi=false,orchestrationPolicyVerified=false}={},facts={}) {
  const unavailable={enabled:false,capabilities:{},provider:'claude-code'};
  if(!['native-interactive','native-headless','api','cloud'].includes(mode))return {...unavailable,status:'REJECTED',reason:'UNKNOWN_MODE'};
  if(!['native-managed','provider-managed-api','provider-managed-cloud'].includes(auth))return {...unavailable,status:'REJECTED',reason:'EXTERNAL_CREDENTIAL_HANDLING_UNSUPPORTED'};
  if(bare && auth==='native-managed')return {...unavailable,status:'REJECTED',reason:'BARE_DOES_NOT_USE_SUBSCRIPTION_AUTH'};
  if(['api','cloud'].includes(mode) && !ownerApprovedApi)return {...unavailable,status:'BLOCKED',reason:'OWNER_API_OR_CLOUD_APPROVAL_REQUIRED'};
  if(mode==='native-headless' && !orchestrationPolicyVerified)return {...unavailable,status:'BLOCKED',reason:'THIRD_PARTY_ORCHESTRATION_POLICY_UNVERIFIED'};
  if(!facts.installed)return {...unavailable,status:'BLOCKED',reason:'OFFICIAL_BINARY_NOT_INSTALLED'};
  if(!facts.binaryVerified || !facts.policyVerified || !facts.authVerified || !facts.sandboxVerified || !facts.lifecycleVerified)
    return {...unavailable,status:'BLOCKED',reason:'TECHNICAL_OR_POLICY_EVIDENCE_MISSING'};
  // No executable adapter exists in Phase 0; fixture evidence cannot enable one.
  return {...unavailable,status:'READY_FOR_OWNER_REVIEW',reason:'IMPLEMENTATION_AND_ENABLEMENT_NOT_PERFORMED'};
}
