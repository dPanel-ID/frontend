import type { DTOs } from '@/shared/api';

import type {
  LifecycleDraft,
  PreflightState,
  PresetInfo,
} from '../../-lib/laravel-preset';

export interface FormStore {
  flowMode: FlowMode;
  updateApplicationId: string | null;
  updateApplicationConfig: DTOs.ApplicationV1['app_config'] | null;
  updateRawAppDefinition: DTOs.ApplicationV1['app_definition'] | null;
  updateOriginalDefaultBranch: string;
  updateOriginalDomain: string;
  updateOriginalName: string;
  updateOriginalRepoName: string;
  updateOriginalRepoOrg: string;
  updateOriginalRepoUrl: string;
  updateOriginalRuntimeItems: DTOs.ApplicationIACRuntimeItemV1[];
  updateOriginalSource: string;
  updateOriginalServerID: number | null;
  updateOriginalPort: string;
  updateTriggerBootstrap: boolean;
  updateOriginalWorkdir: string;
  updateWorkdir: string;

  progress: Progress;

  appSourceMode: AppSourceMode;
  appSourceBundleIdent: string | null;
  appSourceGithubRepo: string | null;

  hostedServerID: number | null;

  appName: string;
  appDomain: string;
  appProgLang: string;
  appProgLangVersion: string;
  appBuildCommand: string[];
  appRunCommand: string;
  appPort: string;
  /** build.timeout chosen in the wizard; empty lets dPanel decide. */
  buildTimeout: string;
  /** Set by the port field: the chosen port is already taken on the server. */
  portConflict: boolean;
  buildEnvText: string;
  runtimeEnvText: string;

  gitRepoConfig: Record<string, string> | null;

  dynamicConfig: Record<string, Record<string, unknown>> | null;
  selectedDependencyIds: string[];
  dependencyConfigs: Record<string, DependencyConfig>;
  selectedRequiredBinaryIds: string[];
  requiredBinaryConfigs: Record<string, RequiredBinaryConfig>;

  /** Framework dPanel recognised in the repository, such as laravel. */
  appFramework: string;
  /** The preset applied for the chosen repository and branch. */
  laravelPreset: PresetInfo | null;
  /** Release, post-deploy, processes and health check. */
  lifecycle: LifecycleDraft;
  preflight: PreflightState;
  /** The user chose to deploy despite a blocking pre-flight result. */
  preflightOverride: boolean;
}

export interface FormActions {
  setProgress: (progress: Progress) => void;
  setFlowMode: (flowMode: FlowMode) => void;
  setAppSourceMode: (appSourceMode: AppSourceMode) => void;
  setAppSourceBundleIdent: (appSourceBundleIdent: string) => void;
  setAppSourceGithubRepo: (appSourceGithubRepo: string) => void;
  resetAppSourceGithubRepo: () => void;

  setHostedServerID: (hostedServerID: number) => void;

  setGitRepoConfig: (gitRepoConfig: FormStore['gitRepoConfig']) => void;
  setAppName: (appName: string) => void;
  setAppDomain: (appDomain: string) => void;
  setAppProgLang: (appProgLang: string) => void;
  setAppProgLangVersion: (appProgLangVersion: string) => void;
  setAppBuildCommand: (appBuildCommand: string[]) => void;
  setAppRunCommand: (appRunCommand: string) => void;
  setAppPort: (appPort: string) => void;
  setBuildTimeout: (buildTimeout: string) => void;
  setPortConflict: (portConflict: boolean) => void;
  setBuildEnvText: (buildEnvText: string) => void;
  setRuntimeEnvText: (runtimeEnvText: string) => void;
  setUpdateTriggerBootstrap: (updateTriggerBootstrap: boolean) => void;
  toggleDependency: (dependencyId: string) => void;
  replaceDependencySelection: (
    fromDependencyId: string,
    toDependencyId: string,
    config: DependencyConfig,
  ) => void;
  setDependencyConfig: (dependencyId: string, config: DependencyConfig) => void;
  toggleRequiredBinary: (binaryId: string) => void;
  selectRequiredBinary: (binaryId: string) => void;
  removeRequiredBinary: (binaryId: string) => void;
  setRequiredBinaryConfig: (
    binaryId: string,
    config: RequiredBinaryConfig,
  ) => void;

  setDynamicConfig: (dynamicConfig: FormStore['dynamicConfig']) => void;

  /**
   * Applies a preset for repository@branch `key`, keeping runtime
   * variables the user typed. False when the response has no preset.
   */
  applyPreset: (preset: DTOs.ApplicationPresetV1, key: string) => boolean;
  clearPreset: () => void;
  setLifecycle: (lifecycle: Partial<LifecycleDraft>) => void;
  setPreflight: (preflight: PreflightState) => void;
  setPreflightOverride: (preflightOverride: boolean) => void;
}

export type AppSourceMode = 'bundle' | 'github';
export type FlowMode = 'create' | 'update';

export type FormInitialState = Partial<
  Pick<
    FormStore,
    | 'flowMode'
    | 'updateApplicationId'
    | 'updateApplicationConfig'
    | 'updateRawAppDefinition'
    | 'updateOriginalDefaultBranch'
    | 'updateOriginalDomain'
    | 'updateOriginalName'
    | 'updateOriginalRepoName'
    | 'updateOriginalRepoOrg'
    | 'updateOriginalRepoUrl'
    | 'updateOriginalRuntimeItems'
    | 'updateOriginalSource'
    | 'updateOriginalServerID'
    | 'updateOriginalPort'
    | 'updateTriggerBootstrap'
    | 'updateOriginalWorkdir'
    | 'updateWorkdir'
    | 'progress'
    | 'appSourceMode'
    | 'appSourceBundleIdent'
    | 'appSourceGithubRepo'
    | 'hostedServerID'
    | 'appName'
    | 'appDomain'
    | 'appProgLang'
    | 'appProgLangVersion'
    | 'appBuildCommand'
    | 'appRunCommand'
    | 'appPort'
    | 'buildEnvText'
    | 'runtimeEnvText'
    | 'gitRepoConfig'
    | 'dynamicConfig'
    | 'selectedDependencyIds'
    | 'dependencyConfigs'
    | 'selectedRequiredBinaryIds'
    | 'requiredBinaryConfigs'
    | 'appFramework'
    | 'lifecycle'
  >
>;

export interface DependencyConfig {
  selectionId?: string;
  id: string;
  moduleId?: string;
  name: string;
  title: string;
  version?: string;
  category?: string[];
  logoUrl?: string;
  source?: 'catalog' | 'installed';
  installationId?: string;
  installationKey?: string;
  /**
   * A runtime installs only this many parts of a version (PHP: 2, so
   * 8.4.27 installs 8.4), from its manifest; unset keeps it whole.
   */
  versionParts?: number;
  status?: string;
  variables: Record<string, unknown>;
  roles: string[];
  ref: {
    name: string;
    expectedCommit: string;
  };
}

export interface RequiredBinaryConfig {
  selectionId: string;
  id: string;
  moduleId?: string;
  name: string;
  title: string;
  version?: string;
  dependencySelectionId?: string;
  logoUrl?: string;
  source?: DependencyConfig['source'];
  installationId?: string;
  installationKey?: string;
  status?: string;
}

export type Progress =
  '1-source' | '2-server-dependencies' | '3-details' | '4-env' | '5-preview';
