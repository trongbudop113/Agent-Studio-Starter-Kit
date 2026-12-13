# Source controls master v3

SourceManagerView in Projects and SourceBundleChoiceView inside TeamCreate reuse warm shared team-panel controls/tokens. Project-bound owner target is fixed to the window project; other sources are reference-only for that run. Approved IDs only, goal/source/context hashes visible in preview, file text rendered as data and source feature mappings retained.

States: unavailable/loading/empty/error/stale15s/preview/nativecancel/pending/unknown/recorded. Write120s unknown requires exactsame-ID retry. Refresh preserves valid selections and keyboard focus without stealing focus. Team creation selects only current same-project/same-goal bundles and revalidates in main/core. No auto clone/copy/execute/launch/merge or renderer path/permission grants.

Conditional preload only for configured sourceHost/schema31. Historical receipt is not a current source-authority proof. Real filesystem snapshots/OS permissions and provider/device gates remain separate.

When a selected bundle becomes unavailable or its reference read fails, retain selection and block preview/create. An explicit default-context button remains available outside pending/unknown writes, even if the source chooser is disabled; never silently clear or repin. Version2 adds this recovery control.

Version3: optional SourceImportView requests native selection with literal goal/criteria, current component and reference components. No renderer paths/grants. Transient draft is visibly not persisted until preview/publish; unknown choice retries exact request, locks other controls. Limits/unsupported formats and independent directory registration effects visible.
